import { useCallback, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
} from '@x10/shared/ui';

import { collectTicket, loadCloakroom } from '../domain/store';
import type { Schema } from '../model';

export function CounterPage() {
  const { store, me } = useApp<Schema>();
  const fetcher = useCallback(() => loadCloakroom(store), [store]);
  const state = useAsync(fetcher, [fetcher]);
  usePolling(state.reload, 5000);

  const [queryNum, setQueryNum] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [collectedMsg, setCollectedMsg] = useState<string | null>(null);

  const room = state.data?.room ?? null;
  const tickets = state.data?.tickets ?? [];
  const parsedNum = Number(queryNum.trim());
  const match = parsedNum > 0 ? tickets.find((t) => t.number === parsedNum) ?? null : null;

  const handleCollect = async () => {
    if (!room || !me || !match) return;
    setBusy(true);
    setErr(null);
    setCollectedMsg(null);
    try {
      await collectTicket(store, me, room, match);
      setCollectedMsg(`Ticket #${match.number} retrieved from Rail ${match.rail}, Slot ${match.slot}.`);
      setQueryNum('');
      state.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to retrieve ticket');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <PageHeader title="Counter" subtitle="One-tap retrieval by ticket number" />
      {err && <InlineError error={err} />}
      {collectedMsg && <Callout tone="ok" title="Retrieved">{collectedMsg}</Callout>}

      <DataState state={state} isEmpty={(d) => !d.room}>
        {() =>
          room ? (
            <Section title="Find & retrieve">
              <div className="flex flex-wrap items-end gap-3">
                <Field htmlFor="counter-ticket" label="Ticket number">
                  <Input
                    id="counter-ticket"
                    aria-label="Ticket number"
                    type="number"
                    placeholder="e.g. 41"
                    value={queryNum}
                    onChange={(e) => setQueryNum(e.target.value)}
                  />
                </Field>
                <Button variant="primary" disabled={busy || !match || match.status !== 'held'} onClick={handleCollect}>
                  Retrieve coat
                </Button>
              </div>

              {match && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-4">
                  <div>
                    <div className="font-mono text-lg font-semibold text-fg">
                      Ticket #{match.number} — Rail {match.rail}, Slot {match.slot}
                    </div>
                    <div className="text-xs text-muted">
                      Kind: {match.kind} {match.note ? `· ${match.note}` : ''}
                    </div>
                  </div>
                  <Badge tone={match.status === 'held' ? 'warn' : 'ok'}>{match.status}</Badge>
                </div>
              )}
            </Section>
          ) : null
        }
      </DataState>
    </div>
  );
}
