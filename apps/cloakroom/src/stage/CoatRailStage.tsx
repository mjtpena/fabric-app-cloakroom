import { useMemo, useState } from 'react';

import { useThemePref } from '@x10/shared/runtime';
import { Badge, Button, Input } from '@x10/shared/ui';

import {
  capacityUnits,
  dwellMinutes,
  isOverflowRisk,
  ticketUnits,
  woolSwatchForTicket,
  type BandForecast,
} from '../domain/rules';
import type { Cloakroom, Ticket } from '../model';

export type RailLens = 'occupancy' | 'dwell' | 'kind' | 'queue' | 'rail';

interface Props {
  room: Cloakroom;
  tickets: Ticket[];
  forecasts: BandForecast[];
  lens: RailLens;
  viewRole: 'lead' | 'attendant';
  focusedRail: number | null;
  onSelectRail: (rail: number | null) => void;
  scrubBandIdx: number | null;
  onScrubBandIdx: (idx: number | null) => void;
  onQuickCheckIn: () => void;
  onQuickCollect: (ticketNumber: number) => void;
  nowIso: string;
}

const W = 1000;
const H = 430;

export function CoatRailStage({
  room,
  tickets,
  forecasts,
  lens,
  viewRole,
  focusedRail,
  onSelectRail,
  scrubBandIdx,
  onScrubBandIdx,
  onQuickCheckIn,
  onQuickCollect,
  nowIso,
}: Props) {
  const [themePref] = useThemePref();
  const isDark =
    themePref === 'dark' ||
    (themePref === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [quickNum, setQuickNum] = useState('');

  const heldTickets = useMemo(() => tickets.filter((t) => t.status === 'held'), [tickets]);
  const cap = capacityUnits(room.rails, room.hangersPerRail, room.shelfSlots);
  const liveUnits = useMemo(() => ticketUnits(tickets), [tickets]);
  const activeBand = scrubBandIdx !== null ? forecasts[scrubBandIdx] ?? null : null;

  const displayedUnits = activeBand ? activeBand.predictedHeldUnits : liveUnits;
  const displayedPct = cap > 0 ? Math.round((displayedUnits / cap) * 100) : 0;
  const overflow = isOverflowRisk(displayedUnits, cap);
  const waitMin = activeBand ? activeBand.waitMin : (forecasts[forecasts.length - 1]?.waitMin ?? 0.4);
  const queueFigures = Math.min(18, Math.max(1, Math.round(waitMin * 1.4)));

  const ticketsByRailSlot = useMemo(() => {
    const map = new Map<string, Ticket>();
    for (const t of heldTickets) {
      map.set(`${t.rail}:${t.slot}`, t);
    }
    return map;
  }, [heldTickets]);

  const bgFill = isDark ? '#17111c' : '#faf7f4';
  const railLabelColor = isDark ? '#e2d9e8' : '#3b2436';
  const emptyHookColor = isDark ? '#4a3d52' : '#c7bcc9';

  const railCount = Math.max(1, room.rails);
  const rowH = (H - 36) / railCount;
  const leftPad = 76;
  const rightPad = 24;
  const usableW = W - leftPad - rightPad;
  const slotsPerRail = Math.max(10, room.hangersPerRail);
  const slotStep = usableW / slotsPerRail;

  return (
    <div className="flex h-full w-[calc(100%-var(--side-w,0px))] flex-col justify-between px-3 pb-24 pt-16 sm:px-6 sm:pb-20 sm:pt-20">
      {/* Main Brass Coat Rail SVG */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Coat rail showing ${heldTickets.length} held items across ${room.rails} brass rails (${displayedPct}% capacity)`}
          className="max-h-full w-full max-w-[1040px] rounded-2xl border border-border/70 shadow-sm"
          style={{ background: bgFill }}
        >
          <defs>
            <linearGradient id="brass-pole" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f6d88b" />
              <stop offset="45%" stopColor="#c9973e" />
              <stop offset="100%" stopColor="#8c6220" />
            </linearGradient>
          </defs>

          {Array.from({ length: railCount }, (_, rIdx) => {
            const railNum = rIdx + 1;
            const yPole = 28 + rIdx * rowH;
            const isDimmed = focusedRail !== null && focusedRail !== railNum;
            const railHeldCount = heldTickets.filter((t) => t.rail === railNum).length;

            return (
              <g
                key={railNum}
                opacity={isDimmed ? 0.35 : 1}
                className="cursor-pointer transition-opacity"
                onClick={() => onSelectRail(focusedRail === railNum ? null : railNum)}
              >
                {/* Rail label on left */}
                <text x="16" y={yPole + 4} fontSize="11" fontWeight="600" fill={railLabelColor}>
                  Rail {railNum}
                </text>
                <text
                  x="16"
                  y={yPole + 18}
                  fontSize="9"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                  fill={isDark ? '#a594b0' : '#7a6375'}
                >
                  {railHeldCount}/{slotsPerRail}
                </text>

                {/* Brass pole + end brackets */}
                <rect x={leftPad - 4} y={yPole - 3} width={usableW + 8} height="6" rx="3" fill="url(#brass-pole)" />
                <circle cx={leftPad - 4} cy={yPole} r="4.5" fill="#9c7026" />
                <circle cx={leftPad + usableW + 4} cy={yPole} r="4.5" fill="#9c7026" />

                {/* Hangers along the pole */}
                {Array.from({ length: slotsPerRail }, (_, sIdx) => {
                  const slotNum = sIdx + 1;
                  const x = leftPad + (sIdx + 0.5) * slotStep;
                  const ticket = ticketsByRailSlot.get(`${railNum}:${slotNum}`);

                  if (!ticket) {
                    return (
                      <g key={slotNum} transform={`translate(${x.toFixed(1)}, ${yPole + 3})`}>
                        <path
                          d="M0,0 L0,8 M-4,12 L0,8 L4,12"
                          fill="none"
                          stroke={emptyHookColor}
                          strokeWidth="1.2"
                          strokeLinecap="round"
                        />
                      </g>
                    );
                  }

                  const swatch = woolSwatchForTicket(ticket.number, ticket.kind);
                  const dwell = dwellMinutes(ticket, nowIso);
                  let fill = swatch.fill;
                  if (lens === 'dwell') {
                    fill = dwell > 150 ? '#b91c1c' : dwell > 90 ? '#d97706' : '#6b3356';
                  } else if (lens === 'kind') {
                    fill =
                      ticket.kind === 'coat'
                        ? '#6b3356'
                        : ticket.kind === 'bag'
                          ? '#b48452'
                          : ticket.kind === 'umbrella'
                            ? '#475569'
                            : '#9333ea';
                  }

                  return (
                    <g
                      key={slotNum}
                      data-testid={`ticket-hanger-${ticket.number}`}
                      transform={`translate(${x.toFixed(1)}, ${yPole + 3})`}
                    >
                      {/* Brass hanger hook */}
                      <line x1="0" y1="0" x2="0" y2="7" stroke="#c9973e" strokeWidth="1.2" />
                      {/* Garment silhouette by kind */}
                      {ticket.kind === 'bag' ? (
                        <>
                          <path d="M-3,7 Q0,14 3,7" fill="none" stroke="#c9973e" strokeWidth="1" />
                          <rect x="-5.5" y="13" width="11" height="16" rx="2.5" fill={fill} stroke={swatch.stroke} strokeWidth="0.7" />
                        </>
                      ) : ticket.kind === 'umbrella' ? (
                        <rect x="-2.2" y="8" width="4.4" height="32" rx="2" fill={fill} stroke={swatch.stroke} strokeWidth="0.7" />
                      ) : ticket.kind === 'bulky' ? (
                        <rect x="-6.5" y="10" width="13" height="24" rx="2" fill={fill} stroke="#f59e0b" strokeWidth="1" />
                      ) : (
                        <path
                          d="M-5.5,11 Q0,6 5.5,11 L7,44 Q0,47 -7,44 Z"
                          fill={fill}
                          stroke={swatch.stroke}
                          strokeWidth="0.7"
                        />
                      )}
                      {/* Numbered brass tag on every 5th or focused rail */}
                      {(slotNum % 5 === 1 || focusedRail === railNum) && (
                        <g transform="translate(0, 52)">
                          <rect x="-8" y="-5" width="16" height="10" rx="2" fill="#e6c26e" />
                          <text
                            y="2.5"
                            textAnchor="middle"
                            fontSize="6.5"
                            fontWeight="700"
                            fontFamily="ui-monospace, SFMono-Regular, monospace"
                            fill="#2d1e07"
                          >
                            {ticket.number}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Foot counter: Queue figures + Evening forecast scrub + Attendant quick bar */}
      <div className="mx-auto mt-2 w-full max-w-[1040px] space-y-2 rounded-xl border border-border/80 bg-surface/90 px-3 py-2.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold text-fg" data-testid="occupancy-readout">
              {displayedUnits}/{cap} units ({displayedPct}%)
            </span>
            {overflow && (
              <span data-testid="overflow-alert">
                <Badge tone="bad">Overflow rail needed (&ge;90%)</Badge>
              </span>
            )}
            <span className="text-muted">
              Queue wait: <span className="font-mono font-medium text-fg">{waitMin.toFixed(1)} min</span>
            </span>
            {/* Small queue figures */}
            <span className="inline-flex items-center gap-0.5" aria-label={`${queueFigures} guests in queue`}>
              {Array.from({ length: queueFigures }, (_, i) => (
                <span
                  key={i}
                  className="inline-block h-2.5 w-1.5 rounded-t-full bg-accent-9/80"
                />
              ))}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {activeBand ? (
              <Button size="sm" variant="ghost" onClick={() => onScrubBandIdx(null)}>
                Back to live
              </Button>
            ) : (
              <span className="font-mono text-[11px] text-muted">
                Live ({heldTickets.length} held)
              </span>
            )}
          </div>
        </div>

        {/* Evening forecast scrub slider */}
        {forecasts.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="w-20 shrink-0 font-mono text-[11px] text-muted">
              {activeBand ? `Forecast ${activeBand.timeLabel}` : 'Scrub evening'}
            </span>
            <input
              type="range"
              min={0}
              max={forecasts.length - 1}
              step={1}
              value={scrubBandIdx ?? 0}
              onChange={(e) => onScrubBandIdx(Number(e.target.value))}
              aria-label="Scrub evening forecast"
              data-testid="evening-slider"
              className="h-2 w-full cursor-pointer accent-purple-700"
            />
          </div>
        )}

        {/* Attendant quick counter mode */}
        {viewRole === 'attendant' && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2">
            <Button size="sm" variant="primary" onClick={onQuickCheckIn}>
              Check in next coat
            </Button>
            <div className="flex items-center gap-1.5">
              <Input
                aria-label="Quick retrieve ticket number"
                type="number"
                placeholder="Ticket #"
                value={quickNum}
                onChange={(e) => setQuickNum(e.target.value)}
                className="w-28"
              />
              <Button
                size="sm"
                variant="ghost"
                disabled={!quickNum}
                onClick={() => {
                  const n = Number(quickNum);
                  if (n > 0) {
                    onQuickCollect(n);
                    setQuickNum('');
                  }
                }}
              >
                Retrieve
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
