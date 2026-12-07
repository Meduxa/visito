# 042: Front page, designer brief v2 (header, segments, prices, FAQ)

**Context.** The designer's brief (2026-12-06) changed the header, the "who it's for" block, the price cards and the FAQ. It asked for Tabler icons, white text on the coral and green tabs, a feature flag for a 4th plan, and hover styles in `@media (hover: hover)` plus `:focus-within`.

**Decisions.**

- **Icons.** lucide icons (already in the project) instead of Tabler, so no new library is added. The tooth is our own `ToothIcon`.
- **Calmer than the brief (Levan, 2026-12-07).**
  - The three business tabs are one colour: indigo when chosen, white otherwise. The brief had coral, violet and green.
  - Each tab shows four true key facts instead of drawn calendars.
  - The "three steps" are identical white cards.
- **4th plan.** No feature flag. Price cards come from /admin/plans, so the 4th card appears when the plan is added there, and the grid becomes 4 columns. Until then it stays 3.
- **Price card hover.** Tailwind's `hover:` already applies only on devices that can hover. Keyboard focus uses `has-focus-visible` instead of `:focus-within`, so a tap on a phone does not leave a card dark.
- **Animations.** The front-page `@keyframes` live inside `@theme`, with `animate-landing-*` classes. Tailwind left out loose keyframes in this build, which silently turned the animations off.
- **Messenger link.** `COMPANY.messenger` in `src/lib/company.ts`. If it is emptied, the FAQ button falls back to email and says "answer by email".

**Consequence.** One place to change contacts. The 4th plan needs only data. The animations respect reduced motion.
