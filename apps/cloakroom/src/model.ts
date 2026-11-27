import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type TicketKind = 'coat' | 'bag' | 'umbrella' | 'bulky';
export type TicketStatus = 'held' | 'collected' | 'lost';

export interface Cloakroom {
  id: string;
  roomName: string;
  opensAt: string;
  closesAt: string;
  rails: number;
  hangersPerRail: number;
  shelfSlots: number;
  tempC: number;
  expectedGuests: number;
  staffCount: number;
  leadSub: string;
  leadName: string;
}

export interface Ticket {
  id: string;
  cloakroomId: string;
  number: number;
  rail: number;
  slot: number;
  kind: TicketKind;
  checkedInAt: string;
  collectedAt: string | null;
  note: string | null;
  attendantSub: string;
  status: TicketStatus;
}

export interface ArrivalBand {
  id: string;
  cloakroomId: string;
  leadSub: string;
  bandStart: string;
  expectedIn: number;
  expectedOut: number;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Cloakroom: Cloakroom;
  Ticket: Ticket;
  ArrivalBand: ArrivalBand;
};

export const limits = {
  roomName: { min: 3, max: 60 },
  leadName: { max: 100 },
  note: { max: 60 },
} as const;

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Cloakroom: {
    name: 'Cloakroom',
    fields: {
      id: 'uuid',
      roomName: 'text',
      opensAt: 'date',
      closesAt: 'date',
      rails: 'int',
      hangersPerRail: 'int',
      shelfSlots: 'int',
      tempC: 'int',
      expectedGuests: 'int',
      staffCount: 'int',
      leadSub: 'text',
      leadName: 'text',
    },
  },
  Ticket: {
    name: 'Ticket',
    fields: {
      id: 'uuid',
      cloakroomId: 'uuid',
      number: 'int',
      rail: 'int',
      slot: 'int',
      kind: 'set',
      checkedInAt: 'date',
      collectedAt: 'date',
      note: 'text',
      attendantSub: 'text',
      status: 'set',
    },
  },
  ArrivalBand: {
    name: 'ArrivalBand',
    fields: {
      id: 'uuid',
      cloakroomId: 'uuid',
      leadSub: 'text',
      bandStart: 'date',
      expectedIn: 'int',
      expectedOut: 'int',
    },
  },
};
