// Recolours the welcome video's dark room to the app's turquoise (decision 0028), keeping the fridge light as a soft
// glow and keeping the sound. Usage: node scripts/tint-welcome-video.mjs <ffmpeg.exe> <input.mp4> <output.mp4>
// Each frame is flooded from its edges through darkish pixels (the room and the light on the floor, never the lit
// fridge or the panda inside it); those pixels are "screen"-blended over turquoise, so black becomes turquoise and
// glow becomes a lighter patch. The blend fades out towards the flood's limit so there is no hard seam.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const [ffmpeg, input, output] = process.argv.slice(2);
if (!ffmpeg || !input || !output) throw new Error('Usage: <ffmpeg> <input.mp4> <output.mp4>');

const REACH = 95; // brightest pixel the flood passes through: the closed fridge is about 118
const SOFT_FROM = 8; // at or below this, fully turquoise
const TURQUOISE = [0x4f, 0xd8, 0xd2]; // colors.background in packages/ui

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-video-'));
try {
  execFileSync(ffmpeg, ['-v', 'error', '-i', input, path.join(dir, 'f%04d.png')]);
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
    '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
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
  const light = (i) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const push = (i) => {
    if (!seen[i] && light(i) <= REACH) {
      seen[i] = 1;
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
  for (let i = 0; i < w * h; i++) {
    if (!seen[i]) continue;
    const t = Math.min(1, Math.max(0, (light(i) - SOFT_FROM) / (REACH - SOFT_FROM)));
    const keep = t * t * (3 - 2 * t); // 0 = turquoise screen, 1 = the original pixel
    for (let c = 0; c < 3; c++) {
      const v = d[i * 4 + c] / 255;
      const screen = 1 - (1 - v) * (1 - TURQUOISE[c] / 255);
      d[i * 4 + c] = Math.round(255 * (screen * (1 - keep) + v * keep));
    }
  }
  fs.writeFileSync(file, PNG.sync.write(img));
}
