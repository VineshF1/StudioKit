import { ProviderError } from "../errors";
import { createGeminiProvider } from "./gemini";
import { createOpenAICompatibleProvider } from "./openai-compatible";
import type { AIProvider, ProviderId } from "./types";

export const PROVIDER_IDS: readonly ProviderId[] = ["gemini", "groq", "nvidia"];

/**
 * Default model per provider. Override with GEMINI_MODEL, GROQ_MODEL, or NVIDIA_MODEL.
 * Benchmarked live with scripts/probe-models.ts: Gemini 3.1 Flash Lite, Groq GPT-OSS
 * 120B, and NVIDIA qwen4-35b-a3b are the models that returned valid drafts. Both
 * reasoning-model defaults need low reasoning effort to stay inside the token budget.
 */
export const DEFAULT_MODELS: Record<ProviderId, string> = {
  gemini: "gemini-3.1-flash-lite",
  groq: "openai/gpt-oss-120b",
  nvidia: "qwen/qwen4-35b-a3b",
};

const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

type Env = Record<string, string | undefined>;

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

function hasKey(id: ProviderId, env: Env): boolean {
  if (id === "nvidia") return Boolean(clean(env.NVIDIA_API_KEY));
  if (id === "gemini") return Boolean(clean(env.GEMINI_API_KEY));
  return Boolean(clean(env.GROQ_API_KEY));
}

/**
 * Decides which provider is primary. An explicit AI_PROVIDER wins and must have a key.
 * Otherwise the first configured key wins in PROVIDER_IDS order: gemini, groq, nvidia.
 */
export function selectProviderId(env: Env = process.env): ProviderId | null {
  const explicit = clean(env.AI_PROVIDER).toLowerCase();
  if (explicit) {
    if ((PROVIDER_IDS as readonly string[]).includes(explicit)) return explicit as ProviderId;
    throw new ProviderError(
      "config",
      `Unknown AI_PROVIDER "${explicit}". Use gemini, groq, or nvidia.`,
    );
  }
  return PROVIDER_IDS.find((id) => hasKey(id, env)) ?? null;
}

function buildProvider(id: ProviderId, env: Env): AIProvider {
  if (id === "nvidia") {
    const apiKey = clean(env.NVIDIA_API_KEY);
    if (!apiKey) throw new ProviderError("config", "AI_PROVIDER is nvidia but NVIDIA_API_KEY is empty.");
    const model = clean(env.NVIDIA_MODEL) || DEFAULT_MODELS.nvidia;
    // The default Qwen Build model spends most of a small token budget on reasoning
    // unless effort is lowered, which leaves the message empty.
    return createOpenAICompatibleProvider({
      id: "nvidia",
      label: "NVIDIA Build",
      baseUrl: NVIDIA_BASE_URL,
      apiKey,
      model,
      extraBody: model === DEFAULT_MODELS.nvidia ? { reasoning_effort: "low" } : undefined,
    });
  }

  if (id === "gemini") {
    const apiKey = clean(env.GEMINI_API_KEY);
    if (!apiKey) throw new ProviderError("config", "AI_PROVIDER is gemini but GEMINI_API_KEY is empty.");
    return createGeminiProvider({
      apiKey,
      model: clean(env.GEMINI_MODEL) || DEFAULT_MODELS.gemini,
    });
  }

  if (id === "groq") {
    const apiKey = clean(env.GROQ_API_KEY);
    if (!apiKey) throw new ProviderError("config", "AI_PROVIDER is groq but GROQ_API_KEY is empty.");
    const model = clean(env.GROQ_MODEL) || DEFAULT_MODELS.groq;
    // GPT-OSS models are reasoning models. At default effort the reasoning spends the
    // whole token budget and Groq rejects the empty JSON, so ask for low effort.
    return createOpenAICompatibleProvider({
      id: "groq",
      label: "Groq",
      baseUrl: GROQ_BASE_URL,
      apiKey,
      model,
      extraBody: model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : undefined,
    });
  }

  throw new ProviderError("config", `Unsupported provider "${String(id)}".`);
}

/** The primary provider only. */
export function createProviderFromEnv(env: Env = process.env): AIProvider {
  let id: ProviderId | null;
  try {
    id = selectProviderId(env);
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    throw new ProviderError("config", "Could not read provider configuration.");
  }
  if (!id) throw new ProviderError("config", "No AI provider key is configured.");
  return buildProvider(id, env);
}

/**
 * The primary provider followed by every other configured provider. When the primary
 * fails for a transient reason (overload, rate limit, timeout, bad reply), the next
 * provider in the chain gets the same brief.
 */
export function createProviderChainFromEnv(env: Env = process.env): AIProvider[] {
  const primaryId = selectProviderId(env);
  if (!primaryId) throw new ProviderError("config", "No AI provider key is configured.");
  const primary = buildProvider(primaryId, env);
  const fallbacks = PROVIDER_IDS.filter((id) => id !== primaryId && hasKey(id, env)).map((id) =>
    buildProvider(id, env),
  );
  return [primary, ...fallbacks];
}
