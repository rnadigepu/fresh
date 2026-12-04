// Home (Bento design): what you saved, Fridge Mode, scanning, what to use first, and tonight's idea. Savings are the
// household's real estimate. Recipe ideas show here once loaded; they are not fetched just for opening the app.
import { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { daysUntil, filterInventory, monthSavings, rankRecipes, rescuedCount } from '@fresh/domain';
import { appConfig } from '@fresh/config';
import { colors, fonts, minTouchTarget, radii, space } from '@fresh/ui';
import { AppHeader } from '@/components/app-header';
import { AppText } from '@/components/app-text';
import { bento, Card, ListCard, rowStyle, Tag } from '@/components/bento';
import { Button } from '@/components/button';
import { Icon } from '@/components/icons';
import { PressScale } from '@/components/press-scale';
import { useHousehold } from '@/features/household/household';
import { RecipeCard } from '@/features/recipes/recipe-card';
import { useRecipes } from '@/features/recipes/recipes';
import { useSavingsData } from '@/features/savings/savings';
import { ExpiryTag, formatMoney, itemMeta, Tile } from '@/features/stock/presentation';
import { useStock } from '@/features/stock/stock';
import { localToday } from '@/lib/dates';
import { useCountTo } from '@/lib/motion';

export default function Home() {
  const h = useHousehold();
  const s = useStock();
  const r = useRecipes();
  const d = useSavingsData();
  const today = localToday();
  const soonDays = appConfig.stock.expirySoonDays;

  const month = useMemo(() => monthSavings(d.entries, d.items, today), [d.entries, d.items, today]);
  // The amount counts up from $0 when it loads or changes; the screen-reader label always has the real amount.
  const savedShown = Math.round(useCountTo(month.saved.cents, { ms: 800 }));
  const rescued = rescuedCount(d.entries, `${today.slice(0, 7)}-01`, today);
  const useFirst = useMemo(() => {
    const ids = filterInventory(
      s.items.filter((i) => i.balance > 0),
      'expiring',
      today,
      soonDays,
    ).map((i) => i.id);
    return ids.map((id) => s.items.find((i) => i.id === id)!).slice(0, 3);
  }, [s.items, today, soonDays]);
  const best = useMemo(
    () => rankRecipes(r.recipes, s.items, today, soonDays)[0],
    [r.recipes, s.items, today, soonDays],
  );
  const hasAllergies = h.people.some((p) => p.allergies.length > 0);

  return (
    <SafeAreaView style={bento.screen} edges={['top']}>
      <AppHeader />
      <ScrollView
        contentContainerStyle={bento.tabContent}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => void Promise.all([s.refresh(), d.reload()])}
            tintColor={colors.ink}
          />
        }
      >
        <View style={styles.tiles}>
          <PressScale
            outerStyle={bento.flex}
            accessibilityRole="button"
            accessibilityLabel={`Saved this month, about ${formatMoney(month.saved.cents)}. Open savings`}
            onPress={() => router.navigate('/savings')}
            style={[bento.inkTile, bento.flex]}
          >
            <View style={bento.between}>
              <AppText variant="mono" color="onInkMuted">
                Saved / mo
              </AppText>
              <Icon name="trend" color={colors.lime} size={18} />
            </View>
            <AppText style={styles.big} color="onInk" numberOfLines={1} adjustsFontSizeToFit>
              {month.saved.cents > 0 ? `~${formatMoney(savedShown)}` : '—'}
            </AppText>
            <AppText variant="caption" color="onInkMuted">
              {rescued ? `${rescued} ${rescued === 1 ? 'item' : 'items'} rescued` : 'Use food to see savings'}
            </AppText>
          </PressScale>
          <PressScale
            outerStyle={bento.flex}
            accessibilityRole="button"
            accessibilityLabel="Fridge Mode. Open the door display on this phone"
            onPress={() => router.push('/fridge-screen')}
            style={[bento.limeTile, bento.flex]}
          >
            <View style={bento.between}>
              <AppText variant="mono">Fridge mode</AppText>
              <Icon name="tablet" color={colors.ink} size={18} />
            </View>
            <View style={bento.push}>
              <AppText variant="section">Door display</AppText>
              <AppText variant="caption">Tap to mount phone</AppText>
            </View>
          </PressScale>
        </View>

        <Card style={styles.scan}>
          <View style={bento.flex}>
            <Button label="Scan fridge" leftIcon="camera" onPress={() => router.push('/scan')} />
          </View>
          <View style={bento.flex}>
            <Button
              label="Scan receipt"
              variant="secondary"
              leftIcon="receipt"
              onPress={() => router.push('/receipt')}
            />
          </View>
        </Card>

        <View style={bento.between}>
          <AppText variant="section">Use first</AppText>
          {s.items.length ? (
            <AppText variant="mono" color="muted">{`${useFirst.length} of ${s.items.length} items`}</AppText>
          ) : null}
        </View>
        {useFirst.length > 0 ? (
          <ListCard>
            {useFirst.map((item, i) => (
              <PressScale
                key={item.id}
                accessibilityRole="button"
                accessibilityHint="Opens Update stock"
                onPress={() => router.push({ pathname: '/stock/[itemId]', params: { itemId: item.id } })}
                style={rowStyle(i)}
              >
                <Tile name={item.name} category={item.category} icon={item.icon} />
                <View style={bento.flex}>
                  <AppText variant="title">{item.name}</AppText>
                  <AppText variant="mono" color="muted">
                    {itemMeta(item)}
                  </AppText>
                </View>
                <ExpiryTag item={item} today={today} />
              </PressScale>
            ))}
          </ListCard>
        ) : (
          <Card>
            <AppText variant="small" color="muted">
              {s.items.length === 0
                ? 'Scan your fridge or a receipt to see what to use first.'
                : 'Nothing is close to its date. Nice.'}
            </AppText>
          </Card>
        )}

        <View style={bento.between}>
          <AppText variant="section">Cook tonight</AppText>
          {hasAllergies ? <Tag text="Allergy-checked" icon="shield" pill /> : null}
        </View>
        {best ? (
          <RecipeCard ranked={best} first />
        ) : (
          <Card>
            <AppText variant="small" color="muted">
              Get ideas that use what expires first, filtered for everyone’s allergies.
            </AppText>
            <Button label="See what to cook" icon="forward" onPress={() => router.navigate('/recipes')} />
          </Card>
        )}
        {best ? (
          <AppText variant="caption" color="muted">
            Always check labels for allergens. Savings are estimates.
          </AppText>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: space.md },
  big: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 34, marginTop: 'auto' },
  scan: { flexDirection: 'row', gap: space.sm, padding: space.sm, borderRadius: radii.xl, minHeight: minTouchTarget },
});
