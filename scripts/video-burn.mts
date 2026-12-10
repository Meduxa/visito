// Burns subtitles into a tutorial video (docs/videos/README.md): the text becomes part of
// the picture, for platforms or viewers without caption support. No voice.
//   node scripts/video-burn.mts 01
//   node scripts/video-burn.mts <your recording.mp4> <subtitles.srt>   (e.g. a Snipping Tool video)
// Reads videos-out/<NN>-*.silent.webm and <NN>-*.ka.srt (from `videos:mix -- NN --silent`)
// and writes videos-out/<NN>-*.ka.mp4 (H.264, recorded in Microsoft Edge, in real time).
// The text uses the app's own font (FiraGO), white on a dark band at the bottom.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";

const [num, srtArg] = process.argv.slice(2);
if (!num) throw new Error("usage: node scripts/video-burn.mts 01 | <video file> <srt file>");
const out = path.join(process.cwd(), "videos-out");
const own = Boolean(srtArg); // a recording made outside the recorder, with its own .srt
const video = own
  ? path.resolve(num)
  : fs.readdirSync(out).find((f) => f.startsWith(`${num}-`) && f.endsWith(".silent.webm"));
const srt = own
  ? path.resolve(srtArg)
  : fs.readdirSync(out).find((f) => f.startsWith(`${num}-`) && f.endsWith(".ka.srt"));
if (!video || !srt) throw new Error(`make it first: npm.cmd run videos:mix -- ${num} --silent`);

const sec = (t: string) => {
  const [h, m, s] = t.replace(",", ".").split(":");
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
};
const cues = fs
  .readFileSync(path.resolve(out, srt), "utf8")
  .replace(/\r/g, "")
  .split(/\n\n+/)
  .map((block) => block.split("\n"))
  .filter((l) => l.length >= 3 && l[1].includes("-->"))
  .map(([, time, ...text]) => {
    const [from, to] = time.split("-->").map((t) => sec(t.trim()));
    return { from, to, lines: text.filter(Boolean) };
  });

const files: Record<string, string> = {
  "/video.webm": path.resolve(out, video),
  "/font.woff2": path.join(process.cwd(), "src", "app", "fonts", "FiraGO-SemiBold.woff2"),
};
const server = http.createServer((req, res) => {
  if (req.url === "/")
    return void res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>burn</title>");
  const f = files[req.url ?? ""];
  if (!f) return void res.writeHead(404).end();
  // byte ranges: an MP4 keeps its index at the end, so the browser has to jump around
  const size = fs.statSync(f).size;
  const m = /bytes=(d*)-(d*)/.exec(req.headers.range ?? "");
  if (!m) {
    res.writeHead(200, {
      "content-type": "application/octet-stream",
      "accept-ranges": "bytes",
      "content-length": size,
    });
    return void fs.createReadStream(f).pipe(res);
  }
  const start = m[1] ? Number(m[1]) : size - Number(m[2]);
  const end = m[1] && m[2] ? Number(m[2]) : size - 1;
  res.writeHead(206, {
    "content-type": "application/octet-stream",
    "accept-ranges": "bytes",
    "content-range": `bytes ${start}-${end}/${size}`,
    "content-length": end - start + 1,
  });
  fs.createReadStream(f, { start, end }).pipe(res);
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const port = (server.address() as { port: number }).port;

const browser = await chromium.launch({
  channel: "msedge",
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const page = await browser.newPage();
page.on("console", (m) => console.log("  page:", m.text()));
await page.goto(`http://127.0.0.1:${port}/`);
const b64 = await page.evaluate(async (cues) => {
  const font = new FontFace("FiraGO", "url(/font.woff2)");
  document.fonts.add(await font.load());

  const v = document.createElement("video");
  v.muted = true;
  const ready = new Promise((r) => v.addEventListener("loadeddata", r, { once: true }));
  v.src = "/video.webm";
  await ready;
  const canvas = document.createElement("canvas");
  canvas.width = v.videoWidth || 1280;
  canvas.height = v.videoHeight || 720;
  const g = canvas.getContext("2d")!;
  const W = canvas.width;
  const H = canvas.height;
  const SIZE = Math.round(H * 0.042); // ~30 px at 720p
  g.font = `600 ${SIZE}px FiraGO`;
  g.textAlign = "center";
  g.textBaseline = "middle";

  const draw = () => {
    g.drawImage(v, 0, 0, W, H);
    const cue = cues.find((c) => v.currentTime >= c.from && v.currentTime < c.to);
    if (cue) {
      const lineH = SIZE * 1.35;
      const width = Math.max(...cue.lines.map((l) => g.measureText(l).width)) + SIZE * 1.4;
      const height = cue.lines.length * lineH + SIZE * 0.7;
      const top = H - height - H * 0.05;
      g.fillStyle = "rgba(15, 15, 30, 0.78)";
      g.beginPath();
      g.roundRect((W - width) / 2, top, width, height, SIZE * 0.4);
      g.fill();
      g.fillStyle = "#fff";
      cue.lines.forEach((l, i) => g.fillText(l, W / 2, top + SIZE * 0.35 + lineH * (i + 0.5)));
    }
  };

  // a silent audio track keeps editors and the recorder happy
  const ac = new AudioContext();
  const dest = ac.createMediaStreamDestination();
  const quiet = ac.createConstantSource();
  quiet.offset.value = 0;
  quiet.connect(dest);
  quiet.start();
  const stream = new MediaStream([
    ...canvas.captureStream(30).getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);
  const rec = new MediaRecorder(stream, {
    mimeType: "video/mp4;codecs=avc1.640028,mp4a.40.2",
    videoBitsPerSecond: 12_000_000,
  });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);

  draw();
  rec.start(1000);
  await v.play();
  await new Promise<void>((done) => {
    const tick = () => {
      draw();
      if (v.ended) return done();
      setTimeout(tick, 1000 / 60);
    };
    tick();
  });
  await new Promise((r) => {
    rec.onstop = r;
    rec.stop();
  });
  console.log("recorded", chunks.length, "chunks");
  const buf = new Uint8Array(await new Blob(chunks).arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}, cues);
await browser.close();
server.close();
const target = own
  ? path.join(out, path.basename(srt).replace(/.srt$/, "") + ".mp4")
  : path.join(out, video.replace(".silent.webm", ".ka.mp4"));
fs.writeFileSync(target, Buffer.from(b64, "base64"));
console.log(`saved ${target}`);
