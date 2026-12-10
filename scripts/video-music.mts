// Composes the background music for the tutorial videos (docs/videos/README.md): an original,
// calm, upbeat track generated in code, so there are no rights to clear.
//   node scripts/video-music.mts 140        → videos-out/music.wav (about 140 seconds)
// 100 BPM, A minor / C major (Am–F–C–G): soft pad chords with reverb, a plucked arpeggio,
// sine bass and light drums. 8 quiet bars to start, then the beat; fades in and out.
// Rendered offline in headless Chromium (Web Audio), saved as 16-bit stereo WAV.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const seconds = Number(process.argv[2] ?? 140);
if (!(seconds > 5 && seconds < 600)) throw new Error("usage: node scripts/video-music.mts <seconds>");
const SR = 44100;

const browser = await chromium.launch();
const page = await browser.newPage();
const { b64, peak } = await page.evaluate(
  async ({ seconds, SR }) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
    const BEAT = 60 / 100;
    const BAR = BEAT * 4;
    const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

    // master: gentle compression, fade in/out
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, 0);
    master.gain.linearRampToValueAtTime(1, 1.5);
    master.gain.setValueAtTime(1, seconds - 3.5);
    master.gain.linearRampToValueAtTime(0, seconds - 0.2);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);

    // a soft room: convolution with decaying noise
    const ir = ctx.createBuffer(2, SR * 2.2, SR);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    reverb.connect(wet).connect(master);

    // a short echo for the pluck
    const echo = ctx.createDelay();
    echo.delayTime.value = BEAT * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    echo.connect(fb).connect(echo);
    echo.connect(master);

    const noise = ctx.createBuffer(1, SR, SR);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // Am – F – C – G: bass, pad voicing, arpeggio notes
    const chords = [
      { bass: 45, pad: [57, 60, 64, 69], arp: [69, 72, 76, 81] },
      { bass: 41, pad: [53, 57, 60, 65], arp: [65, 69, 72, 77] },
      { bass: 48, pad: [55, 60, 64, 67], arp: [67, 72, 76, 79] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 71, 74, 79] },
    ];
    const ARP = [0, 1, 2, 3, 2, 1, 2, 1];

    const pad = (m: number, t: number, len: number) => {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = hz(m);
        o.detune.value = det;
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 900;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.022, t + 0.6);
        g.gain.setValueAtTime(0.022, t + len - 0.5);
        g.gain.linearRampToValueAtTime(0, t + len + 0.3);
        o.connect(f).connect(g);
        g.connect(master);
        g.connect(reverb);
        o.start(t);
        o.stop(t + len + 0.4);
      }
    };
    const pluck = (m: number, t: number, vol: number) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = hz(m);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      o.connect(g);
      g.connect(master);
      g.connect(echo);
      g.connect(reverb);
      o.start(t);
      o.stop(t + 0.5);
    };
    const bass = (m: number, t: number, len: number) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = hz(m);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.02);
      g.gain.setValueAtTime(0.16, t + len - 0.08);
      g.gain.linearRampToValueAtTime(0, t + len);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + len + 0.05);
    };
    const kick = (t: number) => {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.4);
    };
    const hit = (t: number, freq: number, type: BiquadFilterType, vol: number, len: number) => {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      s.connect(f).connect(g);
      g.connect(master);
      g.connect(reverb);
      s.start(t, Math.random() * 0.5);
      s.stop(t + len + 0.02);
    };

    const bars = Math.ceil(seconds / BAR);
    for (let b = 0; b < bars; b++) {
      const t = b * BAR;
      const c = chords[b % 4];
      const full = b >= 8 && b < bars - 2; // drums and bass after the quiet start, out for the ending
      c.pad.forEach((m) => pad(m, t, BAR));
      ARP.forEach((k, i) => pluck(c.arp[k], t + (i * BEAT) / 2, b < 4 ? 0.05 : 0.075));
      if (!full) continue;
      bass(c.bass, t, BEAT * 1.5);
      bass(c.bass, t + BEAT * 2, BEAT * 1.5);
      kick(t);
      kick(t + BEAT * 2);
      if (b % 2 === 1) kick(t + BEAT * 3.5);
      hit(t + BEAT, 1800, "bandpass", 0.12, 0.18);
      hit(t + BEAT * 3, 1800, "bandpass", 0.12, 0.18);
      for (let i = 0; i < 8; i++) hit(t + (i * BEAT) / 2, 8000, "highpass", i % 2 ? 0.035 : 0.05, 0.05);
    }

    const out = await ctx.startRendering();
    // normalise to -1 dBFS and encode 16-bit stereo WAV here (millions of samples stay in the page)
    const L = out.getChannelData(0);
    const R = out.getChannelData(1);
    let peak = 0;
    for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const gain = peak > 0 ? 10 ** (-1 / 20) / peak : 1;
    const frames = L.length;
    const buf = new ArrayBuffer(44 + frames * 4);
    const v = new DataView(buf);
    const str = (o: number, t: string) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    str(0, "RIFF");
    v.setUint32(4, 36 + frames * 4, true);
    str(8, "WAVEfmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 2, true);
    v.setUint32(24, SR, true);
    v.setUint32(28, SR * 4, true);
    v.setUint16(32, 4, true);
    v.setUint16(34, 16, true);
    str(36, "data");
    v.setUint32(40, frames * 4, true);
    for (let i = 0; i < frames; i++) {
      v.setInt16(44 + i * 4, Math.round(Math.max(-1, Math.min(1, L[i] * gain)) * 32767), true);
      v.setInt16(46 + i * 4, Math.round(Math.max(-1, Math.min(1, R[i] * gain)) * 32767), true);
    }
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { b64: btoa(bin), peak };
  },
  { seconds, SR },
);
await browser.close();

const target = path.join(process.cwd(), "videos-out", "music.wav");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, Buffer.from(b64, "base64"));
console.log(`saved ${target} (${seconds} s, peak before normalising ${peak.toFixed(2)})`);
