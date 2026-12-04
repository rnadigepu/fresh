// Which picture to show for a food. Pure: name and category in, icon key out.
// Every picture is from Food Icon Pack (CC BY 4.0): ingredients, dishes, drinks and kitchen things, keys generated
// by scripts/fetch-food-icons.mjs. One outline style everywhere (owner requests 2026-12-04 and 2026-12-05).
// Same whole-word matching as the allergy filter, so 'eggplant' is never an egg in either place.
import { mentions } from './allergens.ts';
import { DISH_ICONS, DRINK_ICONS, INGREDIENT_ICONS, UTENSIL_ICONS } from './food-icon-pack.generated.ts';
import type { Category } from './scan.ts';

export { DISH_ICONS, DRINK_ICONS, INGREDIENT_ICONS, UTENSIL_ICONS };

export const FOOD_ICONS = [...INGREDIENT_ICONS, ...DISH_ICONS, ...DRINK_ICONS, ...UTENSIL_ICONS] as const;
export type FoodIcon = (typeof FOOD_ICONS)[number];

// Pictures matched from a food's name. Kitchen things (pot, cup, fork) are only offered in the picker, so
// "Pot noodles" is never a pot.
const NAMED: readonly FoodIcon[] = [...INGREDIENT_ICONS, ...DISH_ICONS, ...DRINK_ICONS];

/**
 * Older keys that may be saved on items, and the pack picture that replaced each one. The first ones are
 * emoji the pack has under another name; the rest were coloured emoji with no exact pack picture, so each
 * maps to the closest one.
 */
export const LEGACY_ICONS: Readonly<Record<string, FoodIcon>> = {
  egg: 'eggs',
  grapes: 'grape',
  blueberries: 'blueberry',
  cherries: 'cherry',
  oyster: 'oysters',
  hot_pepper: 'chili_pepper',
  pea_pod: 'snap_peas',
  leafy_green: 'lettuce',
  beans: 'kidney_beans',
  olive: 'tapenade',
  herb: 'parsley',
  green_apple: 'apple',
  melon: 'honeydew',
  cheese: 'cheddar',
  custard: 'panna_cotta',
  meat: 'beef',
  meat_on_bone: 'beef_ribs',
  fish: 'whitefish',
  bread: 'cornbread',
  baguette: 'cornbread',
  croissant: 'cornbread',
  flatbread: 'cornbread',
  bagel: 'cornbread',
  pretzel: 'cornbread',
  waffle: 'waffles',
  cupcake: 'muffin_tin',
  doughnut: 'bundt_pan',
  cake: 'bundt_pan',
  pie: 'apple_pie',
  grain: 'flour',
  cereal: 'bowl',
  canned: 'can_opener',
  jar: 'food_storage_container',
  chestnut: 'hazelnuts',
  chocolate: 'chocolate_chips',
  cookie: 'baking_sheet',
  candy: 'sugar',
  popcorn: 'corn',
  ice: 'ice_cream_scoop',
  ice_cream: 'banana_split',
  juice: 'orange_juice',
  drink: 'drinking_glass',
  cocktail: 'martini',
  baby_bottle: 'water_bottle',
  salad: 'caesar_salad',
  sandwich: 'grilled_cheese',
  burger: 'hamburger',
  taco: 'tacos',
  falafel: 'hummus',
  dumpling: 'empanadas',
  fries: 'french_fries',
  soup: 'minestrone',
  leftovers: 'food_storage_container',
  plate: 'bowl',
};

// Names for pack icons whose file name is not the everyday name.
const LABELS: Partial<Record<FoodIcon, string>> = {
  cloves_spice: 'ground cloves',
  curry_paste_massaman: 'massaman curry paste',
  paneer_indian: 'paneer',
  seaweed_salad_veg: 'seaweed salad',
  steak_beef: 'beef steak',
  turmeric_root: 'turmeric root',
  wine_red: 'red wine',
  wine_white: 'white wine',
  bbq_sauce: 'barbecue sauce',
};

/** A short name for a picture, for the picker and screen readers. */
export function foodIconLabel(icon: FoodIcon): string {
  return LABELS[icon] ?? icon.replace(/_/g, ' ');
}

// Everyday names (mostly Australian and British) for pack icons, on top of each icon's own name.
const SYNONYMS: Partial<Record<FoodIcon, readonly string[]>> = {
  arugula: ['rocket'],
  baking_soda: ['bicarbonate of soda', 'bicarb soda'],
  bbq_sauce: ['bbq sauce'],
  beef_broth: ['beef stock'],
  beet: ['beetroot'],
  bok_choy: ['pak choy', 'pak choi'],
  cantaloupe: ['rockmelon'],
  chicken_broth: ['chicken stock'],
  chickpeas: ['garbanzo', 'garbanzo beans'],
  chili_pepper: ['chilli', 'chili', 'chillies', 'red chilli', 'green chilli'],
  cilantro: ['coriander', 'fresh coriander', 'coriander leaves'],
  cloves_spice: ['whole cloves'],
  cornstarch: ['cornflour', 'corn flour'],
  cream: ['single cream', 'pouring cream'],
  curry_paste_massaman: ['massaman paste', 'curry paste'],
  eggplant: ['aubergine'],
  flour: ['plain flour', 'all purpose flour', 'self raising flour'],
  ground_beef: ['mince', 'beef mince', 'minced beef'],
  ground_lamb: ['lamb mince', 'minced lamb'],
  ground_pork: ['pork mince', 'minced pork'],
  heavy_cream: ['double cream', 'thickened cream', 'whipping cream'],
  milk: ['rice milk', 'full cream milk', 'skim milk'],
  applesauce: ['apple sauce'],
  powdered_sugar: ['icing sugar'],
  scallion: ['spring onion', 'green onion'],
  snow_peas: ['mangetout', 'snow pea'],
  steak_beef: ['steak', 'rump', 'sirloin', 'scotch fillet'],
  sweet_potato: ['kumara'],
  turmeric_root: ['fresh turmeric'],
  vanilla_extract: ['vanilla', 'vanilla essence'],
  vegetable_stock: ['veggie stock', 'vegetable broth'],
  yogurt: ['yoghurt'],
  greek_yogurt: ['greek yoghurt', 'greek style yoghurt'],
  zucchini: ['courgette'],
};

// Older word lists, kept for everything the pack does not cover. Targets may be legacy keys (mapped above).
// PRIORITY runs before the pack's single-word names, so "orange juice" stays a juice box, not an orange.
const PRIORITY: readonly [string, readonly string[]][] = [
  ['sweet_potato', ['sweet potato', 'sweet potatoes', 'kumara', 'yam']],
  ['green_apple', ['green apple', 'granny smith']],
  ['ice_cream', ['ice cream', 'gelato', 'sorbet']],
  ['peanuts', ['peanut', 'peanut butter']],
  ['bell_pepper', ['capsicum', 'bell pepper', 'red pepper', 'green pepper', 'yellow pepper']],
  ['hot_pepper', ['chilli', 'chili', 'jalapeno']],
  ['coconut', ['coconut']],
  ['juice', ['juice', 'smoothie']],
  ['popcorn', ['popcorn']],
  ['jar', ['pickle', 'gherkin']],
  ['cookie', ['chocolate chip', 'choc chip']],
  ['fries', ['fries', 'chip', 'chips', 'wedges', 'hash brown']],
  ['champagne', ['champagne', 'prosecco', 'sparkling wine']],
  ['baby_bottle', ['formula', 'baby formula']],
];

// Run after the pack. First match wins.
const GENERAL: readonly [string, readonly string[]][] = [
  [
    'herb',
    [
      'herb',
      'parsley',
      'coriander',
      'cilantro',
      'basil',
      'mint',
      'dill',
      'rosemary',
      'thyme',
      'oregano',
      'sage',
      'chives',
    ],
  ],
  ['broccoli', ['broccoli', 'broccolini']],
  ['leafy_green', ['silverbeet', 'chard', 'greens', 'salad leaves', 'mesclun', 'cos', 'iceberg']],
  ['beans', ['bean', 'lentil', 'chickpea']],
  ['olive', ['olive']],
  ['melon', ['melon']],
  ['peach', ['nectarine']],
  ['orange', ['mandarin', 'tangerine', 'clementine']],
  ['grapes', ['raisin', 'sultana']],
  ['blueberries', ['berry', 'berries']],
  ['ice', ['ice']],
  ['cheese', ['cheese']],
  ['custard', ['custard', 'pudding']],
  ['chicken', ['drumstick', 'wing']],
  ['meat_on_bone', ['rib', 'ribs', 'chop', 'chops', 'cutlet']],
  ['meat', ['meat', 'brisket', 'mince']],
  ['lobster', ['crayfish']],
  ['squid', ['calamari']],
  ['oyster', ['pipi']],
  ['fish', ['fish', 'barramundi', 'snapper', 'fillet']],
  ['cupcake', ['cupcake', 'muffin']],
  ['doughnut', ['doughnut', 'donut']],
  ['cake', ['cake', 'cheesecake', 'brownie', 'sponge']],
  ['pie', ['pie', 'quiche', 'tart']],
  ['pancakes', ['pancake', 'crepe', 'pikelet']],
  ['waffle', ['waffle']],
  ['pretzel', ['pretzel']],
  ['kebab', ['kebab', 'gyro', 'souvlaki', 'shawarma', 'doner']],
  ['croissant', ['croissant', 'pastry']],
  ['baguette', ['baguette']],
  ['bagel', ['bagel']],
  ['flatbread', ['wrap', 'tortilla', 'pita', 'naan', 'flatbread']],
  ['bread', ['bread', 'loaf', 'roll', 'bun', 'toast', 'sourdough']],
  ['cereal', ['cereal', 'porridge', 'muesli', 'granola', 'oatmeal', 'cornflakes']],
  ['grain', ['oats', 'oat', 'wheat', 'semolina']],
  ['ramen', ['ramen', 'pho', 'noodle soup']],
  ['pasta', ['spaghetti', 'noodle', 'noodles', 'penne', 'macaroni', 'lasagne', 'fettuccine']],
  ['honey', ['jam', 'syrup']],
  ['chocolate', ['chocolate']],
  ['candy', ['lolly', 'lollies', 'candy', 'sweets', 'gummy', 'gummies', 'marshmallow']],
  ['cookie', ['cookie', 'biscuit', 'cracker']],
  ['salt', ['pepper', 'spice', 'seasoning']],
  ['chestnut', ['nut', 'nuts', 'chestnut']],
  ['jar', ['jar', 'chutney', 'relish']],
  ['canned', ['can', 'tin', 'tinned', 'canned', 'sauce', 'paste', 'stock']],
  ['beer', ['cider']],
  ['cocktail', ['vodka', 'gin', 'rum', 'whisky', 'whiskey', 'tequila', 'spirit', 'cocktail', 'liqueur']],
  ['water', ['sparkling']],
  ['drink', ['soda', 'cola', 'lemonade', 'drink', 'kombucha']],
  ['salad', ['salad', 'coleslaw', 'slaw']],
  ['sandwich', ['sandwich']],
  ['pizza', ['pizza']],
  ['burger', ['burger', 'hamburger', 'patty', 'patties']],
  ['hot_dog', ['hot dog', 'hotdog', 'frankfurt', 'frankfurter']],
  ['taco', ['taco']],
  ['burrito', ['burrito', 'enchilada', 'quesadilla']],
  ['falafel', ['falafel']],
  ['dumpling', ['dumpling', 'gyoza', 'wonton', 'dim sim', 'dim sum', 'bao']],
  ['sushi', ['sushi', 'sashimi']],
  ['curry', ['curry', 'dal', 'dhal', 'korma', 'tikka masala']],
  ['soup', ['soup', 'stew', 'casserole', 'chili con carne']],
  ['leftovers', ['leftover', 'leftovers', 'takeaway', 'takeout']],
];

const ICON_SET: ReadonlySet<string> = new Set(FOOD_ICONS);
const toIcon = (key: string): FoodIcon => {
  const icon = LEGACY_ICONS[key] ?? key;
  if (!ICON_SET.has(icon)) throw new Error(`Unknown food icon in rules: ${key}`);
  return icon as FoodIcon;
};

// Words as the matcher sees them (same simple plural rule as mentions()), to find where a word sits in a name.
const words = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));

// Plurals the simple "drop the s" rule misses: tomatoes, cherries, peaches.
const plural = (phrase: string) =>
  phrase
    .replace(/([^aeiou])y$/, '$1ies')
    .replace(/o$/, 'oes')
    .replace(/(ch|sh|x)$/, '$1es');

// Every pack icon by its own name and its everyday names, and their plurals.
const packPhrases: [FoodIcon, string][] = NAMED.flatMap((icon) =>
  [foodIconLabel(icon), ...(SYNONYMS[icon] ?? [])].flatMap((p): [FoodIcon, string][] =>
    plural(p) === p
      ? [[icon, p]]
      : [
          [icon, p],
          [icon, plural(p)],
        ],
  ),
);
const packWords = new Set(packPhrases.map(([, p]) => words(p).join(' ')));
// Older lists drop the words the pack now names itself, so the pack's own icon wins.
const legacy = (rules: readonly [string, readonly string[]][]) =>
  rules.map(([key, list]): [FoodIcon, string[]] => [
    toIcon(key),
    list.filter((p) => !packWords.has(words(p).join(' '))),
  ]);

// 1. Names of two or more words, longest first: "greek yogurt" before "yogurt", "red onion" before "onion".
const MULTI = packPhrases
  .filter(([, p]) => words(p).length > 1)
  .sort((a, b) => words(b[1]).length - words(a[1]).length);
// 2. Older rules that must beat the pack's single words.
const PRIORITY_RULES = legacy(PRIORITY);
// 3. The pack's single-word names. When a name has several, the last one wins ("dill pickles" is pickles).
const SINGLE = packPhrases
  .filter(([, p]) => words(p).length === 1)
  .map(([icon, p]): [FoodIcon, string, string] => [icon, p, words(p)[0] ?? p]);
// 4. Everything else, in order.
const GENERAL_RULES = legacy(GENERAL);

const PLATE = toIcon('plate');

// Older keys, mapped to pack pictures by toIcon below.
const CATEGORY_KEYS: Record<Category, string> = {
  produce: 'leafy_green',
  dairy: 'milk',
  meat: 'meat',
  bakery: 'bread',
  pantry: 'canned',
  frozen: 'ice',
  drinks: 'drink',
  other: 'plate',
};
const BY_CATEGORY = Object.fromEntries(Object.entries(CATEGORY_KEYS).map(([c, k]) => [c, toIcon(k)])) as Record<
  Category,
  FoodIcon
>;

/** The icon for a food: by its name first, then by its category, then a plate. */
export function foodIconFor(name: string, category: string | null | undefined): FoodIcon {
  return iconByName(name) ?? BY_CATEGORY[(category ?? 'other') as Category] ?? PLATE;
}

function iconByName(name: string): FoodIcon | null {
  for (const [icon, phrase] of MULTI) if (mentions(name, phrase)) return icon;
  for (const [icon, list] of PRIORITY_RULES) if (list.some((w) => mentions(name, w))) return icon;
  const nameWords = words(name);
  let best: FoodIcon | null = null;
  let bestAt = -1;
  for (const [icon, phrase, word] of SINGLE) {
    const at = nameWords.lastIndexOf(word);
    if (at > bestAt && mentions(name, phrase)) {
      best = icon;
      bestAt = at;
    }
  }
  if (best) return best;
  for (const [icon, list] of GENERAL_RULES) if (list.some((w) => mentions(name, w))) return icon;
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
  return PLATE;
}

/** A picture key from storage or the app, checked against the list. Older keys map to their new picture. Anything else means automatic (null). */
export function parseFoodIcon(value: unknown): FoodIcon | null {
  if (typeof value !== 'string') return null;
  if (ICON_SET.has(value)) return value as FoodIcon;
  return LEGACY_ICONS[value] ?? null;
}

/** The picture to show for an item: the one a person chose, otherwise automatic from its name and category. */
export function itemIcon(item: { name: string; category: string | null; icon?: string | null }): FoodIcon {
  return parseFoodIcon(item.icon) ?? foodIconFor(item.name, item.category);
}

/** Pictures whose name contains every word typed, best first (name starts with the words), for the picker. */
export function searchFoodIcons(query: string): FoodIcon[] {
  const q = words(query);
  if (q.length === 0) return [...FOOD_ICONS];
  const hits = FOOD_ICONS.filter((icon) => {
    const names = [foodIconLabel(icon), ...(SYNONYMS[icon] ?? [])].map(words);
    return names.some((n) => q.every((w) => n.some((x) => x.startsWith(w))));
  });
  const starts = (icon: FoodIcon) => (words(foodIconLabel(icon))[0]?.startsWith(q[0] ?? '') ? 0 : 1);
  return hits.sort((a, b) => starts(a) - starts(b) || foodIconLabel(a).localeCompare(foodIconLabel(b)));
}
