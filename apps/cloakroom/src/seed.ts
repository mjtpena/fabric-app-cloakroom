import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import { railForNumber, slotForNumber } from './domain/rules';
import type { Schema, TicketKind } from './model';

function seededUnit(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const existing = await store.repo('Cloakroom').list();
  if (existing.length > 0) return;

  // Opens at ctx.now - 3h, closes at ctx.now + 1h (4-hour evening)
  const opensAt = new Date(ctx.now.getTime() - 3 * 3_600_000);
  const closesAt = new Date(ctx.now.getTime() + 1 * 3_600_000);

  const room = await store.repo('Cloakroom').create({
    roomName: 'Winter Gala Cloakroom',
    opensAt: opensAt.toISOString(),
    closesAt: closesAt.toISOString(),
    rails: 4,
    hangersPerRail: 40,
    shelfSlots: 20,
    tempC: 3,
    expectedGuests: 220,
    staffCount: 2,
    leadSub: 'demo-admin',
    leadName: 'Alex Rivera',
  });

  // 169 tickets total: 138 held + 31 collected (sequential 1..169)
  const kinds: TicketKind[] = ['coat', 'coat', 'coat', 'coat', 'bag', 'umbrella', 'bulky'];
  const notes = ['Cashmere', 'Navy wool', 'Tote bag', 'Gift box', null, null, null, null];

  for (let num = 1; num <= 169; num++) {
    const r = seededUnit(num);
    const kind = num <= 145 ? kinds[Math.floor(r * 5)] : kinds[Math.floor(r * kinds.length)];
    const isCollected = num <= 31;
    const checkedInOffsetMin = Math.floor((num / 169) * 165); // spread across first 2h45m
    const checkedInAt = new Date(opensAt.getTime() + checkedInOffsetMin * 60_000).toISOString();
    const collectedAt = isCollected
      ? new Date(opensAt.getTime() + (checkedInOffsetMin + 45 + (num % 40)) * 60_000).toISOString()
      : null;

    await store.repo('Ticket').create({
      cloakroomId: room.id,
      number: num,
      rail: railForNumber(num, room.hangersPerRail),
      slot: slotForNumber(num, room.hangersPerRail),
      kind,
      checkedInAt,
      collectedAt,
      note: notes[num % notes.length],
      attendantSub: num % 2 === 0 ? 'demo-attendant' : 'demo-admin',
      status: isCollected ? 'collected' : 'held',
    });
  }

  // 16 x 15-min forecast bands across the 4-hour evening
  // Peaks above 90% capacity (153+ held units) around band 10-12,
  // and has an end-of-night crush (58-62 departures/band) needing 3 staff while 2 are rostered.
  const bandPlan: Array<[number, number]> = [
    [24, 0], [38, 1], [42, 2], [28, 3],
    [20, 4], [14, 5], [10, 6], [8, 6],
    [6, 5],  [5, 4],  [4, 4],  [3, 5],
    [1, 14], [0, 26], [0, 58], [0, 62],
  ];

  for (let i = 0; i < bandPlan.length; i++) {
    const [expectedIn, expectedOut] = bandPlan[i];
    const bandStart = new Date(opensAt.getTime() + i * 15 * 60_000).toISOString();
    await store.repo('ArrivalBand').create({
      cloakroomId: room.id,
      leadSub: 'demo-admin',
      bandStart,
      expectedIn,
      expectedOut,
    });
  }
}
