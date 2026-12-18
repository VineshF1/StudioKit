import type { BriefInput } from "../types";

export interface SampleBrief {
  id: string;
  kind: string;
  title: string;
  summary: string;
  brief: BriefInput;
}

export const SAMPLE_BRIEFS: SampleBrief[] = [
  {
    id: "sample-song-late-night",
    kind: "Song",
    title: "Last Bus Home",
    summary: "A late-night indie track about missing someone",
    brief: {
      contentType: "song",
      topic: "Last Bus Home",
      context:
        "Late-night indie track about missing someone. Warm guitars, hushed vocals, and a slow outro, for quiet evening playlists.",
      tone: "emotional",
    },
  },
  {
    id: "sample-song-summer",
    kind: "Song",
    title: "Sunlit Static",
    summary: "An energetic electronic track for a summer release",
    brief: {
      contentType: "song",
      topic: "Sunlit Static",
      context:
        "Energetic electronic track for a summer release. Bright synths, a driving beat, and a chorus made for road trips and summer playlists.",
      tone: "catchy",
    },
  },
  {
    id: "sample-film-thriller",
    kind: "Film",
    title: "The Quiet House on Alder Street",
    summary: "A psychological thriller set in an isolated town",
    brief: {
      contentType: "film",
      topic: "The Quiet House on Alder Street",
      context:
        "Psychological thriller set in an isolated town. A 22 minute short film about a newcomer who notices the neighbors repeat the same evening, every night.",
      tone: "cinematic",
    },
  },
];
