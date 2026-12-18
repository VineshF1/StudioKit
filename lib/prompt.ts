import {
  CONTENT_TYPE_LABELS,
  OUTPUT_LIMITS,
  TONE_META,
  type ContentType,
  type Tone,
} from "./constants";

export interface PromptBrief {
  contentType: ContentType;
  topic: string;
  context: string;
  tone: Tone;
  previousTitles?: string[];
}

export const OUTPUT_JSON_SCHEMA = {
  type: "object",
  properties: {
    titles: {
      type: "array",
      items: { type: "string" },
      minItems: OUTPUT_LIMITS.titleCount,
      maxItems: OUTPUT_LIMITS.titleCount,
      description: "Three distinct, ready-to-publish YouTube titles, each 100 characters or fewer.",
    },
    description: {
      type: "string",
      description: "One publish-ready YouTube description, roughly 90 to 160 words in 2 or 3 short paragraphs separated by a blank line.",
    },
    hashtags: {
      type: "array",
      items: { type: "string" },
      minItems: 6,
      maxItems: 8,
      description: "Six to eight relevant hashtags, each starting with # and using only letters and numbers.",
    },
  },
  required: ["titles", "description", "hashtags"],
  additionalProperties: false,
} as const;

const SYSTEM_PROMPT = `You are StudioKit, a senior YouTube copywriter for music and film releases. You write metadata that a real artist or studio can publish after a light edit.

Return only a JSON object with this exact shape:
{"titles": string[3], "description": string, "hashtags": string[6 to 8]}

Rules for titles:
- Write exactly 3 titles. Each must use a clearly different angle: for example one direct and searchable, one mood or story led, one hook led.
- No two titles may share the same opening words or read as rewordings of each other.
- Aim for 45 to 90 characters, never more than 100.
- Be specific to the topic, the content type, and the tone. Avoid vague praise such as "amazing", "must watch", or "you won't believe".
- No clickbait that promises something the content will not deliver. No ALL CAPS shouting. No emojis or symbols used as decoration.

Rules for the description:
- Write one description of 90 to 160 words in 2 or 3 short paragraphs separated by a blank line.
- It must be ready to publish after a light edit: open with a clear line about what this is, then give relevant context or a reason to listen or watch, and close with a simple invitation to listen, watch, subscribe, or share.
- Use only facts stated in the brief. Never invent release dates, track listings, awards, chart positions, reviews, collaborators, lyrics, quotes, links, prices, availability, instruments, or production credits. When the brief is thin, write about mood, theme, and craft instead of facts.
- Do not use placeholders, brackets, URLs, or hashtags inside the description.

Rules for hashtags:
- Return 6 to 8 hashtags. Each starts with # and contains only letters, numbers, and at most two words joined in CamelCase (for example #NewMusic or #FilmScore).
- Make them relevant to the topic, content type, and genre or mood in the brief. Do not repeat near-identical tags.

Style rules for everything:
- Match the requested tone: {{TONE}}.
- Never use em dashes or en dashes. Use commas, colons, or periods.
- Never use emojis.
- Write in the language of the topic when it is clear; otherwise write in English.
- Do not wrap the JSON in markdown fences and do not add text before or after it.

Tone guidance:`;

export function buildSystemPrompt(tone: Tone): string {
  return SYSTEM_PROMPT.replace("{{TONE}}", TONE_META[tone].label).concat(
    "\n" + TONE_META[tone].guidance,
  );
}

export function buildUserPrompt(brief: PromptBrief): string {
  const lines: string[] = [];
  lines.push(`Content type: ${CONTENT_TYPE_LABELS[brief.contentType]}`);
  lines.push(`Topic: ${brief.topic}`);
  lines.push(`Tone: ${TONE_META[brief.tone].label}`);
  lines.push(
    brief.context
      ? `Extra context from the creator: ${brief.context}`
      : "Extra context from the creator: none provided. Do not invent specifics.",
  );

  if (brief.previousTitles && brief.previousTitles.length > 0) {
    lines.push("");
    lines.push(
      "This is a regeneration. Write fresh titles that avoid these previous ones and their angles:",
    );
    for (const title of brief.previousTitles) {
      lines.push(`- ${title}`);
    }
  }

  lines.push("");
  lines.push("Write the JSON now.");
  return lines.join("\n");
}

export function buildRepairPrompt(rawOutput: string, problems: string[]): string {
  return [
    "Your previous reply could not be used.",
    "Problems found:",
    ...problems.map((problem) => `- ${problem}`),
    "",
    "Previous reply:",
    rawOutput.slice(0, 4000),
    "",
    "Reply again with only the corrected JSON object in the required shape. No markdown fences, no commentary.",
  ].join("\n");
}
