// The tutorial videos shown in the app (/tutorials, decision 044). The videos live on
// YouTube as "unlisted" and play through youtube-nocookie.com only after a click.
// To publish an episode: upload it to YouTube (Visibility: Unlisted), copy the id from
// the link (https://youtu.be/<id>) into `youtubeId` and the length into `duration`.
// Titles and descriptions are in messages/*.json → tutorials.episodes.<slug>.

export const EPISODE_SLUGS = [
  "overview",
  "signup",
  "services",
  "team",
  "onlineBooking",
  "calendar",
  "cash",
  "clients",
  "sms",
  "dental",
] as const;

export type EpisodeSlug = (typeof EPISODE_SLUGS)[number];

export type Episode = {
  slug: EpisodeSlug;
  /** the 11-character YouTube video id; null = not published yet (not shown) */
  youtubeId: string | null;
  /** length as shown on the card, e.g. "1:07" */
  duration: string | null;
  /** only for this kind of business (e.g. the dental video) */
  only?: "salon" | "dental";
};

export const EPISODES: Episode[] = [
  { slug: "overview", youtubeId: null, duration: "1:07" },
  { slug: "signup", youtubeId: null, duration: null },
  { slug: "services", youtubeId: null, duration: null },
  { slug: "team", youtubeId: null, duration: null },
  { slug: "onlineBooking", youtubeId: null, duration: null },
  { slug: "calendar", youtubeId: null, duration: "0:57" },
  { slug: "cash", youtubeId: null, duration: null },
  { slug: "clients", youtubeId: null, duration: null },
  { slug: "sms", youtubeId: null, duration: null },
  { slug: "dental", youtubeId: null, duration: null, only: "dental" },
];

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** episodes that can be watched, in list order, for this kind of business */
export function publishedEpisodes(type: "salon" | "dental", list: Episode[] = EPISODES) {
  return list.filter(
    (e): e is Episode & { youtubeId: string } =>
      !!e.youtubeId && YOUTUBE_ID.test(e.youtubeId) && (!e.only || e.only === type),
  );
}

export function findPublished(slug: string, type: "salon" | "dental", list: Episode[] = EPISODES) {
  return publishedEpisodes(type, list).find((e) => e.slug === slug) ?? null;
}

/** the privacy-friendly player address: no YouTube cookies until the viewer plays */
export function embedUrl(youtubeId: string) {
  if (!YOUTUBE_ID.test(youtubeId)) throw new Error("bad YouTube id");
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&cc_load_policy=1&hl=ka`;
}
