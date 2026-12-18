import { ProviderError } from "../errors";
import { OUTPUT_JSON_SCHEMA } from "../prompt";
import { HttpStatusError, snippet, type AIProvider, type GenerateParams, type ProviderResult } from "./types";

export interface GeminiOptions {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

interface GeminiCandidate {
  content?: { parts?: Array<{ text?: string; thought?: boolean }> };
  finishReason?: string;
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
  promptFeedback?: { blockReason?: string };
}

function mapGeminiStatus(status: number, body: string): ProviderError {
  const detail = snippet(body, 240);
  if (status === 401 || status === 403) {
    return new ProviderError("auth", `Gemini rejected the API key (${status}): ${detail}`, status);
  }
  if (status === 429) {
    return new ProviderError("rate_limited", `Gemini rate limited the request: ${detail}`, status);
  }
  if (status === 404) {
    return new ProviderError("upstream", `Gemini model was not found (404): ${detail}`, status);
  }
  return new ProviderError("upstream", `Gemini returned HTTP ${status}: ${detail}`, status);
}

export function createGeminiProvider(options: GeminiOptions): AIProvider {
  const baseUrl = (options.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");

  async function call(params: GenerateParams, includeSchema: boolean): Promise<string> {
    const generationConfig: Record<string, unknown> = {
      responseMimeType: "application/json",
      temperature: params.temperature,
      maxOutputTokens: params.maxOutputTokens,
    };
    if (includeSchema) generationConfig.responseJsonSchema = OUTPUT_JSON_SCHEMA;

    const body = {
      systemInstruction: { parts: [{ text: params.system }] },
      contents: [{ role: "user", parts: [{ text: params.user }] }],
      generationConfig,
    };

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/models/${encodeURIComponent(options.model)}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "x-goog-api-key": options.apiKey,
        },
        body: JSON.stringify(body),
        signal: params.signal,
      });
    } catch (error) {
      const name = (error as { name?: string } | null)?.name;
      if (name === "TimeoutError" || name === "AbortError") {
        throw new ProviderError("timeout", "Gemini request timed out or was aborted");
      }
      throw new ProviderError("network", `Gemini request failed: ${(error as Error)?.message ?? "unknown error"}`);
    }

    const raw = await response.text();
    if (!response.ok) {
      throw new HttpStatusError(response.status, raw);
    }

    let parsed: GeminiResponse;
    try {
      parsed = JSON.parse(raw) as GeminiResponse;
    } catch {
      throw new ProviderError("invalid_response", "Gemini returned a non-JSON HTTP body");
    }

    const blockReason = parsed.promptFeedback?.blockReason;
    if (blockReason && blockReason !== "BLOCK_REASON_UNSPECIFIED") {
      throw new ProviderError("blocked", `Gemini blocked the prompt: ${blockReason}`);
    }

    const candidate = parsed.candidates?.[0];
    if (!candidate) {
      throw new ProviderError("invalid_response", "Gemini returned no candidates");
    }
    if (
      candidate.finishReason &&
      ["SAFETY", "RECITATION", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(candidate.finishReason)
    ) {
      throw new ProviderError("blocked", `Gemini stopped the reply: ${candidate.finishReason}`);
    }

    const text = (candidate.content?.parts ?? [])
      .filter((part) => !part.thought && typeof part.text === "string")
      .map((part) => part.text as string)
      .join("");
    if (!text.trim()) {
      throw new ProviderError("invalid_response", `Gemini returned an empty reply (${candidate.finishReason ?? "no finish reason"})`);
    }
    return text;
  }

  return {
    id: "gemini",
    model: options.model,
    async generate(params: GenerateParams): Promise<ProviderResult> {
      try {
        return { text: await call(params, true) };
      } catch (error) {
        if (error instanceof HttpStatusError) {
          const schemaRejected = error.status === 400 && /responseJsonSchema|response_json_schema|responseSchema|response_schema|responseMimeType|Unknown name/i.test(error.body);
          if (schemaRejected) {
            try {
              return { text: await call(params, false) };
            } catch (retryError) {
              if (retryError instanceof HttpStatusError) throw mapGeminiStatus(retryError.status, retryError.body);
              throw retryError;
            }
          }
          throw mapGeminiStatus(error.status, error.body);
        }
        throw error;
      }
    },
  };
}
