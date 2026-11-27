import { AppMarker } from './AppMarker.js';
import { ArrivalBand } from './ArrivalBand.js';
import { Cloakroom } from './Cloakroom.js';
import { Person } from './Person.js';
import { Ticket } from './Ticket.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Cloakroom: Cloakroom;
  Ticket: Ticket;
  ArrivalBand: ArrivalBand;
};

export const schema = [Person, AppMarker, Cloakroom, Ticket, ArrivalBand];
