// Chef Bao stirs a pot while recipe ideas are made (owner's GIF, 2026-12-30, decision 0031). Replaces the Lottie
// cooking animation of 2026-12-04.
import { StyleSheet, View } from 'react-native';
import { space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { BaoClip } from '@/components/bao-clip';

export function CookingLoader({ text }: { text: string }) {
  return (
    <View style={styles.box} accessible accessibilityRole="progressbar" accessibilityLabel={text}>
      <BaoClip clip="cook" width={260} />
      <AppText variant="small" color="muted">
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
});
