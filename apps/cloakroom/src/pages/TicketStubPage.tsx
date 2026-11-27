import { useCallback, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Button,
  Callout,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
} from '@x10/shared/ui';

import { nextTicketNumber, railForNumber, slotForNumber } from '../domain/rules';
import { checkInTicket, loadCloakroom } from '../domain/store';
import type { Schema, TicketKind } from '../model';

export function TicketStubPage() {
  const { store, me } = useApp<Schema>();
  const fetcher = useCallback(() => loadCloakroom(store), [store]);
  const state = useAsync(fetcher, [fetcher]);
  usePolling(state.reload, 5000);

  const [kind, setKind] = useState<TicketKind>('coat');
  const [note, setNote] = useState('');
  const [customNum, setCustomNum] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [lastIssued, setLastIssued] = useState<{ number: number; rail: number; slot: number } | null>(null);

  const room = state.data?.room ?? null;
  const tickets = state.data?.tickets ?? [];
  const nextNum = nextTicketNumber(tickets);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !me) return;
    setBusy(true);
    setErr(null);
    try {
      const requestedNumber = customNum.trim() ? Number(customNum.trim()) : undefined;
      const created = await checkInTicket(store, me, room, tickets, { kind, note, requestedNumber });
      setLastIssued({ number: created.number, rail: created.rail, slot: created.slot });
      setNote('');
      setCustomNum('');
      state.reload();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Check-in failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <PageHeader title="Ticket stub" subtitle="Check in a garment and assign sequential rail and slot" />
      {err && <InlineError error={err} />}
      {lastIssued && (
        <Callout tone="ok" title={`Issued ticket #${lastIssued.number}`}>
          Hang on <span className="font-mono font-semibold">Rail {lastIssued.rail}, Slot {lastIssued.slot}</span>.
        </Callout>
      )}

      <DataState state={state} isEmpty={(d) => !d.room}>
        {() =>
          room ? (
            <Section title={`Next sequential ticket: #${nextNum} (Rail ${railForNumber(nextNum, room.hangersPerRail)}, Slot ${slotForNumber(nextNum, room.hangersPerRail)})`}>
              <form onSubmit={handleCheckIn} className="grid gap-4 sm:grid-cols-2">
                <Field htmlFor="stub-kind" label="Item kind">
                  <Select id="stub-kind" aria-label="Item kind" value={kind} onChange={(e) => setKind(e.target.value as TicketKind)}>
                    <option value="coat">Coat (1 hanger)</option>
                    <option value="bag">Bag (0.5 unit)</option>
                    <option value="umbrella">Umbrella (0.25 unit)</option>
                    <option value="bulky">Bulky item (2 units)</option>
                  </Select>
                </Field>
                <Field htmlFor="stub-num" label="Override ticket # (optional)">
                  <Input
                    id="stub-num"
                    aria-label="Override ticket number"
                    type="number"
                    placeholder={`Auto (#${nextNum})`}
                    value={customNum}
                    onChange={(e) => setCustomNum(e.target.value)}
                  />
                </Field>
                <Field htmlFor="stub-note" label="Note (optional)" className="sm:col-span-2">
                  <Input
                    id="stub-note"
                    aria-label="Note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Camel wool overcoat"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Button type="submit" variant="primary" disabled={busy}>
                    Issue ticket stub
                  </Button>
                </div>
              </form>
            </Section>
          ) : null
        }
      </DataState>
    </div>
  );
}
