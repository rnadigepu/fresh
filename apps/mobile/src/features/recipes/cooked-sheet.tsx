// Shown once after "I cooked this" worked (owner request 2026-12-05): a check mark pops, then each item cooking
// used counts down from what was there to what is left. Replaces the old "Enjoy your meal" alert, with the same words.
// Reduce Motion: the check fades in and the amounts show their end values at once.
import { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { CookChange } from '@fresh/domain';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { bento } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { quantityText } from '@/features/stock/presentation';
import { useStock } from '@/features/stock/stock';
import { EASE_OUT, STAGGER_MS, successHaptic, useCountTo } from '@/lib/motion';

const CHECK = 72;
const COUNT_START_MS = 280;

export function CookedSheet({ used, onDone }: { used: CookChange[]; onDone: () => void }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(reduced ? 1 : 0.6);
  const opacity = useSharedValue(0);
  const checkStyle = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: scale.get() }] }));

  useEffect(() => {
    // The haptic lands with the check, not after it.
    successHaptic();
    opacity.set(withTiming(1, { duration: 160, easing: EASE_OUT }));
    if (!reduced) {
      scale.set(
        withSequence(
          withTiming(1.08, { duration: 180, easing: EASE_OUT }),
          withTiming(1, { duration: 140, easing: EASE_OUT }),
        ),
      );
    }
  }, [opacity, scale, reduced]);

  return (
    <Modal transparent animationType="fade" onRequestClose={onDone}>
      <View style={styles.wrap}>
        <View style={styles.backdrop} />
        <View style={styles.card} accessibilityViewIsModal accessibilityLiveRegion="polite">
          <Animated.View style={[styles.check, checkStyle]}>
            <Icon name="check" color={colors.ink} size={40} />
          </Animated.View>
          <AppText variant="heading" style={styles.center}>
            Enjoy your meal
          </AppText>
          <AppText variant="small" color="muted" style={styles.center}>
            Your fridge is updated.
          </AppText>
          {used.length ? (
            <View style={styles.list}>
              {used.slice(0, 6).map((c, i) => (
                <UsedRow key={c.item.id} change={c} delay={COUNT_START_MS + i * STAGGER_MS} />
              ))}
              {used.length > 6 ? (
                <AppText variant="caption" color="muted">{`and ${used.length - 6} more`}</AppText>
              ) : null}
            </View>
          ) : null}
          <Button label="Done" onPress={onDone} />
        </View>
      </View>
    </Modal>
  );
}

function UsedRow({ change, delay }: { change: CookChange; delay: number }) {
  const { items } = useStock();
  const unit = items.find((i) => i.id === change.item.id)?.displayUnit;
  const now = useCountTo(change.afterBase, { from: change.beforeBase, ms: 600, delay });
  const end = quantityText(change.afterBase, change.item.dimension, unit);
  return (
    <View style={bento.between} accessible accessibilityLabel={`${change.item.name}, ${end} left`}>
      <AppText variant="small" numberOfLines={1} style={bento.flex}>
        {change.item.name}
      </AppText>
      <AppText variant="mono" color="muted">
        {/* Whole grams, millilitres or pieces while counting; the exact amount at the end. */}
        {now === change.afterBase ? end : quantityText(Math.round(now), change.item.dimension, unit)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'center', padding: space.xl },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink, opacity: 0.45 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: space.xl,
    gap: space.md,
    alignItems: 'stretch',
  },
  check: {
    alignSelf: 'center',
    width: CHECK,
    height: CHECK,
    borderRadius: CHECK / 2,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  list: { gap: space.xs, paddingVertical: space.sm },
});
