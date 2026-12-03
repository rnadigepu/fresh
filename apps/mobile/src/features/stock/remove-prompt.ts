// Asks what happened to an item before it leaves the fridge, so savings and waste stay right.
// Resolves to the reason, or null if the person cancels.
import { Alert } from 'react-native';

export type RemoveReason = 'used_up' | 'thrown_away';

export function askRemoveReason(name: string): Promise<RemoveReason | null> {
  return new Promise((resolve) =>
    Alert.alert(
      `Remove ${name}?`,
      'What happened to what was left? This keeps your savings and waste figures right.',
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
        { text: 'It was used up', onPress: () => resolve('used_up') },
        { text: 'It was thrown away', style: 'destructive', onPress: () => resolve('thrown_away') },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    ),
  );
}
