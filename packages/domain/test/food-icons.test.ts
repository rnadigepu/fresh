import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATEGORIES, FOOD_ICONS, foodIconFor, itemIcon, parseFoodIcon, recipeIconFor } from '../src/index.ts';

test('common fridge foods get their own picture', () => {
  assert.equal(foodIconFor('Milk 1L', 'dairy'), 'milk');
  assert.equal(foodIconFor('Free range eggs', 'dairy'), 'egg');
  assert.equal(foodIconFor('Cheddar 200g', 'dairy'), 'cheese');
  assert.equal(foodIconFor('Carrots', 'produce'), 'carrot');
  assert.equal(foodIconFor('Cos lettuce', 'produce'), 'leafy_green');
  assert.equal(foodIconFor('Chicken thighs', 'meat'), 'chicken');
  assert.equal(foodIconFor('Sourdough bread', 'bakery'), 'bread');
  assert.equal(foodIconFor('Greek yogurt', 'dairy'), 'milk');
});

test('more specific names win over general ones', () => {
  assert.equal(foodIconFor('Sweet potato', 'produce'), 'sweet_potato');
  assert.equal(foodIconFor('Peanut butter', 'pantry'), 'peanuts');
  assert.equal(foodIconFor('Vanilla ice cream', 'frozen'), 'ice_cream');
  assert.equal(foodIconFor('Orange juice', 'drinks'), 'juice');
  assert.equal(foodIconFor('Red capsicum', 'produce'), 'bell_pepper');
  assert.equal(foodIconFor('Coconut milk', 'pantry'), 'coconut');
});

test('whole words only: "eggplant" is not an egg, "pineapple" is not an apple', () => {
  assert.equal(foodIconFor('Eggplant', 'produce'), 'eggplant');
  assert.equal(foodIconFor('Pineapple', 'produce'), 'pineapple');
  assert.equal(foodIconFor('Buttermilk', 'dairy'), 'milk'); // falls back to its category
});

test('unknown names fall back to the category, then a plate', () => {
  assert.equal(foodIconFor('Kimchi', 'produce'), 'leafy_green');
  assert.equal(foodIconFor('Mystery tub', 'frozen'), 'ice');
  assert.equal(foodIconFor('Something', null), 'plate');
  assert.equal(foodIconFor('Something', 'not-a-category'), 'plate');
});

test('every category has a fallback icon', () => {
  for (const c of CATEGORIES) assert.ok(FOOD_ICONS.includes(foodIconFor('zzz', c)));
});

test('every icon key has a downloaded picture', () => {
  const generated = readFileSync(
    new URL('../../../apps/mobile/src/features/stock/food-icons.generated.ts', import.meta.url),
    'utf8',
  );
  for (const key of FOOD_ICONS) assert.ok(generated.includes(`  ${key}: "`), `missing icon: ${key}`);
});

test('recipes take their picture from the title, then the main ingredient, never a staple', () => {
  assert.equal(recipeIconFor({ title: 'Crunchy carrot salad', ingredients: [] }), 'carrot');
  assert.equal(
    recipeIconFor({
      title: 'Weeknight bowl',
      ingredients: [{ name: 'salt', pantry: true }, { name: 'chicken thighs' }],
    }),
    'chicken',
  );
  assert.equal(recipeIconFor({ title: 'Mystery', ingredients: [{ name: 'salt', pantry: true }] }), 'plate');
});

test('a chosen picture wins; an unknown or empty one falls back to automatic', () => {
  assert.equal(itemIcon({ name: 'Milk', category: 'dairy', icon: 'coffee' }), 'coffee');
  assert.equal(itemIcon({ name: 'Milk', category: 'dairy', icon: null }), 'milk');
  assert.equal(itemIcon({ name: 'Milk', category: 'dairy' }), 'milk');
  assert.equal(itemIcon({ name: 'Milk', category: 'dairy', icon: 'spaceship' }), 'milk');
  assert.equal(parseFoodIcon('carrot'), 'carrot');
  assert.equal(parseFoodIcon('Carrot'), null);
  assert.equal(parseFoodIcon(7), null);
});

test('newer pictures: seafood, herbs, bakery, dishes and drinks', () => {
  const cases: [string, string | null, string][] = [
    ['Prawns', 'meat', 'shrimp'],
    ['Blue swimmer crab', 'meat', 'crab'],
    ['Calamari rings', 'frozen', 'squid'],
    ['Mussels', 'meat', 'oyster'],
    ['Fresh basil', 'produce', 'herb'],
    ['Coriander', 'produce', 'herb'],
    ['Limes', 'produce', 'lime'],
    ['Lemons', 'produce', 'lemon'],
    ['English muffins', 'bakery', 'cupcake'],
    ['Donuts', 'bakery', 'doughnut'],
    ['Cheesecake', 'frozen', 'cake'],
    ['Quiche', 'bakery', 'pie'],
    ['Pancake mix', 'pantry', 'pancakes'],
    ['Rolled oats', 'pantry', 'grain'],
    ['Plain flour', 'pantry', 'grain'],
    ['Muesli', 'pantry', 'cereal'],
    ['Dill pickles', 'pantry', 'jar'],
    ['Frozen chips', 'frozen', 'fries'],
    ['Chocolate chip cookies', 'pantry', 'cookie'],
    ['Microwave popcorn', 'pantry', 'popcorn'],
    ['Prosecco', 'drinks', 'champagne'],
    ['Gin', 'drinks', 'cocktail'],
    ['Baby formula', 'pantry', 'baby_bottle'],
    ['Burger patties', 'meat', 'burger'],
    ['Gyoza', 'frozen', 'dumpling'],
    ['Leftover sushi', 'other', 'sushi'],
    ['Taco shells', 'pantry', 'taco'],
    ['Custard', 'dairy', 'custard'],
  ];
  for (const [name, cat, icon] of cases) assert.equal(foodIconFor(name, cat), icon, name);
});

test('existing matches keep working after the new pictures', () => {
  assert.equal(foodIconFor('Potatoes', 'produce'), 'potato');
  assert.equal(foodIconFor('Cherry tomatoes', 'produce'), 'tomato');
  assert.equal(foodIconFor('Sweet potatoes', 'produce'), 'sweet_potato');
  assert.equal(foodIconFor('Baby spinach', 'produce'), 'leafy_green');
  assert.equal(foodIconFor('Oat milk', 'drinks'), 'milk');
  assert.equal(foodIconFor('Sourdough loaf', 'bakery'), 'bread');
  assert.equal(foodIconFor('Chicken soup', 'other'), 'chicken');
  assert.equal(foodIconFor('Tomato paste', 'pantry'), 'tomato');
});
