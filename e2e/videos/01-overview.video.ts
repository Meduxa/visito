// Video 01 — Visito ერთ წუთში (docs/videos/01-overview.md). Read-only: changes no data.
// Each step waits as long as its voice line (VOICE_DIR/N.mp3 durations in seconds,
// passed as VOICE_SECONDS="7.6,9.0,…"), and the step start times are written to
// videos-out/01-overview.marks.json so the voice can be laid over the video.
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { moveTo, OUT_DIR, pause, recordingContext, resetCursor, saveVideo, switchAccount } from "./director";

const seconds = (process.env.VOICE_SECONDS ?? "7,8,7,6,5,5,4,6").split(",").map(Number);

test("01 overview", async ({ browser }) => {
  const { ctx, login } = await recordingContext(browser, "salon.owner@demo.test");
  const page = await ctx.newPage();
  const t0 = Date.now();
  const marks: number[] = [];
  const ends: number[] = [];
  resetCursor();

  // shows one step: marks the voice start, glides over the given spots, holds until the line ends
  async function step(i: number, spots: Locator[]) {
    marks[i] = (Date.now() - t0) / 1000;
    const total = seconds[i] * 1000 + 700;
    const each = total / Math.max(spots.length, 1);
    for (const s of spots) {
      const start = Date.now();
      if (await s.isVisible().catch(() => false)) await moveTo(page, s);
      await pause(page, Math.max(0, each - (Date.now() - start)));
    }
    if (spots.length === 0) await pause(page, total);
    ends[i] = (Date.now() - t0) / 1000;
  }
  async function open(p: Page, url: string, ready: Locator) {
    await p.goto(url);
    await expect(ready).toBeVisible();
    await p.waitForLoadState("networkidle").catch(() => {});
    await pause(p, 400);
  }

  try {
    // 1–2: calendar
    await open(page, "/ka/calendar", page.getByRole("heading", { level: 1 }));
    await step(0, [page.getByRole("main").locator("[data-booking-id], [data-testid^=booking]").first()]);
    const bookings = page.getByRole("main").getByRole("button").filter({ hasText: /:\d\d/ });
    await step(1, [bookings.nth(0), bookings.nth(2), bookings.nth(4)]);

    // 3: public booking page
    await open(page, "/ka/book/orchidea", page.getByRole("heading", { level: 1, name: "სალონი ორქიდეა" }));
    await step(2, [
      page.getByText("ქალის თმის შეჭრა").first(),
      page.getByRole("button", { name: /ფრჩხილები/ }).first(),
    ]);

    // 4: SMS settings
    await open(page, "/ka/settings/sms", page.getByRole("heading", { level: 1 }));
    await step(3, [page.getByRole("main").getByRole("textbox").first()]);

    // 5: client card
    await open(page, "/ka/clients", page.getByRole("heading", { level: 1 }));
    const client = page.getByRole("main").getByText("ნინო ბერიძე").first();
    await moveTo(page, client);
    await client.click();
    await pause(page, 900);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await step(4, [
      page
        .getByRole("dialog")
        .getByText(/ისტორია|ვიზიტები/)
        .first(),
    ]);
    await page.keyboard.press("Escape");

    // 6: cash register and reports
    await open(page, "/ka/cash", page.getByRole("heading", { level: 1 }));
    await step(5, [page.getByRole("main").locator("dd, [data-stat]").first()]);

    // 7: my day, as a specialist (the owner has no staff profile)
    await switchAccount(browser, ctx, "salon.staff@demo.test");
    await open(page, "/ka/my-day", page.getByRole("heading", { name: "ჩემი დღე" }).first());
    await step(6, [page.getByRole("main").getByRole("listitem").first()]);

    // 8: front page (signed-in visitors are sent to the app, so drop this context's session cookies)
    await ctx.clearCookies();
    await open(page, "/ka", page.getByRole("link", { name: /დაიწყეთ უფასოდ/ }).first());
    await step(7, [page.getByRole("link", { name: /დაიწყეთ უფასოდ/ }).first()]);
    await pause(page, 1000);
  } finally {
    await saveVideo(ctx, page, "01-overview");
    await login.close();
    fs.writeFileSync(path.join(OUT_DIR, "01-overview.marks.json"), JSON.stringify({ starts: marks, ends }));
  }
});
