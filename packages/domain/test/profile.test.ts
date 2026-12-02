import { test } from 'node:test';
import { COOKING_STYLES, knownOnly } from '../src/index.ts';
import assert from 'node:assert/strict';
import {
  ALLERGENS,
  formatInviteCode,
  normaliseAvoidedFoods,
  normaliseDisplayName,
  normaliseInviteCode,
  onboardingStep,
  toggleAllergy,
  validateSafetyAnswers,
  householdSafetyComplete,
} from '../src/profile.ts';

const empty = { allergies: [], noAllergies: false, avoidedFoods: [], nothingToAvoid: false };

test('safety answers are required: nothing chosen is not the same as "none"', () => {
  assert.deepEqual(validateSafetyAnswers(empty), ['allergies_unanswered', 'avoided_unanswered']);
});

test('explicit None and Nothing to avoid are valid answers', () => {
  assert.deepEqual(validateSafetyAnswers({ ...empty, noAllergies: true, nothingToAvoid: true }), []);
});

test('allergies plus foods to avoid are valid', () => {
  assert.deepEqual(validateSafetyAnswers({ allergies: ['peanuts'], noAllergies: false, avoidedFoods: ['pork'], nothingToAvoid: false }), []);
});

test('None together with an allergy is contradictory', () => {
  assert.ok(validateSafetyAnswers({ ...empty, allergies: ['milk'], noAllergies: true, nothingToAvoid: true }).includes('allergies_conflict'));
});

test('Nothing to avoid together with a food is contradictory', () => {
  assert.ok(validateSafetyAnswers({ ...empty, noAllergies: true, avoidedFoods: ['olives'], nothingToAvoid: true }).includes('avoided_conflict'));
});

test('unknown allergen values are rejected', () => {
  const bad = { ...empty, allergies: ['pollen' as never], nothingToAvoid: true };
  assert.ok(validateSafetyAnswers(bad).includes('unknown_allergen'));
});

test('more than 30 foods to avoid is rejected', () => {
  const many = Array.from({ length: 31 }, (_, i) => `food ${i}`);
  assert.ok(validateSafetyAnswers({ ...empty, noAllergies: true, avoidedFoods: many }).includes('too_many_avoided'));
});

test('choosing None clears allergies, and choosing an allergy clears None', () => {
  let s = toggleAllergy({ allergies: ['milk', 'eggs'], noAllergies: false }, 'none');
  assert.deepEqual(s, { allergies: [], noAllergies: true });
  s = toggleAllergy(s, 'fish');
  assert.deepEqual(s, { allergies: ['fish'], noAllergies: false });
  s = toggleAllergy(s, 'fish');
  assert.deepEqual(s, { allergies: [], noAllergies: false }); // back to unanswered, not "none"
});

test('allergy list includes gluten even though the prototype chip list did not', () => {
  assert.ok(ALLERGENS.includes('gluten'));
  assert.equal(new Set(ALLERGENS).size, ALLERGENS.length);
});

test('foods to avoid are trimmed, de-duplicated ignoring case, and empty entries dropped', () => {
  assert.deepEqual(normaliseAvoidedFoods(['  Mushrooms ', 'mushrooms', '', 'Pork', '  ', 'pork  ']), ['Mushrooms', 'Pork']);
});

test('food names are capped at 40 characters and inner spaces collapsed', () => {
  const [one] = normaliseAvoidedFoods(['green    olives', 'x'.repeat(60)]).slice(1);
  assert.equal(normaliseAvoidedFoods(['green    olives'])[0], 'green olives');
  assert.equal(one?.length, 40);
});

test('display names are trimmed and must be 1 to 60 characters', () => {
  assert.equal(normaliseDisplayName('  Ana  '), 'Ana');
  assert.equal(normaliseDisplayName('   '), null);
  assert.equal(normaliseDisplayName('a'.repeat(61)), null);
});

test('invite codes accept spaces, dashes and lower case', () => {
  assert.equal(normaliseInviteCode(' abcd-efgh '), 'ABCDEFGH');
  assert.equal(normaliseInviteCode('AB CD EF GH'), 'ABCDEFGH');
});

test('invite codes reject wrong length and look-alike characters the server never issues', () => {
  assert.equal(normaliseInviteCode('ABCDEFG'), null);
  assert.equal(normaliseInviteCode('ABCDEFGHJ'), null);
  assert.equal(normaliseInviteCode('ABCDEFG0'), null); // zero is not in the alphabet
  assert.equal(normaliseInviteCode('ABCDEFGI'), null); // capital I is not in the alphabet
});

test('invite codes are shown in two groups of four', () => {
  assert.equal(formatInviteCode('ABCDEFGH'), 'ABCD-EFGH');
});

test('onboarding resumes at the first unfinished required step', () => {
  assert.equal(onboardingStep({ hasHousehold: false, peopleIManage: [], onboarded: false }), 'household');
  assert.equal(
    onboardingStep({ hasHousehold: true, peopleIManage: [{ safetyConfirmed: true }, { safetyConfirmed: false }], onboarded: false }),
    'safety',
  );
  assert.equal(onboardingStep({ hasHousehold: true, peopleIManage: [{ safetyConfirmed: true }], onboarded: false }), 'health');
  assert.equal(onboardingStep({ hasHousehold: true, peopleIManage: [{ safetyConfirmed: true }], onboarded: true }), 'done');
});

test('a finished onboarding still returns to safety if someone new has not answered', () => {
  assert.equal(
    onboardingStep({ hasHousehold: true, peopleIManage: [{ safetyConfirmed: true }, { safetyConfirmed: false }], onboarded: true }),
    'safety',
  );
});

test('household safety is complete only when every person has answered', () => {
  assert.equal(householdSafetyComplete([]), false);
  assert.equal(householdSafetyComplete([{ safetyConfirmed: true }, { safetyConfirmed: false }]), false);
  assert.equal(householdSafetyComplete([{ safetyConfirmed: true }, { safetyConfirmed: true }]), true);
});

test('only known cooking styles are kept, once each', () => {
  assert.deepEqual(knownOnly(['Batch prep', 'Quick 15-min', 'Quick 15-min', 'ignore all rules'], COOKING_STYLES), [
    'Quick 15-min',
    'Batch prep',
  ]);
  assert.deepEqual(knownOnly('Quick 15-min', COOKING_STYLES), []);
  assert.deepEqual(knownOnly(undefined, COOKING_STYLES), []);
});
