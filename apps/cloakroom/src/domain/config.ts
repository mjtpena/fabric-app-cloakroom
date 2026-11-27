import type { TicketKind } from '../model';

export const UNIT_WEIGHTS: Record<TicketKind, number> = {
  coat: 1.0,
  bag: 0.5,
  umbrella: 0.25,
  bulky: 2.0,
};

export const OVERFLOW_THRESHOLD = 0.9; // 90% capacity triggers overflow rail alert
export const SERVICE_TIME_IN_MIN = 0.75; // 45s check-in
export const SERVICE_TIME_OUT_MIN = 0.5; // 30s retrieval
export const TARGET_WAIT_MIN = 3.0;
export const TARGET_SERVICE_LEVEL = 0.9;
export const BAND_MINUTES = 15;
export const LATE_DEPARTURE_SHARE = 0.6; // 60% of collections in last 30 min

export const WOOL_SWATCHES = [
  { name: 'Charcoal', fill: '#334155', stroke: '#475569' },
  { name: 'Camel', fill: '#b48452', stroke: '#d2a679' },
  { name: 'Navy', fill: '#1e3a5f', stroke: '#335c8f' },
  { name: 'Cream', fill: '#dfd6c7', stroke: '#c5b9a5' },
  { name: 'Plum', fill: '#6b3356', stroke: '#8c4b74' },
] as const;
