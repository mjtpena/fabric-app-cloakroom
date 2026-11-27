import { date, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.attendantSub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.attendantSub),
  exclude: ['attendantSub', 'cloakroomId', 'number'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.attendantSub),
})
export class Ticket {
  @uuid()
  id!: string;

  @uuid()
  cloakroomId!: string;

  @int()
  number!: number;

  @int()
  rail!: number;

  @int()
  slot!: number;

  @set('coat', 'bag', 'umbrella', 'bulky')
  kind!: 'coat' | 'bag' | 'umbrella' | 'bulky';

  @date()
  checkedInAt!: Date;

  @date({ optional: true })
  collectedAt?: Date;

  @text({ max: 60, optional: true })
  note?: string;

  @text({ max: 64 })
  attendantSub!: string;

  @set('held', 'collected', 'lost')
  status!: 'held' | 'collected' | 'lost';
}
