// The 18 designed screens (DESIGN.md order), where each lives in the app, and its screenshot.
// Used by placeholder screens and the Milestone 0 preview menu. Delete the menu once screens are real.
import type { Href } from 'expo-router';

export type ScreenInfo = {
  n: number;
  title: string;
  href: Href;
  screenshot: string; // file in docs/design/screens/
  milestone: number;
  tab?: true; // lives in the bottom bar, so it needs no Back button
};

export const screens: ScreenInfo[] = [
  { n: 1, title: 'Welcome', href: '/welcome', screenshot: '01-Welcome.png', milestone: 1 },
  { n: 2, title: 'Interactive tour', href: '/tour', screenshot: '16-Tour.png', milestone: 5 },
  { n: 3, title: 'Household and diet', href: '/household', screenshot: '02-Household.png', milestone: 1 },
  { n: 4, title: 'Allergies and foods to avoid', href: '/allergies', screenshot: '03-Safety.png', milestone: 1 },
  { n: 5, title: 'Health needs', href: '/health', screenshot: '04-Health.png', milestone: 1 },
  { n: 6, title: 'Tastes and kitchen', href: '/tastes', screenshot: '05-Tastes.png', milestone: 1 },
  { n: 7, title: 'Home', href: '/', screenshot: '17-Dashboard.png', milestone: 2, tab: true },
  { n: 8, title: 'Scan your fridge', href: '/scan', screenshot: '06-Main.png', milestone: 3 },
  { n: 9, title: 'Receipt scan', href: '/receipt', screenshot: '07-Receipt.png', milestone: 3 },
  { n: 10, title: 'Fridge', href: '/fridge', screenshot: '08-Inventory.png', milestone: 2, tab: true },
  { n: 11, title: 'Update stock', href: '/stock/example', screenshot: '09-StockEdit.png', milestone: 2 },
  { n: 12, title: 'Recipe ideas', href: '/recipes', screenshot: '10-Recipes.png', milestone: 4, tab: true },
  { n: 13, title: 'Cook', href: '/recipe/example', screenshot: '11-Cook.png', milestone: 4 },
  { n: 14, title: 'Recipe steps', href: '/recipe/example/steps', screenshot: '12-Steps.png', milestone: 4 },
  { n: 15, title: 'Shopping list', href: '/shopping', screenshot: '13-Shopping.png', milestone: 2 },
  { n: 16, title: 'Savings and waste', href: '/savings', screenshot: '14-Savings.png', milestone: 5, tab: true },
  { n: 17, title: 'Upgrade', href: '/paywall', screenshot: '15-Paywall.png', milestone: 5 },
  { n: 18, title: 'Fridge screen mode', href: '/fridge-screen', screenshot: '18-FridgeScreen.png', milestone: 7 },
];

export function screenInfo(n: number): ScreenInfo {
  const s = screens.find((x) => x.n === n);
  if (!s) throw new Error(`Unknown screen ${n}`);
  return s;
}
