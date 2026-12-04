// Rules for recipe ideas and cooking. The AI's answer is untrusted input: it is checked and tidied here, then
// every recipe must also pass filterRecipes (allergens.ts) before anyone sees it. Pure: no clock, no network.
import { ALLERGENS, DIETS } from './profile.ts';
import type { AddOn, Allergen, Diet, Recipe, RecipeIngredient } from './allergens.ts';
import { isLow } from './ledger.ts';
import { matchExistingItem } from './scan.ts';
import { daysUntil, type StockItem } from './stock.ts';
import { dimensionOf, toBase, type Unit } from './units.ts';

const RECIPE_UNITS: readonly Unit[] = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'each'];
export const MAX_RECIPES = 8;
const MAX_INGREDIENTS = 20;
const MAX_STEPS = 12;
/** Optional extras per recipe (owner request 2026-12-05). */
export const MAX_ADD_ONS = 3;
const MAX_TIMER_SECONDS = 4 * 60 * 60;

export interface RecipeLine extends RecipeIngredient {
  /** null means "to taste" or "a pinch": shown, never deducted. */
  quantity: number | null;
  unit: Unit | null;
  /** The fridge item the model says this uses. Checked against the fridge before use. */
  itemId: string | null;
  /** Kitchen staple (salt, oil, pepper): not expected to be tracked in the fridge. */
  pantry: boolean;
}

export interface RecipeStep {
  title: string;
  text: string;
  /** Countdown for this step, if it has a wait ("cook for 2 minutes"). */
  timerSeconds: number | null;
}

/** A stock photo of a similar dish (owner decision 2026-12-03: Pexels). Never sent by the AI. */
export interface RecipePhoto {
  url: string;
  alt: string;
  photographer: string;
  /** The photo's page on Pexels, for the credit. */
  pageUrl: string;
}

export interface FullRecipe extends Recipe {
  minutes: number;
  servings: number;
  ingredients: RecipeLine[];
  steps: RecipeStep[];
  photo?: RecipePhoto;
  /** Optional extras to buy. Empty for a searched dish. Always passed through filterRecipes before showing. */
  addOns: AddOn[];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const text = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/**
 * A tag list from the model. Anything malformed means UNKNOWN (undefined), which the safety filter treats as
 * unsafe. Unknown words are dropped, so "mustard" (not tracked) does not hide the known ones.
 */
function tagList<T extends string>(v: unknown, allowed: readonly T[]): T[] | undefined {
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) return undefined;
  return [...new Set(v.filter((x): x is T => allowed.includes(x as T)))];
}

function cleanLine(raw: unknown): RecipeLine | null {
  if (!isObj(raw)) return null;
  const name = text(raw.name, 80);
  if (!name) return null;
  const q = num(raw.quantity);
  const unit = RECIPE_UNITS.includes(raw.unit as Unit) ? (raw.unit as Unit) : null;
  const quantity = q !== null && q > 0 && q < 100000 && unit ? q : null;
  return {
    name,
    quantity,
    unit: quantity === null ? null : unit,
    itemId: typeof raw.itemId === 'string' && raw.itemId ? raw.itemId : null,
    pantry: raw.pantry === true,
    allergens: tagList<Allergen>(raw.allergens, ALLERGENS),
    compatibleDiets: tagList<Diet>(raw.compatibleDiets, DIETS),
  };
}

function cleanAddOn(raw: unknown): AddOn | null {
  if (!isObj(raw)) return null;
  const name = text(raw.name, 60);
  if (!name) return null;
  return {
    name,
    why: text(raw.why, 80),
    allergens: tagList<Allergen>(raw.allergens, ALLERGENS),
    compatibleDiets: tagList<Diet>(raw.compatibleDiets, DIETS),
  };
}

function cleanStep(raw: unknown, i: number): RecipeStep | null {
  if (!isObj(raw)) return null;
  const body = text(raw.text, 600);
  if (!body) return null;
  const t = num(raw.timerSeconds);
  return {
    title: text(raw.title, 60) || `Step ${i + 1}`,
    text: body,
    timerSeconds: t !== null && t >= 10 && t <= MAX_TIMER_SECONDS ? Math.round(t) : null,
  };
}

const PHOTO_HOST = 'images.pexels.com';
const PAGE_HOST = 'www.pexels.com';

function httpsOn(v: unknown, host: string): string | null {
  if (typeof v !== 'string' || v.length > 500) return null;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.hostname === host && !u.username && !u.password ? u.toString() : null;
  } catch {
    return null;
  }
}

/** A recipe photo is kept only if the picture comes from Pexels' image server and the credit links to Pexels. */
export function cleanRecipePhoto(raw: unknown): RecipePhoto | undefined {
  if (!isObj(raw)) return undefined;
  const url = httpsOn(raw.url, PHOTO_HOST);
  const pageUrl = httpsOn(raw.pageUrl, PAGE_HOST);
  const photographer = text(raw.photographer, 60);
  if (!url || !pageUrl || !photographer) return undefined;
  return { url, pageUrl, photographer, alt: text(raw.alt, 120) };
}

/** Search words for a recipe photo: the title without brackets or "with ..." side dishes, which narrow too much. */
export function photoQuery(title: string): string {
  const main = title
    .replace(/\([^)]*\)/g, ' ')
    .split(/\s+with\s+/i)[0]!
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return main.slice(0, 60);
}

/**
 * Checks and tidies the model's answer. Recipes without ingredients or steps are dropped. A searched dish is not
 * filtered (decision 0015), so pass `addOns: false` for a search: it then never carries extras.
 */
export function normaliseRecipeResult(raw: unknown, batchId: string, opts: { addOns?: boolean } = {}): FullRecipe[] {
  const list = isObj(raw) && Array.isArray(raw.recipes) ? raw.recipes : [];
  const out: FullRecipe[] = [];
  for (const r of list) {
    if (!isObj(r)) continue;
    const title = text(r.title, 80);
    const ingredients = (Array.isArray(r.ingredients) ? r.ingredients : [])
      .slice(0, MAX_INGREDIENTS)
      .map(cleanLine)
      .filter((x): x is RecipeLine => x !== null);
    const steps = (Array.isArray(r.steps) ? r.steps : [])
      .slice(0, MAX_STEPS)
      .map(cleanStep)
      .filter((x): x is RecipeStep => x !== null);
    if (!title || ingredients.length === 0 || steps.length === 0) continue;
    const minutes = num(r.minutes);
    const servings = num(r.servings);
    const photo = cleanRecipePhoto(r.photo);
    const addOns =
      opts.addOns === false
        ? []
        : (Array.isArray(r.addOns) ? r.addOns : [])
            .map(cleanAddOn)
            .filter((x): x is AddOn => x !== null)
            .filter((x, i, all) => all.findIndex((y) => y.name.toLowerCase() === x.name.toLowerCase()) === i)
            .slice(0, MAX_ADD_ONS);
    out.push({
      ...(photo ? { photo } : {}),
      id: `${batchId}-${out.length}`,
      title,
      minutes: minutes !== null && minutes > 0 && minutes <= 600 ? Math.round(minutes) : 30,
      servings: servings !== null && servings >= 1 && servings <= 20 ? Math.round(servings) : 2,
      ingredients,
      steps,
      addOns,
    });
    if (out.length === MAX_RECIPES) break;
  }
  return out;
}

/** Diets every ingredient is tagged with. Display only; safety comes from filterRecipes. */
export function recipeDiets(recipe: FullRecipe): Diet[] {
  return DIETS.filter((d) => recipe.ingredients.every((i) => i.compatibleDiets?.includes(d)));
}

// ---------------------------------------------------------------------------
// Matching ingredients to the fridge
// ---------------------------------------------------------------------------
export type IngredientStatus =
  | 'have' // in the fridge, enough
  | 'short' // in the fridge, not enough
  | 'missing' // not in the fridge
  | 'pantry' // staple, not tracked
  | 'unmeasured'; // in the fridge, but no amount we can deduct ("to taste", or a unit that cannot convert)

export interface IngredientMatch {
  line: RecipeLine;
  item: StockItem | null;
  /** Amount needed in the item's base unit, when it can be worked out. */
  needBase: number | null;
  status: IngredientStatus;
}

export function matchIngredients(recipe: FullRecipe, items: readonly StockItem[]): IngredientMatch[] {
  return recipe.ingredients.map((line) => {
    const byId = line.itemId ? items.find((i) => i.id === line.itemId) : undefined;
    const item = byId ?? matchExistingItem(line.name, items);
    if (!item || item.balance <= 0) {
      return { line, item: item ?? null, needBase: null, status: line.pantry && !item ? 'pantry' : 'missing' };
    }
    if (line.quantity === null || line.unit === null || dimensionOf(line.unit) !== item.dimension) {
      return { line, item, needBase: null, status: 'unmeasured' };
    }
    const needBase = toBase(line.quantity, line.unit);
    return { line, item, needBase, status: item.balance + 1e-9 >= needBase ? 'have' : 'short' };
  });
}

/** How many ingredients you would need to buy ("Need 1"). */
export const needCount = (matches: readonly IngredientMatch[]) =>
  matches.filter((m) => m.status === 'missing' || m.status === 'short').length;

/**
 * The two lists a search result shows: fridge items the recipe uses ("You have") and ingredients to buy
 * ("You need": missing, or not enough). Kitchen staples are in neither. Each name once, in recipe order.
 */
export function haveAndNeed(matches: readonly IngredientMatch[]): { have: string[]; need: string[] } {
  const unique = (xs: string[]) => [...new Set(xs)];
  return {
    have: unique(
      matches.filter((m) => m.item && (m.status === 'have' || m.status === 'unmeasured')).map((m) => m.item!.name),
    ),
    need: unique(matches.filter((m) => m.status === 'missing' || m.status === 'short').map((m) => m.line.name)),
  };
}

// ---------------------------------------------------------------------------
// Ranking and quick filters
// ---------------------------------------------------------------------------
export interface RankedRecipe {
  recipe: FullRecipe;
  matches: IngredientMatch[];
  need: number;
  /** Fridge items this recipe uses that expire within the "soon" window, soonest first. */
  usesExpiring: StockItem[];
  /** How many different fridge items it uses. */
  usesItems: number;
}

/**
 * WORKFLOWS.md: expiring items first, then how much stock is used. Ties: fewer to buy, then quicker, then title.
 */
export function rankRecipes(
  recipes: readonly FullRecipe[],
  items: readonly StockItem[],
  today: string,
  soonDays = 3,
): RankedRecipe[] {
  const ranked = recipes.map((recipe) => {
    const matches = matchIngredients(recipe, items);
    const used = [
      ...new Map(
        matches.filter((m) => m.item && m.status !== 'missing').map((m) => [m.item!.id, m.item!] as const),
      ).values(),
    ];
    const days = (i: StockItem) => daysUntil(i.expiryDate, today);
    const usesExpiring = used
      .filter((i) => {
        const d = days(i);
        return d !== null && d <= soonDays;
      })
      .sort((a, b) => days(a)! - days(b)!);
    return { recipe, matches, need: needCount(matches), usesExpiring, usesItems: used.length };
  });
  const soonest = (r: RankedRecipe) =>
    r.usesExpiring.length ? daysUntil(r.usesExpiring[0]!.expiryDate, today)! : Number.POSITIVE_INFINITY;
  return ranked.sort(
    (a, b) =>
      b.usesExpiring.length - a.usesExpiring.length ||
      soonest(a) - soonest(b) ||
      b.usesItems - a.usesItems ||
      a.need - b.need ||
      a.recipe.minutes - b.recipe.minutes ||
      a.recipe.title.localeCompare(b.recipe.title),
  );
}

export type RecipeFilter = 'quick' | 'use_it_up' | 'have_all';
export const QUICK_MINUTES = 20;

export function applyRecipeFilters(ranked: readonly RankedRecipe[], filters: readonly RecipeFilter[]): RankedRecipe[] {
  return ranked.filter(
    (r) =>
      (!filters.includes('quick') || r.recipe.minutes <= QUICK_MINUTES) &&
      (!filters.includes('use_it_up') || r.usesExpiring.length > 0) &&
      (!filters.includes('have_all') || r.need === 0),
  );
}

/** The short reason on the best match card. */
export function bestMatchReason(r: RankedRecipe): string {
  if (r.usesExpiring.length > 0) return `uses ${r.usesExpiring[0]!.name.toLowerCase()} before it spoils`;
  if (r.need === 0) return 'you have everything';
  return `uses ${r.usesItems} of your items`;
}

// ---------------------------------------------------------------------------
// "I cooked this"
// ---------------------------------------------------------------------------
export interface CookChange {
  item: StockItem;
  beforeBase: number;
  afterBase: number;
  /** Drops to or below its low threshold, so it joins the shopping list. */
  becomesLow: boolean;
}

export interface CookPlan {
  /** One per fridge item, negative base amounts. Write them in ONE transaction. */
  lines: { itemId: string; deltaBase: number }[];
  changes: CookChange[];
  /** Ingredients that cannot be taken from the fridge: missing, or no amount we can deduct. */
  notDeducted: RecipeLine[];
}

/** What cooking takes from the fridge. Takes what is needed, never more than what is there. */
export function planRecipeCook(matches: readonly IngredientMatch[]): CookPlan {
  const need = new Map<string, { item: StockItem; base: number }>();
  const notDeducted: RecipeLine[] = [];
  for (const m of matches) {
    if (m.status === 'pantry') continue;
    if (!m.item || m.needBase === null || m.status === 'missing') {
      notDeducted.push(m.line);
      continue;
    }
    const prev = need.get(m.item.id);
    need.set(m.item.id, { item: m.item, base: (prev?.base ?? 0) + m.needBase });
  }
  const lines: CookPlan['lines'] = [];
  const changes: CookChange[] = [];
  for (const { item, base } of need.values()) {
    const take = Math.min(base, Math.max(item.balance, 0));
    if (take <= 0) continue;
    const afterBase = item.balance - take;
    lines.push({ itemId: item.id, deltaBase: -take });
    const info = { id: item.id, dimension: item.dimension, lowThreshold: item.lowThreshold };
    changes.push({
      item,
      beforeBase: item.balance,
      afterBase,
      becomesLow: !isLow(info, item.balance) && isLow(info, afterBase),
    });
  }
  return { lines, changes, notDeducted };
}

/** Format a countdown as m:ss. */
export function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Cuisines: the person picks one before seeing recipes
// ---------------------------------------------------------------------------
/** Shown first in sign-up step 4 and in the recipe picker. */
export const POPULAR_CUISINES = ['Italian', 'Indian', 'Mexican', 'Thai', 'Greek', 'Chinese'] as const;
/** Shown under "More". */
export const MORE_CUISINES = ['Japanese', 'Middle Eastern', 'French', 'Korean', 'Spanish', 'Vietnamese'] as const;
export const CUISINES: readonly string[] = [...POPULAR_CUISINES, ...MORE_CUISINES];

/** A cuisine from the app, checked against the known list. Anything else means "any cuisine" (null). */
export function parseCuisine(value: unknown): string | null {
  return typeof value === 'string' && CUISINES.includes(value) ? value : null;
}

export const MAX_RECIPE_SEARCH = 60;

/**
 * A dish the person typed ("butter chicken"), made safe to put in the prompt: letters, numbers, spaces and a few
 * marks only, one line, at most MAX_RECIPE_SEARCH characters. Empty or nothing usable means no search (null).
 * The answer still goes through filterRecipes like every other recipe.
 */
export function parseRecipeSearch(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const clean = value
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s'&,-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_RECIPE_SEARCH)
    .trim();
  return /[\p{L}]/u.test(clean) ? clean : null;
}

/** How many recipes a search shows: the one dish asked for (owner request 2026-12-03). */
export const SEARCH_RESULTS = 1;

const SEARCH_FILLER = new Set(['a', 'an', 'and', 'the', 'with', 'of', 'in', 'on', 'style', 'easy', 'recipe', 'recipes']);
const searchWords = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w && !SEARCH_FILLER.has(w))
    .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w));

/** True when the recipe's title names the searched dish: every main word of the search is in the title. */
export function recipeMatchesSearch(title: string, search: string): boolean {
  const want = searchWords(search);
  if (want.length === 0) return false;
  const have = searchWords(title);
  return want.every((w) => have.some((h) => closeSpelling(w, h)));
}

/** Letters you can change, add or drop and still mean the same word: none up to 4 letters, 1 up to 7, then 2. */
const allowedTypos = (word: string) => (word.length <= 4 ? 0 : word.length <= 7 ? 1 : 2);

/** "omlette" is "omelette", "panetone" is "panettone": a typed word within a few letters of the title's word. */
function closeSpelling(typed: string, word: string): boolean {
  if (typed === word) return true;
  const max = allowedTypos(typed);
  if (max === 0 || Math.abs(typed.length - word.length) > max) return false;
  // Edit distance, one row at a time.
  let prev = Array.from({ length: word.length + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    for (let j = 1; j <= word.length; j++) {
      const cost = typed[i - 1] === word[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + cost);
    }
    prev = row;
  }
  return prev[word.length]! <= max;
}

/**
 * What a search shows: the idea named after the dish, at most SEARCH_RESULTS. When none is (the dish was not
 * safe for everyone, or the model drifted), the closest ideas instead, and matched is false so the screen can say so.
 * Run AFTER filterRecipes: this picks among safe ideas, it never makes one safe.
 */
export function searchResults<T extends { title: string }>(
  recipes: readonly T[],
  search: string,
): { recipes: T[]; matched: boolean } {
  const named = recipes.filter((r) => recipeMatchesSearch(r.title, search));
  return named.length
    ? { recipes: named.slice(0, SEARCH_RESULTS), matched: true }
    : { recipes: recipes.slice(0, SEARCH_RESULTS), matched: false };
}

/**
 * The household's cuisines, most popular first (how many people picked it), then in list order.
 * Unknown names are ignored. Empty when nobody picked any.
 */
export function householdCuisines(people: readonly { tastes: { cuisines: readonly string[] } }[]): string[] {
  const votes = new Map<string, number>();
  for (const p of people) {
    for (const c of new Set(p.tastes.cuisines)) {
      if (CUISINES.includes(c)) votes.set(c, (votes.get(c) ?? 0) + 1);
    }
  }
  return [...votes.keys()].sort((a, b) => votes.get(b)! - votes.get(a)! || CUISINES.indexOf(a) - CUISINES.indexOf(b));
}

/**
 * Estimated value of the soon-to-expire food this recipe uses ("Saves $3.50"). Never more than is in the fridge.
 * 0 when nothing it uses is about to expire or has a price.
 */
export function rescueValueCents(r: RankedRecipe, unitPriceCents: ReadonlyMap<string, number | null>): number {
  const soon = new Set(r.usesExpiring.map((i) => i.id));
  const total = planRecipeCook(r.matches)
    .lines.filter((l) => soon.has(l.itemId))
    .reduce((sum, l) => sum + -l.deltaBase * (unitPriceCents.get(l.itemId) ?? 0), 0);
  return Math.round(total);
}
