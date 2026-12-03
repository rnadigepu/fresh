// Sign-up and household profile rules. Pure: no clock, no network, no UI.
import type { Allergen, Diet } from './allergens.ts';

/** Display order for allergy chips. Must match the database check in the init migration. */
export const ALLERGENS: readonly Allergen[] = [
  'peanuts',
  'tree_nuts',
  'milk',
  'eggs',
  'shellfish',
  'fish',
  'soy',
  'wheat',
  'sesame',
  'gluten',
];

export const DIETS: readonly Diet[] = [
  'vegetarian',
  'vegan',
  'gluten_free',
  'dairy_free',
  'halal',
  'low_carb',
  'no_red_meat',
];

/** Optional, sensitive. Must match the person_health check in migration 20261201020000. */
export type HealthCondition =
  'diabetes' | 'high_blood_pressure' | 'high_cholesterol' | 'coeliac' | 'kidney_disease' | 'pregnancy' | 'other';
export const HEALTH_CONDITIONS: readonly HealthCondition[] = [
  'diabetes',
  'high_blood_pressure',
  'high_cholesterol',
  'coeliac',
  'kidney_disease',
  'pregnancy',
  'other',
];

/**
 * Optional nutrition goals (owner decision 2026-12-03). Private to the person, and NOT sent to the AI, so they do
 * not change recipes yet. Not medical advice. Must match the person_health check in migration 20261208010000.
 */
export type HealthGoal = 'low_sodium' | 'blood_sugar' | 'heart_healthy' | 'high_protein';
export const HEALTH_GOALS: readonly HealthGoal[] = ['low_sodium', 'blood_sugar', 'heart_healthy', 'high_protein'];

/** How people like to cook, and flavours. Preferences for recipe ideas only; diets and allergies are enforced. */
export const COOKING_STYLES = [
  'Quick 15-min',
  'Budget-friendly',
  'One-pan meals',
  'Kid-friendly',
  'Batch prep',
] as const;
export const FLAVOURS = ['Comfort food', 'Spicy', 'High-fiber'] as const;

/** Keeps only known values, once each: anything else never reaches the AI. */
export function knownOnly<T extends string>(values: unknown, allowed: readonly T[]): T[] {
  return Array.isArray(values) ? allowed.filter((a) => values.includes(a)) : [];
}

export const CALORIE_GOAL_PRESETS = [1600, 2000, 2400] as const;

export type CookTime = '15' | '30' | '45_plus';
export type CookingConfidence = 'beginner' | 'home_cook' | 'confident';
export interface Tastes {
  cuisines: string[];
  staples: string[];
  styles?: string[];
  flavours?: string[];
  cookTime?: CookTime;
  confidence?: CookingConfidence;
}

export const MAX_AVOIDED_FOODS = 30;
const MAX_FOOD_LENGTH = 40;

// ---------------------------------------------------------------------------
// Safety answers (allergies and foods to avoid) are REQUIRED, with an explicit "none" option.
// An empty list on its own means "not answered", never "no allergies".
// ---------------------------------------------------------------------------
export interface SafetyAnswers {
  allergies: readonly Allergen[];
  noAllergies: boolean;
  avoidedFoods: readonly string[];
  nothingToAvoid: boolean;
}

export type SafetyProblem =
  | 'allergies_unanswered'
  | 'allergies_conflict'
  | 'unknown_allergen'
  | 'avoided_unanswered'
  | 'avoided_conflict'
  | 'too_many_avoided';

export function validateSafetyAnswers(a: SafetyAnswers): SafetyProblem[] {
  const problems: SafetyProblem[] = [];
  if (a.allergies.length === 0 && !a.noAllergies) problems.push('allergies_unanswered');
  if (a.allergies.length > 0 && a.noAllergies) problems.push('allergies_conflict');
  if (a.allergies.some((x) => !ALLERGENS.includes(x))) problems.push('unknown_allergen');
  const foods = normaliseAvoidedFoods(a.avoidedFoods);
  if (foods.length === 0 && !a.nothingToAvoid) problems.push('avoided_unanswered');
  if (foods.length > 0 && a.nothingToAvoid) problems.push('avoided_conflict');
  if (foods.length > MAX_AVOIDED_FOODS) problems.push('too_many_avoided');
  return problems;
}

/** "None" is exclusive: choosing it clears allergies, choosing an allergy clears it. Deselecting returns to unanswered. */
export function toggleAllergy(
  s: { allergies: readonly Allergen[]; noAllergies: boolean },
  choice: Allergen | 'none',
): { allergies: Allergen[]; noAllergies: boolean } {
  if (choice === 'none') return { allergies: [], noAllergies: !s.noAllergies };
  const has = s.allergies.includes(choice);
  const allergies = has ? s.allergies.filter((x) => x !== choice) : [...s.allergies, choice];
  return { allergies: ALLERGENS.filter((x) => allergies.includes(x)), noAllergies: false };
}

/** Trim, collapse spaces, cap length, drop empties and case-insensitive duplicates (first spelling wins). */
export function normaliseAvoidedFoods(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const food = raw.replace(/\s+/g, ' ').trim().slice(0, MAX_FOOD_LENGTH).trim();
    const key = food.toLowerCase();
    if (!food || seen.has(key)) continue;
    seen.add(key);
    out.push(food);
  }
  return out;
}

export function normaliseDisplayName(input: string): string | null {
  const name = input.replace(/\s+/g, ' ').trim();
  return name.length >= 1 && name.length <= 60 ? name : null;
}

// ---------------------------------------------------------------------------
// Invite codes: 8 characters from the same 32-symbol alphabet the server uses (no 0/O, no 1/I).
// ---------------------------------------------------------------------------
export const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;

export function normaliseInviteCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== INVITE_CODE_LENGTH) return null;
  for (const ch of code) if (!INVITE_ALPHABET.includes(ch)) return null;
  return code;
}

export function formatInviteCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

// ---------------------------------------------------------------------------
// Which sign-up step to show. Steps 3 and 4 are optional but shown once; safety is required for everyone
// the user manages (themselves and people without an account), even after onboarding is finished.
// ---------------------------------------------------------------------------
export type OnboardingStep = 'household' | 'safety' | 'health' | 'done';

export interface OnboardingState {
  hasHousehold: boolean;
  peopleIManage: readonly { safetyConfirmed: boolean }[];
  onboarded: boolean;
}

export function onboardingStep(s: OnboardingState): OnboardingStep {
  if (!s.hasHousehold) return 'household';
  if (s.peopleIManage.some((p) => !p.safetyConfirmed)) return 'safety';
  if (!s.onboarded) return 'health';
  return 'done';
}

/** Recipes may only be suggested once every person in the household has answered the safety questions. */
export function householdSafetyComplete(people: readonly { safetyConfirmed: boolean }[]): boolean {
  return people.length > 0 && people.every((p) => p.safetyConfirmed);
}
