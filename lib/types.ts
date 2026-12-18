import type { ContentType, Tone } from "./constants";

export interface IdeaResult {
  titles: string[];
  description: string;
  hashtags: string[];
}

export interface BriefInput {
  contentType: ContentType;
  topic: string;
  context: string;
  tone: Tone;
}

export interface GenerateRequest extends BriefInput {
  previousTitles?: string[];
}

export type ApiErrorCode =
  | "invalid_input"
  | "invalid_json"
  | "payload_too_large"
  | "unsupported_media_type"
  | "rate_limited"
  | "ai_not_configured"
  | "ai_auth_failed"
  | "ai_provider_rate_limited"
  | "ai_timeout"
  | "ai_content_blocked"
  | "ai_invalid_output"
  | "ai_provider_error"
  | "internal_error";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode | string;
    message: string;
    fields?: Record<string, string>;
  };
}

export interface GenerateSuccessBody {
  result: IdeaResult;
}
