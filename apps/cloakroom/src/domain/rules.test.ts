import { describe, expect, it } from 'vitest';

import type { ArrivalBand, Cloakroom, Ticket } from '../model';
import {
  capacityUnits,
  coatRate,
  demandUnits,
  dwellMinutes,
  erlangC,
  evaluateBands,
  isOverflowRisk,
  railForNumber,
  serviceLevel,
  slotForNumber,
  staffNeeded,
} from './rules';

describe('Rule 1: Coat rate, demand units, and overflow threshold', () => {
  it('clamps coatRate between 0.05 and 0.95', () => {
    expect(coatRate(3)).toBeCloseTo(0.85, 5);
    expect(coatRate(-5)).toBe(0.95);
    expect(coatRate(25)).toBe(0.05);
  });

  it('computes capacity units and flags overflow at >= 90%', () => {
    const cap = capacityUnits(4, 40, 20); // 160 + 10 = 170
    expect(cap).toBe(170);
    expect(demandUnits(220, 3)).toBeCloseTo(187, 2);
    expect(isOverflowRisk(152, 170)).toBe(false);
    expect(isOverflowRisk(153, 170)).toBe(true);
  });
});

describe('Rule 2: Pure Erlang C staffing', () => {
  it('matches published reference case: A=8, c=10 gives ~40.9% wait probability', () => {
    const pw = erlangC(10, 8);
    expect(pw).toBeGreaterThan(0.39);
    expect(pw).toBeLessThan(0.42);
  });

  it('returns 1 when c <= A and 0 when A <= 0', () => {
    expect(erlangC(5, 5)).toBe(1);
    expect(erlangC(5, 0)).toBe(0);
  });

  it('increases required staff monotonically with offered load', () => {
    const low = staffNeeded(1, 0.5); // A = 0.5
    const mid = staffNeeded(4, 0.5); // A = 2.0
    const high = staffNeeded(10, 0.5); // A = 5.0
    expect(low).toBeLessThanOrEqual(mid);
    expect(mid).toBeLessThan(high);
    expect(serviceLevel(high, 5, 3, 0.5)).toBeGreaterThanOrEqual(0.9);
  });
});

describe('Rule 3: Sequential ticket rail & slot mapping', () => {
  it('maps ticket numbers to rail = ceil(number / hangersPerRail)', () => {
    expect(railForNumber(1, 40)).toBe(1);
    expect(railForNumber(40, 40)).toBe(1);
    expect(railForNumber(41, 40)).toBe(2);
    expect(railForNumber(140, 40)).toBe(4);
    expect(slotForNumber(41, 40)).toBe(1);
    expect(slotForNumber(80, 40)).toBe(40);
  });
});

describe('Rule 4 & 5: Band forecast overflow & dwell time', () => {
  it('detects 90% overflow crossing and crush staffing shortfall', () => {
    const room: Cloakroom = {
      id: 'r1',
      roomName: 'Grand Hall',
      opensAt: '2026-12-10T18:00:00.000Z',
      closesAt: '2026-12-10T22:00:00.000Z',
      rails: 4,
      hangersPerRail: 40,
      shelfSlots: 20,
      tempC: 3,
      expectedGuests: 220,
      staffCount: 2,
      leadSub: 'demo-admin',
      leadName: 'Alex Rivera',
    };
    const bands: ArrivalBand[] = [
      { id: 'b1', cloakroomId: 'r1', leadSub: 'demo-admin', bandStart: '2026-12-10T18:00:00.000Z', expectedIn: 90, expectedOut: 0 },
      { id: 'b2', cloakroomId: 'r1', leadSub: 'demo-admin', bandStart: '2026-12-10T18:15:00.000Z', expectedIn: 70, expectedOut: 2 },
      { id: 'b3', cloakroomId: 'r1', leadSub: 'demo-admin', bandStart: '2026-12-10T21:45:00.000Z', expectedIn: 0, expectedOut: 60 },
    ];
    const forecast = evaluateBands(room, bands);
    expect(forecast[0].overflowAlert).toBe(false);
    expect(forecast[1].overflowAlert).toBe(true); // 158 / 170 = 93%
    expect(forecast[2].neededStaff).toBeGreaterThan(2);
    expect(forecast[2].shortfall).toBeGreaterThan(0);
  });

  it('computes dwell minutes accurately', () => {
    const t: Ticket = {
      id: 't1',
      cloakroomId: 'r1',
      number: 12,
      rail: 1,
      slot: 12,
      kind: 'coat',
      checkedInAt: '2026-12-10T19:00:00.000Z',
      collectedAt: '2026-12-10T21:15:00.000Z',
      note: null,
      attendantSub: 'demo-attendant',
      status: 'collected',
    };
    expect(dwellMinutes(t, '2026-12-10T22:00:00.000Z')).toBe(135);
  });
});
