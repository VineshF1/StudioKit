/**
 * Scratch benchmark: asks each candidate model for one song draft and one film draft
 * using the real prompt and validator, then prints latency, validity, and a text preview.
 *
 * Usage: npx tsx scripts/probe-models.ts [nvidia|gemini|groq|all] [nameFilter]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { generateDraft } from "../lib/generate";
import { createProviderFromEnv } from "../lib/providers/index";
import { createGeminiProvider } from "../lib/providers/gemini";
import type { AIProvider } from "../lib/providers/types";
import type { PromptBrief } from "../lib/prompt";

function loadEnvFile(): Record<string, string> {
  const env: Record<string, string> = {};
  try {
    const text = readFileSync(join(process.cwd(), ".env"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
      const index = trimmed.indexOf("=");
      const key = trimmed.slice(0, index).trim();
      const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, "");
      if (value) env[key] = value;
    }
  } catch {
    // No .env file
  }
  return env;
}

const env = loadEnvFile();

const BRIEFS: PromptBrief[] = [
  {
    contentType: "song",
    topic: "Midnight on the Last Train Home",
    context: "Indie pop single, nostalgic and warm, for fans of bedroom pop and late night playlists",
    tone: "emotional",
  },
  {
    contentType: "film",
    topic: "The Lighthouse at the Edge of the Monsoon",
    context: "Short film, 18 minutes, Malayalam language, about a lighthouse keeper and his daughter before a storm",
    tone: "cinematic",
  },
];

function preview(result: { titles: string[]; description: string; hashtags: string[] }): string {
  return [
    `titles: ${result.titles.map((t) => `${t.length}c`).join(", ")}`,
    `desc: ${result.description.split(/\s+/).length}w ${result.description.length}c ${result.description.split(/\n\n/).length}p`,
    `tags: ${result.hashtags.length} ${result.hashtags.join(" ")}`,
    `first title: ${result.titles[0]}`,
  ].join(" | ");
}

async function runOne(label: string, provider: AIProvider, brief: PromptBrief) {
  const started = Date.now();
  try {
    const result = await generateDraft({ brief, provider, timeoutMs: 75_000 });
    const ms = Date.now() - started;
    console.log(`OK   ${label.padEnd(48)} ${String(ms).padStart(6)}ms  ${preview(result)}`);
  } catch (error) {
    const ms = Date.now() - started;
    const message = error instanceof Error ? error.message : String(error);
    console.log(`FAIL ${label.padEnd(48)} ${String(ms).padStart(6)}ms  ${message.slice(0, 260)}`);
  }
}

// Only models that passed the live benchmark stay in these lists.
const NVIDIA_MODELS = ["qwen/qwen4-35b-a3b"];

const GEMINI_MODELS = ["gemini-3.1-flash-lite"];

const GROQ_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];

async function main() {
  const group = (process.argv[2] ?? "all").toLowerCase();
  const filter = (process.argv[3] ?? "").toLowerCase();

  const tasks: Array<{ label: string; provider: AIProvider }> = [];

  if (group === "all" || group === "nvidia") {
    if (!env.NVIDIA_API_KEY) {
      console.log("NVIDIA_API_KEY missing in .env");
    } else {
      const base = createProviderFromEnv({ ...env, AI_PROVIDER: "nvidia" });
      for (const model of NVIDIA_MODELS) {
        if (filter && !model.toLowerCase().includes(filter)) continue;
        tasks.push({ label: `nvidia/${model}`, provider: { ...base, model } });
      }
    }
  }

  if (group === "all" || group === "gemini") {
    if (!env.GEMINI_API_KEY) {
      console.log("GEMINI_API_KEY missing in .env");
    } else {
      for (const model of GEMINI_MODELS) {
        if (filter && !model.toLowerCase().includes(filter)) continue;
        tasks.push({
          label: `gemini/${model}`,
          provider: createGeminiProvider({ apiKey: env.GEMINI_API_KEY, model }),
        });
      }
    }
  }

  if (group === "all" || group === "groq") {
    if (!env.GROQ_API_KEY) {
      console.log("GROQ_API_KEY missing in .env");
    } else {
      const base = createProviderFromEnv({ ...env, AI_PROVIDER: "groq" });
      for (const model of GROQ_MODELS) {
        if (filter && !model.toLowerCase().includes(filter)) continue;
        tasks.push({ label: `groq/${model}`, provider: { ...base, model } });
      }
    }
  }

  for (const task of tasks) {
    console.log(`\n=== ${task.label}`);
    await runOne("song", task.provider, BRIEFS[0]);
    await runOne("film", task.provider, BRIEFS[1]);
  }
}

main().catch((error) => {
  console.error("probe crashed:", error);
  process.exit(1);
});
