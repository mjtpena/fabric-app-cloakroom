import { useCallback, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
} from '@x10/shared/ui';

import { railForNumber, slotForNumber } from '../domain/rules';
import { loadCloakroom, updateCloakroomSetup } from '../domain/store';
import type { Schema } from '../model';

export function RailWalkPage() {
  const { store, me } = useApp<Schema>();
  const fetcher = useCallback(() => loadCloakroom(store), [store]);
  const state = useAsync(fetcher, [fetcher]);
  usePolling(state.reload, 5000);

  const [lookup, setLookup] = useState('41');
  const [staffInput, setStaffInput] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const room = state.data?.room ?? null;
  const num = Number(lookup);
  const canEditSetup = !!me && !!room && (me.isAdmin || me.sub === room.leadSub);

  const handleUpdateStaff = async () => {
    if (!room || !me) return;
    const nextStaff = Number(staffInput);
    if (!Number.isInteger(nextStaff) || nextStaff < 1) return;
    setBusy(true);
    setErr(null);
    try {
      await updateCloakroomSetup(store, me, room, { staffCount: nextStaff });
      setStaffInput('');
      state.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to update setup');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <PageHeader title="Rail walk" subtitle="Instant rail and slot lookup for sequential tickets" />
      {err && <InlineError error={err} />}

      <DataState state={state} isEmpty={(d) => !d.room}>
        {() =>
          room ? (
            <>
              <Section title="Locate ticket on rail">
                <div className="flex flex-wrap items-end gap-4">
                  <Field htmlFor="walk-num" label="Ticket number">
                    <Input
                      id="walk-num"
                      aria-label="Ticket number"
                      type="number"
                      min="1"
                      value={lookup}
                      onChange={(e) => setLookup(e.target.value)}
                    />
                  </Field>
                  {num > 0 && (
                    <div className="rounded-lg border border-border bg-surface px-4 py-2 font-mono text-sm">
                      Rail <strong>{railForNumber(num, room.hangersPerRail)}</strong> · Slot{' '}
                      <strong>{slotForNumber(num, room.hangersPerRail)}</strong> of {room.hangersPerRail}
                    </div>
                  )}
                </div>
              </Section>

              <Section title="Room setup (Cloakroom lead only)">
                <div className="flex flex-wrap items-end gap-3">
                  <Field htmlFor="setup-staff" label={`Rostered staff (currently ${room.staffCount})`}>
                    <Input
                      id="setup-staff"
                      aria-label="Rostered staff"
                      type="number"
                      min="1"
                      placeholder={String(room.staffCount)}
                      value={staffInput}
                      onChange={(e) => setStaffInput(e.target.value)}
                      disabled={!canEditSetup}
                    />
                  </Field>
                  <Button
                    variant="primary"
                    disabled={!canEditSetup || busy || !staffInput}
                    onClick={handleUpdateStaff}
                  >
                    Update staffing
                  </Button>
                </div>
                {!canEditSetup && (
                  <p className="mt-2 text-xs text-muted">
                    Only the cloakroom lead ({room.leadName}) can modify room setup or rostered staff.
                  </p>
                )}
              </Section>
            </>
          ) : null
        }
      </DataState>
    </div>
  );
}
