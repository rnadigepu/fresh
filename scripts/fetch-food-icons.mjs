// Downloads the food pictures and generates the modules the app and the domain package import.
// Every picture is from Food Icon Pack (https://foodiconpack.com), CC BY 4.0, pinned to one commit, so all
// pictures share one outline style (owner request 2026-12-05). Attribution is shown in Settings.
// Re-run:  node scripts/fetch-food-icons.mjs
// Output:
//   packages/domain/src/food-icon-pack.generated.ts   the icon keys, by pack folder
//   apps/mobile/src/features/stock/food-icons.generated.ts   every picture as SVG text
//   apps/mobile/assets/food/LICENSE.md
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const PACK_COMMIT = '4f1b6ee602b0f038f7b897cd09b17629478ac7bd';
const PACK_TREE = `https://api.github.com/repos/michaelbollin/food-icons/git/trees/${PACK_COMMIT}?recursive=1`;
const PACK_RAW = `https://raw.githubusercontent.com/michaelbollin/food-icons/${PACK_COMMIT}/icons`;

// Pack folders in order: a key in an earlier folder wins over the same key in a later one.
const FOLDERS = [
  ['ingredients', 'INGREDIENT_ICONS'],
  ['dishes', 'DISH_ICONS'],
  ['beverages', 'DRINK_ICONS'],
  ['utensils', 'UTENSIL_ICONS'],
];
// Drinks named after a brand are left out: their pictures may show a trademark.
const SKIP = new Set([
  '7_up',
  'coca_cola',
  'dr_pepper',
  'fanta',
  'gatorade',
  'monster_energy',
  'mountain_dew',
  'pepsi',
  // Same as the ingredient pictures wine_red and wine_white.
  'red_wine',
  'white_wine',
  'red_bull',
  'sprite',
]);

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

const tree = JSON.parse(await get(PACK_TREE));
const seen = new Set();
const groups = [];
for (const [folder, name] of FOLDERS) {
  const prefix = `icons/${folder}/svg/`;
  const keys = tree.tree
    .map((t) => t.path)
    .filter((p) => p.startsWith(prefix) && p.endsWith('.svg'))
    .map((p) => p.slice(prefix.length, -'.svg'.length))
    .filter((k) => !SKIP.has(k) && !seen.has(k))
    .sort();
  for (const k of keys) {
    if (!/^[a-z][a-z_]{1,29}$/.test(k)) throw new Error(`A pack key does not fit the items.icon check: ${k}`);
    seen.add(k);
  }
  groups.push({ folder, name, keys });
}

const entries = [];
for (const { folder, keys } of groups) {
  for (let i = 0; i < keys.length; i += 20) {
    const batch = keys.slice(i, i + 20);
    const svgs = await Promise.all(batch.map((k) => get(`${PACK_RAW}/${folder}/svg/${k}.svg`)));
    batch.forEach((k, j) => entries.push([k, packSvg(k, svgs[j])]));
  }
}

const assetDir = join(root, 'apps', 'mobile', 'assets', 'food');
mkdirSync(assetDir, { recursive: true });
for (const f of readdirSync(assetDir)) if (f.endsWith('.svg')) rmSync(join(assetDir, f));
writeFileSync(
  join(assetDir, 'LICENSE.md'),
  `Food pictures used in the app\n\n` +
    `Food Icon Pack, https://foodiconpack.com\n` +
    `Copyright (c) Michael Bollin. Creative Commons Attribution 4.0 International (CC BY 4.0),\n` +
    `https://creativecommons.org/licenses/by/4.0/ . Source: https://github.com/michaelbollin/food-icons\n` +
    `at commit ${PACK_COMMIT}. Folders: ${FOLDERS.map(([f]) => f).join(', ')}.\n` +
    `Changes: coordinates rounded, outline thickened and colour set by the app. Attribution is shown in the\n` +
    `app's Settings.\n\n` +
    `Fetched by scripts/fetch-food-icons.mjs. Do not edit by hand.\n`,
);

writeFileSync(
  join(root, 'packages', 'domain', 'src', 'food-icon-pack.generated.ts'),
  `// GENERATED by scripts/fetch-food-icons.mjs. Do not edit by hand.\n` +
    `// Icon keys from Food Icon Pack (https://foodiconpack.com), CC BY 4.0, by pack folder.\n` +
    groups
      .map(({ name, keys }) => `export const ${name} = [\n${keys.map((k) => `  '${k}',`).join('\n')}\n] as const;\n`)
      .join('\n'),
);

const ts =
  `// GENERATED by scripts/fetch-food-icons.mjs. Do not edit by hand.\n` +
  `// Food Icon Pack (https://foodiconpack.com), CC BY 4.0, simplified; drawn in the colour passed to SvgXml.\n` +
  `import type { FoodIcon } from '@fresh/domain';\n\n` +
  `export const foodIconSvg: Partial<Record<FoodIcon, string>> = {\n` +
  entries.map(([k, svg]) => `  ${k}: ${JSON.stringify(svg)},`).join('\n') +
  `\n};\n`;
writeFileSync(join(root, 'apps', 'mobile', 'src', 'features', 'stock', 'food-icons.generated.ts'), ts);

console.log(groups.map(({ folder, keys }) => `${folder}: ${keys.length}`).join(', '), `· total ${entries.length}`);
