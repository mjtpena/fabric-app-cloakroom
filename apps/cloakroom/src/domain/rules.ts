import type { ArrivalBand, Cloakroom, Ticket, TicketKind } from '../model';
import {
  BAND_MINUTES,
  OVERFLOW_THRESHOLD,
  SERVICE_TIME_IN_MIN,
  SERVICE_TIME_OUT_MIN,
  TARGET_SERVICE_LEVEL,
  TARGET_WAIT_MIN,
  UNIT_WEIGHTS,
  WOOL_SWATCHES,
} from './config';

/** Rule 1: Coat rate from weather temperature (°C). */
export function coatRate(tempC: number): number {
  const raw = (20 - tempC) / 20;
  return Math.max(0.05, Math.min(0.95, raw));
}

export function demandUnits(expectedGuests: number, tempC: number): number {
  return Math.round(expectedGuests * coatRate(tempC) * 100) / 100;
}

export function capacityUnits(rails: number, hangersPerRail: number, shelfSlots: number): number {
  return rails * hangersPerRail + shelfSlots * 0.5;
}

export function ticketUnits(tickets: Ticket[]): number {
  let sum = 0;
  for (const t of tickets) {
    if (t.status === 'held') sum += UNIT_WEIGHTS[t.kind];
  }
  return Math.round(sum * 100) / 100;
}

export function isOverflowRisk(usedUnits: number, capUnits: number): boolean {
  if (capUnits <= 0) return true;
  return usedUnits / capUnits >= OVERFLOW_THRESHOLD;
}

/**
 * Rule 2: Pure Erlang C probability of waiting C(c, A).
 * Returns 1 when c <= A (unstable queue), 0 when A <= 0.
 */
export function erlangC(c: number, offeredLoadA: number): number {
  if (offeredLoadA <= 0) return 0;
  if (c <= offeredLoadA) return 1;

  // Compute A^k / k! iteratively to avoid factorial overflow
  let sum = 0;
  let term = 1; // k = 0
  for (let k = 0; k < c; k++) {
    if (k > 0) term = (term * offeredLoadA) / k;
    sum += term;
  }
  const cTerm = (term * offeredLoadA) / c;
  const tail = cTerm * (c / (c - offeredLoadA));
  return tail / (sum + tail);
}

/** Service level SL(c) = 1 - C(c, A) * exp(-(c - A) * t / s). */
export function serviceLevel(
  c: number,
  offeredLoadA: number,
  targetWaitMin = TARGET_WAIT_MIN,
  serviceMin = SERVICE_TIME_OUT_MIN,
): number {
  if (offeredLoadA <= 0) return 1;
  if (c <= offeredLoadA) return 0;
  const pw = erlangC(c, offeredLoadA);
  return 1 - pw * Math.exp((-(c - offeredLoadA) * targetWaitMin) / serviceMin);
}

export function expectedWaitMin(c: number, offeredLoadA: number, serviceMin: number): number {
  if (offeredLoadA <= 0) return 0;
  if (c <= offeredLoadA) return 25; // Capped display wait when saturated
  const pw = erlangC(c, offeredLoadA);
  return Math.round(((pw * serviceMin) / (c - offeredLoadA)) * 10) / 10;
}

/** Smallest integer c > A with SL(c) >= targetSL. */
export function staffNeeded(
  lambdaPerMin: number,
  serviceMin: number,
  targetSL = TARGET_SERVICE_LEVEL,
  targetWaitMin = TARGET_WAIT_MIN,
): number {
  const A = lambdaPerMin * serviceMin;
  if (A <= 0) return 1;
  let c = Math.floor(A) + 1;
  while (c < 50) {
    if (serviceLevel(c, A, targetWaitMin, serviceMin) >= targetSL) return c;
    c += 1;
  }
  return c;
}

/** Rule 3: Rail & slot from sequential ticket number. */
export function railForNumber(ticketNumber: number, hangersPerRail: number): number {
  return Math.ceil(ticketNumber / Math.max(1, hangersPerRail));
}

export function slotForNumber(ticketNumber: number, hangersPerRail: number): number {
  const per = Math.max(1, hangersPerRail);
  return ((ticketNumber - 1) % per) + 1;
}

export function nextTicketNumber(tickets: Ticket[]): number {
  let max = 0;
  for (const t of tickets) {
    if (t.number > max) max = t.number;
  }
  return max + 1;
}

export interface BandForecast {
  bandId: string;
  bandStart: string;
  timeLabel: string;
  expectedIn: number;
  expectedOut: number;
  offeredLoadA: number;
  neededStaff: number;
  rosteredStaff: number;
  shortfall: number;
  waitMin: number;
  predictedHeldUnits: number;
  occupancyPct: number;
  overflowAlert: boolean;
}

/** Rule 4: Compute band-by-band Erlang C staffing and cumulative predicted occupancy. */
export function evaluateBands(room: Cloakroom, bands: ArrivalBand[]): BandForecast[] {
  const cap = capacityUnits(room.rails, room.hangersPerRail, room.shelfSlots);
  const sorted = [...bands].sort((a, b) => a.bandStart.localeCompare(b.bandStart));
  let runningHeld = 0;

  return sorted.map((b) => {
    runningHeld = Math.max(0, runningHeld + b.expectedIn - b.expectedOut);
    const lambdaIn = b.expectedIn / BAND_MINUTES;
    const lambdaOut = b.expectedOut / BAND_MINUTES;
    const aIn = lambdaIn * SERVICE_TIME_IN_MIN;
    const aOut = lambdaOut * SERVICE_TIME_OUT_MIN;
    const offeredLoadA = Math.round((aIn + aOut) * 100) / 100;
    const totalLambda = lambdaIn + lambdaOut;
    const avgService = totalLambda > 0 ? (aIn + aOut) / totalLambda : SERVICE_TIME_OUT_MIN;
    const neededStaff = staffNeeded(totalLambda, avgService);
    const waitMin = expectedWaitMin(room.staffCount, offeredLoadA, avgService);
    const occupancyPct = cap > 0 ? Math.round((runningHeld / cap) * 100) : 0;
    const d = new Date(b.bandStart);
    const timeLabel = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    return {
      bandId: b.id,
      bandStart: b.bandStart,
      timeLabel,
      expectedIn: b.expectedIn,
      expectedOut: b.expectedOut,
      offeredLoadA,
      neededStaff,
      rosteredStaff: room.staffCount,
      shortfall: Math.max(0, neededStaff - room.staffCount),
      waitMin,
      predictedHeldUnits: runningHeld,
      occupancyPct,
      overflowAlert: isOverflowRisk(runningHeld, cap),
    };
  });
}

/** Rule 5: Dwell time in minutes for a ticket. */
export function dwellMinutes(ticket: Ticket, nowIso: string): number {
  const start = new Date(ticket.checkedInAt).getTime();
  const end = ticket.collectedAt ? new Date(ticket.collectedAt).getTime() : new Date(nowIso).getTime();
  return Math.max(0, Math.round((end - start) / 60_000));
}

/** Deterministic wool swatch from ticket number. */
export function woolSwatchForTicket(ticketNumber: number, kind: TicketKind) {
  if (kind === 'umbrella') return { name: 'Slate', fill: '#475569', stroke: '#64748b' };
  const idx = (ticketNumber * 2654435761) % WOOL_SWATCHES.length;
  return WOOL_SWATCHES[Math.abs(idx)];
}
