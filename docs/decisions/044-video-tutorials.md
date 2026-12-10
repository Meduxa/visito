# 044 — Video tutorials in the app

**Context.** Levan records short tutorial videos (Snipping Tool, Georgian subtitles) and wants them inside the app, in one place.

**Decision.**
- A page `/tutorials` („ვიდეო გაკვეთილები“) in the menu for every role. The episode list is a file in the code (`src/features/tutorials/episodes.ts`), not a database table: videos change rarely and are the same for every business. Titles/descriptions are in `messages/*`.
- Videos are hosted on YouTube as **unlisted** (free, adapts quality to mobile data, replaceable without a deploy of the video itself).
- Privacy: our own cards (no YouTube thumbnails), and the `youtube-nocookie.com` player only after the viewer clicks — no request to Google before that. CSP `frame-src` allows only that host.
- A screen with a published episode shows „ვიდეო: როგორ მუშაობს“ (`TutorialLink`), linking to `/tutorials?v=<slug>`.

**Consequence.** Publishing a video = one line (id + length) and a deploy. Videos are Georgian; en/ru pages say so. If YouTube is ever unwanted, only `embedUrl` and the CSP change.
