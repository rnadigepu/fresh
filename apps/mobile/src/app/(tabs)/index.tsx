// Home: the open fridge with the household's food and the days each has left (owner request 2026-12-10). The door
// greets the person by name before it opens. Scan, Shopping list and + replace the dock here (see tab-bar.tsx);
// savings, Fridge Mode and recipes are reached from the + menu.
import { useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { bento } from '@/components/bento';
import { loadFridgeLook, useFridgeLook } from '@/features/home/fridge-look';
import { OpenFridge } from '@/features/home/open-fridge';
import { useHousehold } from '@/features/household/household';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

export default function Home() {
  const h = useHousehold();
  const s = useStock();
  const today = localToday();
  const fridge = useFridgeLook();
  const hid = h.household?.id ?? null;
  const asked = useRef(false);
  // The page holds still while a magnet or the note is dragged on the door.
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (hid) void loadFridgeLook(hid);
  }, [hid]);
  // Nobody in the household has made or skipped a fridge look yet: ask once (decision 0020).
  useEffect(() => {
    if (asked.current || !hid || fridge.loading || fridge.householdId !== hid || fridge.look) return;
    asked.current = true;
    router.push('/fridge-look');
  }, [hid, fridge.loading, fridge.householdId, fridge.look]);

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader />
      <ScrollView
        scrollEnabled={!dragging}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => void Promise.all([s.refresh(), hid ? loadFridgeLook(hid) : null])} tintColor={colors.ink} />
        }
      >
        <OpenFridge
          items={s.items}
          today={today}
          name={h.displayName}
          look={fridge.look}
          householdId={hid}
          canEdit={!h.isScreen}
          onDragging={setDragging}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingBottom: 110 },
});
