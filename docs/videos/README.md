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

| # | Video | Script | Status |
|---|---|---|---|
| 01 | Visito ერთ წუთში | [01-overview.md](01-overview.md) | recorded, draft voice (Eka) |
| 02 | რეგისტრაცია და ბიზნესის შექმნა | [02-signup.md](02-signup.md) | script |
| 03 | სერვისები და ფასები | [03-services.md](03-services.md) | test recording |
| 04 | გუნდი და სამუშაო საათები | | |
| 05 | ონლაინ ჯავშნის გაშვება და ბმულის გაზიარება | | |
| 06 | კალენდარი: ყოველდღიური მუშაობა | | |
| 07 | ვიზიტის გადახდა (სალარო) | | |
| 08 | კლიენტები | | |
| 09 | SMS | | |
| 10 | სტომატოლოგიური კლინიკა | | |
