// Prepares the owner's two Bao GIFs (drawn on a slightly different turquoise) for the app (decision 0031).
// Usage: node scripts/tint-bao-gifs.mjs <crawling.gif> <cooking.gif>
// Only the GIFs' colour tables change: the background becomes the app's exact turquoise, so no box shows around
// Bao, and the soft edges move with it. The drawing and the timing are untouched. The first frame of each is also
// saved on its own, as a still picture for Reduce Motion.
import fs from 'node:fs';
import path from 'node:path';
import { colors } from '../packages/ui/src/tokens.ts';

const [crawl, cook] = process.argv.slice(2);
if (!crawl || !cook) throw new Error('Pass the crawling GIF, then the cooking GIF.');
const out = path.resolve('apps/mobile/assets/mascot');

const hex = colors.background.replace('#', '');
const TO = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const FLAT = 45; // this close to the old background: background, including its faint noise lines
const EDGE = 220; // closer than this: a soft edge, moved part of the way

/** Reads the block layout: where each colour table is, and where the first picture ends. */
function layout(b) {
  const tables = [];
  let p = 13;
  if (b[10] & 128) {
    const size = 2 << (b[10] & 7);
    tables.push([p, size]);
    p += size * 3;
  }
  let firstEnd = 0;
  const skip = () => {
    while (b[p]) p += b[p] + 1;
    p++;
  };
  while (b[p] !== 0x3b && p < b.length) {
    if (b[p] === 0x21) {
      p += 2;
      skip();
    } else if (b[p] === 0x2c) {
      const flags = b[p + 9];
      p += 10;
      if (flags & 128) {
        const size = 2 << (flags & 7);
        tables.push([p, size]);
        p += size * 3;
      }
      p++;
      skip();
      firstEnd ||= p;
    } else throw new Error(`Unexpected byte at ${p}`);
  }
  return { tables, firstEnd };
}

function tint(file, from, name) {
  const b = Buffer.from(fs.readFileSync(file));
  const { tables, firstEnd } = layout(b);
  for (const [start, size] of tables)
    for (let i = start; i < start + size * 3; i += 3) {
      const d = Math.hypot(b[i] - from[0], b[i + 1] - from[1], b[i + 2] - from[2]);
      for (let c = 0; c < 3; c++) {
        if (d < FLAT) b[i + c] = TO[c];
        else if (d < EDGE) b[i + c] = Math.max(0, Math.min(255, Math.round(b[i + c] + (TO[c] - from[c]) * (1 - d / EDGE))));
      }
    }
  fs.writeFileSync(path.join(out, `${name}.gif`), b);
  // A GIF that ends after its first picture does not move.
  fs.writeFileSync(path.join(out, `${name}-still.gif`), Buffer.concat([b.subarray(0, firstEnd), Buffer.from([0x3b])]));
  console.log(name, tables.length, 'colour tables,', b.length, 'bytes');
}

tint(crawl, [64, 222, 206], 'bao-crawl');
tint(cook, [64, 222, 208], 'bao-cook');
