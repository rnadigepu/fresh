// Display text for stored values. Copy only: the allowed values and rules live in @fresh/domain.
import type { Allergen, CookTime, CookingConfidence, Diet, HealthCondition } from '@fresh/domain';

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
};

export const conditionLabel: Record<HealthCondition, string> = {
  diabetes: 'Diabetes',
  high_blood_pressure: 'High blood pressure',
  high_cholesterol: 'High cholesterol',
  coeliac: 'Coeliac disease',
  kidney_disease: 'Kidney disease',
  pregnancy: 'Pregnancy',
  other: 'Other',
};

export const cookTimeLabel: Record<CookTime, string> = { '15': '15 min', '30': '30 min', '45_plus': '45+ min' };
export const confidenceLabel: Record<CookingConfidence, string> = {
  beginner: 'Beginner',
  home_cook: 'Home cook',
  confident: 'Confident',
};

// Suggestions shown as chips; people can add their own.
export const suggestedAvoidedFoods = ['Pork', 'Mushrooms', 'Coriander'];
export const cuisines = ['Italian', 'Indian', 'Mexican', 'Thai', 'Greek', 'Chinese'];
export const moreCuisines = ['Japanese', 'Middle Eastern', 'French', 'Korean', 'Spanish', 'Vietnamese'];
export const staples = ['Rice', 'Pasta', 'Eggs', 'Onions', 'Garlic', 'Milk', 'Beans'];
