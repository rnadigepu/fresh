import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colors, contrastRatio, minContrastRatio } from '../src/index.ts';

// Text/background pairs the design actually uses. Each must meet 4.5:1 (DESIGN.md).
const pairs: Array<[keyof typeof colors, keyof typeof colors]> = [
  ['ink', 'cream'],
  ['muted', 'cream'],
  ['ink', 'surface'],
  ['muted', 'surface'],
  ['ink', 'alertTint'],
  ['ink', 'warnTint'],
  ['ink', 'okTint'],
  ['ink', 'butter'], // label on the scan button
  ['cream', 'tomato'], // text on primary buttons
  ['cream', 'basil'], // text on secondary buttons
  ['basil', 'cream'], // active tab label
  ['cream', 'forest'], // Upgrade screen text
  ['cream', 'forestRaised'], // notes on the Upgrade screen
  ['ink', 'butter'], // plan badge and ticks
];

for (const [fg, bg] of pairs) {
  test(`${fg} on ${bg} meets ${minContrastRatio}:1`, () => {
    const ratio = contrastRatio(colors[fg], colors[bg]);
    assert.ok(ratio >= minContrastRatio, `${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
  });
}

test('contrast maths matches known values', () => {
  assert.equal(contrastRatio('#000000', '#FFFFFF').toFixed(1), '21.0');
  assert.equal(contrastRatio('#777777', '#777777'), 1);
});
