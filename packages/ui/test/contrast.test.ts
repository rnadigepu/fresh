import test from 'node:test';
import assert from 'node:assert/strict';
import { colors, contrastRatio, foodTints, magnetColours, minContrastRatio } from '../src/index.ts';

// Text/background pairs the design actually uses. Each must meet 4.5:1 (DESIGN.md).
const pairs: Array<[keyof typeof colors, keyof typeof colors]> = [
  ['ink', 'background'],
  ['ink', 'surface'],
  ['ink', 'tile'],
  ['ink', 'bar'],
  ['ink', 'lime'], // lime tiles, selected chips
  ['muted', 'background'],
  ['muted', 'surface'],
  ['muted', 'tile'],
  ['onInk', 'ink'], // primary buttons, black tiles
  ['lime', 'ink'], // accents on black tiles
  ['onInkMuted', 'ink'],
  ['onInk', 'panel'], // Fridge Mode and camera
  ['onInkMuted', 'panel'],
  ['lime', 'panel'],
  ['onInk', 'panelRaised'],
  ['lime', 'panelRaised'],
  ['onInkMuted', 'panelRaised'],
  ['success', 'background'],
  ['success', 'surface'],
  ['amber', 'amberTint'],
  ['amberTint', 'amber'], // "saved" badge in Fridge Mode
  ['amber', 'background'],
  ['danger', 'background'],
  ['danger', 'surface'],
  ['ink', 'amberTint'],
  ['ink', 'dangerTint'],
  ['onInk', 'danger'],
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

for (const [name, bg] of Object.entries(foodTints)) {
  test(`food pictures (ink) on the ${name} tile meet ${minContrastRatio}:1`, () => {
    const ratio = contrastRatio(colors.ink, bg);
    assert.ok(ratio >= minContrastRatio, `ink on ${name} is ${ratio.toFixed(2)}:1`);
  });
}

test('ink text reads on every word magnet colour', () => {
  for (const [name, hex] of Object.entries(magnetColours)) {
    assert.ok(contrastRatio(colors.ink, hex) >= minContrastRatio, `${name} ${contrastRatio(colors.ink, hex).toFixed(2)}`);
  }
});
