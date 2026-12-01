import test from 'node:test';
import assert from 'node:assert/strict';
import { filterRecipes, type MemberProfile, type Recipe } from '../src/index.ts';

const nutAllergic: MemberProfile = { memberId: 'a', allergies: ['peanuts', 'tree_nuts'], avoidedFoods: [], diets: [] };
const noMushrooms: MemberProfile = { memberId: 'b', allergies: [], avoidedFoods: ['mushrooms'], diets: [] };
const vegetarian: MemberProfile = { memberId: 'c', allergies: [], avoidedFoods: [], diets: ['vegetarian'] };

const omelette: Recipe = { id: 'r1', title: 'Cheese omelette', ingredients: [
  { name: 'eggs', allergens: ['eggs'], compatibleDiets: ['vegetarian'] },
  { name: 'cheddar', allergens: ['milk'], compatibleDiets: ['vegetarian'] },
] };
const pesto: Recipe = { id: 'r2', title: 'Pesto pasta', ingredients: [
  { name: 'basil pesto', allergens: ['tree_nuts', 'milk'], compatibleDiets: ['vegetarian'] },
] };
const mushroomSoup: Recipe = { id: 'r3', title: 'Soup', ingredients: [
  { name: 'Button Mushroom', allergens: [], compatibleDiets: ['vegetarian'] },
] };
const unknownSauce: Recipe = { id: 'r4', title: 'Mystery sauce', ingredients: [
  { name: 'secret sauce' }, // allergens unknown
] };
const chickenSalad: Recipe = { id: 'r5', title: 'Chicken salad', ingredients: [
  { name: 'chicken', allergens: [], compatibleDiets: [] },
] };

test('allergen present is excluded for allergic member', () => {
  const r = filterRecipes([omelette, pesto], [nutAllergic]);
  assert.deepEqual(r.safe.map((x) => x.id), ['r1']);
  assert.equal(r.excluded[0]?.reasons[0]?.kind, 'allergen');
});

test('unknown allergen data is treated as unsafe for allergic members', () => {
  const r = filterRecipes([unknownSauce], [nutAllergic]);
  assert.equal(r.safe.length, 0);
  assert.equal(r.excluded[0]?.reasons[0]?.kind, 'unknown_allergens');
});

test('unknown allergen data is fine when nobody has allergies', () => {
  const r = filterRecipes([unknownSauce], [noMushrooms]);
  assert.equal(r.safe.length, 1);
});

test('avoided foods match plurals and mixed case', () => {
  const r = filterRecipes([mushroomSoup], [noMushrooms]);
  assert.equal(r.safe.length, 0);
});

test('recipe must be safe for every household member', () => {
  const r = filterRecipes([omelette, chickenSalad], [nutAllergic, vegetarian]);
  assert.deepEqual(r.safe.map((x) => x.id), ['r1']);
});

test('gluten allergy also blocks wheat', () => {
  const coeliac: MemberProfile = { memberId: 'd', allergies: ['gluten'], avoidedFoods: [], diets: [] };
  const bread: Recipe = { id: 'r6', title: 'Toast', ingredients: [{ name: 'bread', allergens: ['wheat'] }] };
  assert.equal(filterRecipes([bread], [coeliac]).safe.length, 0);
});

test('avoided food does not match unrelated words', () => {
  const noPork: MemberProfile = { memberId: 'e', allergies: [], avoidedFoods: ['pork'], diets: [] };
  const r: Recipe = { id: 'r7', title: 'Salad', ingredients: [{ name: 'porkchop seasoning free herbs', allergens: [] }] };
  assert.equal(filterRecipes([r], [noPork]).safe.length, 1);
});
