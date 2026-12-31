// Hold a food in the Home fridge to take it out (owner request 2026-12-10): choose "Bin it" (waste) or "Used up",
// then how much (portionChoices in @fresh/domain), and for the bin a final "Are you sure?". All of it takes the food
// off the list; part of it lowers the amount. Both go through the ledger, so savings and waste stay right. The
// message afterwards has Undo.
// A sheet inside the app rather than the phone's own pop-up, so it looks the same everywhere.
import { useRef, useState } from 'react';
import { portionChoices } from '@fresh/domain';
import { colors } from '@fresh/ui';
import { AppText } from '@/components/app-text';
import { BottomSheet, type SheetHandle } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { quantityText } from '@/features/stock/presentation';
import { useStock, type Item } from '@/features/stock/stock';
import { toastWithUndo } from '@/features/stock/undo-toast';
import { successHaptic } from '@/lib/motion';

type Reason = 'thrown_away' | 'used_up';
type Step = { at: 'menu' } | { at: 'amount'; reason: Reason } | { at: 'confirm'; reason: Reason; base: number };

const partLabel = { all: 'All of it', half: 'Half', quarter: 'A quarter', one: 'One' } as const;

export function BinSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const s = useStock();
  const sheet = useRef<SheetHandle>(null);
  const [step, setStep] = useState<Step>({ at: 'menu' });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const amount = (base: number) => quantityText(base, item.dimension, item.displayUnit);

  async function take(reason: Reason, base: number) {
    setBusy(true);
    setProblem(null);
    try {
      const all = base >= item.balance;
      const binned = reason === 'thrown_away';
      const what = all ? item.name : `${amount(base)} of ${item.name}`; // some may be left, so say how much went
      const entryId = all ? await s.removeItem(item.id, reason) : await s.recordChange(item.id, -base, reason);
      successHaptic();
      sheet.current?.close(() =>
        toastWithUndo(
          `${what} ${binned ? 'binned' : all ? 'used up' : 'used'}`,
          binned ? 'trash' : 'check',
          what,
          () => s.undoTake(item.id, entryId),
        ),
      );
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(false);
    }
  }

  const pick = (reason: Reason, base: number) =>
    reason === 'thrown_away' ? setStep({ at: 'confirm', reason, base }) : void take(reason, base);

  let body: React.ReactNode;
  if (step.at === 'menu') {
    body = (
      <>
        <AppText variant="section">{item.name}</AppText>
        <AppText variant="small" color="muted">{`${amount(item.balance)} left`}</AppText>
        <Button
          label="Bin it (waste)"
          leftIcon="trash"
          variant="secondary"
          onPress={() => setStep({ at: 'amount', reason: 'thrown_away' })}
        />
        <Button
          label="Used up"
          leftIcon="utensils"
          variant="secondary"
          onPress={() => setStep({ at: 'amount', reason: 'used_up' })}
        />
      </>
    );
  } else if (step.at === 'amount') {
    body = (
      <>
        <AppText variant="section">
          {step.reason === 'thrown_away' ? `How much ${item.name} went in the bin?` : `How much ${item.name} was used?`}
        </AppText>
        {portionChoices(item.balance, item.dimension).map((p) => (
          <Button
            key={p.part}
            label={`${partLabel[p.part]} · ${amount(p.base)}`}
            variant="secondary"
            busy={busy}
            onPress={() => pick(step.reason, p.base)}
          />
        ))}
      </>
    );
  } else {
    body = (
      <>
        <AppText variant="section">{`Bin ${amount(step.base)} of ${item.name}?`}</AppText>
        <AppText variant="small" color="muted">
          {step.base >= item.balance
            ? 'It comes off your fridge and counts as food wasted.'
            : 'It counts as food wasted. The rest stays in your fridge.'}
        </AppText>
        <Button label="Yes, bin it" leftIcon="trash" busy={busy} onPress={() => void take(step.reason, step.base)} />
      </>
    );
  }

  return (
    <BottomSheet ref={sheet} locked={busy} onClose={onClose}>
      {body}
      {problem ? (
        <AppText variant="small" style={{ color: colors.danger }}>
          {problem}
        </AppText>
      ) : null}
      <Button label="Cancel" variant="text" disabled={busy} onPress={() => sheet.current?.close()} />
    </BottomSheet>
  );
}
