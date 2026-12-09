# Visito video tutorials

Short screen videos (30–90 s) that show how to do **one task** in Visito, with Levan's Georgian voice.

## Process (per video)

1. **Script** — copy `_template.md` to `NN-topic.md`. Write the steps and the voice line for each step.
2. **Record the screen** — Playwright clicks through the script on the demo salon/clinic (localhost, demo data):
   ```
   npm.cmd run dev
   npm.cmd run videos -- 03
   ```
   The video lands in `videos-out/` (ignored by git). Every click shows a visible cursor and a ring.
   **Sharp mode (default):** the recorder draws the page at 1.5× (1920×1080, same layout as 1280×720) and saves every repaint as a near-lossless frame in `videos-out/.frames/<name>/`. Then:
   ```
   npm.cmd run videos:hq -- 01            # → videos-out/01-overview.hq.mp4, Georgian subtitles on the picture
   npm.cmd run videos:hq -- 01 --clean    # → 01-overview.hq.clean.mp4, no text (use the .ka.srt in CapCut/YouTube)
   ```
   **Music:** `npm.cmd run videos:music -- 140` composes an original background track (generated in code, no rights to clear: 100 BPM, Am–F–C–G, soft chords, arpeggio, light drums) as `videos-out/music.wav`; add `--music` to `videos:hq` → `01-visito.hq.music.mp4`. Or add music in CapCut from its own library.
   One encode, H.264 at 16 Mbit/s; page loads fast-forwarded, subtitles from the script's "Voice (ka)" column. `VIDEO_WEBM=1` records the old way (softer WebM, for the voice mixer below).
3. **Voice** — read the voice lines (phone or USB mic, quiet room), one file per line: `1.m4a`, `2.m4a` … in one folder. Then `npm.cmd run videos:mix -- 01 <folder>` lays them over the video, fast-forwards the page loads and writes `videos-out/01-overview.voice.webm`. (Video 01 has a draft voice from Microsoft's Georgian neural voice „Eka“.)
   - **Text only, no voice:** `npm.cmd run videos:mix -- 01 --silent` (silent video + `01-overview.ka.srt`), then `npm.cmd run videos:burn -- 01` → `videos-out/01-overview.ka.mp4` with the Georgian subtitles drawn on the picture (MP4, opens in CapCut). Add `--mp4` to `videos:mix` for an MP4 instead of WebM.
4. **Edit** — Clipchamp (built into Windows 11): put the screen video and voice together, trim pauses, add the end card.
5. **Subtitles** — `NN-topic.ka.srt` (and en/ru later), uploaded to YouTube with the video.
6. **Publish** — YouTube, "unlisted" or public; embed with `youtube-nocookie.com`. Add the link to the script file.

## Rules for scripts

- One task per video. It ends on the **result** (the saved service, the booking in the calendar), not on a menu.
- Labels exactly as on screen (`messages/ka.json`, `docs/GUIDE.ka.md`) — in the voice line write them in „quotes“.
- Polite form „თქვენ“: „დააჭირეთ“, „ჩაწერეთ“, „აირჩიეთ“.
- Short sentences, one action each. About 2–3 words per second of video.
- Demo data only: no real names, phones or emails on screen.
- Desktop 1280×720 first; a phone version only where the phone is the main use (my day, calendar).

## Where the videos will be shown

- In the app: a small „▶ როგორ“ link on the matching screen and in „პირველი ნაბიჯები“.
- `docs/GUIDE.ka.md`: a link at the start of the matching section.
- Front page: video 01 in the hero or FAQ.

## List

Started again on 2026-12-09 (earlier drafts removed).

| # | Video | Script | Status |
|---|---|---|---|
| 01 | Visito: სალონის მართვა და ონლაინ ჯავშანი (sales video, 2:16) | [01-visito.md](01-visito.md) | recorded (sharp), Georgian subtitles burned in, background music — `videos-out/01-visito.hq.music.mp4` |

Next: one short tutorial per screen (calendar, services, team, online booking, cash register, clients, SMS, dental clinic), each ending on the result.

**Demo data for filming:** the demo salon's past completed visits were marked paid on 2026-12-09 (131 payments, cash/card, some tips), so „სალარო“, reports and payroll show realistic income. `npm.cmd run db:seed` resets this.
