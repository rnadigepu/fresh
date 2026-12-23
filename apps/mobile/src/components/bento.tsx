// Shared pieces of the Bento Electric look: cards, tags, round icon buttons, checkboxes and choices.
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Icon, type IconName } from '@/components/icons';
import { PressScale } from '@/components/press-scale';
import { EASE_OUT, tickHaptic, useReducedMotion } from '@/lib/motion';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** A card whose children are rows with hairlines between them. */
export function ListCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.list, style]}>{children}</View>;
}

/** Style for each row in a ListCard. */
export const rowStyle = (index: number): StyleProp<ViewStyle> => [styles.row, index > 0 && styles.divider];

const tagTone = {
  quiet: { bg: colors.tile, fg: 'muted' },
  lime: { bg: colors.lime, fg: 'ink' },
  ink: { bg: colors.ink, fg: 'lime' },
  amber: { bg: colors.amberTint, fg: 'amber' },
  saved: { bg: colors.amber, fg: 'amberTint' },
  danger: { bg: colors.dangerTint, fg: 'ink' },
  panel: { bg: colors.panelRaised, fg: 'lime' },
} as const;

export type TagTone = keyof typeof tagTone;

/** Small uppercase tag: "TODAY", "ADMIN", "SAFETY FIRST". */
export function Tag({
  text,
  tone = 'quiet',
  icon,
  pill = false,
}: {
  text: string;
  tone?: TagTone;
  icon?: IconName;
  pill?: boolean;
}) {
  const t = tagTone[tone];
  return (
    <View style={[styles.tag, { backgroundColor: t.bg }, pill && styles.tagPill]}>
      {icon ? <Icon name={icon} color={colors[t.fg]} size={14} /> : null}
      <AppText variant="mono" color={t.fg} style={styles.shrink}>
        {text}
      </AppText>
    </View>
  );
}

/** Round button with one icon. Always needs a label for screen readers. */
export function RoundButton({
  icon,
  label,
  tone = 'surface',
  size = minTouchTarget - 4,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  icon: IconName;
  label: string;
  tone?: 'surface' | 'tile' | 'ink' | 'lime' | 'panel';
  size?: number;
}) {
  const bg = {
    surface: colors.surface,
    tile: colors.tile,
    ink: colors.ink,
    lime: colors.lime,
    panel: colors.panelRaised,
  }[tone];
  const fg = tone === 'ink' ? colors.lime : tone === 'panel' ? colors.onInk : colors.ink;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={[
        styles.round,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        tone === 'surface' && styles.bordered,
        rest.disabled && styles.dim,
      ]}
      pressedStyle={styles.dim}
      {...rest}
    >
      <Icon name={icon} color={fg} size={Math.round(size * 0.46)} />
    </PressScale>
  );
}

/** Rounded checkbox square. Decorative: the row around it is the control. */
export function CheckBox({ checked }: { checked: boolean }) {
  const reduced = useReducedMotion();
  const on = useSharedValue(checked ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(checked ? 1 : 0, { duration: 160, easing: EASE_OUT }));
  }, [checked, on]);
  // The dark square and its tick grow into the box together.
  const fill = useAnimatedStyle(() => ({
    opacity: on.get(),
    transform: [{ scale: reduced ? 1 : 0.6 + 0.4 * on.get() }],
  }));
  return (
    <View aria-hidden style={styles.box}>
      <Animated.View style={[styles.boxOn, fill]}>
        <Icon name="check" color={colors.onInk} size={14} />
      </Animated.View>
    </View>
  );
}

/** A choice that turns black when picked (allergies, health goals, reasons). */
export function Choice({
  label,
  detail,
  icon,
  selected,
  onPress,
  role = 'checkbox',
}: {
  label: string;
  detail?: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
  role?: 'checkbox' | 'radio';
}) {
  return (
    <PressScale
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={() => {
        tickHaptic();
        onPress();
      }}
      smooth
      style={[styles.choice, selected && styles.choiceOn]}
    >
      {icon ? <Icon name={icon} color={selected ? colors.lime : colors.muted} size={20} /> : null}
      <View style={bento.flex}>
        <AppText style={[styles.choiceLabel, { color: selected ? colors.onInk : colors.ink }]}>{label}</AppText>
        {detail ? (
          <AppText variant="caption" color={selected ? 'onInkMuted' : 'muted'}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {icon ? null : (
        <Icon name={selected ? 'checkCircle' : 'circle'} color={selected ? colors.lime : colors.outline} size={20} />
      )}
    </PressScale>
  );
}

export const bento = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  /** Bottom padding leaves room for the floating dock. */
  tabContent: { paddingHorizontal: space.xl, paddingBottom: 130, gap: space.lg },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  half: { flexBasis: '47%', flexGrow: 1 },
  flex: { flex: 1 },
  inkTile: { backgroundColor: colors.ink, borderRadius: radii.xl, padding: space.lg, gap: space.xs, minHeight: 116 },
  limeTile: { backgroundColor: colors.lime, borderRadius: radii.xl, padding: space.lg, gap: space.xs, minHeight: 116 },
  push: { marginTop: 'auto' },
});

const styles = StyleSheet.create({
  dim: { opacity: 0.5 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: space.lg,
    gap: space.md,
  },
  list: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 64,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
  },
  tagPill: { borderRadius: radii.pill, paddingHorizontal: space.md },
  shrink: { flexShrink: 1 },
  round: { alignItems: 'center', justifyContent: 'center' },
  bordered: { borderWidth: 1, borderColor: colors.border },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  boxOn: {
    position: 'absolute',
    top: -1.5,
    left: -1.5,
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: minTouchTarget + 2,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  choiceLabel: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20 },
});
