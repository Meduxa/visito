# 041 — App brand colour: indigo instead of green

**Context.** After the new logo and front page (indigo/violet, navy), the signed-in app was still green, so the site and the app looked like two products (Levan, 2026-12-05).

**Decision.**
- The app's brand colour (`--primary`, `--accent`, `--ring`, `--sidebar-*`, `--chart-1` in `globals.css` and `design/tokens.json`) is the front page's indigo `#5B2EFF` (`oklch(0.517 0.277 280)`); dark mode uses a lighter indigo. White text on it is 6.4:1 (AA).
- Green stays where it *means* something: `--success*` ("paid", "online", good report deltas). Chart colour 4 became green so charts keep five distinct colours.
- Salon booking pages keep their own choice: the "emerald" website theme now has its own green values, so salons that never picked a colour still look as before.

**Consequence.** One brand colour across front page, app and emails-to-come; re-run `npm.cmd run landing:shots` (with `SHOTS_DAY` set to a day with demo visits) whenever the app's look changes.
