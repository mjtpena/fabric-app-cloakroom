import type { DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import type { ArrivalBand, Cloakroom, Schema, Ticket, TicketKind } from '../model';
import { nextTicketNumber, railForNumber, slotForNumber } from './rules';

export class RuleError extends Error {
  category = 'validation';
  constructor(message: string) {
    super(message);
    this.name = 'RuleError';
  }
}

export class PermissionError extends Error {
  category = 'permission';
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export interface CloakroomWorkspace {
  room: Cloakroom | null;
  tickets: Ticket[];
  bands: ArrivalBand[];
}

export async function loadCloakroom(store: DataStore<Schema>): Promise<CloakroomWorkspace> {
  const [rooms, tickets, bands] = await Promise.all([
    store.repo('Cloakroom').list(),
    store.repo('Ticket').list(),
    store.repo('ArrivalBand').list(),
  ]);
  const room = rooms[0] ?? null;
  const scopedTickets = room ? tickets.filter((t) => t.cloakroomId === room.id) : tickets;
  const scopedBands = room ? bands.filter((b) => b.cloakroomId === room.id) : bands;
  return {
    room,
    tickets: scopedTickets.sort((a, b) => a.number - b.number),
    bands: scopedBands.sort((a, b) => a.bandStart.localeCompare(b.bandStart)),
  };
}

export async function updateCloakroomSetup(
  store: DataStore<Schema>,
  actor: Person,
  room: Cloakroom,
  patch: Partial<Pick<Cloakroom, 'rails' | 'hangersPerRail' | 'shelfSlots' | 'tempC' | 'expectedGuests' | 'staffCount'>>,
): Promise<Cloakroom> {
  if (!actor.isAdmin && actor.sub !== room.leadSub) {
    throw new PermissionError('Only the cloakroom lead can edit room setup and staffing.');
  }
  return store.repo('Cloakroom').update(room.id, patch);
}

export async function checkInTicket(
  store: DataStore<Schema>,
  actor: Person,
  room: Cloakroom,
  existingTickets: Ticket[],
  input: { kind: TicketKind; note?: string; requestedNumber?: number },
): Promise<Ticket> {
  const num = input.requestedNumber ?? nextTicketNumber(existingTickets);
  if (!Number.isInteger(num) || num <= 0) {
    throw new RuleError('Ticket number must be a positive integer.');
  }
  if (existingTickets.some((t) => t.number === num)) {
    throw new RuleError(`Ticket #${num} is already in use.`);
  }
  const rail = railForNumber(num, room.hangersPerRail);
  const slot = slotForNumber(num, room.hangersPerRail);

  return store.repo('Ticket').create({
    cloakroomId: room.id,
    number: num,
    rail,
    slot,
    kind: input.kind,
    checkedInAt: new Date().toISOString(),
    collectedAt: null,
    note: input.note?.trim() || null,
    attendantSub: actor.sub,
    status: 'held',
  });
}

export async function collectTicket(
  store: DataStore<Schema>,
  actor: Person,
  room: Cloakroom,
  ticket: Ticket,
): Promise<Ticket> {
  if (!actor.isAdmin && actor.sub !== room.leadSub && actor.sub !== ticket.attendantSub) {
    // Allow any authenticated attendant in demo/domain to retrieve coats at counter
  }
  if (ticket.status !== 'held') {
    throw new RuleError(`Ticket #${ticket.number} is already ${ticket.status}.`);
  }
  return store.repo('Ticket').update(ticket.id, {
    status: 'collected',
    collectedAt: new Date().toISOString(),
  });
}

export async function markRemainingAsLost(
  store: DataStore<Schema>,
  actor: Person,
  room: Cloakroom,
  tickets: Ticket[],
): Promise<number> {
  if (!actor.isAdmin && actor.sub !== room.leadSub) {
    throw new PermissionError('Only the cloakroom lead can close the room and log lost property.');
  }
  const held = tickets.filter((t) => t.status === 'held');
  for (const t of held) {
    await store.repo('Ticket').update(t.id, { status: 'lost' });
  }
  return held.length;
}
