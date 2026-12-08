// Cuts a recorded tutorial video and lays voice lines over it (docs/videos/README.md).
//   node scripts/video-mix.mts 01 <voice folder with 1.mp3, 2.mp3 … (or .m4a/.wav/.webm)>
//   node scripts/video-mix.mts 01 --silent      (no voice: for adding sound in another editor)
// Reads videos-out/<NN>-*.webm and its .marks.json ({ starts, ends } per step, in seconds),
// fast-forwards the page loads between steps, starts voice line N at step N and writes
// videos-out/<NN>-*.voice.webm (or .silent.webm), plus <NN>-*.ka.srt: Georgian subtitles
// from the "Voice (ka)" column of docs/videos/<NN>-*.md, timed to the steps.
// Runs in headless Chromium in real time (no ffmpeg needed).
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";

// --mp4: H.264/AAC MP4 recorded in Microsoft Edge (for CapCut and other editors) instead of WebM
const mp4 = process.argv.includes("--mp4");
const [num, voiceDir] = process.argv.slice(2).filter((a) => a !== "--mp4");
if (!num || !voiceDir)
  throw new Error("usage: node scripts/video-mix.mts 01 <voice folder | --silent> [--mp4]");
const silent = voiceDir === "--silent";
const out = path.join(process.cwd(), "videos-out");
const base = fs
  .readdirSync(out)
  .find((f) => f.startsWith(`${num}-`) && f.endsWith(".webm") && !/\.(voice|silent)\.webm$/.test(f));
if (!base) throw new Error(`no videos-out/${num}-*.webm — record it first: npm.cmd run videos -- ${num}`);
const name = base.replace(/\.webm$/, "");
const { starts, ends } = JSON.parse(fs.readFileSync(path.join(out, `${name}.marks.json`), "utf8")) as {
  starts: number[];
  ends: number[];
};
const voices = silent
  ? []
  : starts.map((_, i) => {
      const f = fs.readdirSync(voiceDir).find((x) => x.replace(/\.[^.]+$/, "") === String(i + 1));
      if (!f) throw new Error(`voice line ${i + 1} missing in ${voiceDir}`);
      return path.join(voiceDir, f);
    });

const LEAD = 0.4; // seconds of picture before each line
const segments = starts.map((s, i) => [
  Math.max(0, s - LEAD),
  ends[i] + (i === starts.length - 1 ? 1.2 : 0.2),
]);

const files: Record<string, string> = { "/video.webm": path.join(out, base) };
voices.forEach((v, i) => (files[`/v${i}`] = v));
const server = http.createServer((req, res) => {
  const f = files[req.url ?? ""];
  if (!f) return void res.writeHead(404).end();
  res.writeHead(200, { "content-type": "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const port = (server.address() as { port: number }).port;

const browser = await chromium.launch({
  channel: mp4 ? "msedge" : undefined,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const page = await browser.newPage();
page.on("console", (m) => console.log("  page:", m.text()));
await page.goto(`http://127.0.0.1:${port}/none`).catch(() => {});
const { b64, ms, cues } = await page.evaluate(
  async ({ segments, starts, count, MIME }) => {
    const video = document.createElement("video");
    video.muted = true;
    video.preload = "auto";
    const ready = new Promise((r) => video.addEventListener("loadeddata", r, { once: true }));
    video.src = "/video.webm";
    document.body.append(video);
    await ready;
    console.log("video ready", video.duration);

    const ac = new AudioContext();
    const dest = ac.createMediaStreamDestination();
    const buffers = await Promise.all(
      Array.from({ length: count }, (_, i) =>
        fetch(`/v${i}`)
          .then((r) => r.arrayBuffer())
          .then((a) => ac.decodeAudioData(a)),
      ),
    );
    console.log("audio decoded", ac.state);
    const vtrack = (video as HTMLVideoElement & { captureStream(): MediaStream })
      .captureStream()
      .getVideoTracks()[0];
    // without voice lines the audio track gets digital silence (an idle track makes the recorder write nothing)
    if (!count) {
      const quiet = ac.createConstantSource();
      quiet.offset.value = 0;
      quiet.connect(dest);
      quiet.start();
    }
    const rec = new MediaRecorder(new MediaStream([vtrack, dest.stream.getAudioTracks()[0]]), {
      mimeType: MIME,
      videoBitsPerSecond: 4_000_000,
    });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => chunks.push(e.data);

    // Plays the recording once, front to back (seeking in a recorder WebM is unreliable):
    // steps at normal speed with their voice line, page loads in between fast-forwarded.
    const FAST = 8;
    const waitFor = (t: number) =>
      new Promise<void>((r) => {
        const poll = () => (video.currentTime >= t || video.ended ? r() : setTimeout(poll, 10));
        poll();
      });
    video.playbackRate = FAST;
    await video.play();
    let began = 0;
    const cues: [number, number][] = [];
    const now = () => (performance.now() - began) / 1000;
    for (let i = 0; i < segments.length; i++) {
      const [from, to] = segments[i];
      console.log("segment", i, from, to);
      await waitFor(from);
      video.playbackRate = 1;
      if (i === 0) {
        rec.start(1000);
        began = performance.now();
      }
      const lead = Math.max(0, starts[i] - video.currentTime);
      if (buffers[i]) {
        const src = ac.createBufferSource();
        src.buffer = buffers[i];
        src.connect(dest);
        src.start(ac.currentTime + lead);
      }
      const cueStart = now() + lead;
      await waitFor(to);
      cues.push([cueStart, now()]);
      video.playbackRate = FAST;
    }
    video.pause();
    console.log("stopping recorder");
    await new Promise((r) => {
      rec.onstop = r;
      rec.stop();
    });
    console.log("recorded", chunks.length);
    const buf = new Uint8Array(await new Blob(chunks).arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { b64: btoa(s), ms: performance.now() - began, cues };
  },
  {
    segments,
    starts,
    count: voices.length,
    MIME: mp4 ? "video/mp4;codecs=avc1.640028,mp4a.40.2" : "video/webm;codecs=vp9,opus",
  },
);
await browser.close();
server.close();
const target = path.join(out, `${name}.${silent ? "silent" : "voice"}.${mp4 ? "mp4" : "webm"}`);
const file = Buffer.from(b64, "base64");
fs.writeFileSync(target, mp4 ? file : withDuration(file, ms));
console.log(`saved ${target}`);

// MediaRecorder leaves the WebM duration out, so players can't show a timeline or seek.
// Adds Duration (ms, the default TimecodeScale) to the Segment Info element.
function withDuration(webm: Buffer, ms: number): Buffer {
  const vint = (at: number) => {
    const first = webm[at];
    let len = 1;
    while (len <= 8 && !(first & (0x80 >> (len - 1)))) len++;
    let value = first & (0xff >> len);
    for (let i = 1; i < len; i++) value = value * 256 + webm[at + i];
    return { len, value };
  };
  const info = webm.indexOf(Buffer.from([0x15, 0x49, 0xa9, 0x66]));
  if (info < 0) return webm;
  const size = vint(info + 4);
  const body = webm.subarray(info + 4 + size.len, info + 4 + size.len + size.value);
  if (body.includes(Buffer.from([0x44, 0x89]))) return webm;
  const duration = Buffer.alloc(11);
  duration.set([0x44, 0x89, 0x88]);
  duration.writeDoubleBE(ms, 3);
  const newSize = size.value + duration.length;
  if (newSize >= 2 ** (7 * size.len) - 1) return webm; // size field too small: leave as is
  const sizeField = Buffer.alloc(size.len);
  let v = newSize;
  for (let i = size.len - 1; i >= 0; i--) {
    sizeField[i] = v & 0xff;
    v = Math.floor(v / 256);
  }
  sizeField[0] |= 0x80 >> (size.len - 1);
  const end = info + 4 + size.len + size.value;
  return Buffer.concat([
    webm.subarray(0, info + 4),
    sizeField,
    webm.subarray(info + 4 + size.len, end),
    duration,
    webm.subarray(end),
  ]);
}

// Georgian subtitles: each step's voice line, split into sentences shown one after another
// (time shared by length), at most two lines of about 42 characters.
const script = path.join(process.cwd(), "docs", "videos", `${name}.md`);
if (fs.existsSync(script)) {
  const lines = fs
    .readFileSync(script, "utf8")
    .split("\n")
    .filter((l) => /^\|\s*\d+[a-z]?\s*\|/.test(l))
    .map((l) => l.split("|")[3].trim());
  if (lines.length !== cues.length) {
    console.log(`subtitles skipped: ${lines.length} voice lines in ${script}, ${cues.length} steps`);
  } else {
    const p2 = (n: number, w = 2) => String(n).padStart(w, "0");
    const ts = (t: number) => {
      const ms = Math.round(t * 1000);
      return `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)},${p2(ms % 1000, 3)}`;
    };
    const wrap = (text: string) => {
      if (text.length <= 42) return text;
      const words = text.split(" ");
      const off = (k: number) => Math.abs(words.slice(0, k).join(" ").length - text.length / 2);
      let best = 1;
      for (let k = 2; k < words.length; k++) if (off(k) < off(best)) best = k;
      return `${words.slice(0, best).join(" ")}\n${words.slice(best).join(" ")}`;
    };
    const blocks: string[] = [];
    lines.forEach((line, i) => {
      const [from, to] = cues[i];
      const parts = line
        .split(/(?<=[.:!?])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      const total = parts.reduce((n, p) => n + p.length, 0);
      let t = from;
      for (const p of parts) {
        const end = t + ((to - from) * p.length) / total;
        blocks.push(`${blocks.length + 1}\n${ts(t)} --> ${ts(end - 0.05)}\n${wrap(p)}\n`);
        t = end;
      }
    });
    const srt = path.join(out, `${name}.ka.srt`);
    fs.writeFileSync(srt, blocks.join("\n"));
    console.log(`saved ${srt}`);
  }
}
