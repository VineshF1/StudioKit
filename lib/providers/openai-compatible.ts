import { ProviderError } from "../errors";
import { OUTPUT_JSON_SCHEMA } from "../prompt";
import {
  HttpStatusError,
  snippet,
  type AIProvider,
  type GenerateParams,
  type ProviderId,
  type ProviderResult,
} from "./types";

export interface OpenAICompatibleOptions {
  id: ProviderId;
  label: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  /** Extra fields merged into the request body (for provider-specific switches). */
  extraBody?: Record<string, unknown>;
  /** Authorization header style. NVIDIA and OpenAI both accept Bearer. */
  authScheme?: "bearer";
}

async function callChatCompletion(
  options: OpenAICompatibleOptions,
  params: GenerateParams,
  responseFormat: Record<string, unknown> | undefined,
): Promise<{ status: number; text: string }> {
  const body: Record<string, unknown> = {
    model: options.model,
    messages: [
      { role: "system", content: params.system },
      { role: "user", content: params.user },
    ],
    temperature: params.temperature,
    max_tokens: params.maxOutputTokens,
    stream: false,
    ...options.extraBody,
  };
  if (responseFormat) body.response_format = responseFormat;

  let response: Response;
  try {
    response = await fetch(`${options.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${options.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: params.signal,
    });
  } catch (error) {
    throw mapTransportError(error, options.label);
  }

  const raw = await response.text();
  if (!response.ok) {
    throw new HttpStatusError(response.status, raw);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ProviderError("invalid_response", `${options.label} returned a non-JSON HTTP body`);
  }

  const data = parsed as {
    choices?: Array<{
      message?: { content?: unknown; refusal?: unknown };
      finish_reason?: string;
    }>;
  };
  const choice = data.choices?.[0];
  if (!choice) {
    throw new ProviderError("invalid_response", `${options.label} returned no choices`);
  }
  if (choice.finish_reason === "content_filter") {
    throw new ProviderError("blocked", `${options.label} applied a content filter`);
  }
  if (typeof choice.message?.refusal === "string" && choice.message.refusal) {
    throw new ProviderError("blocked", `${options.label} refused the request: ${choice.message.refusal}`);
  }
  const content = choice.message?.content;
  const text = typeof content === "string" ? content : Array.isArray(content) ? content.map((part) => (typeof part === "string" ? part : (part as { text?: string })?.text ?? "")).join("") : "";
  if (!text.trim()) {
    throw new ProviderError("invalid_response", `${options.label} returned an empty message`);
  }
  return { status: response.status, text };
}

function mapTransportError(error: unknown, label: string): ProviderError {
  if (error instanceof ProviderError) return error;
  const name = (error as { name?: string } | null)?.name;
  if (name === "TimeoutError" || name === "AbortError") {
    return new ProviderError("timeout", `${label} request timed out or was aborted`);
  }
  return new ProviderError("network", `${label} request failed: ${(error as Error)?.message ?? "unknown error"}`);
}

function isFormatRejection(error: HttpStatusError): boolean {
  if (error.status !== 400 && error.status !== 422) return false;
  return /response_format|json_schema|json_object|structured|schema/i.test(error.body);
}

function mapStatusError(error: HttpStatusError, label: string): ProviderError {
  const detail = snippet(error.body, 240);
  if (error.status === 401 || error.status === 403) {
    return new ProviderError("auth", `${label} rejected the API key (${error.status}): ${detail}`, error.status);
  }
  if (error.status === 429) {
    return new ProviderError("rate_limited", `${label} rate limited the request: ${detail}`, error.status);
  }
  if (error.status === 404) {
    return new ProviderError("upstream", `${label} model was not found (404): ${detail}`, error.status);
  }
  return new ProviderError("upstream", `${label} returned HTTP ${error.status}: ${detail}`, error.status);
}

export function createOpenAICompatibleProvider(options: OpenAICompatibleOptions): AIProvider {
  const jsonSchemaFormat = {
    type: "json_schema",
    json_schema: {
      name: "studiokit_youtube_metadata",
      strict: true,
      schema: OUTPUT_JSON_SCHEMA,
    },
  };
  const jsonObjectFormat = { type: "json_object" };

  return {
    id: options.id,
    model: options.model,
    async generate(params: GenerateParams): Promise<ProviderResult> {
      let result: { text: string };
      try {
        result = await callChatCompletion(options, params, jsonSchemaFormat);
      } catch (error) {
        if (error instanceof HttpStatusError && isFormatRejection(error)) {
          // Some OpenAI-compatible hosts do not implement json_schema. Fall back to JSON mode,
          // and finally to prompt-only JSON if even json_object is rejected.
          try {
            result = await callChatCompletion(options, params, jsonObjectFormat);
          } catch (fallbackError) {
            if (fallbackError instanceof HttpStatusError && isFormatRejection(fallbackError)) {
              result = await callChatCompletion(options, params, undefined).catch((finalError) => {
                throw finalError instanceof HttpStatusError
                  ? mapStatusError(finalError, options.label)
                  : mapTransportError(finalError, options.label);
              });
            } else if (fallbackError instanceof HttpStatusError) {
              throw mapStatusError(fallbackError, options.label);
            } else {
              throw mapTransportError(fallbackError, options.label);
            }
          }
        } else if (error instanceof HttpStatusError) {
          throw mapStatusError(error, options.label);
        } else {
          throw mapTransportError(error, options.label);
        }
      }
      return { text: result.text };
    },
  };
}
