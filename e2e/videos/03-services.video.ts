// Video 03 — სერვისები და ფასები (docs/videos/03-services.md).
// Records on the demo salon, then deletes the test service (shared dev DB).
import { expect, test, type Page } from "@playwright/test";
import { click, moveTo, pause, recordingContext, resetCursor, saveVideo, type } from "./director";

const NAME = "თმის ბოტოქსი";

async function removeTestService(page: Page) {
  await page.goto("/ka/services");
  const rows = page.getByRole("button", { name: new RegExp(NAME) });
  while ((await rows.count()) > 0) {
    await rows.first().click();
    const panel = page.getByRole("dialog");
    await panel.getByRole("button", { name: "წაშლა" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "წაშლა" }).click();
    await expect(panel).toBeHidden();
    await page.waitForTimeout(500);
  }
}

test("03 services", async ({ browser }) => {
  const { ctx, login } = await recordingContext(browser, "salon.owner@demo.test");
  const cleanup = await login.newPage();
  await removeTestService(cleanup); // a leftover from an aborted run

  const page = await ctx.newPage();
  resetCursor();
  try {
    await page.goto("/ka/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await pause(page, 1500);

    // 1–2: menu → services list
    await click(page, page.getByRole("navigation").getByRole("link", { name: "სერვისები" }).first(), 0);
    await page.waitForURL("**/ka/services");
    await expect(page.getByRole("heading", { name: "სერვისები", level: 1 })).toBeVisible();
    await pause(page, 4500);

    // 3: new service
    await click(page, page.getByRole("button", { name: "ახალი სერვისი" }).first(), 1200);
    const form = page.getByRole("dialog");

    // 4: names
    await type(page, form.locator('input[name="name.ka"]'), NAME, 600);
    await type(page, form.locator('input[name="name.en"]'), "Hair botox");
    await type(page, form.locator('input[name="name.ru"]'), "Ботокс для волос", 1200);

    // 5: category
    await click(page, form.locator("#categoryId"), 700);
    await click(page, page.getByRole("option", { name: "თმა", exact: true }), 1200);

    // 6: price type + price
    await click(page, form.getByRole("radio", { name: "-დან" }), 800);
    await type(page, form.locator("#price"), "120", 1500);

    // 7: duration
    await type(page, form.locator("#durationMin"), "90", 2000);

    // 8: online booking switch
    await moveTo(page, form.getByText("ონლაინ ჯავშანი", { exact: true }));
    await pause(page, 3500);

    // 9: save → in the list
    await click(page, form.getByRole("button", { name: "შენახვა", exact: true }), 0);
    await expect(page.getByText("შენახულია").first()).toBeVisible();
    await pause(page, 1800); // the saved service stays open (variants, add-ons)
    await click(page, form.getByRole("button", { name: "დახურვა" }).first(), 600);
    await expect(form).toBeHidden();
    const row = page.getByRole("button", { name: new RegExp(NAME) });
    await expect(row).toBeVisible();
    await moveTo(page, row);
    await pause(page, 7000); // voice: "არავინ ასრულებს" → assign staff (video 04)

    // 10: ready services + price import
    await moveTo(page, page.getByText("მზა სერვისები").first());
    await pause(page, 2500);
    await moveTo(page, page.getByRole("link", { name: "ფასების იმპორტი" }).first());
    await pause(page, 3500);
  } finally {
    await saveVideo(ctx, page, "03-services");
    await removeTestService(cleanup);
    await login.close();
  }
});
