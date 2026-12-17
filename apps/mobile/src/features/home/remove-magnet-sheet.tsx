// "Remove this magnet?" after a magnet is dragged onto the bin on the Home fridge door (owner request 2026-12-18).
// Asks first: the magnet goes for everyone in the household and comes back only with a new fridge photo.
// A sheet inside the app, like bin-sheet.tsx.
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { colors, radii, space } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { removeMagnet } from '@/features/home/fridge-look';
import { successHaptic } from '@/lib/motion';

export function RemoveMagnetSheet({
  householdId,
  path,
  onClose,
}: {
  householdId: string;
  path: string;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setProblem(null);
    try {
      await removeMagnet(householdId, path);
      successHaptic();
      onClose();
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose} accessibilityLabel="Close" />
      <View style={styles.sheet} accessibilityViewIsModal>
        <AppText variant="section">Remove this magnet?</AppText>
        <AppText variant="small" color="muted">
          It comes off the fridge door for everyone in your household. To get it back, take a new photo of your fridge
          in Settings.
        </AppText>
        {problem ? (
          <AppText variant="small" style={{ color: colors.danger }}>
            {problem}
          </AppText>
        ) : null}
        <Button label="Remove magnet" leftIcon="trash" variant="danger" busy={busy} onPress={() => void remove()} />
        <Button label="Keep it" variant="text" disabled={busy} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.ink, opacity: 0.45 },
  sheet: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    bottom: space.xl,
    gap: space.sm,
    padding: space.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
});
