// The picture at the top of a recipe: a Pexels stock photo of a similar dish when the server found one, otherwise the
// recipe's food icon. The photo always carries its credit, as Pexels asks. A photo that fails to load falls back
// to the icon.
import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { recipeIconFor, type FullRecipe } from '@fresh/domain';
import { space } from '@fresh/ui';
import { Tag } from '@/components/bento';
import { IconTile } from '@/features/stock/presentation';

export function RecipeArt({
  recipe,
  height,
  background,
  iconSize,
  children,
}: {
  recipe: FullRecipe;
  height: number;
  background: string;
  iconSize: number;
  /** Shown on top, e.g. the minutes tag. */
  children?: ReactNode;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = recipe.photo && recipe.photo.url !== failedUrl ? recipe.photo : null;
  return (
    <View style={[styles.art, { height, backgroundColor: background }]}>
      {photo ? (
        <>
          <Image
            source={{ uri: photo.url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            accessible={false}
            onError={() => setFailedUrl(photo.url)}
          />
          <View style={styles.credit}>
            <Tag text={`Photo: ${photo.photographer} / Pexels`} tone="ink" />
          </View>
        </>
      ) : (
        <IconTile icon={recipeIconFor(recipe)} size={iconSize} background={background} />
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  credit: { position: 'absolute', right: space.sm, bottom: space.sm, maxWidth: '80%' },
});
