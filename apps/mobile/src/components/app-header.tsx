// Top bar on the main tabs: Bao's face as in the app icon (decision 0033), brand and household (opens Settings), and a bell for what expires. "Synced" is no
// longer shown (owner request 2026-12-10); "Offline" still is, so a person knows changes are not reaching others.
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { appConfig } from '@fresh/config';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { RoundButton } from '@/components/bento';
import { useHousehold } from '@/features/household/household';
import { useStock } from '@/features/stock/stock';

const BAO = require('../../assets/mascot/bao-face.png');

/** `back` adds an arrow to Home, for the pages that no longer have the bottom bar (owner request 2026-12-10). */
export function AppHeader({ back = false }: { back?: boolean } = {}) {
  const h = useHousehold();
  const s = useStock();
  const members = h.people.length;
  const synced = s.connected && s.lastSyncedAt !== null;
  return (
    <View style={styles.bar}>
      {back ? <RoundButton icon="back" label="Back to Home" onPress={() => router.navigate('/')} /> : null}
      <Pressable
        accessibilityRole="button"
        disabled={h.isScreen}
        accessibilityLabel={`${h.household?.name ?? appConfig.appName}${h.isScreen ? '' : '. Open settings'}`}
        onPress={() => router.push('/settings')}
        style={styles.brand}
      >
        <Image source={BAO} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
        <View style={styles.names}>
          <AppText style={styles.app}>{appConfig.appName.toUpperCase()}</AppText>
          <AppText variant="mono" color="muted" numberOfLines={1}>
            {`${h.household?.name ?? ''} · ${members} ${members === 1 ? 'member' : 'members'}`}
          </AppText>
        </View>
      </Pressable>
      {synced ? null : (
        <View style={styles.sync} accessible accessibilityLabel="Offline">
          <View style={[styles.dot, { backgroundColor: colors.danger }]} />
          <AppText variant="mono">Offline</AppText>
        </View>
      )}
      {h.isScreen ? null : (
        <RoundButton icon="bell" label="What expires soon" onPress={() => router.navigate('/fridge')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: minTouchTarget },
  logo: { width: 48, height: 48 },
  names: { flex: 1 },
  app: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 18 },
  sync: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: space.md,
    minHeight: 32,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
