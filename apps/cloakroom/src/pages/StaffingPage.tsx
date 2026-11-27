import { useCallback, useMemo } from 'react';

import { SimpleBarChart } from '@x10/shared/charts';
import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { coatRate, demandUnits, evaluateBands } from '../domain/rules';
import { loadCloakroom } from '../domain/store';
import type { Schema } from '../model';

export function StaffingPage() {
  const { store } = useApp<Schema>();
  const fetcher = useCallback(() => loadCloakroom(store), [store]);
  const state = useAsync(fetcher, [fetcher]);
  usePolling(state.reload, 5000);

  const room = state.data?.room ?? null;
  const bands = state.data?.bands ?? [];
  const forecasts = useMemo(() => (room ? evaluateBands(room, bands) : []), [room, bands]);

  const peakNeeded = forecasts.reduce((m, f) => Math.max(m, f.neededStaff), 0);
  const peakWait = forecasts.reduce((m, f) => Math.max(m, f.waitMin), 0);
  const chartData = forecasts.map((f) => ({
    band: f.timeLabel,
    needed: f.neededStaff,
    rostered: f.rosteredStaff,
  }));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <PageHeader title="Staffing chart" subtitle="Erlang C required vs rostered attendants per 15-minute band" />

      <DataState state={state} isEmpty={(d) => !d.room}>
        {() =>
          room ? (
            <>
              <StatStrip>
                <Stat label="Coat rate" value={`${Math.round(coatRate(room.tempC) * 100)}%`} hint={`at ${room.tempC} °C`} />
                <Stat label="Forecast demand" value={`${demandUnits(room.expectedGuests, room.tempC)}`} hint={`from ${room.expectedGuests} guests`} />
                <Stat label="Peak staff needed" value={`${peakNeeded}`} hint={`${room.staffCount} rostered`} />
                <Stat label="Peak wait" value={`${peakWait.toFixed(1)} min`} hint="at current roster" />
              </StatStrip>

              <Section title="Needed vs rostered staff by band">
                <SimpleBarChart
                  title="Needed vs rostered staff"
                  summary="Erlang C staffing requirement compared to rostered attendants across 15-minute bands"
                  data={chartData}
                  xKey="band"
                  series={[
                    { key: 'needed', label: 'Needed' },
                    { key: 'rostered', label: 'Rostered' },
                  ]}
                  height={220}
                  bare
                />
              </Section>

              <Section title="Band breakdown">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Band</Th>
                        <Th numeric>In</Th>
                        <Th numeric>Out</Th>
                        <Th numeric>Load (A)</Th>
                        <Th numeric>Needed</Th>
                        <Th numeric>Wait (min)</Th>
                        <Th numeric>Occupancy</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {forecasts.map((f) => (
                        <Tr key={f.bandId}>
                          <Td className="font-mono font-medium text-fg">{f.timeLabel}</Td>
                          <Td numeric>{f.expectedIn}</Td>
                          <Td numeric>{f.expectedOut}</Td>
                          <Td numeric>{f.offeredLoadA.toFixed(2)}</Td>
                          <Td numeric>
                            <Badge tone={f.shortfall > 0 ? 'bad' : 'ok'}>{f.neededStaff}</Badge>
                          </Td>
                          <Td numeric>{f.waitMin.toFixed(1)}</Td>
                          <Td numeric>{f.occupancyPct}%</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </>
          ) : null
        }
      </DataState>
    </div>
  );
}
