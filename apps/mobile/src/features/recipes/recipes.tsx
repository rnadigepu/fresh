// Recipe ideas for the household, and the writes for cooking. The server makes and filters the ideas; this file
// checks and filters them AGAIN with the household's current answers before anything is shown (WORKFLOWS.md).
// Ideas load the first time the Recipes tab opens, not at app start, so nobody pays for unseen recipes.
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { randomUUID } from 'expo-crypto';
import {
  filterRecipes,
  householdSafetyComplete,
  normaliseRecipeResult,
  parseRecipeSearch,
  searchResults,
  searchWarning,
  type SearchWarning,
  type FullRecipe,
  type MemberProfile,
  type RecipeLine,
} from '@fresh/domain';
import { supabase } from '@/lib/supabase';
import { useHousehold } from '@/features/household/household';
import { useStock } from '@/features/stock/stock';

type Status = 'idle' | 'loading' | 'ready' | 'error' | 'safety_incomplete' | 'empty_fridge';

type RecipesState = {
  status: Status;
  error: string | null;
  recipes: FullRecipe[];
  mock: boolean;
  /** The cuisine picked for these ideas: a name, null for any cuisine, undefined while the picker shows. */
  cuisine: string | null | undefined;
  /** The dish the person searched for, or null. */
  search: string | null;
};

export type SearchedRecipe = { recipe: FullRecipe; warning: SearchWarning | null };

type RecipesApi = RecipesState & {
  /** Suggestions: ALWAYS safe for everyone (filterRecipes). Home, the tab bar and the door screen use only these. */
  recipes: FullRecipe[];
  /**
   * The dish the person searched for, as normally made, with a warning when it is not safe for everyone
   * (owner decision 0015). Only the Recipes tab and the recipe screens show it, always with the warning.
   */
  searched: SearchedRecipe[];
  /** False when a search found nothing named after the dish, so the closest dish is shown instead. */
  searchMatched: boolean;
  /** A recipe by id, from the suggestions or the search, with its warning (null when safe). */
  find: (id: string | undefined) => SearchedRecipe | undefined;
  /** Load ideas for a cuisine (null = any), cached on the server for the same fridge. `fresh` asks for new ideas. */
  load: (cuisine: string | null, fresh?: boolean) => Promise<void>;
  /** The recipe for a dish the person typed, as normally made (not filtered; see `searched`). */
  searchFor: (text: string, fresh?: boolean) => Promise<void>;
  /** Back to the cuisine picker. */
  chooseAgain: () => void;
  /** Everyone has answered the allergy questions; until then nothing is suggested. */
  safetyComplete: boolean;
  /** Take the ingredients out of the fridge in one transaction. Ids make a retry harmless. */
  cook: (cookId: string, lines: { entryId: string; itemId: string; deltaBase: number }[]) => Promise<void>;
  addToShopping: (lines: readonly RecipeLine[], recipeTitle: string) => Promise<void>;
};

const errorText: Record<string, string> = {
  not_signed_in: 'Please sign in again.',
  no_household: 'Set up your household first.',
  monthly_limit: 'Your household has reached this month’s limit for new recipe ideas.',
  too_fast: 'That was a lot in a few minutes. Please wait about 10 minutes and try again.',
  no_recipes: 'We could not find recipes that are safe for everyone with what is in your fridge. Try again later.',
  busy: 'Recipe ideas are busy right now. Please try again in a minute.',
  not_configured: 'Recipe ideas are not set up yet.',
  ai_unavailable: 'Recipe ideas are not available right now. Please try again shortly.',
};

const Ctx = createContext<RecipesApi | null>(null);

export function RecipesProvider({ children }: { children: ReactNode }) {
  const h = useHousehold();
  const stock = useStock();
  const householdId = h.household?.id ?? null;
  const [state, setState] = useState<RecipesState>({
    status: 'idle',
    error: null,
    recipes: [],
    mock: false,
    cuisine: undefined,
    search: null,
  });

  const members = useMemo<MemberProfile[]>(
    () =>
      h.people.map((p) => ({
        memberId: p.id,
        allergies: p.allergies,
        avoidedFoods: p.avoidedFoods,
        diets: p.diets,
      })),
    [h.people],
  );
  const safetyComplete = householdSafetyComplete(h.people);
  // Only the latest request may change the screen: a slow earlier reply must not replace newer ideas.
  const latest = useRef(0);

  const load = useCallback(
    async (cuisine: string | null, fresh = false, search: string | null = null) => {
      if (!householdId) return;
      const request = ++latest.current;
      setState((s) => ({
        ...s,
        status: 'loading',
        error: null,
        cuisine,
        search,
        // New ideas replace the old ones: clear them so the spinner shows while they are made.
        recipes: !fresh && s.cuisine === cuisine && s.search === search ? s.recipes : [],
      }));
      const { data, error } = await supabase.functions.invoke('recipes', {
        body: { refresh: fresh, cuisine, search },
      });
      if (request !== latest.current) return;
      if (error) {
        let code = 'ai_unavailable';
        try {
          const body = await (error as { context?: Response }).context?.json();
          if (body?.error) code = String(body.error);
        } catch {
          // keep the generic code
        }
        if (code === 'safety_incomplete' || code === 'empty_fridge') {
          setState({ status: code, error: null, recipes: [], mock: false, cuisine, search });
          return;
        }
        setState((s) => ({
          ...s,
          status: 'error',
          error: errorText[code] ?? 'Something went wrong. Please try again.',
        }));
        return;
      }
      const body = data as { batchId?: string; recipes?: unknown; mock?: boolean };
      // A searched dish never carries add-ons: it is not filtered (decision 0015).
      const clean = normaliseRecipeResult({ recipes: body.recipes }, String(body.batchId ?? 'local'), {
        addOns: !search,
      });
      setState({ status: 'ready', error: null, recipes: clean, mock: body.mock === true, cuisine, search });
    },
    [householdId],
  );

  const api = useMemo<RecipesApi>(() => {
    // Filter again with the answers as they are NOW: someone may have added an allergy since the ideas were made.
    const safe = safetyComplete ? filterRecipes(state.recipes, members).safe : [];
    // A search shows only the dish asked for, unfiltered but with a warning worked out from the answers as they are NOW.
    const picked = state.search ? searchResults(state.recipes, state.search) : { recipes: [], matched: true };
    const searched: SearchedRecipe[] = safetyComplete
      ? picked.recipes.map((recipe) => ({ recipe, warning: searchWarning(recipe, members) }))
      : [];
    // Suggestions never include an unsafe dish, searched or not.
    const recipes = state.search ? safe.filter((x) => searched.some((y) => y.recipe.id === x.id)) : safe;
    const status: Status = !safetyComplete && state.status !== 'idle' ? 'safety_incomplete' : state.status;
    return {
      ...state,
      status,
      recipes,
      searched,
      searchMatched: picked.matched,
      find: (id) => {
        const hit = searched.find((x) => x.recipe.id === id);
        if (hit) return hit;
        const recipe = recipes.find((x) => x.id === id);
        return recipe ? { recipe, warning: null } : undefined;
      },
      load: (cuisine, fresh) => load(cuisine, fresh, null),
      searchFor: async (text, fresh) => {
        const search = parseRecipeSearch(text);
        if (search) await load(null, fresh, search);
      },
      safetyComplete,
      chooseAgain: () =>
        setState({ status: 'idle', error: null, recipes: [], mock: false, cuisine: undefined, search: null }),
      async cook(cookId, lines) {
        if (!householdId) throw new Error('No household yet.');
        const { error } = await supabase.rpc('cook_recipe', {
          p_household: householdId,
          p_cook_id: cookId,
          p_lines: lines.map((l) => ({ entry_id: l.entryId, item_id: l.itemId, delta: l.deltaBase })),
        });
        if (error) {
          if (error.code === 'P0001')
            throw new Error('Something in the recipe ran out meanwhile. Pull down to refresh.');
          if (error.code === 'FR005')
            throw new Error('An ingredient is no longer in the fridge. Pull down to refresh.');
          if (/network|fetch/i.test(error.message ?? ''))
            throw new Error('No connection. Check your internet and try again.');
          throw new Error('Something went wrong. Please try again.');
        }
        await stock.refresh();
      },
      async addToShopping(lines, recipeTitle) {
        if (!householdId || lines.length === 0) return;
        const { error } = await supabase.from('shopping_items').insert(
          lines.map((l) => ({
            household_id: householdId,
            name: l.name.slice(0, 80),
            quantity_text: [
              l.quantity !== null && l.unit ? `${l.quantity} ${l.unit === 'each' ? '' : l.unit}`.trim() : null,
              `for ${recipeTitle}`,
            ]
              .filter(Boolean)
              .join(' · ')
              .slice(0, 120),
            source: 'recipe' as const,
          })),
        );
        if (error) throw new Error('Could not add to the shopping list. Please try again.');
        await stock.refresh();
      },
    };
  }, [state, members, safetyComplete, load, householdId, stock]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useRecipes(): RecipesApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRecipes must be used inside RecipesProvider');
  return v;
}

/** Fresh ids for one "I cooked this" attempt, so retrying the same attempt cannot deduct twice. */
export function newCookIds(lines: readonly { itemId: string }[]): { cookId: string; entryIds: string[] } {
  return { cookId: randomUUID(), entryIds: lines.map(() => randomUUID()) };
}
