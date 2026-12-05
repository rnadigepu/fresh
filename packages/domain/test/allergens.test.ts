import test from 'node:test';
import assert from 'node:assert/strict';
import { filterRecipes, searchWarning, type MemberProfile, type Recipe } from '../src/index.ts';

const nutAllergic: MemberProfile = { memberId: 'a', allergies: ['peanuts', 'tree_nuts'], avoidedFoods: [], diets: [] };
const noMushrooms: MemberProfile = { memberId: 'b', allergies: [], avoidedFoods: ['mushrooms'], diets: [] };
const vegetarian: MemberProfile = { memberId: 'c', allergies: [], avoidedFoods: [], diets: ['vegetarian'] };

const omelette: Recipe = {
  id: 'r1',
  title: 'Cheese omelette',
  ingredients: [
    { name: 'eggs', allergens: ['eggs'], compatibleDiets: ['vegetarian'] },
    { name: 'cheddar', allergens: ['milk'], compatibleDiets: ['vegetarian'] },
  ],
};
const pesto: Recipe = {
  id: 'r2',
  title: 'Pesto pasta',
  ingredients: [{ name: 'basil pesto', allergens: ['tree_nuts', 'milk'], compatibleDiets: ['vegetarian'] }],
};
const mushroomSoup: Recipe = {
  id: 'r3',
  title: 'Soup',
  ingredients: [{ name: 'Button Mushroom', allergens: [], compatibleDiets: ['vegetarian'] }],
};
const unknownSauce: Recipe = {
  id: 'r4',
  title: 'Mystery sauce',
  ingredients: [
    { name: 'secret sauce' }, // allergens unknown
  ],
};
const chickenSalad: Recipe = {
  id: 'r5',
  title: 'Chicken salad',
  ingredients: [{ name: 'chicken', allergens: [], compatibleDiets: [] }],
};

test('allergen present is excluded for allergic member', () => {
  const r = filterRecipes([omelette, pesto], [nutAllergic]);
  assert.deepEqual(
    r.safe.map((x) => x.id),
    ['r1'],
  );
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
  assert.deepEqual(
    r.safe.map((x) => x.id),
    ['r1'],
  );
});

test('gluten allergy also blocks wheat', () => {
  const coeliac: MemberProfile = { memberId: 'd', allergies: ['gluten'], avoidedFoods: [], diets: [] };
  const bread: Recipe = { id: 'r6', title: 'Toast', ingredients: [{ name: 'bread', allergens: ['wheat'] }] };
  assert.equal(filterRecipes([bread], [coeliac]).safe.length, 0);
});

test('avoided food does not match unrelated words', () => {
  const noPork: MemberProfile = { memberId: 'e', allergies: [], avoidedFoods: ['pork'], diets: [] };
  const r: Recipe = {
    id: 'r7',
    title: 'Salad',
    ingredients: [{ name: 'porkchop seasoning free herbs', allergens: [] }],
  };
  assert.equal(filterRecipes([r], [noPork]).safe.length, 1);
});

// --- Milestone 4: the model's tags are not trusted on their own ----------------------------------

const milkAllergic: MemberProfile = { memberId: 'f', allergies: ['milk'], avoidedFoods: [], diets: [] };

test('an ingredient whose name says milk is excluded even when tagged allergen-free', () => {
  const r: Recipe = { id: 'r8', title: 'Toastie', ingredients: [{ name: 'Cheddar cheese', allergens: [] }] };
  const out = filterRecipes([r], [milkAllergic]);
  assert.equal(out.safe.length, 0);
  assert.equal(out.excluded[0]?.reasons[0]?.kind, 'allergen');
});

test('an allergen named only in the steps excludes the recipe', () => {
  const r: Recipe = {
    id: 'r9',
    title: 'Noodle bowl',
    ingredients: [{ name: 'rice noodles', allergens: [] }],
    steps: [{ title: 'Serve', text: 'Top with crushed peanuts.' }],
  };
  const out = filterRecipes([r], [nutAllergic]);
  assert.equal(out.safe.length, 0);
  assert.ok(out.excluded[0]?.reasons.some((x) => x.kind === 'mentioned_in_text'));
});

test('an avoided food named only in the title or steps excludes the recipe', () => {
  const r: Recipe = {
    id: 'r10',
    title: 'Rice bowl',
    ingredients: [{ name: 'rice', allergens: [], compatibleDiets: ['vegetarian'] }],
    steps: [{ text: 'Garnish with sliced mushrooms if you like.' }],
  };
  assert.equal(filterRecipes([r], [noMushrooms]).safe.length, 0);
  const titled: Recipe = { id: 'r11', title: 'Mushroom risotto', ingredients: [{ name: 'rice', allergens: [] }] };
  assert.equal(filterRecipes([titled], [noMushrooms]).safe.length, 0);
});

test('meat tagged vegetarian still breaks a vegetarian diet', () => {
  const r: Recipe = {
    id: 'r12',
    title: 'Wrap',
    ingredients: [{ name: 'chicken thigh', allergens: [], compatibleDiets: ['vegetarian'] }],
  };
  const out = filterRecipes([r], [vegetarian]);
  assert.equal(out.safe.length, 0);
  assert.equal(out.excluded[0]?.reasons[0]?.kind, 'diet');
});

test('gluten allergy blocks wheat words in an untagged-looking name', () => {
  const coeliac: MemberProfile = { memberId: 'g', allergies: ['gluten'], avoidedFoods: [], diets: [] };
  const r: Recipe = { id: 'r13', title: 'Bake', ingredients: [{ name: 'plain flour', allergens: [] }] };
  assert.equal(filterRecipes([r], [coeliac]).safe.length, 0);
});

test('halal excludes pork and alcohol by name', () => {
  const halal: MemberProfile = { memberId: 'h', allergies: [], avoidedFoods: [], diets: ['halal'] };
  const pork: Recipe = {
    id: 'r14',
    title: 'Fried rice',
    ingredients: [{ name: 'bacon', allergens: [], compatibleDiets: ['halal'] }],
  };
  const wine: Recipe = {
    id: 'r15',
    title: 'Stew',
    ingredients: [{ name: 'carrots', allergens: [], compatibleDiets: ['halal'] }],
    steps: [{ text: 'Add a splash of white wine.' }],
  };
  assert.equal(filterRecipes([pork, wine], [halal]).safe.length, 0);
});

test('a recipe with clean names, tags and steps is still kept', () => {
  const r: Recipe = {
    id: 'r16',
    title: 'Carrot salad',
    ingredients: [{ name: 'carrots', allergens: [], compatibleDiets: ['vegetarian', 'vegan'] }],
    steps: [{ title: 'Prep', text: 'Grate the carrots and season with salt.' }],
  };
  assert.equal(filterRecipes([r], [nutAllergic, milkAllergic, vegetarian, noMushrooms]).safe.length, 1);
});

test('no red meat: beef and pork are out, chicken and fish are fine', () => {
  const m: MemberProfile = { memberId: 'nr', allergies: [], avoidedFoods: [], diets: ['no_red_meat'] };
  const r = (id: string, name: string): Recipe => ({
    id, title: 'Dinner', ingredients: [{ name, allergens: [], compatibleDiets: ['no_red_meat'] }],
  });
  const out = filterRecipes([r('a', 'beef strips'), r('b', 'bacon'), r('c', 'chicken thighs'), r('d', 'salmon')], [m]);
  assert.deepEqual(out.safe.map((x) => x.id), ['c', 'd']);
  // An untagged ingredient is unknown, so it is unsafe for a diet.
  const untagged: Recipe = { id: 'e', title: 'Rice', ingredients: [{ name: 'rice', allergens: [] }] };
  assert.equal(filterRecipes([untagged], [m]).safe.length, 0);
});

// --- Warnings for a dish the person searched for (decision 0015) ---------------------------------------------

test('a searched dish that is safe for everyone has no warning', () => {
  assert.equal(searchWarning(omelette, [nutAllergic, noMushrooms]), null);
});

test('a searched dish warns about every allergen, avoided food, diet and unknown ingredient', () => {
  assert.deepEqual(searchWarning(pesto, [nutAllergic]), { allergens: ['tree_nuts'], foods: [], diets: [], unknown: [] });
  assert.deepEqual(searchWarning(mushroomSoup, [noMushrooms]), { allergens: [], foods: ['mushrooms'], diets: [], unknown: [] });
  assert.deepEqual(searchWarning(chickenSalad, [vegetarian])?.diets, ['vegetarian']);
  assert.deepEqual(searchWarning(unknownSauce, [nutAllergic])?.unknown, ['secret sauce']);
});

test('an allergen named only in the steps is still warned about, under its allergen', () => {
  const satay: Recipe = {
    id: 'r9',
    title: 'Chicken skewers',
    ingredients: [{ name: 'chicken', allergens: [], compatibleDiets: [] }],
    steps: [{ text: 'Serve with crushed peanuts.' }],
  };
  assert.deepEqual(searchWarning(satay, [nutAllergic])?.allergens, ['peanuts']);
});

test('the warning never contains member ids', () => {
  const w = JSON.stringify(searchWarning(pesto, [nutAllergic, noMushrooms, vegetarian]));
  assert.equal(w.includes('"a"'), false);
});

// Add-ons (owner request 2026-12-05): optional extras never hide a safe recipe, and unsafe ones are removed.
const withAddOns: Recipe = {
  ...omelette,
  id: 'r9',
  addOns: [
    { name: 'chives', why: 'fresh onion flavour', allergens: [], compatibleDiets: ['vegetarian', 'vegan'] },
    { name: 'toasted walnuts', why: 'crunch', allergens: ['tree_nuts'], compatibleDiets: ['vegetarian'] },
    { name: 'house dressing', why: 'extra tang' }, // allergens unknown
    { name: 'crispy topping', why: 'sprinkle with peanuts', allergens: [], compatibleDiets: ['vegetarian'] },
    { name: 'button mushrooms', why: 'earthy', allergens: [], compatibleDiets: ['vegetarian'] },
    { name: 'bacon bits', why: 'smoky', allergens: [], compatibleDiets: [] },
  ],
};
const addOnNames = (members: MemberProfile[]) => filterRecipes([withAddOns], members).safe[0]!.addOns!.map((a) => a.name);

test('add-ons: an allergen add-on is removed but the recipe stays', () => {
  assert.equal(filterRecipes([withAddOns], [nutAllergic]).safe.length, 1);
  assert.ok(!addOnNames([nutAllergic]).includes('toasted walnuts'));
  assert.ok(addOnNames([nutAllergic]).includes('chives'));
});

test('add-ons: unknown allergen data is unsafe for an allergic member', () => {
  assert.ok(!addOnNames([nutAllergic]).includes('house dressing'));
});

test('add-ons: a blocked word in the reason removes the add-on', () => {
  assert.ok(!addOnNames([nutAllergic]).includes('crispy topping'));
});

test('add-ons: avoided foods and diets remove the add-on', () => {
  assert.ok(!addOnNames([noMushrooms]).includes('button mushrooms'));
  assert.ok(!addOnNames([vegetarian]).includes('bacon bits'));
});

test('add-ons: an unsafe recipe is still excluded whatever its add-ons', () => {
  const chives = { name: 'chives', why: 'fresh', allergens: [], compatibleDiets: [] };
  assert.equal(filterRecipes([{ ...pesto, addOns: [chives] }], [nutAllergic]).safe.length, 0);
});
