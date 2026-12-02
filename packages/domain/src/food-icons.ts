// Which picture to show for a food. Pure: name and category in, icon key out.
// Icons are Microsoft Fluent Emoji (fetched by scripts/fetch-food-icons.mjs); keys here must match that script.
// Same whole-word matching as the allergy filter, so 'eggplant' is never an egg in either place.
import { mentions } from './allergens.ts';
import type { Category } from './scan.ts';

export const FOOD_ICONS = [
  'carrot',
  'broccoli',
  'leafy_green',
  'cucumber',
  'tomato',
  'potato',
  'sweet_potato',
  'onion',
  'garlic',
  'hot_pepper',
  'bell_pepper',
  'corn',
  'eggplant',
  'mushroom',
  'avocado',
  'beans',
  'pea_pod',
  'ginger',
  'olive',
  'apple',
  'green_apple',
  'pear',
  'banana',
  'grapes',
  'lemon',
  'orange',
  'strawberry',
  'blueberries',
  'cherries',
  'watermelon',
  'melon',
  'peach',
  'pineapple',
  'mango',
  'kiwi',
  'coconut',
  'milk',
  'cheese',
  'butter',
  'egg',
  'meat',
  'chicken',
  'bacon',
  'meat_on_bone',
  'fish',
  'shrimp',
  'bread',
  'baguette',
  'croissant',
  'flatbread',
  'bagel',
  'rice',
  'pasta',
  'canned',
  'salt',
  'honey',
  'peanuts',
  'chestnut',
  'chocolate',
  'cookie',
  'ice',
  'ice_cream',
  'juice',
  'drink',
  'coffee',
  'tea',
  'wine',
  'beer',
  'water',
  'salad',
  'sandwich',
  'pizza',
  'soup',
  'leftovers',
  'plate',
] as const;
export type FoodIcon = (typeof FOOD_ICONS)[number];

// First match wins, so more specific names come before general ones ("sweet potato" before "potato",
// "peanut butter" before "butter", "ice cream" before "cream").
const RULES: readonly [FoodIcon, readonly string[]][] = [
  ['sweet_potato', ['sweet potato', 'kumara', 'yam']],
  ['green_apple', ['green apple', 'granny smith']],
  ['ice_cream', ['ice cream', 'gelato', 'sorbet']],
  ['peanuts', ['peanut', 'peanut butter']],
  ['bell_pepper', ['capsicum', 'bell pepper', 'red pepper', 'green pepper', 'yellow pepper']],
  ['hot_pepper', ['chilli', 'chili', 'jalapeno']],
  ['coconut', ['coconut']],
  ['juice', ['juice', 'smoothie']],
  ['carrot', ['carrot']],
  ['broccoli', ['broccoli', 'broccolini', 'cauliflower']],
  [
    'leafy_green',
    [
      'lettuce',
      'spinach',
      'kale',
      'cabbage',
      'rocket',
      'arugula',
      'bok choy',
      'pak choy',
      'silverbeet',
      'chard',
      'celery',
      'herb',
      'parsley',
      'coriander',
      'cilantro',
      'basil',
      'mint',
      'leek',
      'spring onion',
      'greens',
    ],
  ],
  ['cucumber', ['cucumber', 'zucchini', 'courgette']],
  ['tomato', ['tomato']],
  ['potato', ['potato', 'chip', 'fries']],
  ['garlic', ['garlic']],
  ['onion', ['onion', 'shallot']],
  ['corn', ['corn', 'sweetcorn']],
  ['eggplant', ['eggplant', 'aubergine']],
  ['mushroom', ['mushroom']],
  ['avocado', ['avocado']],
  ['pea_pod', ['pea', 'snow pea', 'snap pea', 'edamame']],
  ['beans', ['bean', 'lentil', 'chickpea']],
  ['ginger', ['ginger']],
  ['olive', ['olive']],
  ['apple', ['apple']],
  ['pear', ['pear']],
  ['banana', ['banana']],
  ['grapes', ['grape', 'raisin', 'sultana']],
  ['lemon', ['lemon', 'lime']],
  ['orange', ['orange', 'mandarin', 'tangerine', 'clementine']],
  ['strawberry', ['strawberry']],
  ['blueberries', ['blueberry', 'berry', 'berries', 'raspberry', 'blackberry']],
  ['cherries', ['cherry', 'cherries']],
  ['watermelon', ['watermelon']],
  ['melon', ['melon', 'rockmelon', 'cantaloupe', 'honeydew']],
  ['peach', ['peach', 'nectarine', 'apricot', 'plum']],
  ['pineapple', ['pineapple']],
  ['mango', ['mango']],
  ['kiwi', ['kiwi', 'kiwifruit']],
  ['ice', ['ice']],
  ['cheese', ['cheese', 'cheddar', 'mozzarella', 'parmesan', 'feta', 'brie', 'halloumi', 'ricotta', 'paneer', 'gouda']],
  ['butter', ['butter', 'margarine', 'ghee']],
  ['egg', ['egg']],
  ['milk', ['milk', 'cream', 'yogurt', 'yoghurt', 'kefir', 'custard']],
  ['bacon', ['bacon', 'ham', 'prosciutto', 'salami', 'pancetta']],
  ['chicken', ['chicken', 'turkey', 'duck', 'drumstick', 'wing']],
  ['meat_on_bone', ['rib', 'ribs', 'chop', 'lamb', 'sausage']],
  ['meat', ['beef', 'steak', 'mince', 'pork', 'meat', 'veal', 'brisket']],
  ['shrimp', ['prawn', 'shrimp', 'crab', 'lobster', 'mussel', 'squid', 'calamari']],
  ['fish', ['fish', 'salmon', 'tuna', 'cod', 'trout', 'barramundi', 'snapper', 'sardine', 'anchovy']],
  ['croissant', ['croissant', 'pastry']],
  ['baguette', ['baguette']],
  ['bagel', ['bagel']],
  ['flatbread', ['wrap', 'tortilla', 'pita', 'naan', 'flatbread']],
  ['bread', ['bread', 'loaf', 'roll', 'bun', 'toast', 'sourdough', 'muffin']],
  ['rice', ['rice', 'quinoa', 'couscous']],
  ['pasta', ['pasta', 'spaghetti', 'noodle', 'penne', 'macaroni', 'lasagne', 'lasagna']],
  ['honey', ['honey', 'jam', 'syrup']],
  ['chocolate', ['chocolate']],
  ['cookie', ['cookie', 'biscuit', 'cracker']],
  ['salt', ['salt', 'pepper', 'spice', 'seasoning']],
  ['chestnut', ['nut', 'almond', 'walnut', 'cashew', 'chestnut', 'pecan', 'hazelnut']],
  ['canned', ['can', 'tin', 'tinned', 'canned', 'sauce', 'paste', 'stock', 'jar']],
  ['coffee', ['coffee']],
  ['tea', ['tea']],
  ['wine', ['wine']],
  ['beer', ['beer', 'cider']],
  ['water', ['water', 'sparkling']],
  ['drink', ['soda', 'cola', 'lemonade', 'drink', 'kombucha']],
  ['salad', ['salad', 'coleslaw', 'slaw']],
  ['sandwich', ['sandwich']],
  ['pizza', ['pizza']],
  ['soup', ['soup', 'stew', 'curry', 'casserole', 'chili con carne']],
  ['leftovers', ['leftover', 'leftovers', 'takeaway', 'takeout']],
];

const BY_CATEGORY: Record<Category, FoodIcon> = {
  produce: 'leafy_green',
  dairy: 'milk',
  meat: 'meat',
  bakery: 'bread',
  pantry: 'canned',
  frozen: 'ice',
  drinks: 'drink',
  other: 'plate',
};

/** The icon for a food: by its name first, then by its category, then a plate. */
export function foodIconFor(name: string, category: string | null | undefined): FoodIcon {
  return iconByName(name) ?? BY_CATEGORY[(category ?? 'other') as Category] ?? 'plate';
}

function iconByName(name: string): FoodIcon | null {
  for (const [icon, words] of RULES) {
    if (words.some((w) => mentions(name, w))) return icon;
  }
  return null;
}

/** A recipe's picture: from its title ("Carrot salad"), else its first ingredient that is not a staple, else a plate. */
export function recipeIconFor(recipe: {
  title: string;
  ingredients: readonly { name: string; pantry?: boolean }[];
}): FoodIcon {
  const fromTitle = iconByName(recipe.title);
  if (fromTitle) return fromTitle;
  for (const i of recipe.ingredients) {
    const icon = i.pantry ? null : iconByName(i.name);
    if (icon) return icon;
  }
  return 'plate';
}

/** A picture key from storage or the app, checked against the list. Anything else means automatic (null). */
export function parseFoodIcon(value: unknown): FoodIcon | null {
  return typeof value === 'string' && (FOOD_ICONS as readonly string[]).includes(value) ? (value as FoodIcon) : null;
}

/** The picture to show for an item: the one a person chose, otherwise automatic from its name and category. */
export function itemIcon(item: { name: string; category: string | null; icon?: string | null }): FoodIcon {
  return parseFoodIcon(item.icon) ?? foodIconFor(item.name, item.category);
}
