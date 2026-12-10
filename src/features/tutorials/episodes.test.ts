import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import {
  EPISODES,
  EPISODE_SLUGS,
  embedUrl,
  findPublished,
  publishedEpisodes,
  type Episode,
} from "./episodes";

const list: Episode[] = [
  { slug: "overview", youtubeId: "abcDEF12_-3", duration: "1:07" },
  { slug: "signup", youtubeId: null, duration: null },
  { slug: "calendar", youtubeId: "not-an-id", duration: null },
  { slug: "dental", youtubeId: "zzzzzzzzzzz", duration: null, only: "dental" },
];

describe("tutorial episodes", () => {
  it("shows only published episodes with a valid id, for the right business type", () => {
    expect(publishedEpisodes("salon", list).map((e) => e.slug)).toEqual(["overview"]);
    expect(publishedEpisodes("dental", list).map((e) => e.slug)).toEqual(["overview", "dental"]);
    expect(findPublished("calendar", "salon", list)).toBeNull();
    expect(findPublished("overview", "salon", list)?.youtubeId).toBe("abcDEF12_-3");
  });

  it("plays through youtube-nocookie and refuses anything that is not a YouTube id", () => {
    expect(embedUrl("abcDEF12_-3")).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/abcDEF12_-3\?/);
    expect(() => embedUrl('x"><script>')).toThrow();
  });

  it("every episode is listed once and has a title and description", () => {
    expect(EPISODES.map((e) => e.slug)).toEqual([...EPISODE_SLUGS]);
    for (const slug of EPISODE_SLUGS) {
      expect(en.tutorials.episodes[slug].title).toBeTruthy();
      expect(en.tutorials.episodes[slug].description).toBeTruthy();
    }
  });
});
