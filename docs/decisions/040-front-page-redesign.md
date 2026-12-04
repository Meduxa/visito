# 040 — Front page from the designer's redesign

**Context.** Levan's designer made a new front page (`visito-redesign.html`, December 2026): violet buttons, coral accents, navy header and footer, illustrated cards. The app itself keeps its green look.

**Decision.**
- The front page gets its own colour set, `landing-*` tokens in `globals.css` (plus the logo's `brand-*` gradient colours). They are used only on the front page, which is always light.
- The hero picture stays real: the calendar and reports from the demo salon (`npm.cmd run landing:shots`), not the designer's drawn mock-up.
- Prices still come from `/admin/plans`; the designer's wording is used, corrected where it promised more than Visito does.
- The designer's fonts (Nunito, Noto Sans Georgian) are not loaded; the page uses the app's FiraGO, so there is nothing extra to download.
- Contact blocks (FAQ "write to us", footer contact, Premium "contact us") appear only when `COMPANY.email` / `COMPANY.phone` are filled in `src/lib/company.ts`.

**Consequence.** Changing the app's colours does not change the front page, and the other way round.
