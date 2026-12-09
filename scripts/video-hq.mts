// Builds a sharp tutorial MP4 from the frames the recorder saved (docs/videos/README.md).
//   npm.cmd run videos -- 01        (records videos-out/.frames/01-overview/ + 01-overview.marks.json)
//   npm.cmd run videos:hq -- 01     → videos-out/01-overview.hq.mp4 with Georgian subtitles on the picture
//   npm.cmd run videos:hq -- 01 --clean   → 01-overview.hq.clean.mp4 without them (subtitles as .srt only)
//   … --music [file.wav]                    background music (default videos-out/music.wav from
//                                           `npm.cmd run videos:music -- <seconds>`), faded out at the end
// Steps play at normal speed, the page loads in between are fast-forwarded (8×). Subtitles come
// from the "Voice (ka)" column of docs/videos/<NN>-*.md, one sentence at a time, and are also saved
// as <name>.ka.srt. 1920×1080, H.264 at 16 Mbit/s, encoded once in Microsoft Edge (real time).
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";

const clean = process.argv.includes("--clean");
const args = process.argv.slice(2);
const mi = args.indexOf("--music");
const musicArg = mi >= 0 && args[mi + 1] && !args[mi + 1].startsWith("--") ? args[mi + 1] : null;
const music = mi >= 0 ? path.resolve(musicArg ?? path.join("videos-out", "music.wav")) : null;
if (music && !fs.existsSync(music))
  throw new Error(`no music file ${music}: npm.cmd run videos:music -- 140`);
const num = args.find((a, i) => !a.startsWith("--") && !(musicArg && i === mi + 1));
if (!num) throw new Error("usage: node scripts/video-hq.mts 01 [--clean]");
const out = path.join(process.cwd(), "videos-out");
const marksFile = fs.readdirSync(out).find((f) => f.startsWith(`${num}-`) && f.endsWith(".marks.json"));
if (!marksFile) throw new Error(`record it first: npm.cmd run videos -- ${num}`);
const name = marksFile.replace(/\.marks\.json$/, "");
const frameDir = path.join(out, ".frames", name);
if (!fs.existsSync(path.join(frameDir, "frames.json")))
  throw new Error(`no sharp frames in ${frameDir}: record again (without VIDEO_WEBM=1)`);

const marks = JSON.parse(fs.readFileSync(path.join(out, marksFile), "utf8")) as {
  starts: number[];
  ends: number[];
  t0?: number;
};
const raw = JSON.parse(fs.readFileSync(path.join(frameDir, "frames.json"), "utf8")) as {
  f: string;
  t: number;
}[];
const t0 = marks.t0 ?? raw[0].t;
const frames = raw.map((r) => ({ f: r.f, t: (r.t - t0) / 1000 })).sort((a, b) => a.t - b.t);

// the output timeline: each step at 1× (from just before it starts), the gaps between steps at 8×
const LEAD = 0.4;
const FAST = 8;
const FPS = 30;
const { starts, ends } = marks;
const segments = starts.map((s, i) => [
  Math.max(0, s - LEAD),
  ends[i] + (i === starts.length - 1 ? 1.2 : 0.2),
]);
const pieces: { from: number; to: number; speed: number }[] = [];
segments.forEach(([from, to], i) => {
  if (i > 0 && from > segments[i - 1][1]) pieces.push({ from: segments[i - 1][1], to: from, speed: FAST });
  pieces.push({ from, to, speed: 1 });
});
const outLen = pieces.reduce((n, p) => n + (p.to - p.from) / p.speed, 0);
/** source time → output time */
const toOut = (s: number) => {
  let T = 0;
  for (const p of pieces) {
    if (s <= p.to) return T + Math.max(0, s - p.from) / p.speed;
    T += (p.to - p.from) / p.speed;
  }
  return T;
};
/** output time → source time */
const toSrc = (T: number) => {
  for (const p of pieces) {
    const len = (p.to - p.from) / p.speed;
    if (T <= len) return p.from + T * p.speed;
    T -= len;
  }
  return pieces.at(-1)!.to;
};
// for every output frame, the last screen frame drawn at or before that moment
const schedule: number[] = [];
for (let k = 0; k <= Math.ceil(outLen * FPS); k++) {
  const s = toSrc(k / FPS);
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (frames[mid].t <= s) lo = mid;
    else hi = mid - 1;
  }
  schedule.push(lo);
}

// subtitles: the script's voice lines, split into sentences, time shared by length
type Cue = { from: number; to: number; lines: string[] };
const cues: Cue[] = [];
const script = path.join(process.cwd(), "docs", "videos", `${name}.md`);
const voice = fs.existsSync(script)
  ? fs
      .readFileSync(script, "utf8")
      .split("\n")
      .filter((l) => /^\|\s*\d+[a-z]?\s*\|/.test(l))
      .map((l) => l.split("|")[3].trim())
  : [];
if (voice.length === starts.length) {
  const wrap = (text: string) => {
    if (text.length <= 42) return [text];
    const words = text.split(" ");
    const off = (k: number) => Math.abs(words.slice(0, k).join(" ").length - text.length / 2);
    let best = 1;
    for (let k = 2; k < words.length; k++) if (off(k) < off(best)) best = k;
    return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
  };
  voice.forEach((line, i) => {
    const from = toOut(starts[i]);
    const to = toOut(segments[i][1]);
    const parts = line
      .split(/(?<=[.:!?])\s+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const total = parts.reduce((n, p) => n + p.length, 0);
    let t = from;
    for (const p of parts) {
      const end = t + ((to - from) * p.length) / total;
      cues.push({ from: t, to: end - 0.05, lines: wrap(p) });
      t = end;
    }
  });
  const p2 = (n: number, w = 2) => String(n).padStart(w, "0");
  const ts = (t: number) => {
    const ms = Math.round(t * 1000);
    return `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)},${p2(ms % 1000, 3)}`;
  };
  const srt = path.join(out, `${name}.ka.srt`);
  fs.writeFileSync(
    srt,
    cues.map((c, i) => `${i + 1}\n${ts(c.from)} --> ${ts(c.to)}\n${c.lines.join("\n")}\n`).join("\n"),
  );
  console.log(`saved ${srt}`);
} else {
  console.log(`no subtitles: ${voice.length} voice lines in ${script}, ${starts.length} steps`);
}

// a small local server: frames and the font in, the finished MP4 out (in pieces, as it records)
const target = path.join(out, `${name}.hq${clean ? ".clean" : ""}${music ? ".music" : ""}.mp4`);
fs.rmSync(target, { force: true });
const font = path.join(process.cwd(), "src", "app", "fonts", "FiraGO-SemiBold.woff2");
const server = http.createServer((req, res) => {
  const url = req.url ?? "";
  if (url === "/")
    return void res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>hq</title>");
  if (url === "/out" && req.method === "POST") {
    const parts: Buffer[] = [];
    req.on("data", (d: Buffer) => parts.push(d));
    req.on("end", () => {
      fs.appendFileSync(target, Buffer.concat(parts));
      res.writeHead(204).end();
    });
    return;
  }
  const file =
    url === "/font.woff2"
      ? font
      : url === "/music" && music
        ? music
        : url.startsWith("/f/")
          ? path.join(frameDir, path.basename(url))
          : "";
  if (!file || !fs.existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { "content-type": "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const port = (server.address() as { port: number }).port;

console.log(`${frames.length} screen frames → ${schedule.length} video frames (${outLen.toFixed(1)} s)`);
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const page = await browser.newPage();
page.on("console", (m) => console.log("  page:", m.text()));
await page.goto(`http://127.0.0.1:${port}/`);
await page.evaluate(
  async ({ files, schedule, cues, FPS, withMusic, outLen }) => {
    const font = new FontFace("FiraGO", "url(/font.woff2)");
    document.fonts.add(await font.load());
    const W = 1920;
    const H = 1080;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext("2d")!;
    const SIZE = Math.round(H * 0.042);

    // decode frames a little ahead of time
    const order = schedule.filter((v, i) => i === 0 || v !== schedule[i - 1]);
    const cache = new Map<number, ImageBitmap>();
    let next = 0;
    const load = async () => {
      while (next < order.length) {
        if (cache.size > 24) {
          await new Promise((r) => setTimeout(r, 5));
          continue;
        }
        const idx = order[next++];
        const blob = await fetch(`/f/${files[idx]}`).then((r) => r.blob());
        cache.set(idx, await createImageBitmap(blob));
      }
    };
    void load();
    while (!cache.has(schedule[0])) await new Promise((r) => setTimeout(r, 10));

    const track = canvas.captureStream(0).getVideoTracks()[0] as MediaStreamTrack & { requestFrame(): void };
    const ac = new AudioContext();
    await ac.resume();
    const dest = ac.createMediaStreamDestination();
    const quiet = ac.createConstantSource();
    quiet.offset.value = 0;
    quiet.connect(dest);
    quiet.start();
    // background music, started with the recording and faded out over the last 2.5 s
    let song: AudioBufferSourceNode | null = null;
    if (withMusic) {
      const data = await fetch("/music").then((r) => r.arrayBuffer());
      song = ac.createBufferSource();
      song.buffer = await ac.decodeAudioData(data);
      song.loop = song.buffer.duration < outLen;
      const vol = ac.createGain();
      vol.gain.value = 0.6;
      song.connect(vol).connect(dest);
      song.onended = () => vol.disconnect();
      (song as AudioBufferSourceNode & { vol?: GainNode }).vol = vol;
    }
    const rec = new MediaRecorder(new MediaStream([track, ...dest.stream.getAudioTracks()]), {
      mimeType: "video/mp4;codecs=avc1.640028,mp4a.40.2",
      videoBitsPerSecond: 16_000_000,
    });
    let uploads = Promise.resolve();
    rec.ondataavailable = (e) => {
      uploads = uploads.then(() => fetch("/out", { method: "POST", body: e.data }).then(() => {}));
    };

    let shown = -1;
    let late = 0;
    const draw = (k: number) => {
      const want = schedule[k];
      const img = cache.get(want);
      if (img) {
        // frames before this one are no longer needed
        for (const [i, b] of cache) {
          if (i >= want) continue;
          b.close();
          cache.delete(i);
        }
        g.drawImage(img, 0, 0, W, H);
        shown = want;
      } else if (want !== shown) late++;
      const T = k / FPS;
      const cue = cues.find((c) => T >= c.from && T < c.to);
      if (cue) {
        g.font = `600 ${SIZE}px FiraGO`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        const lineH = SIZE * 1.35;
        const width = Math.max(...cue.lines.map((l) => g.measureText(l).width)) + SIZE * 1.4;
        const height = cue.lines.length * lineH + SIZE * 0.7;
        const top = H - height - H * 0.05;
        g.fillStyle = "rgba(15, 15, 30, 0.8)";
        g.beginPath();
        g.roundRect((W - width) / 2, top, width, height, SIZE * 0.4);
        g.fill();
        g.fillStyle = "#fff";
        cue.lines.forEach((l, i) => g.fillText(l, W / 2, top + SIZE * 0.35 + lineH * (i + 0.5)));
      }
      track.requestFrame();
    };

    draw(0);
    rec.start(2000);
    const began = performance.now();
    if (song) {
      const vol = (song as AudioBufferSourceNode & { vol: GainNode }).vol;
      const t = ac.currentTime;
      vol.gain.setValueAtTime(0.6, t + Math.max(0, outLen - 2.5));
      vol.gain.linearRampToValueAtTime(0, t + outLen);
      song.start();
    }
    for (let k = 1; k < schedule.length; k++) {
      const due = began + (k * 1000) / FPS;
      const wait = due - performance.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      draw(k);
    }
    await new Promise((r) => setTimeout(r, 300));
    await new Promise((r) => {
      rec.onstop = r;
      rec.stop();
    });
    await uploads;
    console.log(`done; frames not decoded in time: ${late}`);
  },
  { files: frames.map((f) => f.f), schedule, cues: clean ? [] : cues, FPS, withMusic: !!music, outLen },
);
await browser.close();
server.close();
console.log(`saved ${target}`);
