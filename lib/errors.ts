import type { ApiErrorCode } from "./types";

export type ProviderErrorKind =
  | "auth"
  | "rate_limited"
  | "timeout"
  | "blocked"
  | "invalid_response"
  | "upstream"
  | "network"
  | "config";

export class ProviderError extends Error {
  readonly kind: ProviderErrorKind;
  readonly status?: number;

  constructor(kind: ProviderErrorKind, message: string, status?: number) {
    super(message);
    this.name = "ProviderError";
    this.kind = kind;
    this.status = status;
  }
}

export interface PublicError {
  status: number;
  code: ApiErrorCode;
  message: string;
}

const PROVIDER_ERROR_MAP: Record<ProviderErrorKind, PublicError> = {
  auth: {
    status: 502,
    code: "ai_auth_failed",
    message: "The AI provider rejected the server's credentials. Check the API key in the environment settings.",
  },
  rate_limited: {
    status: 502,
    code: "ai_provider_rate_limited",
    message: "The AI provider is rate limiting requests right now. Wait a moment, then try again.",
  },
  timeout: {
    status: 504,
    code: "ai_timeout",
    message: "The model took too long to answer. Your brief is still here, so try again.",
  },
  blocked: {
    status: 502,
    code: "ai_content_blocked",
    message: "The model declined to write this brief. Rephrase the topic or context and try again.",
  },
  invalid_response: {
    status: 502,
    code: "ai_invalid_output",
    message: "The model's answer could not be read as a usable draft. Try again, or adjust the brief slightly.",
  },
  upstream: {
    status: 502,
    code: "ai_provider_error",
    message: "The AI provider returned an error. Try again in a moment.",
  },
  network: {
    status: 502,
    code: "ai_provider_error",
    message: "StudioKit could not reach the AI provider. Check the connection and try again.",
  },
  config: {
    status: 503,
    code: "ai_not_configured",
    message: "No AI provider is configured on the server. Add an API key to the environment and restart.",
  },
};

export function toPublicError(error: unknown): PublicError {
  if (error instanceof ProviderError) {
    return PROVIDER_ERROR_MAP[error.kind];
  }
  return {
    status: 500,
    code: "internal_error",
    message: "Something went wrong on the server. Try again in a moment.",
  };
}
