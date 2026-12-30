import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { fridgeStartsOpenAfterIntro } from '@/features/home/door-state';
import { IntroVideo } from '@/features/welcome/intro-video';
import { LeaveCover } from '@/features/welcome/leave-cover';
import { useFonts } from 'expo-font';
import { Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';
import { colors, space } from '@fresh/ui';
import { SessionProvider, useSession } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/supabase';
import { HouseholdProvider, useHousehold } from '@/features/household/household';
import { StockProvider } from '@/features/stock/stock';
import { RecipesProvider } from '@/features/recipes/recipes';
import { AppText } from '@/components/app-text';
import { BaoClip, WaitingBao } from '@/components/bao-clip';
import { Button } from '@/components/button';
import { ToastHost } from '@/components/toast';

SplashScreen.preventAutoHideAsync();

// The opening video plays once per app start (owner requests 2026-12-16 and 2026-12-23), over the app while it loads.

export default function RootLayout() {
  // Keys must match the family names in packages/ui/src/tokens.ts.
  const [loaded, error] = useFonts({
    Nunito_500Medium,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
    JetBrainsMono_600SemiBold,
  });
  const [intro, setIntro] = useState(() => {
    fridgeStartsOpenAfterIntro();
    return true;
  });
  if (!loaded && !error) return null;

  return (
    <SessionProvider>
      <HouseholdProvider>
        <StockProvider>
          <RecipesProvider>
            <StatusBar style="dark" />
            <Gate />
            <ToastHost />
            {intro ? <IntroVideo onDone={() => setIntro(false)} /> : null}
          </RecipesProvider>
        </StockProvider>
      </HouseholdProvider>
    </SessionProvider>
  );
}

// Which part of the app is reachable: signed out -> welcome and sign-in; signed in but not finished ->
// the sign-up steps; finished -> the main app. Expo Router redirects away from screens whose guard is false.
function Gate() {
  const { session, loading: sessionLoading } = useSession();
  const household = useHousehold();
  const signedIn = !!session;
  // Until this person's own data has arrived, show neither sign-up nor the main app.
  const waiting = signedIn && !household.error && household.userId !== session.user.id;
  const loading = sessionLoading || waiting || (signedIn && household.loading);

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (!supabaseConfigured)
    return (
      <Message text="The app is not connected to a database yet. Copy .env.example to apps/mobile/.env and fill it in." />
    );
  if (loading)
    return (
      <View style={styles.center}>
        <WaitingBao text="Getting your fridge ready…" />
      </View>
    );
  if (signedIn && household.error) {
    return <Message sad text={household.error} action={{ label: 'Try again', onPress: () => void household.refresh() }} />;
  }

  // Fridge screens (Milestone 7) sign in anonymously. Until they claim a pairing code they only see the
  // pairing screen; once paired they get their own home screen and never see sign-up, Settings or the tabs.
  const anonymous = signedIn && session?.user.is_anonymous === true;
  const pairing = !signedIn || (anonymous && !household.household);
  const screen = signedIn && household.isScreen;
  const onboarding = signedIn && !anonymous && household.step !== 'done';
  const person = signedIn && !anonymous && household.step === 'done' && !household.isScreen;

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={pairing}>
          <Stack.Screen name="pair-screen" />
        </Stack.Protected>
        <Stack.Protected guard={onboarding}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected guard={person}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="settings" />
          <Stack.Screen name="edit-safety" />
          <Stack.Screen name="edit-tastes" />
          <Stack.Screen name="fridge-look" />
          <Stack.Screen name="fridge-style" />
        </Stack.Protected>
        {/* First here, so a paired fridge screen opens on it. A person's phone opens it as Fridge Mode. */}
        <Stack.Protected guard={person || screen}>
          <Stack.Screen name="fridge-screen" options={{ animation: 'fade' }} />
          <Stack.Screen name="fridge-scan" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="receipt" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="add-item" options={{ presentation: 'modal' }} />
          <Stack.Screen name="stock/[itemId]" />
          <Stack.Screen name="recipe/[id]/index" />
          <Stack.Screen name="recipe/[id]/steps" />
        </Stack.Protected>
        <Stack.Protected guard={screen}>
          <Stack.Screen name="fridge-list" />
          <Stack.Screen name="screen-shopping" />
        </Stack.Protected>
        <Stack.Screen name="tour" options={{ animation: 'fade' }} />
      </Stack>
      {screen ? null : <LeaveCover />}
    </>
  );
}

type MessageProps = { text: string; sad?: boolean; action?: { label: string; onPress: () => void } };

function Message({ text, sad = false, action }: MessageProps) {
  return (
    <View style={styles.center}>
      {sad ? <BaoClip clip="sad" width={180} /> : null}
      <AppText style={styles.message}>{text}</AppText>
      {action ? <Button label={action.label} variant="secondary" onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: space.xl,
    gap: space.lg,
  },
  message: { textAlign: 'center' },
});
