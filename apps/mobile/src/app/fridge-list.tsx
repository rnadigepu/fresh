// Fridge screen > Full list: the normal fridge list, with a large way back to the fridge screen.
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, space } from '@fresh/ui';
import { Button } from '@/components/button';
import Fridge from './(tabs)/fridge';

export default function FridgeList() {
  return (
    <View style={styles.flex}>
      <View style={styles.flex}>
        <Fridge />
      </View>
      <SafeAreaView edges={['bottom']} style={styles.bar}>
        <Button
          label="Back to fridge screen"
          variant="secondary"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/fridge-screen'))}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.cream },
  bar: { paddingHorizontal: space.xl, paddingTop: space.sm, backgroundColor: colors.cream },
});
