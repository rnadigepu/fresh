// Safety filter for recipes. This is the most important code in the app: test it hardest.
// Rule: when in doubt, EXCLUDE. A missing recipe is an annoyance; a wrong suggestion can hurt someone.

export type Allergen =
  | 'peanuts' | 'tree_nuts' | 'milk' | 'eggs' | 'shellfish' | 'fish'
  | 'soy' | 'wheat' | 'sesame' | 'gluten';

export type Diet = 'vegetarian' | 'vegan' | 'gluten_free' | 'dairy_free' | 'halal' | 'low_carb';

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

export interface Recipe {
  id: string;
  title: string;
  ingredients: readonly RecipeIngredient[];
}

export type ExclusionReason =
  | { kind: 'allergen'; memberId: string; allergen: Allergen; ingredient: string }
  | { kind: 'unknown_allergens'; memberId: string; ingredient: string }
  | { kind: 'avoided_food'; memberId: string; food: string; ingredient: string }
  | { kind: 'diet'; memberId: string; diet: Diet; ingredient: string };

export interface FilterResult {
  safe: Recipe[];
  excluded: { recipe: Recipe; reasons: ExclusionReason[] }[];
}

const normalise = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Crude singular form so "mushrooms" matches "mushroom". */
const stem = (w: string) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);

function mentions(ingredientName: string, food: string): boolean {
  const ing = normalise(ingredientName).split(' ').map(stem);
  const words = normalise(food).split(' ').filter(Boolean).map(stem);
  if (words.length === 0) return false;
  // Every word of the avoided food must appear in the ingredient name.
  return words.every((w) => ing.includes(w));
}

export function reasonsFor(recipe: Recipe, members: readonly MemberProfile[]): ExclusionReason[] {
  const reasons: ExclusionReason[] = [];
  for (const m of members) {
    for (const ing of recipe.ingredients) {
      if (m.allergies.length > 0) {
        if (ing.allergens === undefined) {
          reasons.push({ kind: 'unknown_allergens', memberId: m.memberId, ingredient: ing.name });
        } else {
          for (const a of m.allergies) {
            // 'gluten' and 'wheat' are treated as overlapping on purpose.
            const hit = ing.allergens.includes(a) ||
              (a === 'gluten' && ing.allergens.includes('wheat')) ||
              (a === 'wheat' && ing.allergens.includes('gluten'));
            if (hit) reasons.push({ kind: 'allergen', memberId: m.memberId, allergen: a, ingredient: ing.name });
          }
        }
      }
      for (const food of m.avoidedFoods) {
        if (mentions(ing.name, food)) {
          reasons.push({ kind: 'avoided_food', memberId: m.memberId, food, ingredient: ing.name });
        }
      }
      for (const d of m.diets) {
        if (ing.compatibleDiets === undefined || !ing.compatibleDiets.includes(d)) {
          reasons.push({ kind: 'diet', memberId: m.memberId, diet: d, ingredient: ing.name });
        }
      }
    }
  }
  return reasons;
}

/** Keep only recipes that are safe for EVERY member of the household. */
export function filterRecipes(recipes: readonly Recipe[], members: readonly MemberProfile[]): FilterResult {
  const safe: Recipe[] = [];
  const excluded: FilterResult['excluded'] = [];
  for (const recipe of recipes) {
    const reasons = reasonsFor(recipe, members);
    if (reasons.length === 0) safe.push(recipe);
    else excluded.push({ recipe, reasons });
  }
  return { safe, excluded };
}
