// Safety filter for recipes. This is the most important code in the app: test it hardest.
// Rule: when in doubt, EXCLUDE. A missing recipe is an annoyance; a wrong suggestion can hurt someone.

export type Allergen =
  'peanuts' | 'tree_nuts' | 'milk' | 'eggs' | 'shellfish' | 'fish' | 'soy' | 'wheat' | 'sesame' | 'gluten';

export type Diet = 'vegetarian' | 'vegan' | 'gluten_free' | 'dairy_free' | 'halal' | 'low_carb' | 'no_red_meat';

export interface MemberProfile {
  memberId: string;
  allergies: readonly Allergen[];
  /** Free-text foods to avoid, for example "mushrooms", "pork", "coriander". */
  avoidedFoods: readonly string[];
  diets: readonly Diet[];
}

export interface RecipeIngredient {
  name: string;
  /** Allergens this ingredient contains. `undefined` means UNKNOWN, which is treated as unsafe for allergic members. */
  allergens?: readonly Allergen[];
  /** Diet tags this ingredient is compatible with. `undefined` means unknown. */
  compatibleDiets?: readonly Diet[];
}

/**
 * An optional extra to buy that would make a fridge recipe better (owner request 2026-12-05). Never needed to cook
 * the recipe. Checked like an ingredient: an unsafe or unknown add-on is removed, the recipe stays.
 */
export interface AddOn extends RecipeIngredient {
  /** Why it helps, in a few words ("brighter flavour"). Checked for blocked words too. */
  why: string;
}

export interface Recipe {
  id: string;
  title: string;
  ingredients: readonly RecipeIngredient[];
  /** Method text. Checked too: a food named only in the steps ("serve with peanuts") still counts. */
  steps?: readonly { title?: string; text: string }[];
  /** Optional extras to buy. Not part of the recipe, so they never exclude it; filterRecipes removes unsafe ones. */
  addOns?: readonly AddOn[];
}

export type ExclusionReason =
  | { kind: 'allergen'; memberId: string; allergen: Allergen; ingredient: string }
  | { kind: 'unknown_allergens'; memberId: string; ingredient: string }
  | { kind: 'avoided_food'; memberId: string; food: string; ingredient: string }
  | { kind: 'diet'; memberId: string; diet: Diet; ingredient: string }
  /** The title or a step names an allergen word, an avoided food, or a food that breaks a diet. */
  | { kind: 'mentioned_in_text'; memberId: string; food: string; text: string };

export interface FilterResult<R extends Recipe = Recipe> {
  safe: R[];
  excluded: { recipe: R; reasons: ExclusionReason[] }[];
}

// Words that always mean an allergen, whatever the model's tags say. A false alarm ("almond milk" for a milk
// allergy) only hides a recipe; a missed one can hurt someone. Matched as whole words, plurals included.
const ALLERGEN_WORDS: Record<Allergen, readonly string[]> = {
  peanuts: ['peanut', 'groundnut', 'satay'],
  tree_nuts: [
    'nut',
    'almond',
    'walnut',
    'cashew',
    'pecan',
    'hazelnut',
    'pistachio',
    'macadamia',
    'praline',
    'marzipan',
    'pesto',
    'nutella',
  ],
  milk: [
    'milk',
    'butter',
    'cream',
    'cheese',
    'yogurt',
    'yoghurt',
    'ghee',
    'whey',
    'casein',
    'parmesan',
    'cheddar',
    'mozzarella',
    'feta',
    'ricotta',
    'halloumi',
    'paneer',
    'custard',
    'buttermilk',
  ],
  eggs: ['egg', 'mayonnaise', 'mayo', 'meringue', 'aioli', 'omelette', 'frittata'],
  shellfish: [
    'shellfish',
    'shrimp',
    'prawn',
    'crab',
    'lobster',
    'scallop',
    'mussel',
    'clam',
    'oyster',
    'crayfish',
    'squid',
    'calamari',
    'octopus',
  ],
  fish: [
    'fish',
    'salmon',
    'tuna',
    'cod',
    'anchovy',
    'anchovies',
    'sardine',
    'mackerel',
    'trout',
    'haddock',
    'snapper',
    'barramundi',
    'tilapia',
  ],
  soy: ['soy', 'soya', 'tofu', 'edamame', 'tempeh', 'miso', 'tamari'],
  wheat: [
    'wheat',
    'flour',
    'bread',
    'breadcrumb',
    'pasta',
    'spaghetti',
    'noodle',
    'couscous',
    'tortilla',
    'wrap',
    'semolina',
    'bulgur',
    'pastry',
    'cracker',
  ],
  gluten: ['gluten', 'barley', 'rye', 'spelt', 'seitan'],
  sesame: ['sesame', 'tahini', 'hummus'],
};

/** Words for each allergy. Gluten includes every wheat word (they overlap on purpose). */
function allergenWords(a: Allergen): readonly string[] {
  return a === 'gluten' ? [...ALLERGEN_WORDS.gluten, ...ALLERGEN_WORDS.wheat] : ALLERGEN_WORDS[a];
}

const MEAT_WORDS = [
  'meat',
  'beef',
  'steak',
  'mince',
  'pork',
  'bacon',
  'ham',
  'sausage',
  'salami',
  'chorizo',
  'pepperoni',
  'prosciutto',
  'chicken',
  'turkey',
  'duck',
  'lamb',
  'mutton',
  'goat',
  'veal',
  'venison',
  'gelatine',
  'gelatin',
  'lard',
];

const RED_MEAT_WORDS = ['meat', 'beef', 'steak', 'mince', 'pork', 'bacon', 'ham', 'sausage', 'salami', 'chorizo',
  'pepperoni', 'prosciutto', 'lamb', 'mutton', 'goat', 'veal', 'venison'];

/** Words that break a diet whatever the model's diet tags say. Low carb has no reliable word list. */
const DIET_CONFLICT_WORDS: Record<Diet, readonly string[]> = {
  vegetarian: [...MEAT_WORDS, ...ALLERGEN_WORDS.fish, ...ALLERGEN_WORDS.shellfish],
  vegan: [
    ...MEAT_WORDS,
    ...ALLERGEN_WORDS.fish,
    ...ALLERGEN_WORDS.shellfish,
    ...ALLERGEN_WORDS.milk,
    ...ALLERGEN_WORDS.eggs,
    'honey',
  ],
  gluten_free: allergenWords('gluten'),
  dairy_free: ALLERGEN_WORDS.milk,
  halal: [
    'pork',
    'bacon',
    'ham',
    'lard',
    'prosciutto',
    'salami',
    'chorizo',
    'pepperoni',
    'gelatine',
    'gelatin',
    'wine',
    'beer',
    'rum',
    'brandy',
    'alcohol',
    'mirin',
  ],
  low_carb: [],
  // Poultry and fish are fine. 'mince' and 'meat' alone are ambiguous, so they count.
  no_red_meat: RED_MEAT_WORDS,
};

const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Crude singular form so "mushrooms" matches "mushroom". */
const stem = (w: string) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);

/** True when every word of `food` appears as a whole word in `text` (case and plurals ignored). */
export function mentions(text: string, food: string): boolean {
  const ing = normalise(text).split(' ').map(stem);
  const words = normalise(food).split(' ').filter(Boolean).map(stem);
  if (words.length === 0) return false;
  // Every word of the avoided food must appear in the text.
  return words.every((w) => ing.includes(w));
}

export function reasonsFor(recipe: Recipe, members: readonly MemberProfile[]): ExclusionReason[] {
  const reasons: ExclusionReason[] = [];
  const texts = [recipe.title, ...(recipe.steps ?? []).flatMap((s) => [s.title ?? '', s.text])].filter(Boolean);
  for (const m of members) {
    // Everything this member must not eat, as words to look for in the title and steps.
    const blocked = [
      ...m.allergies.flatMap(allergenWords),
      ...m.avoidedFoods,
      ...m.diets.flatMap((d) => DIET_CONFLICT_WORDS[d]),
    ];
    for (const ing of recipe.ingredients) {
      if (m.allergies.length > 0) {
        if (ing.allergens === undefined) {
          reasons.push({ kind: 'unknown_allergens', memberId: m.memberId, ingredient: ing.name });
        } else {
          for (const a of m.allergies) {
            // 'gluten' and 'wheat' are treated as overlapping on purpose.
            const hit =
              ing.allergens.includes(a) ||
              (a === 'gluten' && ing.allergens.includes('wheat')) ||
              (a === 'wheat' && ing.allergens.includes('gluten'));
            if (hit) reasons.push({ kind: 'allergen', memberId: m.memberId, allergen: a, ingredient: ing.name });
          }
        }
        // The name wins over the tags: "cheddar" tagged allergen-free is still milk.
        for (const a of m.allergies) {
          const tagged = (ing.allergens ?? []).includes(a);
          if (!tagged && allergenWords(a).some((w) => mentions(ing.name, w))) {
            reasons.push({ kind: 'allergen', memberId: m.memberId, allergen: a, ingredient: ing.name });
          }
        }
      }
      for (const food of m.avoidedFoods) {
        if (mentions(ing.name, food)) {
          reasons.push({ kind: 'avoided_food', memberId: m.memberId, food, ingredient: ing.name });
        }
      }
      for (const d of m.diets) {
        const untagged = ing.compatibleDiets === undefined || !ing.compatibleDiets.includes(d);
        // Same here: "chicken" tagged vegetarian still breaks a vegetarian diet.
        if (untagged || DIET_CONFLICT_WORDS[d].some((w) => mentions(ing.name, w))) {
          reasons.push({ kind: 'diet', memberId: m.memberId, diet: d, ingredient: ing.name });
        }
      }
    }
    for (const text of texts) {
      const food = blocked.find((f) => mentions(text, f));
      if (food) reasons.push({ kind: 'mentioned_in_text', memberId: m.memberId, food, text });
    }
  }
  return reasons;
}

/** An add-on is safe only if it, and the words saying why, are safe for every member. Unknown allergens: unsafe. */
export function safeAddOns(addOns: readonly AddOn[], members: readonly MemberProfile[]): AddOn[] {
  return addOns.filter(
    (a) => reasonsFor({ id: 'add-on', title: a.name, ingredients: [a], steps: [{ text: a.why }] }, members).length === 0,
  );
}

/**
 * Keep only recipes that are safe for EVERY member of the household. A kept recipe keeps only its safe add-ons;
 * an unsafe add-on never hides the recipe it belongs to.
 */
export function filterRecipes<R extends Recipe>(
  recipes: readonly R[],
  members: readonly MemberProfile[],
): FilterResult<R> {
  const safe: R[] = [];
  const excluded: FilterResult<R>['excluded'] = [];
  for (const recipe of recipes) {
    const reasons = reasonsFor(recipe, members);
    if (reasons.length > 0) excluded.push({ recipe, reasons });
    else if (recipe.addOns?.length) safe.push({ ...recipe, addOns: safeAddOns(recipe.addOns, members) });
    else safe.push(recipe);
  }
  return { safe, excluded };
}

/**
 * Why a recipe the person SEARCHED FOR is not safe for everyone, grouped for a warning. Owner decision
 * 2026-12-03 (docs/decisions/0015): a searched dish shows as it is normally made, with this warning, instead of
 * being hidden. Suggestions the app makes itself still go through filterRecipes. null means safe for everyone.
 * No member names or ids: only the foods, diets and ingredients involved.
 */
export interface SearchWarning {
  /** Allergens in the recipe that someone is allergic to. */
  allergens: Allergen[];
  /** Foods someone avoids, found in an ingredient or the text. */
  foods: string[];
  /** Diets the recipe breaks. */
  diets: Diet[];
  /** Ingredients whose allergen information is missing, so they may contain an allergen. */
  unknown: string[];
}

export function searchWarning(recipe: Recipe, members: readonly MemberProfile[]): SearchWarning | null {
  const reasons = reasonsFor(recipe, members);
  if (reasons.length === 0) return null;
  const allergens = new Set<Allergen>();
  const foods = new Set<string>();
  const diets = new Set<Diet>();
  const unknown = new Set<string>();
  const allergenIds = new Set<string>(members.flatMap((m) => m.allergies));
  for (const r of reasons) {
    if (r.kind === 'allergen') allergens.add(r.allergen);
    else if (r.kind === 'unknown_allergens') unknown.add(r.ingredient);
    else if (r.kind === 'diet') diets.add(r.diet);
    else if (r.kind === 'avoided_food') foods.add(r.food);
    else {
      // A word in the title or steps: an allergen word ("peanut") counts under its allergen, anything else as a food.
      const allergen = [...allergenIds].find((x) => allergenWords(x as Allergen).includes(r.food)) as Allergen | undefined;
      if (allergen) allergens.add(allergen);
      else foods.add(r.food);
    }
  }
  return { allergens: [...allergens], foods: [...foods], diets: [...diets], unknown: [...unknown] };
}
