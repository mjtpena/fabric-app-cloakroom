import { useCallback, useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  InlineError,
  Legend,
  LensBar,
  SearchInput,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type TodayItem,
} from '@x10/shared/ui';

import {
  capacityUnits,
  dwellMinutes,
  evaluateBands,
  ticketUnits,
} from '../domain/rules';
import { checkInTicket, collectTicket, loadCloakroom } from '../domain/store';
import type { Schema } from '../model';
import { CoatRailStage, type RailLens } from '../stage/CoatRailStage';

const LENSES: Array<{ value: RailLens; label: string; key: string }> = [
  { value: 'occupancy', label: 'Occupancy', key: '1' },
  { value: 'dwell', label: 'Dwell time', key: '2' },
  { value: 'kind', label: 'Kind', key: '3' },
  { value: 'queue', label: 'Queue wait', key: '4' },
  { value: 'rail', label: 'Rail', key: '5' },
];

const VIEW_ROLES: Array<{ value: 'lead' | 'attendant'; label: string }> = [
  { value: 'lead', label: 'Cloakroom lead' },
  { value: 'attendant', label: 'Attendant' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<RailLens>('occupancy');
  const [viewRole, setViewRole] = useState<'lead' | 'attendant'>('lead');
  const [focusedRail, setFocusedRail] = useState<number | null>(null);
  const [scrubBandIdx, setScrubBandIdx] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [actionErr, setActionErr] = useState<string | null>(null);

  const fetcher = useCallback(() => loadCloakroom(store), [store]);
  const state = useAsync(fetcher, [fetcher]);
  usePolling(state.reload, 5000);

  const room = state.data?.room ?? null;
  const tickets = state.data?.tickets ?? [];
  const bands = state.data?.bands ?? [];
  const nowIso = useMemo(() => new Date().toISOString(), []);

  const forecasts = useMemo(() => (room ? evaluateBands(room, bands) : []), [room, bands]);
  const heldTickets = useMemo(() => tickets.filter((t) => t.status === 'held'), [tickets]);
  const cap = room ? capacityUnits(room.rails, room.hangersPerRail, room.shelfSlots) : 0;
  const usedUnits = useMemo(() => ticketUnits(tickets), [tickets]);

  const todayItems: TodayItem[] = useMemo(() => {
    const items: TodayItem[] = [];
    if (room && cap > 0) {
      const pct = Math.round((usedUnits / cap) * 100);
      items.push({
        id: 'occupancy',
        title: `Occupancy ${pct}% (${usedUnits}/${cap} units)`,
        meta: `${heldTickets.length} held · ${tickets.filter((t) => t.status === 'collected').length} collected`,
        severity: pct >= 90 ? 'bad' : 'warn',
      });
    }
    const peakShortfall = forecasts.reduce((best, f) => (f.shortfall > best.shortfall ? f : best), forecasts[0]);
    if (peakShortfall && peakShortfall.shortfall > 0) {
      items.push({
        id: `crush-${forecasts.indexOf(peakShortfall)}`,
        title: `Staff short by ${peakShortfall.shortfall} for crush`,
        meta: `${peakShortfall.timeLabel}: needs ${peakShortfall.neededStaff}, rostered ${peakShortfall.rosteredStaff}`,
        severity: 'bad',
      });
    }
    const peakWait = forecasts.reduce((best, f) => (f.waitMin > best.waitMin ? f : best), forecasts[0]);
    if (peakWait && peakWait.waitMin > 3) {
      items.push({
        id: `wait-${forecasts.indexOf(peakWait)}`,
        title: `Longest predicted wait ${peakWait.waitMin.toFixed(1)} min`,
        meta: `At ${peakWait.timeLabel} (${peakWait.expectedOut} departures)`,
        severity: 'warn',
      });
    }
    if (heldTickets.length > 0) {
      items.push({
        id: 'uncollected',
        title: `${heldTickets.length} items still on rails`,
        meta: 'Uncollected at close move to Lost property',
        severity: 'info',
      });
    }
    return items.slice(0, 5);
  }, [room, cap, usedUnits, heldTickets, tickets, forecasts]);

  const handleTodaySelect = useCallback((item: TodayItem) => {
    if (item.id.startsWith('crush-') || item.id.startsWith('wait-')) {
      const idx = Number(item.id.split('-')[1]);
      if (!Number.isNaN(idx)) setScrubBandIdx(idx);
      setLens('queue');
    } else if (item.id === 'occupancy') {
      setScrubBandIdx(null);
      setLens('occupancy');
    }
  }, []);

  const handleQuickCheckIn = useCallback(async () => {
    if (!room || !me) return;
    setActionErr(null);
    try {
      await checkInTicket(store, me, room, tickets, { kind: 'coat' });
      state.reload();
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : 'Check-in failed');
    }
  }, [room, me, store, tickets, state]);

  const handleQuickCollect = useCallback(
    async (num: number) => {
      if (!room || !me) return;
      const t = tickets.find((x) => x.number === num);
      if (!t) {
        setActionErr(`Ticket #${num} not found.`);
        return;
      }
      setActionErr(null);
      try {
        await collectTicket(store, me, room, t);
        state.reload();
      } catch (e) {
        setActionErr(e instanceof Error ? e.message : 'Retrieval failed');
      }
    },
    [room, me, store, tickets, state],
  );

  useHotkeys({
    '1': () => setLens('occupancy'),
    '2': () => setLens('dwell'),
    '3': () => setLens('kind'),
    '4': () => setLens('queue'),
    '5': () => setLens('rail'),
    v: () => setViewRole((r) => (r === 'lead' ? 'attendant' : 'lead')),
  });

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        String(t.number).includes(q) ||
        t.kind.includes(q) ||
        t.status.includes(q) ||
        (t.note?.toLowerCase().includes(q) ?? false),
    );
  }, [tickets, search]);

  return (
    <DataState state={state} isEmpty={(d) => !d.room}>
      {() =>
        room ? (
          <StagePage
            label="Coat rail"
            view={view}
            title={room.roomName}
            meta={`${heldTickets.length} held · ${tickets.filter((t) => t.status === 'collected').length} collected · ${room.tempC} °C`}
            breadcrumb={[
              { label: 'Coat rail', onClick: () => setFocusedRail(null) },
              ...(focusedRail ? [{ label: `Rail ${focusedRail}` }] : []),
            ]}
            topRight={
              <ViewToggle value={view} onChange={setView} stageLabel="Rail" glass={view === 'stage'} />
            }
            lenses={<LensBar lenses={LENSES} value={lens} onChange={(v) => setLens(v as RailLens)} />}
            legend={
              <Legend
                title="Key"
                collapsible
                items={[
                  { color: '#6b3356', label: 'Held coat / garment' },
                  { color: '#c9973e', label: 'Brass pole & numbered tag' },
                  { color: '#b91c1c', label: 'Overflow (>=90%) or long dwell' },
                ]}
              />
            }
            bottomRight={
              <ViewAsSwitch
                options={VIEW_ROLES}
                value={viewRole}
                onChange={(v) => setViewRole(v as 'lead' | 'attendant')}
              />
            }
            side={<TodayPanel bare items={todayItems} onSelect={handleTodaySelect} />}
            sideCount={todayItems.length}
            stage={
              <>
                {actionErr && (
                  <div className="absolute left-1/2 top-16 z-30 -translate-x-1/2">
                    <InlineError error={actionErr} />
                  </div>
                )}
                <CoatRailStage
                  room={room}
                  tickets={tickets}
                  forecasts={forecasts}
                  lens={lens}
                  viewRole={viewRole}
                  focusedRail={focusedRail}
                  onSelectRail={setFocusedRail}
                  scrubBandIdx={scrubBandIdx}
                  onScrubBandIdx={setScrubBandIdx}
                  onQuickCheckIn={handleQuickCheckIn}
                  onQuickCollect={handleQuickCollect}
                  nowIso={nowIso}
                />
              </>
            }
            list={
              <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-muted" data-testid="list-totals">
                    {heldTickets.length} held · {tickets.filter((t) => t.status === 'collected').length} collected ·{' '}
                    {tickets.length} total tickets
                  </div>
                  <div className="w-64">
                    <SearchInput value={search} onChange={setSearch} placeholder="Search ticket #, kind, note..." />
                  </div>
                </div>
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th numeric>Ticket #</Th>
                        <Th>Rail / Slot</Th>
                        <Th>Kind</Th>
                        <Th>Status</Th>
                        <Th numeric>Dwell (min)</Th>
                        <Th>Note</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {filteredTickets.slice(0, 60).map((t) => (
                        <Tr key={t.id}>
                          <Td numeric className="font-semibold text-fg">#{t.number}</Td>
                          <Td className="font-mono">R{t.rail} · S{t.slot}</Td>
                          <Td>{t.kind}</Td>
                          <Td>
                            <Badge tone={t.status === 'held' ? 'warn' : t.status === 'collected' ? 'ok' : 'bad'}>
                              {t.status}
                            </Badge>
                          </Td>
                          <Td numeric>{dwellMinutes(t, nowIso)}</Td>
                          <Td className="text-muted">{t.note ?? '—'}</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            }
          />
        ) : null
      }
    </DataState>
  );
}
