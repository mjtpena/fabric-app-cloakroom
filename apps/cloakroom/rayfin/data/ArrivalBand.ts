import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
  exclude: ['leadSub', 'cloakroomId'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.leadSub),
})
export class ArrivalBand {
  @uuid()
  id!: string;

  @uuid()
  cloakroomId!: string;

  @text({ max: 64 })
  leadSub!: string;

  @date()
  bandStart!: Date;

  @int()
  expectedIn!: number;

  @int()
  expectedOut!: number;
}
