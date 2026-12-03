// The "Cooking" animation shown while recipe ideas are made (owner request 2026-12-04; file supplied by the owner).
// lottie-react-native is part of Expo Go, so this ships as an app update without a new build.
import { StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { space } from '@fresh/ui';
import { AppText } from '@/components/app-text';

const cooking = require('../../../assets/animations/cooking.json');

export function CookingLoader({ text }: { text: string }) {
  return (
    <View style={styles.box} accessibilityRole="progressbar" accessibilityLabel={text}>
      <LottieView source={cooking} autoPlay loop style={styles.animation} />
      <AppText variant="small" color="muted">
        {text}
      </AppText>
    </View>
  );
}

// The animation is 375 by 216.
const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  animation: { width: '100%', maxWidth: 375, aspectRatio: 375 / 216 },
});
