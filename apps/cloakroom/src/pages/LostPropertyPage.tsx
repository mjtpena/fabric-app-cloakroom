import { useCallback, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  InlineError,
  PageHeader,
  Section,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { loadCloakroom, markRemainingAsLost } from '../domain/store';
import type { Schema } from '../model';

export function LostPropertyPage() {
  const { store, me } = useApp<Schema>();
  const fetcher = useCallback(() => loadCloakroom(store), [store]);
  const state = useAsync(fetcher, [fetcher]);
  usePolling(state.reload, 5000);

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const room = state.data?.room ?? null;
  const tickets = state.data?.tickets ?? [];
  const held = tickets.filter((t) => t.status === 'held');
  const lost = tickets.filter((t) => t.status === 'lost');
  const canClose = !!me && !!room && (me.isAdmin || me.sub === room.leadSub);

  const handleCloseRoom = async () => {
    if (!room || !me) return;
    setBusy(true);
    setErr(null);
    try {
      await markRemainingAsLost(store, me, room, tickets);
      state.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to close room');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <PageHeader
        title="Lost property"
        subtitle="End-of-night uncollected items logged at close"
        actions={
          canClose && held.length > 0 ? (
            <Button variant="primary" onClick={handleCloseRoom} disabled={busy}>
              Close room & log {held.length} held as lost
            </Button>
          ) : undefined
        }
      />
      {err && <InlineError error={err} />}

      <DataState state={state} isEmpty={(d) => !d.room}>
        {() => (
          <Section title={`Logged lost property (${lost.length})`}>
            {lost.length === 0 ? (
              <p className="text-sm text-muted">
                No items logged as lost property yet. {held.length} items remain held on the rails.
              </p>
            ) : (
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th numeric>Ticket #</Th>
                      <Th>Rail / Slot</Th>
                      <Th>Kind</Th>
                      <Th>Note</Th>
                      <Th>Status</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {lost.map((t) => (
                      <Tr key={t.id}>
                        <Td numeric className="font-semibold text-fg">#{t.number}</Td>
                        <Td className="font-mono">R{t.rail} · S{t.slot}</Td>
                        <Td>{t.kind}</Td>
                        <Td className="text-muted">{t.note ?? '—'}</Td>
                        <Td><Badge tone="bad">lost</Badge></Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            )}
          </Section>
        )}
      </DataState>
    </div>
  );
}
