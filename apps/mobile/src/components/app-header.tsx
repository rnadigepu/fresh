// Top bar on the main tabs: brand and household (opens Settings), live sync state, and a bell for what expires.
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { appConfig } from '@fresh/config';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { RoundButton } from '@/components/bento';
import { Icon } from '@/components/icons';
import { useHousehold } from '@/features/household/household';
import { useStock } from '@/features/stock/stock';

export function AppHeader() {
  const h = useHousehold();
  const s = useStock();
  const members = h.people.length;
  const synced = s.connected && s.lastSyncedAt !== null;
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        disabled={h.isScreen}
        accessibilityLabel={`${h.household?.name ?? appConfig.appName}${h.isScreen ? '' : '. Open settings'}`}
        onPress={() => router.push('/settings')}
        style={styles.brand}
      >
        <View style={styles.logo}>
          <Icon name="fridge" color={colors.lime} size={20} />
        </View>
        <View style={styles.names}>
          <AppText style={styles.app}>{appConfig.appName.toUpperCase()}</AppText>
          <AppText variant="mono" color="muted" numberOfLines={1}>
            {`${h.household?.name ?? ''} · ${members} ${members === 1 ? 'member' : 'members'}`}
          </AppText>
        </View>
      </Pressable>
      <View style={styles.sync} accessible accessibilityLabel={synced ? 'Synced' : 'Offline'}>
        <View style={[styles.dot, { backgroundColor: synced ? colors.success : colors.danger }]} />
        <AppText variant="mono">{synced ? 'Synced' : 'Offline'}</AppText>
      </View>
      {h.isScreen ? null : (
        <RoundButton
          icon="bell"
          label="What expires soon"
          onPress={() => router.navigate({ pathname: '/fridge', params: { filter: 'expiring' } })}
        />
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
  logo: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
