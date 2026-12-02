// Display text for stored values. Copy only: the allowed values and rules live in @fresh/domain.
import type { Allergen, CookTime, CookingConfidence, Diet, HealthGoal, Location } from '@fresh/domain';
import { MORE_CUISINES, POPULAR_CUISINES } from '@fresh/domain';

export const allergenLabel: Record<Allergen, string> = {
  peanuts: 'Peanuts',
  tree_nuts: 'Tree nuts',
  milk: 'Milk',
  eggs: 'Eggs',
  shellfish: 'Shellfish',
  fish: 'Fish',
  soy: 'Soy',
  wheat: 'Wheat',
  sesame: 'Sesame',
  gluten: 'Gluten',
};

export const dietLabel: Record<Diet, string> = {
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  gluten_free: 'Gluten-free',
  dairy_free: 'Dairy-free',
  halal: 'Halal',
  low_carb: 'Low carb',
  no_red_meat: 'No red meat',
};

export const goalLabel: Record<HealthGoal, { label: string; detail: string }> = {
  low_sodium: { label: 'Low sodium', detail: 'Lighter salt and broths' },
  blood_sugar: { label: 'Blood sugar friendly', detail: 'Balanced carbs and higher fiber' },
  heart_healthy: { label: 'Heart healthy', detail: 'Lower saturated fats' },
  high_protein: { label: 'High protein', detail: 'Filling everyday meals' },
};

export const locationLabel: Record<Location, string> = {
  top_shelf: 'Top shelf',
  middle_shelf: 'Middle shelf',
  bottom_shelf: 'Bottom shelf',
  crisper: 'Crisper',
  meat_drawer: 'Meat drawer',
  door_rack: 'Door rack',
  freezer: 'Freezer',
  pantry: 'Pantry',
};

export const cookTimeLabel: Record<CookTime, string> = { '15': '15 min', '30': '30 min', '45_plus': '45+ min' };
export const confidenceLabel: Record<CookingConfidence, string> = {
  beginner: 'Beginner',
  home_cook: 'Home cook',
  confident: 'Confident',
};

// Suggestions shown as chips; people can add their own.
export const suggestedAvoidedFoods = ['Pork', 'Mushrooms', 'Coriander'];
// The cuisine lists live in @fresh/domain so the recipe server can check a chosen cuisine too.
export const cuisines: readonly string[] = POPULAR_CUISINES;
export const moreCuisines: readonly string[] = MORE_CUISINES;
export const staples = ['Rice', 'Pasta', 'Eggs', 'Onions', 'Garlic', 'Milk', 'Beans'];
