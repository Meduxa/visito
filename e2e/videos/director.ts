// Helpers for tutorial recordings: a visible cursor that glides to each target,
// a ring on every click, human-speed typing and pauses for the voice-over.
import path from "node:path";
import type { Browser, BrowserContext, Locator, Page } from "@playwright/test";

const SIZE = { width: 1280, height: 720 };
const BASE = "http://localhost:3000";
export const OUT_DIR = path.join(process.cwd(), "videos-out");

// Runs in the page before any app script: draws the cursor, hides dev-only overlays.
const CURSOR_SCRIPT = `
(() => {
  const install = () => {
    if (document.getElementById("__vid-cursor")) return;
    const style = document.createElement("style");
    style.textContent = \`
      nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
      #__vid-cursor { position: fixed; z-index: 2147483647; pointer-events: none; width: 22px; height: 22px;
        margin: -3px 0 0 -3px; transition: transform .08s; }
      #__vid-cursor.down { transform: scale(.85); }
      .__vid-ring { position: fixed; z-index: 2147483646; pointer-events: none; width: 44px; height: 44px;
        margin: -22px 0 0 -22px; border-radius: 9999px; border: 3px solid rgba(79,70,229,.85);
        animation: __vid-ring .5s ease-out forwards; }
      @keyframes __vid-ring { from { transform: scale(.3); opacity: 1 } to { transform: scale(1.4); opacity: 0 } }
    \`;
    document.head.appendChild(style);
    const c = document.createElement("div");
    c.id = "__vid-cursor";
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.left = "640px"; c.style.top = "360px";
    document.body.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", (e) => {
      c.classList.add("down");
      const r = document.createElement("div");
      r.className = "__vid-ring"; r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
      document.body.appendChild(r); setTimeout(() => r.remove(), 600);
    }, true);
    addEventListener("mouseup", () => c.classList.remove("down"), true);
  };
  if (document.body) install(); else addEventListener("DOMContentLoaded", install);
})();
`;

/** Signs a demo account in, off camera. `login` stays open for clean-up steps. */
export async function signIn(browser: Browser, email: string) {
  const login = await browser.newContext({ baseURL: BASE, viewport: SIZE, locale: "ka-GE" });
  const p = await login.newPage();
  await p.goto("/ka/login");
  await p.getByLabel("ელფოსტა").fill(email);
  await p.getByLabel("პაროლი").fill("Demo-Visito-2026");
  await p.getByRole("button", { name: "შესვლა" }).click();
  await p.waitForURL("**/ka/dashboard", { waitUntil: "commit" });
  return { login, state: await login.storageState() };
}

/** Switches a recording context to another demo account's session (e.g. a staff member). */
export async function switchAccount(browser: Browser, ctx: BrowserContext, email: string) {
  const { login, state } = await signIn(browser, email);
  await ctx.clearCookies();
  await ctx.addCookies(state.cookies);
  await login.close();
}

/** Signs in without recording, then opens a recording context with the same session. */
export async function recordingContext(browser: Browser, email: string) {
  const { login, state } = await signIn(browser, email);

  const ctx = await browser.newContext({
    baseURL: BASE,
    viewport: SIZE,
    locale: "ka-GE",
    timezoneId: "Asia/Tbilisi",
    storageState: state,
    recordVideo: { dir: path.join(OUT_DIR, ".raw"), size: SIZE },
  });
  await ctx.addInitScript(CURSOR_SCRIPT);
  return { ctx, login };
}

let last = { x: 640, y: 360 };

export const pause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** Glides the cursor to the middle of the element. */
export async function moveTo(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error("target not visible");
  const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const dist = Math.hypot(to.x - last.x, to.y - last.y);
  await page.mouse.move(to.x, to.y, { steps: Math.max(12, Math.round(dist / 18)) });
  last = to;
}

export async function click(page: Page, target: Locator, after = 600) {
  await moveTo(page, target);
  await pause(page, 250);
  await page.mouse.down();
  await page.mouse.up();
  await pause(page, after);
}

export async function type(page: Page, target: Locator, text: string, after = 400) {
  await click(page, target, 200);
  await target.fill("");
  await target.pressSequentially(text, { delay: 90 });
  await pause(page, after);
}

/** Saves the context's video as videos-out/<name>.webm. Closes the context. */
export async function saveVideo(ctx: BrowserContext, page: Page, name: string) {
  const video = page.video();
  await ctx.close();
  if (video) await video.saveAs(path.join(OUT_DIR, `${name}.webm`));
  if (video) await video.delete();
}

export function resetCursor() {
  last = { x: 640, y: 360 };
}
