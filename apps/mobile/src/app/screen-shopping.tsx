// Paired fridge screen > Shopping list: the normal screen, with a large way back to Fridge Mode.
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { space } from '@fresh/ui';
import { bento } from '@/components/bento';
import { Button } from '@/components/button';
import Inner from './(tabs)/shopping';

export default function Screen() {
  return (
    <View style={bento.screen}>
      <View style={bento.flex}>
        <Inner />
      </View>
      <SafeAreaView edges={['bottom']} style={{ padding: space.xl }}>
        <Button
          label="Back to Fridge Mode"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/fridge-screen'))}
        />
      </SafeAreaView>
    </View>
  );
}
