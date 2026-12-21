// Recolours the welcome video's dark room to the app's turquoise (decision 0028) and sharpens it, keeping any sound.
// Usage: node scripts/tint-welcome-video.mjs <ffmpeg.exe> <input.mp4> <output.mp4>
// 1. Frames are upscaled to 1080 x 1920 (lanczos), so phones show a crisp picture instead of a stretched 720p one.
// 2. Each frame gets a light unsharp mask, so the drawn lines read clean.
// 3. Each frame is flooded from its edges through darkish pixels (the room and the light on the floor, never the lit
//    fridge or the panda inside it). Flooded pixels become plain turquoise, with no leftover shade or glow; only a thin
//    band next to the fridge keeps its original colour (the drawn outline), fading into turquoise so edges stay smooth.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const [ffmpeg, input, output] = process.argv.slice(2);
if (!ffmpeg || !input || !output) throw new Error('Usage: <ffmpeg> <input.mp4> <output.mp4>');

const WIDTH = 1080;
const HEIGHT = 1920;
const REACH = Number(process.env.REACH ?? 95); // brightest pixel the flood passes through: the closed fridge is ~118 at 720p
const OUTLINE_KEEP = 2; // px next to the fridge that keep their original colour (the outline)
const OUTLINE_FADE = 2.5; // px over which the outline fades into turquoise
const SPECK_AREA = 1500; // px: unreached islands smaller than this become room
const HAIRLINE = 9; // px: unreached islands thinner than this become room
const SHARPEN = 0.55; // unsharp mask strength
const TURQUOISE = [0x4f, 0xd8, 0xd2]; // colors.background in packages/ui

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-video-'));
try {
  execFileSync(ffmpeg, [
    '-v', 'error', '-i', input,
    '-vf', `scale=${WIDTH}:${HEIGHT}:flags=lanczos+accurate_rnd+full_chroma_int`,
    path.join(dir, 'f%04d.png'),
  ]);
  const frames = fs.readdirSync(dir).filter((f) => f.endsWith('.png'));
  for (const f of frames) tint(path.join(dir, f));
  execFileSync(ffmpeg, [
    '-v', 'error', '-y',
    '-framerate', '24', '-i', path.join(dir, 'f%04d.png'),
    '-i', input,
    '-map', '0:v', '-map', '1:a?',
    // Convert and label the colours as BT.709 (what phones and browsers assume for HD video); unlabelled, the
    // turquoise played back a shade darker than the screen around it.
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:v', 'libx264', '-crf', '16', '-preset', 'veryslow', '-tune', 'animation', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-c:a', 'copy',
    output,
  ]);
  console.log(`${frames.length} frames -> ${output}`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

function tint(file) {
  const img = PNG.sync.read(fs.readFileSync(file));
  const { width: w, height: h, data: d } = img;
  sharpen(d, w, h);
  const n = w * h;
  const light = (i) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);

  // Flood the room from the edges.
  const room = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  const push = (i) => {
    if (!room[i] && light(i) <= REACH) {
      room[i] = 1;
      queue[tail++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }

  // Specks and hairlines the flood went around (dim rim light on the fridge's edge) would show as broken dashes on
  // turquoise: small or thin islands join the room. The fridge, the panda and the fridge's feet are far bigger.
  const island = new Int32Array(n);
  for (let start = 0; start < n; start++) {
    if (room[start] || island[start]) continue;
    let qh = 0;
    let qt = 0;
    queue[qt++] = start;
    island[start] = 1;
    let minX = w, maxX = 0, minY = h, maxY = 0;
    while (qh < qt) {
      const i = queue[qh++];
      const x = i % w;
      const y = (i - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const next = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
      for (const j of next) {
        if (j >= 0 && !room[j] && !island[j]) {
          island[j] = 1;
          queue[qt++] = j;
        }
      }
    }
    if (qt < SPECK_AREA || Math.min(maxX - minX, maxY - minY) < HAIRLINE) {
      for (let k = 0; k < qt; k++) room[queue[k]] = 1;
    }
  }

  // Distance from the fridge (unflooded pixels) into the room: two-pass chamfer.
  const far = OUTLINE_KEEP + OUTLINE_FADE + 2;
  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) dist[i] = room[i] ? far : 0;
  const D = Math.SQRT2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!room[i]) continue;
      let v = dist[i];
      if (x > 0) v = Math.min(v, dist[i - 1] + 1);
      if (y > 0) {
        v = Math.min(v, dist[i - w] + 1);
        if (x > 0) v = Math.min(v, dist[i - w - 1] + D);
        if (x < w - 1) v = Math.min(v, dist[i - w + 1] + D);
      }
      dist[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!room[i]) continue;
      let v = dist[i];
      if (x < w - 1) v = Math.min(v, dist[i + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, dist[i + w] + 1);
        if (x < w - 1) v = Math.min(v, dist[i + w + 1] + D);
        if (x > 0) v = Math.min(v, dist[i + w - 1] + D);
      }
      dist[i] = v;
    }
  }

  for (let i = 0; i < n; i++) {
    if (!room[i]) continue;
    const t = Math.min(1, Math.max(0, (dist[i] - OUTLINE_KEEP) / OUTLINE_FADE));
    const turq = t * t * (3 - 2 * t); // 0 = original (outline), 1 = turquoise
    for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(d[i * 4 + c] * (1 - turq) + TURQUOISE[c] * turq);
  }
  fs.writeFileSync(file, PNG.sync.write(img));
}

/** Unsharp mask: adds back the difference from a small box blur. */
function sharpen(d, w, h) {
  const r = 2;
  const span = 2 * r + 1;
  const src = Float32Array.from(d);
  const tmp = new Float32Array(src.length);
  const blur = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += src[(y * w + Math.min(w - 1, Math.max(0, x + k))) * 4 + c];
        tmp[(y * w + x) * 4 + c] = s / span;
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += tmp[(Math.min(h - 1, Math.max(0, y + k)) * w + x) * 4 + c];
        blur[(y * w + x) * 4 + c] = s / span;
      }
    }
  }
  for (let i = 0; i < d.length; i++) {
    if (i % 4 === 3) continue;
    d[i] = Math.max(0, Math.min(255, Math.round(src[i] + SHARPEN * (src[i] - blur[i]))));
  }
}
