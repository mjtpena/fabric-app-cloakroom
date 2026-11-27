# Cloakroom

Size the cloakroom from guest count and weather, staff the end-of-night crush with Erlang C, number tickets sequentially so retrieval is a short walk, and keep a live picture of every rail.

![Screenshot](apps/cloakroom/docs/screenshot.png)


## This repository

```text
apps/cloakroom/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & rules

Winter party coat checks run fine during arrivals, then build a 25-minute queue at 23:30 when sixty people leave at once. Cloakroom enforces five deterministic rules:

1. **Weather demand:** `coatRate(tempC) = clamp((20 − tempC)/20, 0.05, 0.95)`; unit weights coat `1`, bag `0.5`, umbrella `0.25`, bulky `2`; overflow rail alert fires at 90% of `rails × hangersPerRail + shelfSlots × 0.5`.
2. **Erlang C staffing:** offered load `A = λ × s` (0.75 min check-in / 0.5 min retrieval), choosing the smallest `c > A` with `SL(c) ≥ 0.90` within `t = 3 min`.
3. **Sequential rails:** `rail = ceil(number / hangersPerRail)`; duplicate ticket numbers are rejected.
4. **Evening forecast curve:** 15-minute `ArrivalBand` forecasts compute predicted occupancy and staffing shortfalls for the end-of-night crush.
5. **Lost property & dwell:** at close, held tickets move to `lost` property; dwell time is `collectedAt − checkedInAt`.

## What it looks like

The home centrepiece is **the Coat Rail**: four brushed-brass poles (SVG) carrying deterministic woollen coat silhouettes, strapped bags, umbrellas, and bulky parcels with numbered brass tags. A counter at the foot shows the live queue figures, wait time, and an evening forecast scrub slider.

- **Lenses (`1`–`5`):** Occupancy, Dwell time, Kind, Queue wait, Rail.
- **Tools:** Ticket stub (sequential check-in), Counter (one-tap retrieval), Rail walk (rail lookup & lead-only setup), Staffing chart (Erlang C by band), Lost property (end-of-night list).
- **Fallbacks:** Pure SVG (zero WebGL dependency), `?nowebgl` and reduced-motion ready, plus a searchable List view table.

## Prerequisites

- Microsoft Fabric with the Fabric Apps workload enabled on a capacity
- Workspace Edit permission
- Node.js 20+

## Run locally

```bash
npm install # at repo root
cd apps/cloakroom
npm run dev        # demo mode with deterministic seed and persona switcher (port 5280)
npm run dev:fabric # connected to Fabric
```

## Deploy

```bash
npx rayfin up --workspace-id <id>
```

## Seed

```bash
npm run seed:fabric -- --admin-email you@org.com
```

## How it works

| Entity | Key fields | Row-level security |
|---|---|---|
| `Cloakroom` | `roomName`, `opensAt`, `closesAt`, `rails`, `hangersPerRail`, `shelfSlots`, `tempC`, `expectedGuests`, `staffCount`, `leadSub` | Read all authenticated; create/update/delete `claims.sub.eq(item.leadSub)` |
| `Ticket` | `cloakroomId`, `number`, `rail`, `slot`, `kind`, `checkedInAt`, `collectedAt`, `attendantSub`, `status` | Read all authenticated; create/update/delete `claims.sub.eq(item.attendantSub)` |
| `ArrivalBand` | `cloakroomId`, `leadSub`, `bandStart`, `expectedIn`, `expectedOut` | Read all authenticated; create/update/delete `claims.sub.eq(item.leadSub)` |

Domain functions in `src/domain/store.ts` enforce lead-only setup/close permissions and duplicate ticket rejection.

## Known limits

- Lead-level retrieval of tickets checked in by another attendant is enforced in `src/domain/store.ts`.

## Later

- Barcode / QR stub printing for physical hanger tags.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 5.8 – Cloakroom

**Blurb:** A winter party coat check runs smoothly during arrivals, then hits a twenty-five-minute queue at closing time. Cloakroom sizes hanger capacity from guest count and outside temperature, staffs every fifteen-minute band with pure Erlang C, maps sequential ticket numbers onto four live brass rails, and flags overflow risk before the rush hits. Built with Microsoft Fabric Apps for AI at Work.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
