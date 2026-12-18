export const CONTENT_TYPES = ["song", "film"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const TONES = [
  "cinematic",
  "catchy",
  "professional",
  "emotional",
  "minimal",
] as const;
export type Tone = (typeof TONES)[number];

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  song: "Song",
  film: "Film",
};

export interface ToneMeta {
  label: string;
  hint: string;
  guidance: string;
}

export const TONE_META: Record<Tone, ToneMeta> = {
  cinematic: {
    label: "Cinematic",
    hint: "Atmospheric, evocative, visually descriptive.",
    guidance:
      "Evocative and visual, with a widescreen sense of mood. Unhurried phrasing that still lands in the first 60 characters.",
  },
  catchy: {
    label: "Catchy",
    hint: "Engaging, memorable, curiosity-driven.",
    guidance:
      "Bright, conversational, and rhythmic. Built to earn the click through curiosity and craft, never through exaggeration or lies.",
  },
  professional: {
    label: "Professional",
    hint: "Clear, informative, audience-focused.",
    guidance:
      "Clear, credible, and editorial. Specific and polished, free of hype and filler.",
  },
  emotional: {
    label: "Emotional",
    hint: "Expressive, personal, mood-driven.",
    guidance:
      "Warm, reflective, and human. Lead with feeling and a sense of story without becoming sentimental or overwrought.",
  },
  minimal: {
    label: "Minimal",
    hint: "Concise, direct, and restrained.",
    guidance:
      "Spare and confident. Short sentences, plain words, no filler. Every word earns its place.",
  },
};

export const INPUT_LIMITS = {
  topicMin: 2,
  topicMax: 100,
  contextMax: 300,
  previousTitlesMax: 3,
  previousTitleMax: 120,
} as const;

export const OUTPUT_LIMITS = {
  titleCount: 3,
  titleMin: 3,
  titleMax: 100,
  descriptionMin: 180,
  descriptionMax: 1600,
  hashtagsMin: 5,
  hashtagsMax: 8,
  hashtagMax: 30,
} as const;

export const HISTORY_LIMIT = 20;
export const HISTORY_STORAGE_KEY = "studiokit.history.v1";
