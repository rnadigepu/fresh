// Cuts the owner's panda poses (drawn on black) into transparent PNGs for the sign-in screens (decision 0028).
// Usage: node scripts/cut-panda-poses.mjs "<folder with the owner's panda art>"
// The black background is removed by flooding in from the image edges through near-black pixels only, so the
// panda's own dark outline and black fur (a little lighter than the background) stay. Every pose is scaled to the
// same height and placed bottom-centre on the same canvas, so swapping poses does not make the panda jump.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const src = process.argv[2];
if (!src) throw new Error('Pass the folder with the panda art.');
const out = path.resolve('apps/mobile/assets/mascot');

const BLACK = 8; // background pixels are pure black; the outline starts around 10-20
const H = 400; // panda height in the output
const W_OUT = 440;
const H_OUT = 420;

/** file, and for the 2x2 sheet which quarter: [col, row] */
const POSES = {
  wave: ['HI.png'],
  look: ['looking left.png'],
  blink: ['Blinking.png'],
  happy: ['Happy to angry.png', [0, 0]],
  surprised: ['Happy to angry.png', [1, 0]],
  sad: ['Happy to angry.png', [0, 1]],
};

function read(file) {
  return PNG.sync.read(fs.readFileSync(path.join(src, file)));
}

function crop(img, x0, y0, w, h) {
  const o = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) img.data.copy(o.data, y * w * 4, ((y0 + y) * img.width + x0) * 4, ((y0 + y) * img.width + x0 + w) * 4);
  return o;
}

/** Make the background transparent: flood from the edges through near-black pixels. */
function cutBackground(img) {
  const { width: w, height: h, data: d } = img;
  const dark = (i) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) <= BLACK;
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const push = (i) => {
    if (!seen[i] && dark(i)) {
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
  for (let i = 0; i < w * h; i++) if (seen[i]) d[i * 4 + 3] = 0;
  return img;
}

function opaqueBox(img) {
  let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++)
      if (img.data[(y * img.width + x) * 4 + 3] > 0) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Area-averaged resize with premultiplied alpha, so edges stay clean. */
function resize(img, w, h) {
  const o = new PNG({ width: w, height: h });
  const sx = img.width / w;
  const sy = img.height / h;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      const ya = Math.floor(y * sy), yb = Math.max(ya + 1, Math.floor((y + 1) * sy));
      const xa = Math.floor(x * sx), xb = Math.max(xa + 1, Math.floor((x + 1) * sx));
      for (let yy = ya; yy < Math.min(yb, img.height); yy++)
        for (let xx = xa; xx < Math.min(xb, img.width); xx++) {
          const i = (yy * img.width + xx) * 4;
          const al = img.data[i + 3] / 255;
          r += img.data[i] * al;
          g += img.data[i + 1] * al;
          b += img.data[i + 2] * al;
          a += al;
          n++;
        }
      const j = (y * w + x) * 4;
      o.data[j] = a ? r / a : 0;
      o.data[j + 1] = a ? g / a : 0;
      o.data[j + 2] = a ? b / a : 0;
      o.data[j + 3] = Math.round((a / n) * 255);
    }
  return o;
}

fs.mkdirSync(out, { recursive: true });
for (const [name, [file, quarter]] of Object.entries(POSES)) {
  let img = read(file);
  if (quarter) {
    const hw = Math.floor(img.width / 2);
    const hh = Math.floor(img.height / 2);
    // The top pandas sit close to the tufts of the ones below, so the top quarters stop a little short.
    img = crop(img, quarter[0] * hw, quarter[1] * hh, hw, quarter[1] === 0 ? hh - 24 : hh);
  }
  cutBackground(img);
  const box = opaqueBox(img);
  const panda = crop(img, box.x0, box.y0, box.w, box.h);
  const scale = H / box.h;
  const sized = resize(panda, Math.round(box.w * scale), H);
  if (sized.width > W_OUT) throw new Error(`${name} is too wide (${sized.width})`);
  const canvas = new PNG({ width: W_OUT, height: H_OUT });
  const left = Math.round((W_OUT - sized.width) / 2);
  const top = H_OUT - H - 4;
  for (let y = 0; y < sized.height; y++)
    sized.data.copy(canvas.data, ((top + y) * W_OUT + left) * 4, y * sized.width * 4, (y + 1) * sized.width * 4);
  fs.writeFileSync(path.join(out, `panda-${name}.png`), PNG.sync.write(canvas));
  console.log(name, `${box.w}x${box.h} -> ${sized.width}x${H}`);
}
