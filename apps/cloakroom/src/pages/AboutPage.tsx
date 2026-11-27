import { PageHeader, Section } from '@x10/shared/ui';

import {
  OVERFLOW_THRESHOLD,
  SERVICE_TIME_IN_MIN,
  SERVICE_TIME_OUT_MIN,
  TARGET_SERVICE_LEVEL,
  TARGET_WAIT_MIN,
} from '../domain/config';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <PageHeader title="About Cloakroom" subtitle="Coat check sizing, Erlang C staffing, and live rail tracking" />

      <Section title="The problem">
        <p className="text-sm leading-relaxed text-muted">
          Winter party coat checks run smoothly during arrivals, then collapse at 23:30 when sixty guests want their
          coats at once. Cloakroom sizes capacity from guest count and weather, staffs the end-of-night crush with
          Erlang C, maps sequential ticket numbers onto brass rails, and keeps a live picture of every hanger.
        </p>
      </Section>

      <Section title="Rules and thresholds">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>
            <strong>Weather demand:</strong> <code className="font-mono">coatRate(tempC) = clamp((20 − tempC)/20, 0.05, 0.95)</code>;
            overflow rail alert fires at {Math.round(OVERFLOW_THRESHOLD * 100)}% capacity.
          </li>
          <li>
            <strong>Erlang C staffing:</strong> service times {SERVICE_TIME_IN_MIN} min check-in / {SERVICE_TIME_OUT_MIN}{' '}
            min retrieval; targets {Math.round(TARGET_SERVICE_LEVEL * 100)}% of guests served within {TARGET_WAIT_MIN} min.
          </li>
          <li>
            <strong>Sequential rails:</strong> <code className="font-mono">rail = ceil(number / hangersPerRail)</code>;
            duplicate ticket numbers are rejected.
          </li>
        </ul>
      </Section>

      <Section title="Note">
        <p className="text-xs text-muted">
          Cloakroom supports event operations and staffing estimates; it is not venue safety or legal liability advice.
        </p>
      </Section>
    </div>
  );
}
