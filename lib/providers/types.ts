export type ProviderId = "gemini" | "groq" | "nvidia";

export interface GenerateParams {
  system: string;
  user: string;
  maxOutputTokens: number;
  temperature: number;
  signal: AbortSignal;
}

export interface ProviderResult {
  text: string;
}

export interface AIProvider {
  id: ProviderId;
  model: string;
  generate(params: GenerateParams): Promise<ProviderResult>;
}

export const PROVIDER_TIMEOUT_MS = 35_000;

export class HttpStatusError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(status: number, body: string) {
    super(`HTTP ${status}`);
    this.name = "HttpStatusError";
    this.status = status;
    this.body = body;
  }
}

export function snippet(body: string, max = 300): string {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}...` : flat;
}
