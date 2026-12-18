import { describe, expect, it } from "vitest";
import {
  briefFor,
  buildGeneratePayload,
  createRequestGuard,
  EMPTY_CONTENT_FORM_STATE,
  isBriefStale,
  withBriefForType,
  withBriefPatch,
  type ContentFormState,
} from "@/lib/client/content-state";

const songEdit: ContentFormState = withBriefPatch(EMPTY_CONTENT_FORM_STATE, {
  topic: "Midnight Train",
  context: "Indie song about leaving",
  tone: "emotional",
});

const filmEdit: ContentFormState = withBriefPatch(songEdit, { contentType: "film" });

describe("per-content-type brief state", () => {
  it("starts on an empty song brief", () => {
    expect(briefFor(EMPTY_CONTENT_FORM_STATE)).toEqual({
      contentType: "song",
      topic: "",
      context: "",
      tone: "cinematic",
    });
  });

  it("song to film switching shows empty film inputs, not the song values", () => {
    expect(briefFor(filmEdit)).toEqual({
      contentType: "film",
      topic: "",
      context: "",
      tone: "cinematic",
    });
  });

  it("film edits stay in the film bucket and switching back restores the song inputs", () => {
    const filmFilled = withBriefPatch(filmEdit, {
      topic: "The Quiet House",
      context: "Psychological thriller",
      tone: "minimal",
    });
    const backToSong = withBriefPatch(filmFilled, { contentType: "song" });
    expect(briefFor(backToSong)).toEqual({
      contentType: "song",
      topic: "Midnight Train",
      context: "Indie song about leaving",
      tone: "emotional",
    });
    // And the film bucket is untouched by being shown after the song bucket.
    expect(briefFor(withBriefPatch(backToSong, { contentType: "film" }))).toEqual({
      contentType: "film",
      topic: "The Quiet House",
      context: "Psychological thriller",
      tone: "minimal",
    });
  });

  it("repeated switching preserves both buckets exactly", () => {
    let state = withBriefPatch(songEdit, { contentType: "film" });
    state = withBriefPatch(state, { topic: "Film One", tone: "catchy" });
    for (let round = 0; round < 3; round += 1) {
      state = withBriefPatch(state, { contentType: "song" });
      expect(briefFor(state).topic).toBe("Midnight Train");
      state = withBriefPatch(state, { contentType: "film" });
      expect(briefFor(state).topic).toBe("Film One");
    }
  });

  it("keeps topic, context and tone independent per type", () => {
    const state = withBriefPatch(filmEdit, {
      topic: "Film Topic",
      context: "Film context",
      tone: "professional",
    });
    expect(state.briefs.song).toEqual({
      topic: "Midnight Train",
      context: "Indie song about leaving",
      tone: "emotional",
    });
    expect(state.briefs.film).toEqual({
      topic: "Film Topic",
      context: "Film context",
      tone: "professional",
    });
  });

  it("replacing one bucket (sample or restore) leaves the other bucket untouched", () => {
    const filled = withBriefPatch(filmEdit, { topic: "Keep This Film", context: "Do not clobber" });
    const withSongSample = withBriefForType(filled, {
      contentType: "song",
      topic: "Sunlit Static",
      context: "Summer electronic",
      tone: "catchy",
    });
    expect(briefFor(withSongSample)).toEqual({
      contentType: "song",
      topic: "Sunlit Static",
      context: "Summer electronic",
      tone: "catchy",
    });
    expect(withSongSample.briefs.film).toEqual({
      topic: "Keep This Film",
      context: "Do not clobber",
      tone: "cinematic",
    });
  });
});

describe("request guard", () => {
  it("makes a response stale when the type switches during generation", () => {
    const guard = createRequestGuard();
    const songRequest = guard.begin();
    expect(guard.isCurrent(songRequest)).toBe(true);

    // The user switches to Film while the Song request is still running.
    guard.invalidate();
    expect(guard.isCurrent(songRequest)).toBe(false);

    // A fresh Film request becomes current; the old Song id stays stale.
    const filmRequest = guard.begin();
    expect(guard.isCurrent(filmRequest)).toBe(true);
    expect(guard.isCurrent(songRequest)).toBe(false);
  });

  it("only the newest request is current", () => {
    const guard = createRequestGuard();
    const first = guard.begin();
    const second = guard.begin();
    expect(guard.isCurrent(first)).toBe(false);
    expect(guard.isCurrent(second)).toBe(true);
  });
});

describe("stale draft detection", () => {
  const generatedFor = {
    contentType: "song",
    topic: "Focus Meadow",
    context: "A calm song",
    tone: "emotional",
  } as const;

  it("is not stale when the brief is unchanged (ignoring surrounding whitespace)", () => {
    expect(isBriefStale({ ...generatedFor, topic: "  Focus Meadow  " }, generatedFor)).toBe(false);
  });

  it("is stale after the topic or context is edited", () => {
    expect(isBriefStale({ ...generatedFor, topic: "Totally New Topic" }, generatedFor)).toBe(true);
    expect(isBriefStale({ ...generatedFor, context: "Different context" }, generatedFor)).toBe(true);
  });

  it("is stale after the tone or content type differs", () => {
    expect(isBriefStale({ ...generatedFor, tone: "minimal" }, generatedFor)).toBe(true);
    expect(isBriefStale({ ...generatedFor, contentType: "film" }, generatedFor)).toBe(true);
  });
});

describe("generate payload", () => {
  it("sends only the active type's topic, context and tone", () => {
    const filmFilled = withBriefPatch(filmEdit, {
      topic: "The Quiet House",
      context: "Psychological thriller",
      tone: "minimal",
    });
    expect(buildGeneratePayload(briefFor(filmFilled))).toEqual({
      contentType: "film",
      topic: "The Quiet House",
      context: "Psychological thriller",
      tone: "minimal",
    });

    const backToSong = withBriefPatch(filmFilled, { contentType: "song" });
    expect(buildGeneratePayload(briefFor(backToSong))).toEqual({
      contentType: "song",
      topic: "Midnight Train",
      context: "Indie song about leaving",
      tone: "emotional",
    });
  });

  it("includes previous titles only for regenerations of the active brief", () => {
    const brief = briefFor(songEdit);
    expect(buildGeneratePayload(brief).previousTitles).toBeUndefined();
    expect(buildGeneratePayload(brief, []) .previousTitles).toBeUndefined();
    expect(buildGeneratePayload(brief, ["Old Title"]).previousTitles).toEqual(["Old Title"]);
  });
});
