// Remembers on this phone that a one-time tip has been shown, so it never shows again. Not secret and not synced:
// a new phone shows the tip once more. SecureStore is the only key-value store in the app; on web it is localStorage.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const key = (name: string) => `fresh.seen.${name}`;

export async function seenBefore(name: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key(name)) === '1';
    return (await SecureStore.getItemAsync(key(name))) === '1';
  } catch {
    return true; // if the phone cannot tell us, do not nag
  }
}

export async function markSeen(name: string): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(key(name), '1');
    else await SecureStore.setItemAsync(key(name), '1');
  } catch {
    // worst case the tip shows once more
  }
}
