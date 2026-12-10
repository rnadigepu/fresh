// Home: the open fridge with the household's food and the days each has left (owner request 2026-12-10). The door
// greets the person by name before it opens. Scan, Shopping list and + replace the dock here (see tab-bar.tsx);
// savings, Fridge Mode and recipes are reached from the + menu.
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { bento } from '@/components/bento';
import { OpenFridge } from '@/features/home/open-fridge';
import { useHousehold } from '@/features/household/household';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';

export default function Home() {
  const h = useHousehold();
  const s = useStock();
  const today = localToday();

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={() => void s.refresh()} tintColor={colors.ink} />
        }
      >
        <OpenFridge items={s.items} today={today} name={h.displayName} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingBottom: 110 },
});
