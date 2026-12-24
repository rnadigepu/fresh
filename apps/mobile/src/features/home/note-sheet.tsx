// Writing the sticky note on the Home fridge door (owner request 2026-12-16, decision 0024). Everyone in the
// household sees it, fridge screens too, so the sheet says so. A sheet inside the app, like bin-sheet.tsx.
import { useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { appConfig } from '@fresh/config';
import { colors } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { BottomSheet, type SheetHandle } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { saveNote } from '@/features/home/fridge-look';
import { successHaptic } from '@/lib/motion';

export function NoteSheet({
  householdId,
  text,
  onClose,
}: {
  householdId: string;
  text: string | null;
  onClose: () => void;
}) {
  const max = appConfig.limits.maxFridgeNoteLength;
  const sheet = useRef<SheetHandle>(null);
  const [draft, setDraft] = useState(text ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const used = [...draft].length;

  async function save(value: string) {
    setBusy(true);
    setProblem(null);
    try {
      await saveNote(householdId, value);
      successHaptic();
      sheet.current?.close();
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <BottomSheet ref={sheet} locked={busy} onClose={onClose}>
      <AppText variant="section">Sticky note</AppText>
      <AppText variant="small" color="muted">
        Everyone in your household sees it on the fridge door. Hold it to move it.
      </AppText>
      <TextField
        label="Note"
        value={draft}
        onChangeText={setDraft}
        placeholder="Buy milk on the way home"
        multiline
        maxLength={max}
        autoFocus
        editable={!busy}
        style={styles.input}
      />
      <AppText variant="caption" color="muted" style={styles.count}>{`${used} of ${max}`}</AppText>
      {problem ? (
        <AppText variant="small" style={{ color: colors.danger }}>
          {problem}
        </AppText>
      ) : null}
      <Button label="Save note" busy={busy} onPress={() => void save(draft)} />
      {text ? (
        <Button label="Clear note" variant="danger" disabled={busy} onPress={() => void save('')} />
      ) : null}
      <Button label="Cancel" variant="text" disabled={busy} onPress={() => sheet.current?.close()} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 88, textAlignVertical: 'top' },
  count: { alignSelf: 'flex-end' },
});
