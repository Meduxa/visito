// Video tutorials page (decision 044): in the menu for everyone; shows the published
// episodes, or a "coming soon" state while none is published.
import { expect, test } from "@playwright/test";
import { publishedEpisodes } from "../src/features/tutorials/episodes";

test("tutorials page is in the menu and lists the published videos", async ({ page }) => {
  await page.goto("/ka/login");
  await page.getByLabel("ელფოსტა").fill("salon.owner@demo.test");
  await page.getByLabel("პაროლი").fill("Demo-Visito-2026");
  await page.getByRole("button", { name: "შესვლა" }).click();
  await page.waitForURL("**/ka/dashboard", { waitUntil: "commit" });

  const wide = (page.viewportSize()?.width ?? 0) >= 768;
  if (wide) await page.getByRole("complementary").getByRole("link", { name: "ვიდეო გაკვეთილები" }).click();
  else {
    await page.goto("/ka/more");
    await page.getByRole("main").getByRole("link", { name: "ვიდეო გაკვეთილები" }).click();
  }
  await expect(page).toHaveURL(/\/ka\/tutorials/);
  await expect(page.getByRole("heading", { level: 1, name: "ვიდეო გაკვეთილები" })).toBeVisible();

  const published = publishedEpisodes("salon");
  if (published.length === 0) {
    await expect(page.getByText("ვიდეოები მალე დაემატება")).toBeVisible();
    // no published calendar video yet → no link on the calendar
    await page.goto("/ka/calendar");
    await expect(page.getByRole("link", { name: "ვიდეო: როგორ მუშაობს" })).toHaveCount(0);
    return;
  }
  const cards = page.getByRole("main").getByRole("listitem");
  await expect(cards).toHaveCount(published.length);
  // a card opens the player; nothing from YouTube is loaded before that
  await cards.first().getByRole("button").click();
  const player = page.getByRole("dialog").locator("iframe");
  await expect(player).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
  // focus is inside the YouTube player, so the close button (not Escape) closes it
  await page.getByRole("dialog").getByRole("button", { name: "დახურვა" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  if (published.some((e) => e.slug === "calendar")) {
    await page.goto("/ka/calendar");
    await page.getByRole("link", { name: "ვიდეო: როგორ მუშაობს" }).click();
    await expect(page.getByRole("dialog").locator("iframe")).toBeVisible();
  }
});
