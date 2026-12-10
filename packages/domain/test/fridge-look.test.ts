import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseFridgeLook, normaliseHex, textOn } from '../src/index.ts';

const opts = { maxMagnets: 8, photoAspect: 0.75 };
const look = (raw: unknown, o = opts) => {
  const r = normaliseFridgeLook(raw, o);
  assert.ok(r.ok, 'expected a look');
  return r.look;
};

test('colours are tidied to #RRGGBB or dropped', () => {
  assert.equal(normaliseHex('#abc'), '#AABBCC');
  assert.equal(normaliseHex('c0c0c0'), '#C0C0C0');
  assert.equal(normaliseHex(' #1a1c19 '), '#1A1C19');
  for (const bad of ['silver', '#12345', '#GGGGGG', 12, null, undefined]) assert.equal(normaliseHex(bad), null);
});

test('a photo that is not a fridge, or an empty answer, is refused', () => {
  assert.deepEqual(normaliseFridgeLook({ isFridge: false }, opts), { ok: false, reason: 'not_a_fridge' });
  assert.deepEqual(normaliseFridgeLook(null, opts), { ok: false, reason: 'unreadable' });
  assert.deepEqual(normaliseFridgeLook('fridge', opts), { ok: false, reason: 'unreadable' });
});

test('unknown door styles fall back to a single door; missing door box means the whole photo', () => {
  const l = look({ isFridge: true, bodyColour: 'white', doorStyle: 'spaceship', magnets: [] });
  assert.equal(l.doorStyle, 'single');
  assert.equal(l.bodyColour, null);
  assert.equal(l.doorAspect, 0.75);
});

test('magnets are placed relative to the door, off-door ones and specks are dropped', () => {
  const l = look({
    isFridge: true,
    bodyColour: '#f2f2f2',
    handleColour: '#999',
    doorStyle: 'french',
    door: { x: 0.2, y: 0.1, w: 0.6, h: 0.8 },
    magnets: [
      { x: 0.5, y: 0.5, w: 0.06, h: 0.04 }, // on the door, lower
      { x: 0.26, y: 0.18, w: 0.06, h: 0.06 }, // on the door, top left
      { x: 0.02, y: 0.5, w: 0.05, h: 0.05 }, // on the wall beside the fridge
      { x: 0.4, y: 0.4, w: 0.001, h: 0.001 }, // a speck
      { x: 0.3, y: 0.3, w: 0.5, h: 0.5 }, // most of the door: not a magnet
      { x: 'a', y: 0.3, w: 0.1, h: 0.1 }, // broken numbers
    ],
  });
  assert.equal(l.doorStyle, 'french');
  assert.equal(l.bodyColour, '#F2F2F2');
  assert.equal(l.handleColour, '#999999');
  assert.equal(l.magnets.length, 2);
  assert.deepEqual(l.magnets[0], { crop: { x: 0.26, y: 0.18, w: 0.06, h: 0.06 }, place: { x: 0.1, y: 0.1, w: 0.1, h: 0.075 } });
  assert.equal(l.magnets[1]!.place.y, 0.5);
  assert.ok(Math.abs(l.doorAspect - 0.5625) < 0.002, `door aspect ${l.doorAspect}`);
});

test('boxes running off the photo are trimmed, and the magnet count is capped', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ x: 0.1 + (i % 4) * 0.2, y: 0.1 + Math.floor(i / 4) * 0.2, w: 0.08, h: 0.06 }));
  const l = look({ isFridge: true, magnets: many }, { maxMagnets: 5, photoAspect: 0.75 });
  assert.equal(l.magnets.length, 5);
  const edge = look({ isFridge: true, magnets: [{ x: 0.95, y: 0.5, w: 0.2, h: 0.05 }] });
  assert.deepEqual(edge.magnets[0]!.crop, { x: 0.95, y: 0.5, w: 0.05, h: 0.05 });
});

test('greeting text picks the colour that reads best on the door', () => {
  assert.equal(textOn('#111211'), 'light');
  assert.equal(textOn('#F5F5F2'), 'dark');
  assert.equal(textOn('#C0C0C0'), 'dark');
  assert.equal(textOn('#1E3A8A'), 'light');
});

