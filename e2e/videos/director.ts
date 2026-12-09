// Helpers for tutorial recordings: a visible cursor that glides to each target,
// a ring on every click, human-speed typing and pauses for the voice-over.
import fs from "node:fs";
import path from "node:path";
import {
  chromium,
  type Browser,
  type BrowserContext,
  type CDPSession,
  type Locator,
  type Page,
} from "@playwright/test";

const SIZE = { width: 1280, height: 720 };
const BASE = "http://localhost:3000";
export const OUT_DIR = path.join(process.cwd(), "videos-out");
// Sharp mode (default): the page is drawn at 1.5× pixels (same layout as 1280×720, rendered
// 1920×1080 — by a browser started at that scale; emulating it per page gives 1280×720 frames) and every repaint is saved as a near-lossless JPEG with its time, straight from
// the browser (CDP screencast). scripts/video-hq.mts turns the frames into one MP4.
// VIDEO_WEBM=1 falls back to Playwright's own (softer) WebM recorder.
const SHARP = process.env.VIDEO_WEBM !== "1";
const SCALE = 1.5;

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

  const host = SHARP
    ? await chromium.launch({
        args: [`--force-device-scale-factor=${SCALE}`, `--window-size=${SIZE.width},${SIZE.height}`],
      })
    : browser;
  const ctx = await host.newContext({
    baseURL: BASE,
    locale: "ka-GE",
    timezoneId: "Asia/Tbilisi",
    storageState: state,
    ...(SHARP
      ? { viewport: null }
      : { viewport: SIZE, recordVideo: { dir: path.join(OUT_DIR, ".raw"), size: SIZE } }),
  });
  await ctx.addInitScript(CURSOR_SCRIPT);
  if (SHARP) ctx.on("page", (p) => void startFrames(ctx, p));
  return { ctx, login };
}

type Capture = { cdp: CDPSession; dir: string; frames: { f: string; t: number }[] };
const captures = new WeakMap<Page, Capture>();

async function startFrames(ctx: BrowserContext, page: Page) {
  const dir = path.join(OUT_DIR, ".frames", `tmp-${process.pid}-${Date.now()}`);
  fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const cap: Capture = { cdp, dir, frames: [] };
  captures.set(page, cap);
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const f = `${String(cap.frames.length).padStart(5, "0")}.jpg`;
    fs.writeFileSync(path.join(dir, f), Buffer.from(data, "base64"));
    // metadata.timestamp: seconds since epoch when the frame was drawn
    cap.frames.push({ f, t: metadata.timestamp ? metadata.timestamp * 1000 : Date.now() });
    void cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: 95,
    maxWidth: SIZE.width * SCALE,
    maxHeight: SIZE.height * SCALE,
  });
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

/** Saves the recording: sharp frames in videos-out/.frames/<name>/ (then `npm.cmd run videos:hq -- NN`),
 * or the WebM as videos-out/<name>.webm. Closes the context. */
export async function saveVideo(ctx: BrowserContext, page: Page, name: string) {
  const cap = captures.get(page);
  if (cap) {
    await cap.cdp.send("Page.stopScreencast").catch(() => {});
    await ctx.close();
    await ctx.browser()?.close();
    const target = path.join(OUT_DIR, ".frames", name);
    fs.rmSync(target, { recursive: true, force: true });
    fs.renameSync(cap.dir, target);
    fs.writeFileSync(path.join(target, "frames.json"), JSON.stringify(cap.frames));
    return;
  }
  const video = page.video();
  await ctx.close();
  if (video) await video.saveAs(path.join(OUT_DIR, `${name}.webm`));
  if (video) await video.delete();
}

export function resetCursor() {
  last = { x: 640, y: 360 };
}
