// Household data for the signed-in user, plus every write the sign-up flow needs.
// Rules (what counts as answered, which step is next) come from @fresh/domain; this file only moves data.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  normaliseAvoidedFoods,
  onboardingStep,
  type Allergen,
  type Diet,
  type HealthCondition,
  type HealthGoal,
  type OnboardingStep,
  type Tastes,
} from '@fresh/domain';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/auth';
import type { Database, Json } from '@/lib/database.types';

type PersonRow = Database['public']['Tables']['household_people']['Row'];
type HealthRow = Database['public']['Tables']['person_health']['Row'];

export type Person = {
  id: string;
  userId: string | null;
  displayName: string;
  allergies: Allergen[];
  avoidedFoods: string[];
  diets: Diet[];
  safetyConfirmed: boolean;
  tastes: Tastes;
};

/** 'device' is a paired fridge screen (Milestone 7): it shows the fridge but answers for nobody. */
export type HouseholdRole = 'owner' | 'member' | 'device';

export type Health = { conditions: HealthCondition[]; goals: HealthGoal[]; dailyCalorieGoal: number | null };

export type HouseholdState = {
  loading: boolean;
  error: string | null;
  userId: string | null;
  displayName: string;
  showCalories: boolean;
  onboarded: boolean;
  household: { id: string; name: string; role: HouseholdRole } | null;
  /** Food running low goes on the shopping list by itself (decision 0026). Off by default; the owner switches it. */
  autoAddLowStock: boolean;
  people: Person[];
  /** Health rows the database lets this user see: their own, and (for owners) people without an account. */
  health: Record<string, Health>;
};

const empty: HouseholdState = {
  loading: true,
  error: null,
  userId: null,
  displayName: '',
  showCalories: true,
  onboarded: false,
  household: null,
  autoAddLowStock: false,
  people: [],
  health: {},
};

function toPerson(r: PersonRow): Person {
  const t = (r.tastes ?? {}) as Partial<Tastes>;
  return {
    id: r.id,
    userId: r.user_id,
    displayName: r.display_name,
    allergies: r.allergies as Allergen[],
    avoidedFoods: r.avoided_foods,
    diets: r.diets as Diet[],
    safetyConfirmed: r.safety_confirmed_at !== null,
    tastes: {
      cuisines: t.cuisines ?? [],
      staples: t.staples ?? [],
      styles: t.styles ?? [],
      flavours: t.flavours ?? [],
      cookTime: t.cookTime,
      confidence: t.confidence,
    },
  };
}

function toHealth(r: HealthRow): Health {
  return {
    conditions: r.health_conditions as HealthCondition[],
    goals: r.health_goals as HealthGoal[],
    dailyCalorieGoal: r.daily_calorie_goal,
  };
}

/** Throws a short, user-safe message. Error codes FR001 to FR004 come from migration 20261201020000. */
function check(error: { code?: string; message?: string } | null): void {
  if (!error) return;
  const byCode: Record<string, string> = {
    FR001: 'You are already in a household.',
    FR002: 'That invite code is not valid. It may have been used or expired. Ask for a new one.',
    FR003: 'Please check what you entered.',
    FR004: 'You are not allowed to do that.',
  };
  throw new Error(byCode[error.code ?? ''] ?? 'Something went wrong. Please try again.');
}

async function load(userId: string): Promise<HouseholdState> {
  const [profile, membership] = await Promise.all([
    supabase.from('profiles').select('display_name, show_calories, onboarded_at').eq('id', userId).maybeSingle(),
    supabase
      .from('household_members')
      .select('household_id, role, households(name)')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);
  check(profile.error);
  check(membership.error);
  const base: HouseholdState = {
    ...empty,
    loading: false,
    userId,
    displayName: profile.data?.display_name ?? '',
    showCalories: profile.data?.show_calories ?? true,
    onboarded: profile.data?.onboarded_at != null,
  };
  const m = membership.data;
  if (!m) return base;
  const [people, health, auto] = await Promise.all([
    supabase.from('household_people').select('*').eq('household_id', m.household_id).order('created_at'),
    supabase.from('person_health').select('*').eq('household_id', m.household_id),
    // Read on its own so a database without this column yet still loads the household (then it reads as off).
    supabase.from('households').select('auto_add_low_stock').eq('id', m.household_id).maybeSingle(),
  ]);
  check(people.error);
  check(health.error);
  return {
    ...base,
    household: { id: m.household_id, name: m.households?.name ?? '', role: m.role as HouseholdRole },
    autoAddLowStock: auto.data?.auto_add_low_stock === true,
    people: (people.data ?? []).map(toPerson),
    health: Object.fromEntries((health.data ?? []).map((h) => [h.person_id, toHealth(h)])),
  };
}

type Actions = {
  refresh: () => Promise<void>;
  createHousehold: (displayName: string) => Promise<string>;
  /** Owner only: the name shown on the fridge. */
  renameHousehold: (name: string) => Promise<void>;
  joinHousehold: (code: string, displayName: string) => Promise<void>;
  createInvite: () => Promise<string>;
  addPerson: (displayName: string) => Promise<void>;
  removePerson: (personId: string) => Promise<void>;
  saveDiets: (personId: string, diets: Diet[]) => Promise<void>;
  /** Saves the signed-in user's own diets (safe to call right after the household is created). */
  saveMyDiets: (diets: Diet[]) => Promise<void>;
  saveSafety: (personId: string, allergies: Allergen[], avoidedFoods: string[]) => Promise<void>;
  saveHealth: (personId: string, health: Health) => Promise<void>;
  saveShowCalories: (show: boolean) => Promise<void>;
  /** Owner only: whether food running low goes on the shopping list by itself. */
  saveAutoAddLowStock: (on: boolean) => Promise<void>;
  saveTastes: (personId: string, tastes: Tastes) => Promise<void>;
  finishOnboarding: () => Promise<void>;
};

type Derived = {
  me: Person | null;
  /** People this user answers for: themselves and anyone in the household without an account. */
  peopleIManage: Person[];
  /** People whose health this user may see and edit (matches the database rule). */
  healthPeople: Person[];
  step: OnboardingStep;
  /** This app is a paired fridge screen, not a person's phone. */
  isScreen: boolean;
};

const Ctx = createContext<(HouseholdState & Actions & Derived) | null>(null);

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const [state, setState] = useState<HouseholdState>(empty);

  const refresh = useCallback(async () => {
    if (!userId) {
      setState({ ...empty, loading: false });
      return;
    }
    try {
      setState(await load(userId));
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: (e as Error).message }));
    }
  }, [userId]);

  useEffect(() => {
    setState({ ...empty, loading: !!userId });
    void refresh();
  }, [userId, refresh]);

  const actions = useMemo<Actions>(() => {
    const householdId = () => {
      if (!state.household) throw new Error('No household yet.');
      return state.household.id;
    };
    return {
      refresh,
      async createHousehold(displayName) {
        const { data, error } = await supabase.rpc('create_household', { p_display_name: displayName });
        check(error);
        await refresh();
        return data as string;
      },
      async renameHousehold(name) {
        // Read the id fresh: this can run right after the household is created.
        const { data, error: e1 } = await supabase
          .from('household_members')
          .select('household_id')
          .eq('user_id', userId ?? '')
          .maybeSingle();
        check(e1);
        if (!data) return;
        const { error } = await supabase.from('households').update({ name }).eq('id', data.household_id);
        check(error);
        await refresh();
      },
      async joinHousehold(code, displayName) {
        const { error } = await supabase.rpc('join_household', { p_code: code, p_display_name: displayName });
        check(error);
        await refresh();
      },
      async createInvite() {
        const { data, error } = await supabase.rpc('create_invite', { p_household: householdId() });
        check(error);
        return data as string;
      },
      async addPerson(displayName) {
        const { error } = await supabase
          .from('household_people')
          .insert({ household_id: householdId(), display_name: displayName, created_by: userId });
        check(error);
        await refresh();
      },
      async removePerson(personId) {
        const { error } = await supabase.from('household_people').delete().eq('id', personId);
        check(error);
        await refresh();
      },
      async saveDiets(personId, diets) {
        const { error } = await supabase.from('household_people').update({ diets }).eq('id', personId);
        check(error);
        await refresh();
      },
      async saveMyDiets(diets) {
        const { error } = await supabase
          .from('household_people')
          .update({ diets })
          .eq('user_id', userId ?? '');
        check(error);
        await refresh();
      },
      async saveSafety(personId, allergies, avoidedFoods) {
        const { error } = await supabase
          .from('household_people')
          .update({
            allergies,
            avoided_foods: normaliseAvoidedFoods(avoidedFoods),
            safety_confirmed_at: new Date().toISOString(),
          })
          .eq('id', personId);
        check(error);
        await refresh();
      },
      async saveHealth(personId, health) {
        const { error } = await supabase.from('person_health').upsert({
          person_id: personId,
          household_id: householdId(),
          health_conditions: health.conditions,
          health_goals: health.goals,
          daily_calorie_goal: health.dailyCalorieGoal,
          updated_at: new Date().toISOString(),
        });
        check(error);
        await refresh();
      },
      async saveShowCalories(show) {
        const { error } = await supabase
          .from('profiles')
          .update({ show_calories: show })
          .eq('id', userId ?? '');
        check(error);
        await refresh();
      },
      async saveAutoAddLowStock(on) {
        const { data, error } = await supabase
          .from('households')
          .update({ auto_add_low_stock: on })
          .eq('id', householdId())
          .select('id');
        check(error);
        if (!data?.length) throw new Error('Only the household owner can change this.');
        await refresh();
      },
      async saveTastes(personId, tastes) {
        const { error } = await supabase
          .from('household_people')
          .update({ tastes: tastes as unknown as NonNullable<Json> })
          .eq('id', personId);
        check(error);
        await refresh();
      },
      async finishOnboarding() {
        const { error } = await supabase
          .from('profiles')
          .update({ onboarded_at: new Date().toISOString() })
          .eq('id', userId ?? '');
        check(error);
        await refresh();
      },
    };
  }, [refresh, state.household, userId]);

  const derived = useMemo<Derived>(() => {
    const me = state.people.find((p) => p.userId === state.userId) ?? null;
    const peopleIManage = state.people.filter((p) => p.userId === state.userId || p.userId === null);
    const healthPeople = state.people.filter(
      (p) => p.userId === state.userId || (p.userId === null && state.household?.role === 'owner'),
    );
    const isScreen = state.household?.role === 'device';
    // A screen has no person of its own, so it never goes through sign-up.
    const step = isScreen
      ? 'done'
      : onboardingStep({ hasHousehold: !!state.household, peopleIManage, onboarded: state.onboarded });
    return { me, peopleIManage, healthPeople, step, isScreen };
  }, [state]);

  return <Ctx.Provider value={{ ...state, ...actions, ...derived }}>{children}</Ctx.Provider>;
}

export function useHousehold() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useHousehold must be used inside HouseholdProvider');
  return v;
}
