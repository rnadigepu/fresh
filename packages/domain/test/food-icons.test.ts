import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CATEGORIES,
  FOOD_ICONS,
  LEGACY_ICONS,
  INGREDIENT_ICONS,
  DISH_ICONS,
  DRINK_ICONS,
  foodIconFor,
  foodIconLabel,
  itemIcon,
  parseFoodIcon,
  recipeIconFor,
  searchFoodIcons,
  foodColourFor,
  FOOD_COLOURS,
  UTENSIL_ICONS,
  MEAT_ICONS,
  CHEESE_ICONS,
} from '../src/index.ts';

test('common fridge foods get their own picture', () => {
  assert.equal(foodIconFor('Milk 1L', 'dairy'), 'milk');
  assert.equal(foodIconFor('Free range eggs', 'dairy'), 'eggs');
  assert.equal(foodIconFor('Cheddar 200g', 'dairy'), 'cheddar');
  assert.equal(foodIconFor('Carrots', 'produce'), 'carrot');
  assert.equal(foodIconFor('Cos lettuce', 'produce'), 'lettuce');
  assert.equal(foodIconFor('Chicken thighs', 'meat'), 'chicken');
  assert.equal(foodIconFor('Sourdough bread', 'bakery'), 'cornbread');
  assert.equal(foodIconFor('Greek yogurt', 'dairy'), 'greek_yogurt');
});

test('more specific names win over general ones', () => {
  assert.equal(foodIconFor('Sweet potato', 'produce'), 'sweet_potato');
  assert.equal(foodIconFor('Peanut butter', 'pantry'), 'peanuts');
  assert.equal(foodIconFor('Vanilla ice cream', 'frozen'), 'banana_split');
  assert.equal(foodIconFor('Orange juice', 'drinks'), 'orange_juice');
  assert.equal(foodIconFor('Red capsicum', 'produce'), 'bell_pepper');
  assert.equal(foodIconFor('Coconut milk', 'pantry'), 'coconut_milk');
});

test('whole words only: "eggplant" is not an egg, "pineapple" is not an apple', () => {
  assert.equal(foodIconFor('Eggplant', 'produce'), 'eggplant');
  assert.equal(foodIconFor('Pineapple', 'produce'), 'pineapple');
  assert.equal(foodIconFor('Buttermilk', 'dairy'), 'buttermilk'); // not butter
});

test('unknown names fall back to the category, then a plate', () => {
  assert.equal(foodIconFor('Mystery veg', 'produce'), 'lettuce');
  assert.equal(foodIconFor('Mystery tub', 'frozen'), 'ice_cream_scoop');
  assert.equal(foodIconFor('Something', null), 'bowl');
  assert.equal(foodIconFor('Something', 'not-a-category'), 'bowl');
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
  assert.equal(INGREDIENT_ICONS.length, 451, 'all Food Icon Pack ingredients');
  assert.ok(DISH_ICONS.length > 70 && DRINK_ICONS.length > 70, 'dishes and drinks too');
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
  assert.equal(recipeIconFor({ title: 'Mystery', ingredients: [{ name: 'salt', pantry: true }] }), 'bowl');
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
    ['Prawns', 'meat', 'prawns'],
    ['Blue swimmer crab', 'meat', 'crab'],
    ['Calamari rings', 'frozen', 'squid'],
    ['Mussels', 'meat', 'mussels'],
    ['Fresh basil', 'produce', 'basil'],
    ['Coriander', 'produce', 'cilantro'],
    ['Limes', 'produce', 'lime'],
    ['Lemons', 'produce', 'lemon'],
    ['English muffins', 'bakery', 'muffin_tin'],
    ['Donuts', 'bakery', 'bundt_pan'],
    ['Cheesecake', 'frozen', 'bundt_pan'],
    ['Quiche', 'bakery', 'quiche'],
    ['Pancake mix', 'pantry', 'pancakes'],
    ['Rolled oats', 'pantry', 'flour'],
    ['Plain flour', 'pantry', 'flour'],
    ['Muesli', 'pantry', 'bowl'],
    ['Dill pickles', 'pantry', 'pickles'],
    ['Frozen chips', 'frozen', 'french_fries'],
    ['Chocolate chip cookies', 'pantry', 'chocolate_chips'],
    ['Microwave popcorn', 'pantry', 'corn'],
    ['Prosecco', 'drinks', 'prosecco'],
    ['Gin', 'drinks', 'martini'],
    ['Baby formula', 'pantry', 'water_bottle'],
    ['Burger patties', 'meat', 'hamburger'],
    ['Gyoza', 'frozen', 'empanadas'],
    ['Leftover sushi', 'other', 'sushi'],
    ['Taco shells', 'pantry', 'tacos'],
    ['Custard', 'dairy', 'panna_cotta'],
  ];
  for (const [name, cat, icon] of cases) assert.equal(foodIconFor(name, cat), icon, name);
});

test('existing matches keep working after the new pictures', () => {
  assert.equal(foodIconFor('Potatoes', 'produce'), 'potato');
  assert.equal(foodIconFor('Cherry tomatoes', 'produce'), 'cherry_tomato');
  assert.equal(foodIconFor('Sweet potatoes', 'produce'), 'sweet_potato');
  assert.equal(foodIconFor('Baby spinach', 'produce'), 'spinach');
  assert.equal(foodIconFor('Oat milk', 'drinks'), 'oat_milk');
  assert.equal(foodIconFor('Sourdough loaf', 'bakery'), 'cornbread');
  assert.equal(foodIconFor('Chicken soup', 'other'), 'chicken');
  assert.equal(foodIconFor('Tomato paste', 'pantry'), 'tomato');
});

test('Food Icon Pack: specific ingredients get their own picture', () => {
  const cases: [string, string | null, string][] = [
    ['Firm tofu', 'dairy', 'tofu'],
    ['Thickened cream', 'dairy', 'heavy_cream'],
    ['Sour cream', 'dairy', 'sour_cream'],
    ['Cream cheese', 'dairy', 'cream_cheese'],
    ['Feta', 'dairy', 'feta'],
    ['Beef mince 500g', 'meat', 'ground_beef'],
    ['Pork mince', 'meat', 'ground_pork'],
    ['Rump steak', 'meat', 'steak_beef'],
    ['Salmon fillets', 'meat', 'salmon'],
    ['Spring onions', 'produce', 'scallion'],
    ['Red onion', 'produce', 'red_onion'],
    ['Zucchini', 'produce', 'zucchini'],
    ['Courgettes', 'produce', 'zucchini'],
    ['Rocket', 'produce', 'arugula'],
    ['Kale', 'produce', 'kale'],
    ['Soy sauce', 'pantry', 'soy_sauce'],
    ['Fish sauce', 'pantry', 'fish_sauce'],
    ['Chicken stock', 'pantry', 'chicken_broth'],
    ['Icing sugar', 'pantry', 'powdered_sugar'],
    ['Natural yoghurt', 'dairy', 'yogurt'],
    ['Red wine', 'drinks', 'wine_red'],
    ['Red wine vinegar', 'pantry', 'red_wine_vinegar'],
    ['Kimchi', 'produce', 'kimchi'],
  ];
  for (const [name, cat, icon] of cases) assert.equal(foodIconFor(name, cat), icon, name);
});

test('Food Icon Pack: whole words only, and the main word of a name wins', () => {
  assert.equal(foodIconFor('Garlic cloves', 'produce'), 'garlic'); // not the spice
  assert.notEqual(foodIconFor('Hamburger buns', 'bakery'), 'ham');
  assert.equal(foodIconFor('Strawberries', 'produce'), 'strawberry');
  assert.equal(foodIconFor('Peaches', 'produce'), 'peach');
  assert.equal(foodIconFor('Peanut oil', 'pantry'), 'peanut_oil');
  assert.equal(foodIconFor('Peanut butter', 'pantry'), 'peanuts');
  assert.equal(foodIconFor('Orange juice', 'drinks'), 'orange_juice'); // a drink, not the fruit
});

test('every pack icon is found by its own name', () => {
  for (const icon of [...INGREDIENT_ICONS, ...DISH_ICONS, ...DRINK_ICONS])
    assert.equal(foodIconFor(foodIconLabel(icon), null), icon, icon);
});

test('older saved picture keys still work', () => {
  for (const [old, now] of Object.entries(LEGACY_ICONS)) {
    assert.ok(FOOD_ICONS.includes(now), now);
    assert.equal(parseFoodIcon(old), now);
  }
  assert.equal(itemIcon({ name: 'Milk', category: 'dairy', icon: 'egg' }), 'eggs');
});

test('picture keys fit the items.icon check in the database', () => {
  for (const icon of FOOD_ICONS) assert.match(icon, /^[a-z][a-z_]{1,29}$/);
  assert.equal(new Set(FOOD_ICONS).size, FOOD_ICONS.length, 'no duplicate keys');
});

test('picker search finds pictures by name and everyday name', () => {
  assert.equal(searchFoodIcons('').length, FOOD_ICONS.length);
  assert.equal(searchFoodIcons('tofu')[0], 'tofu');
  assert.ok(searchFoodIcons('yoghurt').includes('greek_yogurt'));
  assert.ok(searchFoodIcons('ched').includes('cheddar'));
  assert.deepEqual(searchFoodIcons('zzzz'), []);
});

test('every food picture has a colour family; kitchen things stay neutral', () => {
  for (const icon of [...INGREDIENT_ICONS, ...DISH_ICONS, ...DRINK_ICONS])
    assert.notEqual(foodColourFor(icon), 'neutral', icon);
  for (const icon of UTENSIL_ICONS) assert.equal(foodColourFor(icon), 'neutral', icon);
  for (const icon of FOOD_ICONS) assert.ok(FOOD_COLOURS.includes(foodColourFor(icon)), icon);
});

test('colour families match the food', () => {
  const cases: [string, string][] = [
    ['carrot', 'orange'],
    ['tomato', 'red'],
    ['spinach', 'green'],
    ['eggplant', 'purple'],
    ['red_cabbage', 'purple'],
    ['red_onion', 'purple'],
    ['banana', 'yellow'],
    ['butter', 'yellow'],
    ['butternut_squash', 'orange'],
    ['milk', 'cream'],
    ['buttermilk', 'cream'],
    ['salmon', 'pink'],
    ['coffee', 'brown'],
    ['green_tea', 'green'],
    ['water', 'blue'],
    ['bowl', 'neutral'],
  ];
  for (const [icon, colour] of cases) assert.equal(foodColourFor(icon), colour, icon);
});

test('every meat sits on red and every cheese on yellow', () => {
  for (const icon of MEAT_ICONS) assert.equal(foodColourFor(icon), 'red', icon);
  for (const icon of CHEESE_ICONS) assert.equal(foodColourFor(icon), 'yellow', icon);
  // Every pack ingredient with "cheese" in its name is in the cheese list.
  for (const icon of INGREDIENT_ICONS.filter((i) => i.endsWith('cheese')))
    assert.ok((CHEESE_ICONS as readonly string[]).includes(icon), icon);
});

test('foods the owner saw on the wrong colour sit on the colour they look', () => {
  const cases: [string, string][] = [
    ['apple_juice', 'yellow'],
    ['lasagna_sheet', 'yellow'],
    ['star_anise', 'brown'],
    ['pumpkin_seeds', 'green'],
    ['mussels', 'blue'],
    ['passion_fruit', 'purple'],
    ['black_eyed_peas', 'cream'],
    ['chicken_broth', 'yellow'],
    ['ratatouille', 'red'],
    ['fried_chicken', 'brown'],
  ];
  for (const [icon, colour] of cases) assert.equal(foodColourFor(icon), colour, icon);
  // Fixes stay narrow: their neighbours keep their colour.
  assert.equal(foodColourFor('apple'), 'red');
  assert.equal(foodColourFor('star_fruit'), 'yellow');
  assert.equal(foodColourFor('pumpkin'), 'orange');
});
