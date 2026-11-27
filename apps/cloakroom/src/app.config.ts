/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-admin', name: 'Alex Rivera', email: 'alex@example.com', isAdmin: true, role: 'Cloakroom Lead' },
  { sub: 'demo-attendant', name: 'Sam Taylor', email: 'sam@example.com', isAdmin: false, role: 'Attendant' },
  { sub: 'demo-viewer', name: 'Jordan Lee', email: 'jordan@example.com', isAdmin: false, role: 'Viewer' },
];

export const config: AppConfig<Schema> = {
  appId: 'cloakroom',
  title: 'Cloakroom',
  tagline: 'Coat check and queue staffing',
  accent: 'plum',
  logoPaths: [
    'M12 4a2 2 0 1 1 2 2c0 1.2-2 1.8-2 3',
    'M12 9L3.5 15.5a1.2 1.2 0 0 0 .7 2.2h15.6a1.2 1.2 0 0 0 .7-2.2L12 9Z',
    'M10 17.7v2.3h4v-2.3',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Coat rail', end: true },
    { to: '/ticket-stub', label: 'Ticket stub' },
    { to: '/counter', label: 'Counter' },
    { to: '/rail-walk', label: 'Rail walk' },
    { to: '/staffing', label: 'Staffing chart' },
    { to: '/lost-property', label: 'Lost property' },
    { to: '/about', label: 'About' },
  ],
};
