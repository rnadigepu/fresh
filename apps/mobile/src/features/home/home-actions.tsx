// On Home the dock is replaced by Scan, Shopping list and the + button (owner request 2026-12-10); the tab bar draws
// these two in the dock's place. Fridge, Recipes and Savings move into the + menu on Home.
// Scan opens a small sheet: Scan fridge, Scan receipt, and Scan barcode shown as "Coming soon" (barcode scan is out
// of scope for v1 per BRIEF.md and needs a product database; owner chose to show it as coming soon).
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, dockShadow, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Tag } from '@/components/bento';
import { Icon, type IconName } from '@/components/icons';
import { PressScale } from '@/components/press-scale';
import { useStock } from '@/features/stock/stock';

export function HomeButtons() {
  const s = useStock();
  const toBuy = s.shopping.filter((x) => !x.doneAt).length;
  const [scanOpen, setScanOpen] = useState(false);

  return (
    <>
      <View style={styles.bar}>
        <PressScale
          outerStyle={styles.flex}
          haptic
          accessibilityRole="button"
          accessibilityLabel="Scan"
          accessibilityHint="Choose fridge photo or receipt"
          onPress={() => setScanOpen(true)}
          style={[styles.button, styles.primary]}
        >
          <Icon name="camera" color={colors.ink} size={20} />
          <AppText variant="title">Scan</AppText>
        </PressScale>
        <PressScale
          outerStyle={styles.wide}
          accessibilityRole="button"
          accessibilityLabel={toBuy ? `Shopping list, ${toBuy} to buy` : 'Shopping list'}
          onPress={() => router.navigate('/shopping')}
          style={[styles.button, styles.secondary]}
        >
          <AppText variant="title" numberOfLines={1}>
            Shopping list
          </AppText>
          {toBuy ? (
            <View style={styles.count}>
              <AppText variant="mono" color="onInk">
                {toBuy > 99 ? '99+' : String(toBuy)}
              </AppText>
            </View>
          ) : null}
        </PressScale>
      </View>
      {scanOpen ? <ScanSheet onClose={() => setScanOpen(false)} /> : null}
    </>
  );
}

function ScanSheet({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const go = (path: '/scan' | '/receipt') => {
    onClose();
    router.push(path);
  };
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]} accessibilityViewIsModal>
        <View style={styles.grabber} />
        <AppText variant="heading">Scan</AppText>
        <Option icon="camera" title="Scan fridge" text="Take a photo of the open fridge." onPress={() => go('/scan')} />
        <Option icon="receipt" title="Scan receipt" text="Add what you bought from a receipt." onPress={() => go('/receipt')} />
        <Option icon="barcode" title="Scan barcode" text="Add one item from its barcode." soon />
      </View>
    </Modal>
  );
}

function Option({
  icon,
  title,
  text,
  onPress,
  soon = false,
}: {
  icon: IconName;
  title: string;
  text: string;
  onPress?: () => void;
  soon?: boolean;
}) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={soon ? `${title}, coming soon` : title}
      accessibilityState={{ disabled: soon }}
      disabled={soon}
      onPress={onPress}
      style={[styles.option, soon && styles.optionSoon]}
    >
      <View style={[styles.optionIcon, soon && styles.optionIconSoon]}>
        <Icon name={icon} color={soon ? colors.muted : colors.lime} size={20} />
      </View>
      <View style={styles.flex}>
        <AppText variant="title" color={soon ? 'muted' : 'ink'}>
          {title}
        </AppText>
        <AppText variant="small" color="muted">
          {text}
        </AppText>
      </View>
      {soon ? <Tag text="Coming soon" /> : <Icon name="forward" color={colors.ink} size={20} />}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wide: { flex: 1.5 },
  bar: { flex: 1, flexDirection: 'row', gap: space.sm },
  button: {
    minHeight: 58,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
  },
  primary: { backgroundColor: colors.lime, boxShadow: dockShadow },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, boxShadow: dockShadow },
  count: {
    position: 'absolute',
    top: -4,
    right: -2,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.ink, opacity: 0.45 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: space.xl,
    gap: space.md,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.bar },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    minHeight: minTouchTarget + 16,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionSoon: { backgroundColor: colors.tile, borderColor: colors.tile },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconSoon: { backgroundColor: colors.bar },
});
