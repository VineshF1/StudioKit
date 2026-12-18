import { ProviderError, type ProviderErrorKind } from "./errors";
import { parseModelOutput } from "./output";
import {
  buildRepairPrompt,
  buildSystemPrompt,
  buildUserPrompt,
  type PromptBrief,
} from "./prompt";
import { createProviderChainFromEnv } from "./providers";
import { PROVIDER_TIMEOUT_MS, type AIProvider } from "./providers/types";
import type { IdeaResult } from "./types";

const TEMPERATURE = 0.85;
const MAX_OUTPUT_TOKENS = 1800;

/** Failures where trying the next configured provider can reasonably help. */
const FALLBACK_KINDS: ReadonlySet<ProviderErrorKind> = new Set<ProviderErrorKind>([
  "timeout",
  "rate_limited",
  "upstream",
  "network",
  "invalid_response",
  "blocked",
]);

/** How long a provider is tried last after it reports a quota or overload problem. */
const COOLDOWN_MS: Partial<Record<ProviderErrorKind, number>> = {
  rate_limited: 60_000,
  timeout: 20_000,
};

const cooldowns = new Map<string, number>();

/** Exposed for tests. */
export function resetProviderCooldowns(): void {
  cooldowns.clear();
}

function orderByCooldown(providers: AIProvider[]): AIProvider[] {
  const now = Date.now();
  return [...providers].sort(
    (a, b) => Number((cooldowns.get(a.id) ?? 0) > now) - Number((cooldowns.get(b.id) ?? 0) > now),
  );
}

function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new ProviderError("timeout", "The request timed out.")), ms);
  return run(controller.signal).finally(() => clearTimeout(timer));
}

export interface GenerateDraftOptions {
  brief: PromptBrief;
  /** Single provider override, used by tests and the probe script. */
  provider?: AIProvider;
  /** Full provider chain override. When omitted, the chain is built from the environment. */
  providers?: AIProvider[];
  timeoutMs?: number;
  log?: (message: string, meta?: Record<string, unknown>) => void;
}

async function generateWithProvider(
  provider: AIProvider,
  options: GenerateDraftOptions,
  log: (message: string, meta?: Record<string, unknown>) => void,
): Promise<IdeaResult> {
  const { brief } = options;
  const timeoutMs = options.timeoutMs ?? PROVIDER_TIMEOUT_MS;

  const system = buildSystemPrompt(brief.tone);
  const user = buildUserPrompt(brief);

  const firstText = await withTimeout(
    (signal) =>
      provider.generate({
        system,
        user,
        temperature: TEMPERATURE,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        signal,
      }),
    timeoutMs,
  ).then((res) => res.text);

  const first = parseModelOutput(firstText);
  if (first.ok) return first.result;

  log("Model reply needed repair", { provider: provider.id, problems: first.problems });

  let repairText: string;
  try {
    repairText = await withTimeout(
      (signal) =>
        provider.generate({
          system,
          user: buildRepairPrompt(firstText, first.problems),
          temperature: 0.4,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          signal,
        }),
      timeoutMs,
    ).then((res) => res.text);
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    throw new ProviderError("invalid_response", "The repair attempt failed.");
  }

  const second = parseModelOutput(repairText);
  if (second.ok) return second.result;

  log("Model reply was still invalid after repair", { provider: provider.id, problems: second.problems });
  throw new ProviderError("invalid_response", `Model output failed validation: ${second.problems.join(" ")}`);
}

/**
 * Calls the provider chain, validates each reply, allows one repair attempt per provider,
 * and falls through to the next configured provider when the current one fails for a
 * transient reason. Auth and configuration errors stop immediately.
 */
export async function generateDraft(options: GenerateDraftOptions): Promise<IdeaResult> {
  const log = options.log ?? (() => {});
  const providers = options.providers ?? (options.provider ? [options.provider] : createProviderChainFromEnv());
  if (providers.length === 0) {
    throw new ProviderError("config", "No AI provider is configured.");
  }

  const failures: ProviderError[] = [];

  for (const provider of orderByCooldown(providers)) {
    try {
      const result = await generateWithProvider(provider, options, log);
      if (failures.length > 0) {
        log("Fallback provider succeeded", {
          used: provider.id,
          after: failures.map((failure) => failure.kind),
        });
      }
      return result;
    } catch (error) {
      const providerError =
        error instanceof ProviderError
          ? error
          : new ProviderError("upstream", error instanceof Error ? error.message : "Unknown provider error");

      log("Provider attempt failed", {
        provider: provider.id,
        kind: providerError.kind,
        detail: providerError.message.slice(0, 300),
      });

      const cooldownMs = COOLDOWN_MS[providerError.kind];
      if (cooldownMs) cooldowns.set(provider.id, Date.now() + cooldownMs);

      if (!FALLBACK_KINDS.has(providerError.kind)) throw providerError;
      failures.push(providerError);
    }
  }

  throw failures[0] ?? new ProviderError("upstream", "No provider could complete the request.");
}
