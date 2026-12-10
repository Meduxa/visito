// Video 01 — Visito: სალონის მართვა და ონლაინ ჯავშანი (docs/videos/01-visito.md), the sales video.
// Read-only: opens screens and panels, fills the booking form but never sends it.
// Each step stays on screen as long as its subtitle needs (from the text length in the script);
// step times go to videos-out/01-visito.marks.json for `npm.cmd run videos:hq -- 01`.
import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { click, moveTo, OUT_DIR, pause, recordingContext, resetCursor, saveVideo, type } from "./director";

const NAME = "01-visito";
// reading time per step: about 13 characters a second, at least 4.5 s
const lines = fs
  .readFileSync(path.join(process.cwd(), "docs", "videos", `${NAME}.md`), "utf8")
  .split("\n")
  .filter((l) => /^\|\s*\d+\s*\|/.test(l))
  .map((l) => l.split("|")[3].trim());
const seconds = lines.map((l) => Math.max(4.5, l.length / 13 + 0.8));

// The booking page shows "open now" from the visitor's clock: film it as 13:00 Tbilisi time
// on the same day (only on /book/ pages; the server and the data keep the real time).
const MIDDAY = `(() => {
  if (!location.pathname.includes("/book/")) return;
  const Real = Date;
  const now = Real.now();
  const tb = new Real(now + 4 * 3600e3);
  const off = Real.UTC(tb.getUTCFullYear(), tb.getUTCMonth(), tb.getUTCDate(), 9, 0, 0) - now;
  class Midday extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); }
    static now() { return Real.now() + off; }
  }
  window.Date = Midday;
})();`;

test("01 visito", async ({ browser }) => {
  test.setTimeout(10 * 60_000);
  expect(lines.length).toBe(18);
  const { ctx, login } = await recordingContext(browser, "salon.owner@demo.test");
  await ctx.addInitScript(MIDDAY);
  const page = await ctx.newPage();
  const t0 = Date.now();
  const starts: number[] = [];
  const ends: number[] = [];
  resetCursor();

  /** one subtitle step: runs the actions at normal speed, then holds until the text was readable */
  async function step(i: number, actions: () => Promise<void>) {
    starts[i] = (Date.now() - t0) / 1000;
    const until = Date.now() + seconds[i] * 1000;
    await actions();
    await pause(page, Math.max(300, until - Date.now()));
    ends[i] = (Date.now() - t0) / 1000;
  }
  /** glides over the spots, sharing the given time */
  async function glide(spots: Locator[], ms: number) {
    for (const s of spots) {
      const start = Date.now();
      if (await s.isVisible().catch(() => false)) await moveTo(page, s);
      await pause(page, Math.max(0, ms / spots.length - (Date.now() - start)));
    }
  }
  async function open(p: Page, url: string, ready: Locator) {
    await p.goto(url);
    await expect(ready).toBeVisible({ timeout: 60_000 });
    await p.waitForLoadState("networkidle").catch(() => {});
    await pause(p, 500);
  }
  const main = page.getByRole("main");
  const s = (i: number) => seconds[i] * 1000;

  try {
    // 1–3: calendar
    await open(page, "/ka/calendar", page.getByRole("heading", { level: 1 }));
    const bookings = main.getByRole("button").filter({ hasText: /\d\d:\d\d/ });
    await step(0, () => glide([bookings.nth(0), bookings.nth(3), bookings.nth(6)], s(0) - 800));
    await step(1, async () => {
      await click(page, bookings.nth(2), 900);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await glide([page.getByRole("dialog").getByText(/\+995/).first()], 1500);
    });
    await page.keyboard.press("Escape");
    await pause(page, 500);
    await step(2, async () => {
      await click(page, page.getByRole("button", { name: "ახალი ჯავშანი" }), 900);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      const panel = page.getByRole("dialog");
      await glide([panel.getByText("სერვისები").first(), panel.getByText("თარიღი").first()], 3000);
    });
    await page.keyboard.press("Escape");

    // 4: staff
    await open(page, "/ka/staff", page.getByRole("heading", { level: 1, name: "პერსონალი" }));
    await step(3, () =>
      glide(
        [
          main.getByText("ანა გელაშვილი").last(),
          main.getByText("სოფო ნოზაძე").last(),
          main.getByText("დასვენების მოთხოვნები"),
        ],
        s(3) - 800,
      ),
    );

    // 5: services
    await open(page, "/ka/services", page.getByRole("heading", { level: 1, name: "სერვისები" }));
    await step(4, () =>
      glide(
        [
          main.getByText("ქალის თმის შეჭრა").first(),
          main.getByText("მანიკური გელ-ლაქით").first(),
          main.getByText("ფრჩხილები").first(),
        ],
        s(4) - 800,
      ),
    );

    // 6: clients and a client card
    await open(page, "/ka/clients", page.getByRole("heading", { level: 1, name: "კლიენტები" }));
    await step(5, async () => {
      await glide([main.getByText("VIP").first()], 1200);
      await click(page, main.getByText("ნინო ბერიძე").first(), 900);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await glide([page.getByRole("dialog").getByText(/ვიზიტ/).first()], 1500);
    });
    await page.keyboard.press("Escape");

    // 7: SMS reminders
    await open(page, "/ka/settings/sms", page.getByRole("heading", { level: 1, name: "SMS" }));
    await step(6, () =>
      glide([main.getByText("როდის გაიგზავნოს"), main.getByRole("switch").nth(1)], s(6) - 800),
    );

    // 8: cash register on a busy day
    await open(page, "/ka/cash?date=2026-12-04", page.getByRole("heading", { level: 1, name: "სალარო" }));
    await step(7, () =>
      glide(
        [
          main.getByText("მიღებულია").first(),
          main.getByText("გადახდის მეთოდით"),
          main.getByText(/სპეციალისტით/).first(),
        ],
        s(7) - 800,
      ),
    );

    // 9: reports for the year
    await open(
      page,
      "/ka/reports?from=2026-01-01&to=2026-12-31",
      page.getByRole("heading", { level: 1, name: "ანგარიშები" }),
    );
    await step(8, async () => {
      await glide([main.getByText("მიღებული თანხა").first(), main.getByText("დატვირთვა").first()], 2500);
      await page.mouse.wheel(0, 420);
      await pause(page, 600);
      await glide([page.getByTestId("chart-over-time")], 1500);
    });

    // 10: payroll
    await open(page, "/ka/payroll", page.getByRole("heading", { level: 1, name: "ხელფასები" }));
    await step(9, () =>
      glide([main.getByText("ანა გელაშვილი").first(), main.getByText("გადასახდელი").first()], s(9) - 800),
    );

    // 11–16: the booking page, as a visitor (signed-in session dropped)
    await ctx.clearCookies();
    await open(page, "/ka/book/orchidea", page.getByRole("heading", { level: 1, name: "სალონი ორქიდეა" }));
    await step(10, () =>
      glide(
        [page.getByRole("heading", { level: 1 }), page.getByText("ვიზიტის დაჯავშნა").first()],
        s(10) - 800,
      ),
    );
    await step(11, async () => {
      const team = page.getByRole("heading", { name: "გუნდი" });
      await team.evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "start" }));
      await pause(page, 900);
      await glide(
        [
          page.getByText("ანა გელაშვილი").first(),
          page.getByText("სოფო ნოზაძე").first(),
          page.getByText("ლევან ქავთარაძე").first(),
        ],
        s(11) - 1800,
      );
    });
    await step(12, async () => {
      await page
        .getByText("ნაბიჯი 1 / 5")
        .evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "start" }));
      await pause(page, 800);
      await click(page, page.getByText("ქალის თმის შეჭრა").first(), 500);
      await moveTo(page, page.getByText("55 ₾").first());
      await pause(page, 500);
      await click(page, page.getByRole("button", { name: "გაგრძელება" }), 900);
      await click(page, page.getByRole("radio", { name: /ანა გელაშვილი/ }), 700);
    });
    await step(13, async () => {
      await click(page, page.getByRole("radiogroup", { name: "აირჩიეთ დღე" }).getByRole("radio").nth(1), 900);
      // the free times stay on screen for the whole line; one is picked at the start of the next
      const times = page.getByRole("radiogroup").nth(1).getByRole("radio");
      await glide([times.nth(0), times.nth(4), times.nth(8)], s(13) - 2500);
    });
    await step(14, async () => {
      await click(page, page.getByRole("radiogroup").nth(1).getByRole("radio").nth(2), 900);
      await type(page, page.getByLabel("სახელი"), "მარიამ", 200);
      await type(page, page.getByLabel("მობილური"), "599 12 34 56", 300);
      await moveTo(page, page.getByRole("button", { name: "SMS კოდის გაგზავნა" }));
    });
    await step(15, async () => {
      await page
        .getByRole("heading", { name: "შეფასებები" })
        .evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "start" }));
      await pause(page, 900);
      await glide([page.getByText("საუკეთესო მანიკური ქალაქში!"), page.getByText(/ზუსტად დროზე/)], 2000);
    });

    // 17–18: front page
    await open(page, "/ka", page.getByRole("link", { name: /დაიწყეთ უფასოდ/ }).first());
    await step(16, () =>
      glide([page.getByRole("heading", { level: 1 }), page.getByText("ბარათის გარეშე").first()], s(16) - 800),
    );
    await step(17, () => glide([page.getByRole("link", { name: /დაიწყეთ უფასოდ · 14 დღე/ }).first()], 1200));
    await pause(page, 800);
  } finally {
    await saveVideo(ctx, page, NAME);
    await login.close();
    fs.writeFileSync(path.join(OUT_DIR, `${NAME}.marks.json`), JSON.stringify({ starts, ends, t0 }));
  }
});
