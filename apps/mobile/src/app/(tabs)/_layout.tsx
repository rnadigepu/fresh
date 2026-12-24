import { Tabs } from 'expo-router/tabs';
import { colors } from '@fresh/ui';
import { TabBar } from '@/components/tab-bar';

// Pages open from Home, so they fade across rather than slide sideways like equal tabs (owner request 2026-12-23).
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: colors.background } }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="fridge" options={{ title: 'Fridge' }} />
      <Tabs.Screen name="recipes" options={{ title: 'Recipes' }} />
      <Tabs.Screen name="shopping" options={{ title: 'List' }} />
      <Tabs.Screen name="savings" options={{ title: 'Food Rescued' }} />
    </Tabs>
  );
}
