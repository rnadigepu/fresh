import test from 'node:test';
import assert from 'node:assert/strict';
import { FOOD_ICONS, MAGNET_CHARMS, MAGNET_STICKERS, photoMagnetPath, readCustomMagnets, tidyWord } from '../src/index.ts';

const HID = '11111111-2222-3333-4444-555555555555';
const OTHER = '99999999-2222-3333-4444-555555555555';
const id = (n: number) => `aaaaaaaa-0000-0000-0000-${String(n).padStart(12, '0')}`;
const opts = { householdId: HID, max: 12, maxWordLength: 24 };

test('every sticker on the sheet is a real food icon', () => {
  for (const s of MAGNET_STICKERS) assert.ok((FOOD_ICONS as readonly string[]).includes(s), s);
});

test('words are tidied and cut, emoji counting as one', () => {
  assert.equal(tidyWord('  Hi   there  ', 24), 'Hi there');
  assert.equal(tidyWord('   ', 24), null);
  assert.equal(tidyWord('abcdefghij', 4), 'abcd');
  assert.equal(tidyWord('🍕🍕🍕', 2), '🍕🍕');
});

test('reads stickers, words and photos', () => {
  const got = readCustomMagnets(
    [
      { id: id(1), kind: 'sticker', sticker: 'apple', x: 0.1, y: 0.2 },
      { id: id(2), kind: 'word', text: ' Hi! ', colour: 'blue', x: 0.3, y: 0.4 },
      { id: id(3), kind: 'photo', path: photoMagnetPath(HID, id(3)), x: 0.5, y: 0.6 },
    ],
    opts,
  );
  assert.deepEqual(got, [
    { id: id(1), kind: 'sticker', sticker: 'apple', x: 0.1, y: 0.2 },
    { id: id(2), kind: 'word', text: 'Hi!', colour: 'blue', x: 0.3, y: 0.4 },
    { id: id(3), kind: 'photo', path: `${HID}/${id(3)}.jpg`, x: 0.5, y: 0.6 },
  ]);
});

test('drops anything that cannot be drawn safely', () => {
  const got = readCustomMagnets(
    [
      { id: id(1), kind: 'sticker', sticker: 'not-an-icon', x: 0.1, y: 0.1 },
      { id: id(2), kind: 'word', text: '   ', colour: 'blue', x: 0.1, y: 0.1 },
      { id: id(3), kind: 'photo', path: photoMagnetPath(OTHER, id(3)), x: 0.1, y: 0.1 }, // another household
      { id: id(4), kind: 'photo', path: '../secret.jpg', x: 0.1, y: 0.1 },
      { id: id(5), kind: 'sticker', sticker: 'apple', x: 1.5, y: 0.1 }, // off the fridge
      { id: 'nope', kind: 'sticker', sticker: 'apple', x: 0.1, y: 0.1 },
      { id: id(6), kind: 'video', x: 0.1, y: 0.1 },
      'junk',
      null,
    ],
    opts,
  );
  assert.deepEqual(got, []);
  assert.deepEqual(readCustomMagnets({ not: 'a list' }, opts), []);
});

test('unknown colours fall back to yellow, repeats and extras are dropped', () => {
  const many = Array.from({ length: 20 }, (_, n) => ({ id: id(n), kind: 'sticker', sticker: 'apple', x: 0.1, y: 0.1 }));
  assert.equal(readCustomMagnets(many, opts).length, 12);
  const twice = readCustomMagnets(
    [
      { id: id(1), kind: 'word', text: 'Hi', colour: 'neon', x: 0.1, y: 0.1 },
      { id: id(1), kind: 'sticker', sticker: 'apple', x: 0.1, y: 0.1 },
    ],
    opts,
  );
  assert.equal(twice.length, 1);
  assert.equal(twice[0]?.kind === 'word' && twice[0].colour, 'yellow');
});

test('long saved words are cut to the limit', () => {
  const got = readCustomMagnets([{ id: id(1), kind: 'word', text: 'x'.repeat(40), colour: 'red', x: 0, y: 0 }], opts);
  assert.equal(got[0]?.kind === 'word' && got[0].text.length, 24);
});

test('the + sheet offers twelve retro magnets, each once', () => {
  assert.equal(MAGNET_CHARMS.length, 12);
  assert.equal(new Set(MAGNET_CHARMS).size, MAGNET_CHARMS.length);
});

test('reads retro magnets and drops unknown ones', () => {
  const got = readCustomMagnets(
    [
      { id: id(1), kind: 'charm', charm: 'rainbow', x: 0.2, y: 0.3 },
      { id: id(2), kind: 'charm', charm: 'not-a-charm', x: 0.2, y: 0.3 },
      { id: id(3), kind: 'charm', x: 0.2, y: 0.3 },
    ],
    opts,
  );
  assert.deepEqual(got, [{ id: id(1), kind: 'charm', charm: 'rainbow', x: 0.2, y: 0.3 }]);
});

test('food stickers already on a fridge still show after the sheet stops offering them', () => {
  const got = readCustomMagnets([{ id: id(1), kind: 'sticker', sticker: 'apple', x: 0.1, y: 0.2 }], opts);
  assert.equal(got.length, 1);
});
