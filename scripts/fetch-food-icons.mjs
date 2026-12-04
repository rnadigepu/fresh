// Downloads the food pictures and generates the modules the app and the domain package import.
//   1. Food Icon Pack (https://foodiconpack.com), CC BY 4.0: all ingredient icons, pinned to one commit.
//      These are the main set (owner request 2026-12-04). Attribution is shown in Settings.
//   2. Microsoft Fluent Emoji, Flat style (MIT, https://github.com/microsoft/fluentui-emoji): only for foods the
//      pack has no ingredient icon for (bread, sweets, meals, containers, generic categories).
// Re-run:  node scripts/fetch-food-icons.mjs
// Output:
//   packages/domain/src/food-icon-pack.generated.ts   the pack's icon keys
//   apps/mobile/src/features/stock/food-icons.generated.ts   every picture as SVG text
//   apps/mobile/assets/food/  Fluent reference copies and LICENSE.md
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const PACK_COMMIT = '4f1b6ee602b0f038f7b897cd09b17629478ac7bd';
const PACK_TREE = `https://api.github.com/repos/michaelbollin/food-icons/git/trees/${PACK_COMMIT}?recursive=1`;
const PACK_RAW = `https://raw.githubusercontent.com/michaelbollin/food-icons/${PACK_COMMIT}/icons/ingredients/svg`;
const FLUENT_RAW = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets';

// Fluent keys that the pack replaces under another name (see LEGACY_ICONS in packages/domain/src/food-icons.ts).
const REPLACED = new Set(['egg', 'grapes', 'blueberries', 'cherries', 'oyster', 'hot_pepper', 'pea_pod', 'wine']);

// key used in the app -> Fluent Emoji folder name. Only foods the pack has no ingredient icon for.
const FLUENT = {
  leafy_green: 'Leafy green',
  beans: 'Beans',
  olive: 'Olive',
  herb: 'Herb',
  green_apple: 'Green apple',
  melon: 'Melon',
  cheese: 'Cheese wedge',
  custard: 'Custard',
  meat: 'Cut of meat',
  meat_on_bone: 'Meat on bone',
  fish: 'Fish',
  bread: 'Bread',
  baguette: 'Baguette bread',
  croissant: 'Croissant',
  flatbread: 'Flatbread',
  bagel: 'Bagel',
  pretzel: 'Pretzel',
  pancakes: 'Pancakes',
  waffle: 'Waffle',
  cupcake: 'Cupcake',
  doughnut: 'Doughnut',
  cake: 'Shortcake',
  pie: 'Pie',
  grain: 'Sheaf of rice',
  cereal: 'Bowl with spoon',
  canned: 'Canned food',
  jar: 'Jar',
  chestnut: 'Chestnut',
  chocolate: 'Chocolate bar',
  cookie: 'Cookie',
  candy: 'Candy',
  popcorn: 'Popcorn',
  ice: 'Ice',
  ice_cream: 'Ice cream',
  juice: 'Beverage box',
  drink: 'Cup with straw',
  champagne: 'Bottle with popping cork',
  cocktail: 'Cocktail glass',
  baby_bottle: 'Baby bottle',
  salad: 'Green salad',
  sandwich: 'Sandwich',
  pizza: 'Pizza',
  burger: 'Hamburger',
  hot_dog: 'Hot dog',
  taco: 'Taco',
  burrito: 'Burrito',
  kebab: 'Stuffed flatbread',
  falafel: 'Falafel',
  dumpling: 'Dumpling',
  sushi: 'Sushi',
  curry: 'Curry rice',
  ramen: 'Steaming bowl',
  fries: 'French fries',
  soup: 'Pot of food',
  leftovers: 'Takeout box',
  plate: 'Fork and knife with plate',
};

const failed = [];
async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

// The pack's icons are outline paths in one near-black colour on a 2048 box. Keep the shapes, round the
// coordinates (invisible at app sizes, about half the size) and draw them in the colour the app passes in.
// Extra outline width in the 2048 box, so the thin lines read at small tile sizes (owner request 2026-12-05).
const BOLD = 56;

function packSvg(key, svg) {
  const paths = [
    ...svg.matchAll(/<path d="([^"]+)" fill="rgb\((\d+),(\d+),(\d+)\)" transform="translate\(0,0\)"><\/path>/g),
  ];
  const others = (svg.match(/<[a-z]+/g) ?? []).filter((t) => t !== '<svg' && t !== '<path');
  if (
    !svg.includes('viewBox="0 0 2048 2048"') ||
    paths.length === 0 ||
    others.length > 0 ||
    paths.length !== (svg.match(/<path/g) ?? []).length
  ) {
    throw new Error(`Unexpected SVG structure: ${key}`);
  }
  const body = paths
    .map(([, d, r, g, b]) => {
      const short = d
        .replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n))))
        .replace(/ ?([A-Za-z]) ?/g, '$1')
        .trim();
      const dark = Number(r) < 40 && Number(g) < 40 && Number(b) < 40;
      return dark ? `<path d="${short}"/>` : `<path d="${short}" fill="rgb(${r},${g},${b})" stroke="none"/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 2048" fill="currentColor" stroke="currentColor" stroke-width="${BOLD}" stroke-linejoin="round">${body}</svg>`;
}

// 1. Food Icon Pack
const tree = JSON.parse(await get(PACK_TREE));
const packKeys = tree.tree
  .map((t) => t.path)
  .filter((p) => p.startsWith('icons/ingredients/svg/') && p.endsWith('.svg'))
  .map((p) => p.slice('icons/ingredients/svg/'.length, -'.svg'.length))
  .sort();
if (packKeys.some((k) => !/^[a-z][a-z_]{1,29}$/.test(k)))
  throw new Error('A pack key does not fit the items.icon check');

const entries = [];
for (let i = 0; i < packKeys.length; i += 20) {
  const batch = packKeys.slice(i, i + 20);
  const svgs = await Promise.all(batch.map((k) => get(`${PACK_RAW}/${k}.svg`)));
  batch.forEach((k, j) => entries.push([k, packSvg(k, svgs[j])]));
}

// 2. Fluent Emoji, only for keys the pack does not have.
const fluentDir = join(root, 'apps', 'mobile', 'assets', 'food');
mkdirSync(fluentDir, { recursive: true });
for (const f of readdirSync(fluentDir)) if (f.endsWith('.svg')) rmSync(join(fluentDir, f));
const fluentName = (folder) => `${folder.toLowerCase().replace(/ /g, '_')}_flat.svg`;
for (const [key, folder] of Object.entries(FLUENT)) {
  if (packKeys.includes(key) || REPLACED.has(key)) throw new Error(`Fluent key also in the pack: ${key}`);
  const url = `${FLUENT_RAW}/${encodeURIComponent(folder)}/Flat/${fluentName(folder)}`;
  const res = await fetch(url);
  const svg = res.ok ? await res.text() : '';
  if (!res.ok || !svg.trimStart().startsWith('<svg')) {
    failed.push(`${key} (${folder}): HTTP ${res.status}`);
    continue;
  }
  writeFileSync(join(fluentDir, `${key}.svg`), svg);
  entries.push([key, svg.replace(/\s*\n\s*/g, ' ').trim()]);
}

writeFileSync(
  join(fluentDir, 'LICENSE.md'),
  `Food pictures used in the app\n\n` +
    `1. Food Icon Pack, ingredient icons, https://foodiconpack.com\n` +
    `   Copyright (c) Michael Bollin. Creative Commons Attribution 4.0 International (CC BY 4.0),\n` +
    `   https://creativecommons.org/licenses/by/4.0/ . Source: https://github.com/michaelbollin/food-icons\n` +
    `   at commit ${PACK_COMMIT}.\n` +
    `   Changes: coordinates rounded and colour set by the app. Attribution is shown in the app's Settings.\n\n` +
    `2. Microsoft Fluent Emoji (Flat style), https://github.com/microsoft/fluentui-emoji\n` +
    `   MIT License. Copyright (c) Microsoft Corporation. Reference copies are in this folder.\n\n` +
    `Fetched by scripts/fetch-food-icons.mjs. Do not edit by hand.\n`,
);

writeFileSync(
  join(root, 'packages', 'domain', 'src', 'food-icon-pack.generated.ts'),
  `// GENERATED by scripts/fetch-food-icons.mjs. Do not edit by hand.\n` +
    `// Ingredient icon keys from Food Icon Pack (https://foodiconpack.com), CC BY 4.0.\n` +
    `export const PACK_ICONS = [\n` +
    packKeys.map((k) => `  '${k}',`).join('\n') +
    `\n] as const;\n`,
);

const ts =
  `// GENERATED by scripts/fetch-food-icons.mjs. Do not edit by hand.\n` +
  `// Food Icon Pack (https://foodiconpack.com), CC BY 4.0, simplified; drawn in the colour passed to SvgXml.\n` +
  `// Microsoft Fluent Emoji, Flat style. MIT License, Copyright (c) Microsoft Corporation.\n` +
  `import type { FoodIcon } from '@fresh/domain';\n\n` +
  `export const foodIconSvg: Partial<Record<FoodIcon, string>> = {\n` +
  entries.map(([k, svg]) => `  ${k}: ${JSON.stringify(svg)},`).join('\n') +
  `\n};\n`;
writeFileSync(join(root, 'apps', 'mobile', 'src', 'features', 'stock', 'food-icons.generated.ts'), ts);

console.log(`Saved ${packKeys.length} Food Icon Pack icons and ${entries.length - packKeys.length} Fluent icons.`);
if (failed.length) {
  console.log(`Not found (${failed.length}):\n  ${failed.join('\n  ')}`);
  process.exitCode = 1;
}
