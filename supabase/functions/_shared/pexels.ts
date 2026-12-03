// Recipe photos from Pexels (owner decision 2026-12-03). Server-side only: the key never reaches the app.
// Only the recipe title's search words are sent, never names, allergies or fridge contents.
// Any failure (no key, slow, no match, bad answer) means no photo, and the app shows the food icon.
import { appConfig } from '../../../packages/config/src/index.ts';
import { cleanRecipePhoto, photoQuery, type FullRecipe } from '../../../packages/domain/src/index.ts';

async function findPhoto(title: string, key: string): Promise<FullRecipe['photo']> {
  const query = photoQuery(title);
  if (!query) return undefined;
  const url = new URL(appConfig.recipePhotos.searchUrl);
  url.searchParams.set('query', `${query} food`);
  url.searchParams.set('per_page', '1');
  url.searchParams.set('orientation', 'landscape');
  try {
    const res = await fetch(url, {
      headers: { Authorization: key },
      signal: AbortSignal.timeout(appConfig.recipePhotos.timeoutMs),
    });
    if (!res.ok) return undefined;
    const body = await res.json();
    const p = body?.photos?.[0];
    return cleanRecipePhoto({
      url: p?.src?.landscape ?? p?.src?.large,
      pageUrl: p?.url,
      photographer: p?.photographer,
      alt: p?.alt,
    });
  } catch {
    return undefined;
  }
}

/** Adds a photo to each recipe, all searches at once. Photos already on a recipe are replaced, never trusted. */
export async function withPhotos(recipes: FullRecipe[]): Promise<{ recipes: FullRecipe[]; found: number }> {
  const key = Deno.env.get('PEXELS_API_KEY');
  const bare = recipes.map(({ photo: _ignored, ...r }) => r as FullRecipe);
  if (!key) return { recipes: bare, found: 0 };
  const photos = await Promise.all(bare.map((r) => findPhoto(r.title, key)));
  return {
    recipes: bare.map((r, i) => (photos[i] ? { ...r, photo: photos[i] } : r)),
    found: photos.filter(Boolean).length,
  };
}
