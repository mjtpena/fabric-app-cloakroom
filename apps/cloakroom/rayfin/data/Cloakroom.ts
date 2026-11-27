import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
  exclude: ['leadSub'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
})
export class Cloakroom {
  @uuid()
  id!: string;

  @text({ min: 3, max: 60 })
  roomName!: string;

  @date()
  opensAt!: Date;

  @date()
  closesAt!: Date;

  @int()
  rails!: number;

  @int()
  hangersPerRail!: number;

  @int()
  shelfSlots!: number;

  @int()
  tempC!: number;

  @int()
  expectedGuests!: number;

  @int()
  staffCount!: number;

  @text({ max: 64 })
  leadSub!: string;

  @text({ max: 100 })
  leadName!: string;
}
