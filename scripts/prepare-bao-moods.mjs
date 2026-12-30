// Prepares the owner's see-through Bao mood GIFs (2026-12-30) for the app (decision 0032).
// Usage: node scripts/prepare-bao-moods.mjs <folder with the panda-*.gif files>
// The drawings are untouched. Each GIF is set to play twice and then rest, so nothing keeps moving on a page (the
// wave goes on: the welcome page loads under the 7 s opening video, so two plays would be over unseen). The
// first frame is also saved on its own, as a still picture for Reduce Motion.
import fs from 'node:fs';
import path from 'node:path';

const from = process.argv[2];
if (!from) throw new Error('Pass the folder with the panda-*.gif files.');
const out = path.resolve('apps/mobile/assets/mascot');
const MOODS = ['wave', 'yum', 'celebrate', 'sad', 'sleeping', 'curious', 'surprised'];
/** Extra plays after the first; 0 means for ever. */
const repeats = (mood) => (mood === 'wave' ? 0 : 1);

for (const mood of MOODS) {
  const b = Buffer.from(fs.readFileSync(path.join(from, `panda-${mood}.gif`)));
  let p = 13 + (b[10] & 128 ? 3 * (2 << (b[10] & 7)) : 0);
  let firstEnd = 0;
  let looped = false;
  const skip = () => {
    while (b[p]) p += b[p] + 1;
    p++;
  };
  while (b[p] !== 0x3b && p < b.length) {
    if (b[p] === 0x21) {
      if (b[p + 1] === 0xff && b.toString('latin1', p + 3, p + 14) === 'NETSCAPE2.0') {
        b.writeUInt16LE(repeats(mood), p + 16);
        looped = true;
      }
      p += 2;
      skip();
    } else if (b[p] === 0x2c) {
      p += 10 + (b[p + 9] & 128 ? 3 * (2 << (b[p + 9] & 7)) : 0) + 1;
      skip();
      firstEnd ||= p;
    } else throw new Error(`${mood}: unexpected byte at ${p}`);
  }
  if (!looped || !firstEnd) throw new Error(`${mood}: not a moving GIF`);
  fs.writeFileSync(path.join(out, `bao-${mood}.gif`), b);
  // A GIF that ends after its first picture does not move.
  fs.writeFileSync(path.join(out, `bao-${mood}-still.gif`), Buffer.concat([b.subarray(0, firstEnd), Buffer.from([0x3b])]));
  console.log(mood, b.length, 'bytes');
}
