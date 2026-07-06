# KickOff Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build KickOff, a multilingual match-day companion that grounds international fans' logistics questions (transit, parking, prohibited items, accessibility) in real venue data and translates the answer, with a concrete staff/volunteer spillover feature.

**Architecture:** Next.js (App Router) + TypeScript strict, with a server-side Route Handler as the only place that talks to Gemini 2.5 Flash. All grounding data lives in a typed `data/venues.ts` module; the route handler looks venues up by a validated id server-side rather than trusting client-supplied context, so a tampered request can never inject false "grounded" facts. Pure logic (venue lookup, timing, cache-key hashing, response validation) is unit-tested; the AI route itself is verified by a real end-to-end smoke test, never mocked.

**Tech Stack:** Next.js (App Router), React 18, TypeScript (strict), Tailwind CSS, Leaflet + react-leaflet (OpenStreetMap tiles, no key), `@google/generative-ai` (Gemini 2.5 Flash), Vitest + @testing-library/react, deployed on Vercel.

## Global Constraints

- Strict TypeScript throughout — no `any`, no implicit any (spec §4, §14).
- No FIFA/World Cup/team-crest/trophy trademarks anywhere in name, UI, copy, or assets (spec §2.1).
- All logistics facts must be real and cited in a venue's `sources` array; anything approximated is marked `modeled: true` and disclosed in the README (spec §2.2).
- Maps only via Leaflet + OpenStreetMap tiles — no paid/billing/key-requiring services (spec §2.3).
- `GEMINI_API_KEY` lives only in server/Edge env (`process.env`), never in client code; `.env` is gitignored, `.env.example` is shipped (spec §12).
- No `dangerouslySetInnerHTML` anywhere (spec §12).
- Semantic HTML only — real `<button type="button">`, `<nav>`, `<main>`, `<section>`, `<article>`; never `div role="button"` (spec §13/§14).
- Every hover/pointer interaction has a keyboard equivalent; visible focus rings (spec §13).
- The map is never the sole source of information — a text equivalent (`RouteList`) is always rendered alongside `VenueMap` (spec §13).
- Do not mock Gemini or the `/api/assist` route handler in any test — it is verified via a real end-to-end smoke test instead (spec §11).
- Commit after each task's tests pass, per the steps below. Run `code-simplifier` after each component per the ruleset — this happens during execution, not as a plan step, but implementers should not accumulate debt between tasks.

---

### Task 1: Scaffold the Next.js project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.js`
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `app/globals.css`
- Create: `app/layout.tsx` (placeholder, replaced fully in Task 9)
- Create: `app/page.tsx` (placeholder, replaced fully in Task 17)
- Create: `.gitignore`
- Create: `.env.example`

**Interfaces:**
- Produces: a working `npm run build`, `npm run dev`, and `npm run test` pipeline that every later task builds on. Path alias `@/*` resolves to the repo root in both TypeScript and Vitest.

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "kickoff",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "next": "15.0.3",
    "react": "18.3.1",
    "react-dom": "18.3.1",
    "leaflet": "1.9.4",
    "react-leaflet": "4.2.1",
    "@google/generative-ai": "0.21.0"
  },
  "devDependencies": {
    "typescript": "5.5.4",
    "@types/node": "20.14.15",
    "@types/react": "18.3.3",
    "@types/react-dom": "18.3.0",
    "@types/leaflet": "1.9.12",
    "tailwindcss": "3.4.7",
    "postcss": "8.4.40",
    "autoprefixer": "10.4.19",
    "vitest": "2.0.5",
    "@vitejs/plugin-react": "4.3.1",
    "@testing-library/react": "16.0.0",
    "@testing-library/jest-dom": "6.4.8",
    "jsdom": "24.1.1",
    "eslint": "8.57.0",
    "eslint-config-next": "15.0.3"
  }
}
```

- [ ] **Step 2: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "baseUrl": ".",
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Write `next.config.js` with security headers and the OSM tile CSP entry**

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "img-src 'self' data: *.tile.openstreetmap.org",
              "style-src 'self' 'unsafe-inline'",
              "script-src 'self'",
              "connect-src 'self'",
            ].join('; '),
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
```

- [ ] **Step 4: Write `tailwind.config.ts`, `postcss.config.js`, `app/globals.css`**

`tailwind.config.ts`:
```ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
}

export default config
```

`postcss.config.js`:
```js
module.exports = {
  plugins: { tailwindcss: {}, autoprefixer: {} },
}
```

`app/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 5: Write placeholder `app/layout.tsx` and `app/page.tsx`** (fully replaced in Tasks 9 and 17 — this step only proves the build pipeline works)

`app/layout.tsx`:
```tsx
import './globals.css'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

`app/page.tsx`:
```tsx
export default function Page() {
  return <main>KickOff scaffold OK</main>
}
```

- [ ] **Step 6: Write `vitest.config.ts` and `vitest.setup.ts`**

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
    passWithNoTests: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
})
```

`vitest.setup.ts`:
```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 7: Write `.gitignore` and `.env.example`**

`.gitignore`:
```
node_modules
.next
.env
.env.local
*.log
```

`.env.example`:
```
GEMINI_API_KEY=
```

- [ ] **Step 8: Install dependencies**

Run: `npm install`
Expected: installs cleanly with no peer-dependency errors (React is pinned to 18.3.1 to match `react-leaflet@4.2.1`'s peer requirement).

- [ ] **Step 9: Verify the build and test pipeline**

Run: `npm run build`
Expected: build succeeds, prints a route summary including `/`.

Run: `npm run test`
Expected: `passWithNoTests` lets this succeed with 0 test files found.

- [ ] **Step 10: Commit**

```bash
git add package.json tsconfig.json next.config.js tailwind.config.ts postcss.config.js vitest.config.ts vitest.setup.ts app/globals.css app/layout.tsx app/page.tsx .gitignore .env.example package-lock.json
git commit -m "chore: scaffold Next.js app with strict TS, Tailwind, Vitest, security headers"
```

---

### Task 2: Core type definitions

**Files:**
- Create: `types/index.ts`

**Interfaces:**
- Produces: `Venue`, `TransitOption`, `Gate`, `Amenity`, `Language`, `FanPrefs` — every later task imports these exact shapes from `@/types`.

- [ ] **Step 1: Write `types/index.ts`**

```ts
export interface Venue {
  id: string
  name: string
  city: string
  country: 'USA' | 'Canada' | 'Mexico'
  lat: number
  lng: number
  parking: { available: boolean; note: string }
  transit: TransitOption[]
  gates: Gate[]
  prohibitedItems: string[]
  permittedNotes: string[]
  accessibility: string[]
  timingGuidance: { arriveMinutesBefore: number; postMatchNote: string }
  amenities: Amenity[]
  modeled?: boolean
  sources: string[]
}

export interface TransitOption {
  mode: 'rail' | 'shuttle' | 'bus' | 'rideshare' | 'walk'
  label: string
  fromPoint: string
  toPoint: string
  lat?: number
  lng?: number
  note: string
}

export interface Gate {
  id: string
  label: string
  lat: number
  lng: number
  note: string
}

export interface Amenity {
  type: 'food' | 'prayer' | 'firstaid' | 'accessibility' | 'family'
  label: string
  note: string
}

export interface Language {
  code: string
  label: string
  rtl: boolean
}

export interface FanPrefs {
  venueId: string
  languageCode: string
  kickoffISO?: string
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add types/index.ts
git commit -m "feat: add core domain types"
```

---

### Task 3: Language data

**Files:**
- Create: `data/languages.ts`
- Test: `tests/languages.test.ts`

**Interfaces:**
- Consumes: `Language` from `@/types` (Task 2).
- Produces: `languages: Language[]`, `getLanguage(code: string): Language | undefined` — used by `LanguagePicker`, `i18n/ui-strings.ts`, `Setup`, and the route handler's language validation.

- [ ] **Step 1: Write the failing test**

```ts
// tests/languages.test.ts
import { describe, it, expect } from 'vitest'
import { languages, getLanguage } from '@/data/languages'

describe('languages', () => {
  it('has exactly 8 supported languages', () => {
    expect(languages).toHaveLength(8)
  })

  it('has unique codes', () => {
    const codes = languages.map((l) => l.code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('marks only Arabic as rtl', () => {
    const rtlCodes = languages.filter((l) => l.rtl).map((l) => l.code)
    expect(rtlCodes).toEqual(['ar'])
  })

  it('getLanguage resolves a known code and returns undefined for unknown', () => {
    expect(getLanguage('fr')?.label).toBe('Français')
    expect(getLanguage('xx')).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/languages.test.ts`
Expected: FAIL — `Cannot find module '@/data/languages'`

- [ ] **Step 3: Write `data/languages.ts`**

```ts
import type { Language } from '@/types'

export const languages: Language[] = [
  { code: 'en', label: 'English', rtl: false },
  { code: 'es', label: 'Español', rtl: false },
  { code: 'pt', label: 'Português', rtl: false },
  { code: 'fr', label: 'Français', rtl: false },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'de', label: 'Deutsch', rtl: false },
  { code: 'ja', label: '日本語', rtl: false },
  { code: 'ko', label: '한국어', rtl: false },
]

export function getLanguage(code: string): Language | undefined {
  return languages.find((l) => l.code === code)
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/languages.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add data/languages.ts tests/languages.test.ts
git commit -m "feat: add supported language data"
```

---

### Task 4: Venue data (real, cited, 3 starter venues)

**Files:**
- Create: `data/venues.ts`
- Test: `tests/venues.test.ts`

**Interfaces:**
- Consumes: `Venue` from `@/types` (Task 2).
- Produces: `venues: Venue[]` — the single source of grounding truth consumed by `venueLookup.ts`, the `/api/assist` route handler, `Setup`, `MatchHeader`, `VenueMap`, `RouteList`, and `VenueGuidePage`.

All facts below were sourced via web search against each venue's own official site or the relevant transit authority. `modeled: true` is set on each venue because the `arriveMinutesBefore` recommendation and a small number of gate coordinates are reasonable synthesized approximations, not literally published figures — this is called out again in the README (Task 19) per venue.

- [ ] **Step 1: Write the failing test**

```ts
// tests/venues.test.ts
import { describe, it, expect } from 'vitest'
import { venues } from '@/data/venues'

describe('venues', () => {
  it('has exactly 3 starter venues, one per host country', () => {
    expect(venues).toHaveLength(3)
    const countries = venues.map((v) => v.country).sort()
    expect(countries).toEqual(['Canada', 'Mexico', 'USA'])
  })

  it('every venue cites at least one https source for its real data', () => {
    for (const venue of venues) {
      expect(venue.sources.length).toBeGreaterThan(0)
      for (const source of venue.sources) {
        expect(source).toMatch(/^https:\/\//)
      }
    }
  })

  it('every venue has at least one transit option and one gate', () => {
    for (const venue of venues) {
      expect(venue.transit.length).toBeGreaterThan(0)
      expect(venue.gates.length).toBeGreaterThan(0)
    }
  })

  it('every venue has a positive arrival buffer', () => {
    for (const venue of venues) {
      expect(venue.timingGuidance.arriveMinutesBefore).toBeGreaterThan(0)
    }
  })

  it('has unique venue ids', () => {
    const ids = venues.map((v) => v.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/venues.test.ts`
Expected: FAIL — `Cannot find module '@/data/venues'`

- [ ] **Step 3: Write `data/venues.ts`**

```ts
import type { Venue } from '@/types'

export const venues: Venue[] = [
  {
    id: 'metlife',
    name: 'MetLife Stadium',
    city: 'East Rutherford, New Jersey',
    country: 'USA',
    lat: 40.8135,
    lng: -74.0745,
    parking: {
      available: true,
      note:
        "No overnight parking on the Sports Complex grounds. Accessible parking is in Lots E, F, and G and requires a valid state-issued ADA plate or hang tag displayed with the tag owner in the vehicle. To avoid stadium-area traffic, park at Edison Park Fast at Secaucus Junction (about 1,100 spaces) and ride NJ Transit rail in.",
    },
    transit: [
      {
        mode: 'rail',
        label: 'NJ Transit Meadowlands Rail Line',
        fromPoint: 'Secaucus Junction',
        toPoint: 'Sports Complex Station',
        note:
          'Rail service begins about 5 hours before kickoff and continues for about 3 hours after the match ends. The ride from Secaucus Junction takes roughly 10 minutes.',
      },
      {
        mode: 'bus',
        label: 'Coach USA 351 Meadowlands Express',
        fromPoint: 'Port Authority Bus Terminal, New York City',
        toPoint: 'MetLife Sports Complex',
        note:
          'Starts about 2.5 hours before kickoff, keeps boarding until 30 minutes after kickoff, and continues running for about 1 hour after the final whistle.',
      },
    ],
    gates: [
      {
        id: 'metlife-gate',
        label: 'MetLife Gate (accessible entrance)',
        lat: 40.8132,
        lng: -74.0739,
        note:
          'Accessible pathways lead from Lots E, F, and G to the MetLife Gate area; traffic and parking staff direct guests with limited mobility to designated drop-off zones.',
      },
    ],
    prohibitedItems: ['Backpacks', 'Camera bags', 'Non-clear bags or totes larger than a small clutch'],
    permittedNotes: [
      'One clear bag per person, 12"x6"x12" (30.5cm x 15cm x 30.5cm) or smaller',
      'A small clutch or purse is allowed if it does not exceed the clear-bag size limit',
      'Medical bags are permitted after inspection at the gate',
    ],
    accessibility: [
      'Accessible entrances at all major gates',
      "Two sensory pods for reducing sensory overload: HCLTech Elevator Lobby (Plaza Level) and Moody's Elevator Lobby (third floor)",
      'Sensory bags with noise-cancelling headphones, fidget toys, and weighted lap pads are available for checkout at any Guest Service Booth or Concierge Desk',
    ],
    timingGuidance: {
      arriveMinutesBefore: 120,
      postMatchNote:
        'NJ Transit rail service keeps running for about 3 hours after the match ends, so there is no need to rush for the last train.',
    },
    amenities: [
      {
        type: 'accessibility',
        label: 'Guest Service Booths',
        note: 'Located throughout the stadium; staff can arrange sensory bags and mobility assistance.',
      },
    ],
    modeled: true,
    sources: [
      'https://www.metlifestadium.com/plan-your-visit/a-z-guide',
      'https://www.metlifestadium.com/plan-your-visit/parking-tailgating/general-event-parking',
    ],
  },
  {
    id: 'azteca',
    name: 'Estadio Azteca',
    city: 'Mexico City, Mexico',
    country: 'Mexico',
    lat: 19.3029,
    lng: -99.1505,
    parking: {
      available: true,
      note:
        'No general public parking near the stadium is recommended for matchdays — public transit is strongly preferred. On-site venue-operated parking opens 4 hours before events, at published rates of roughly MXN 120 for cars/motorcycles, MXN 360 for minibuses, and MXN 480 for buses.',
    },
    transit: [
      {
        mode: 'rail',
        label: 'Tren Ligero (light rail) to Estadio Azteca station',
        fromPoint: 'Tasqueña (transfer from Metro Line 2)',
        toPoint: 'Estadio Azteca station',
        note:
          "The Estadio Azteca light rail station connects directly to the venue's concourses and access ramps. Trains run roughly every 10 minutes, more frequently on event days.",
      },
    ],
    gates: [
      {
        id: 'azteca-main-access',
        label: 'Tren Ligero concourse access ramp',
        lat: 19.3033,
        lng: -99.1512,
        note: 'Direct ramp access from the Estadio Azteca light rail station platform into the venue concourse.',
      },
    ],
    prohibitedItems: [
      'Outside food or drink',
      'Bottles',
      'Umbrellas',
      'Strollers',
      'Laser pointers',
      'Fireworks',
      'Weapons',
    ],
    permittedNotes: ['Smoking and vaping are not permitted inside the venue.'],
    accessibility: [
      'Access ramps to seating areas',
      'Mapped accessible ("handicap") seating locations',
      'Early arrival is recommended to secure proximity parking and allow extra time for assisted entry',
    ],
    timingGuidance: {
      arriveMinutesBefore: 150,
      postMatchNote:
        'Mexico City sits roughly 2,240m (7,350 ft) above sea level. Fans arriving from lower elevations may notice shortness of breath on the walk to transit after the match — pace yourself and use venue first-aid stations if needed.',
    },
    amenities: [
      {
        type: 'firstaid',
        label: 'High-altitude advisory',
        note:
          "Mexico City's elevation (about 2,240m / 7,350 ft) can cause shortness of breath for visitors from lower elevations. First-aid stations are available throughout the venue.",
      },
    ],
    modeled: true,
    sources: [
      'https://mexicocity.cdmx.gob.mx/e/getting-around/guia-de-movilidad-para-el-estadio-ciudad-de-mexico/?lang=en',
      'https://mexicocitystadium.com/directions.html',
    ],
  },
  {
    id: 'bmo-field',
    name: 'BMO Field',
    city: 'Toronto, Ontario',
    country: 'Canada',
    lat: 43.6332,
    lng: -79.4185,
    parking: {
      available: true,
      note:
        'On-site parking is limited; Exhibition Place surface lots serve the venue, with accessible parking specifically in Lot 2, just south of Gate 3. Transit is strongly recommended over driving.',
    },
    transit: [
      {
        mode: 'rail',
        label: 'GO Transit (Lakeshore East–West lines)',
        fromPoint: 'Union Station',
        toPoint: 'Exhibition GO Station',
        note: 'Exhibition GO Station is one stop west of Union Station and sits just outside the BMO Field grounds.',
      },
      {
        mode: 'rail',
        label: 'TTC streetcar (509 Harbourfront / 511 Bathurst)',
        fromPoint: 'Downtown Toronto',
        toPoint: 'Exhibition Loop',
        note: 'Both streetcar lines stop at Exhibition Loop, a short walk from the stadium gates.',
      },
    ],
    gates: [
      {
        id: 'gate-3',
        label: 'Gate 3 (near accessible parking)',
        lat: 43.6329,
        lng: -79.4192,
        note: 'Closest gate to the accessible parking in Exhibition Place Lot 2.',
      },
    ],
    prohibitedItems: [
      'Non-clear bags larger than a small clutch',
      'Bags exceeding 30.5cm x 16cm x 30.5cm (12"x6"x12")',
    ],
    permittedNotes: [
      'Clear plastic, vinyl, or PVC bags up to 30.5cm x 16cm x 30.5cm (12"x6"x12")',
      'A 3.8L (1 gallon) clear plastic freezer/ziplock-style bag is also permitted',
      'Small clutch bags up to 16.5cm x 11.5cm (6.5"x4.5"), with or without a strap',
      "Bags that don't meet this policy for medical or other reasons are allowed after contacting venue security for inspection",
    ],
    accessibility: [
      'Accessible parking in Exhibition Place Lot 2, just south of Gate 3',
      'Sensory bags available at every event through the Fan Services team; pre-arrange ahead of time or request on arrival',
      'Text-based fan assistance available during events',
    ],
    timingGuidance: {
      arriveMinutesBefore: 90,
      postMatchNote:
        'GO trains and TTC streetcars both stop within a short walk of the gates, so post-match egress is generally quicker here than at car-dependent venues.',
    },
    amenities: [
      {
        type: 'accessibility',
        label: 'Fan Services',
        note: 'Text (647) 933-5354 during events for accessibility or other on-site assistance.',
      },
    ],
    modeled: true,
    sources: ['https://www.bmofield.com/plan-your-visit/direction-parking', 'https://www.bmofield.com/accessibility'],
  },
]
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/venues.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add data/venues.ts tests/venues.test.ts
git commit -m "feat: add real, cited venue data for MetLife, Azteca, BMO Field"
```

---

### Task 5: Pure venue lookup logic (TDD)

**Files:**
- Create: `lib/venueLookup.ts`
- Test: `tests/venueLookup.test.ts`

**Interfaces:**
- Consumes: `venues` from `@/data/venues` (Task 4); `Venue`, `TransitOption`, `Gate`, `Amenity` from `@/types`.
- Produces: `getVenue(id: string): Venue | undefined`, `getTransit(id: string): TransitOption[]`, `getPolicies(id: string): { prohibitedItems: string[]; permittedNotes: string[] }`, `getGates(id: string): Gate[]`, `getAmenities(id: string): Amenity[]` — consumed by the route handler (Task 12), `MatchHeader`/`timing.ts` (Task 6), `VenueGuidePage` (Task 18), `Setup`/`Home` (Tasks 11, 17).

- [ ] **Step 1: Write the failing test**

```ts
// tests/venueLookup.test.ts
import { describe, it, expect } from 'vitest'
import { getVenue, getTransit, getPolicies, getGates, getAmenities } from '@/lib/venueLookup'

describe('venueLookup', () => {
  it('resolves a known venue by id', () => {
    expect(getVenue('metlife')?.name).toBe('MetLife Stadium')
  })

  it('returns undefined for an unknown venue id', () => {
    expect(getVenue('nonexistent')).toBeUndefined()
  })

  it('returns transit options for a known venue', () => {
    expect(getTransit('metlife').length).toBeGreaterThan(0)
  })

  it('returns an empty array of transit options for an unknown venue', () => {
    expect(getTransit('nonexistent')).toEqual([])
  })

  it('returns prohibited items and permitted notes for a known venue', () => {
    const policies = getPolicies('azteca')
    expect(policies.prohibitedItems).toContain('Fireworks')
    expect(Array.isArray(policies.permittedNotes)).toBe(true)
  })

  it('returns gates for a known venue', () => {
    expect(getGates('bmo-field').length).toBeGreaterThan(0)
  })

  it('returns amenities for a known venue', () => {
    expect(getAmenities('azteca').some((a) => a.type === 'firstaid')).toBe(true)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/venueLookup.test.ts`
Expected: FAIL — `Cannot find module '@/lib/venueLookup'`

- [ ] **Step 3: Write `lib/venueLookup.ts`**

```ts
import { venues } from '@/data/venues'
import type { Venue, TransitOption, Gate, Amenity } from '@/types'

export function getVenue(id: string): Venue | undefined {
  return venues.find((v) => v.id === id)
}

export function getTransit(id: string): TransitOption[] {
  return getVenue(id)?.transit ?? []
}

export function getPolicies(id: string): { prohibitedItems: string[]; permittedNotes: string[] } {
  const venue = getVenue(id)
  return {
    prohibitedItems: venue?.prohibitedItems ?? [],
    permittedNotes: venue?.permittedNotes ?? [],
  }
}

export function getGates(id: string): Gate[] {
  return getVenue(id)?.gates ?? []
}

export function getAmenities(id: string): Amenity[] {
  return getVenue(id)?.amenities ?? []
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/venueLookup.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/venueLookup.ts tests/venueLookup.test.ts
git commit -m "feat: add pure venue lookup helpers"
```

---

### Task 6: Timing logic (TDD)

**Files:**
- Create: `lib/timing.ts`
- Test: `tests/timing.test.ts`

**Interfaces:**
- Consumes: `getVenue` from `@/lib/venueLookup` (Task 5).
- Produces: `computeLeaveBy(kickoffISO: string | undefined, venueId: string): { leaveByISO: string; arriveMinutesBefore: number } | undefined`, `getPostMatchNote(venueId: string): string | undefined` — consumed by `MatchHeader` (Task 14).

- [ ] **Step 1: Write the failing test**

```ts
// tests/timing.test.ts
import { describe, it, expect } from 'vitest'
import { computeLeaveBy, getPostMatchNote } from '@/lib/timing'

describe('timing', () => {
  it('computes a leave-by time before kickoff using the venue arrival buffer', () => {
    const result = computeLeaveBy('2026-07-10T18:00:00.000Z', 'metlife')
    expect(result).toBeDefined()
    expect(result?.arriveMinutesBefore).toBe(120)
    expect(new Date(result!.leaveByISO).getTime()).toBe(
      new Date('2026-07-10T18:00:00.000Z').getTime() - 120 * 60_000
    )
  })

  it('returns undefined when kickoff time is not set', () => {
    expect(computeLeaveBy(undefined, 'metlife')).toBeUndefined()
  })

  it('returns undefined for an unknown venue', () => {
    expect(computeLeaveBy('2026-07-10T18:00:00.000Z', 'nonexistent')).toBeUndefined()
  })

  it('returns undefined for an invalid kickoff string', () => {
    expect(computeLeaveBy('not-a-date', 'metlife')).toBeUndefined()
  })

  it('returns the post-match note for a known venue', () => {
    expect(getPostMatchNote('azteca')).toMatch(/Tren Ligero|Mexico City/)
  })

  it('returns undefined post-match note for an unknown venue', () => {
    expect(getPostMatchNote('nonexistent')).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/timing.test.ts`
Expected: FAIL — `Cannot find module '@/lib/timing'`

- [ ] **Step 3: Write `lib/timing.ts`**

```ts
import { getVenue } from './venueLookup'

export interface LeaveByResult {
  leaveByISO: string
  arriveMinutesBefore: number
}

export function computeLeaveBy(kickoffISO: string | undefined, venueId: string): LeaveByResult | undefined {
  if (!kickoffISO) return undefined
  const venue = getVenue(venueId)
  if (!venue) return undefined
  const kickoff = new Date(kickoffISO)
  if (Number.isNaN(kickoff.getTime())) return undefined
  const arriveMinutesBefore = venue.timingGuidance.arriveMinutesBefore
  const leaveBy = new Date(kickoff.getTime() - arriveMinutesBefore * 60_000)
  return { leaveByISO: leaveBy.toISOString(), arriveMinutesBefore }
}

export function getPostMatchNote(venueId: string): string | undefined {
  return getVenue(venueId)?.timingGuidance.postMatchNote
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/timing.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/timing.ts tests/timing.test.ts
git commit -m "feat: add pure leave-by timing logic"
```

---

### Task 7: Preference and session persistence

**Files:**
- Create: `lib/storage.ts`
- Create: `lib/sessionCounter.ts`
- Test: `tests/storage.test.ts`
- Test: `tests/sessionCounter.test.ts`

**Interfaces:**
- Consumes: `FanPrefs` from `@/types` (Task 2).
- Produces: `savePrefs(prefs: FanPrefs): void`, `getPrefs(): FanPrefs | null`, `clearPrefs(): void` (from `storage.ts`); `getSessionCount(): number`, `incrementSessionCount(): number` (from `sessionCounter.ts`). Consumed by `Setup`, `Home`, `RtlSync`, `page.tsx`, `SessionCounter`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/storage.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { savePrefs, getPrefs, clearPrefs } from '@/lib/storage'

describe('storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('round-trips fan preferences through localStorage', () => {
    savePrefs({ venueId: 'metlife', languageCode: 'es' })
    expect(getPrefs()).toEqual({ venueId: 'metlife', languageCode: 'es' })
  })

  it('returns null when nothing has been saved', () => {
    expect(getPrefs()).toBeNull()
  })

  it('clears saved preferences', () => {
    savePrefs({ venueId: 'metlife', languageCode: 'es' })
    clearPrefs()
    expect(getPrefs()).toBeNull()
  })

  it('falls back to in-memory storage when localStorage throws', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    savePrefs({ venueId: 'azteca', languageCode: 'fr' })
    setSpy.mockRestore()

    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled')
    })
    expect(getPrefs()).toEqual({ venueId: 'azteca', languageCode: 'fr' })
    getSpy.mockRestore()
  })
})
```

```ts
// tests/sessionCounter.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getSessionCount, incrementSessionCount } from '@/lib/sessionCounter'

describe('sessionCounter', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  it('starts at 0', () => {
    expect(getSessionCount()).toBe(0)
  })

  it('increments and persists the count', () => {
    expect(incrementSessionCount()).toBe(1)
    expect(incrementSessionCount()).toBe(2)
    expect(getSessionCount()).toBe(2)
  })

  it('falls back to in-memory storage when sessionStorage throws', () => {
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled')
    })
    expect(incrementSessionCount()).toBe(1)
    expect(getSessionCount()).toBe(1)
    setSpy.mockRestore()
    getSpy.mockRestore()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/storage.test.ts tests/sessionCounter.test.ts`
Expected: FAIL — modules don't exist yet

- [ ] **Step 3: Write `lib/storage.ts`**

```ts
import type { FanPrefs } from '@/types'

const STORAGE_KEY = 'kickoff:fan-prefs'

let memoryFallback: FanPrefs | null = null

export function savePrefs(prefs: FanPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    memoryFallback = prefs
  } catch {
    memoryFallback = prefs
  }
}

export function getPrefs(): FanPrefs | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as FanPrefs) : null
  } catch {
    return memoryFallback
  }
}

export function clearPrefs(): void {
  memoryFallback = null
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // already cleared in memory
  }
}
```

- [ ] **Step 4: Write `lib/sessionCounter.ts`**

```ts
const STORAGE_KEY = 'kickoff:session-question-count'

let memoryFallback = 0

export function getSessionCount(): number {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    return raw ? Number(raw) : memoryFallback
  } catch {
    return memoryFallback
  }
}

export function incrementSessionCount(): number {
  const next = getSessionCount() + 1
  memoryFallback = next
  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(next))
  } catch {
    // memoryFallback already updated
  }
  return next
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/storage.test.ts tests/sessionCounter.test.ts`
Expected: PASS (4 tests + 3 tests)

- [ ] **Step 6: Commit**

```bash
git add lib/storage.ts lib/sessionCounter.ts tests/storage.test.ts tests/sessionCounter.test.ts
git commit -m "feat: add fan-prefs and session-counter persistence with in-memory fallback"
```

---

### Task 8: UI chrome strings (i18n)

**Files:**
- Create: `i18n/ui-strings.ts`
- Test: `tests/ui-strings.test.ts`

**Interfaces:**
- Consumes: `languages` from `@/data/languages` (Task 3).
- Produces: `getUiStrings(languageCode: string): UiStrings`, `formatUiString(template: string, values: Record<string, string | number>): string`, and the `UiStrings` interface — consumed by `Setup`, `LanguagePicker`, `MatchHeader`, `PromptChips`, `ChatInput`, `AnswerCard`, `SessionCounter`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/ui-strings.test.ts
import { describe, it, expect } from 'vitest'
import { uiStrings, getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { languages } from '@/data/languages'

describe('ui-strings', () => {
  it('has a translation entry for every supported language', () => {
    for (const lang of languages) {
      expect(uiStrings[lang.code]).toBeDefined()
    }
  })

  it('has the same set of keys for every language', () => {
    const referenceKeys = Object.keys(uiStrings.en).sort()
    for (const code of Object.keys(uiStrings)) {
      expect(Object.keys(uiStrings[code]).sort()).toEqual(referenceKeys)
    }
  })

  it('falls back to English for an unknown language code', () => {
    expect(getUiStrings('xx')).toEqual(uiStrings.en)
  })

  it('formatUiString interpolates tokens', () => {
    expect(formatUiString('{count} things', { count: 3 })).toBe('3 things')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/ui-strings.test.ts`
Expected: FAIL — `Cannot find module '@/i18n/ui-strings'`

- [ ] **Step 3: Write `i18n/ui-strings.ts`**

```ts
export interface UiStrings {
  setupTitle: string
  setupVenuePrompt: string
  setupLanguagePrompt: string
  setupContinue: string
  homeLeaveBy: string
  chatPlaceholder: string
  chatSend: string
  showVolunteer: string
  hideVolunteer: string
  answerError: string
  answerRetry: string
  sessionCounter: string
  promptChipTransit: string
  promptChipBring: string
  promptChipLeaveTime: string
  promptChipReturn: string
}

export const uiStrings: Record<string, UiStrings> = {
  en: {
    setupTitle: 'Welcome to KickOff',
    setupVenuePrompt: 'Which match are you attending?',
    setupLanguagePrompt: 'Choose your language',
    setupContinue: 'Continue',
    homeLeaveBy: 'Leave by {time} to arrive comfortably',
    chatPlaceholder: 'Ask anything about getting to your match...',
    chatSend: 'Send',
    showVolunteer: 'Show a volunteer',
    hideVolunteer: 'Hide',
    answerError: "Couldn't get an answer. Please try again.",
    answerRetry: 'Try again',
    sessionCounter: '{count} questions answered this session',
    promptChipTransit: 'How do I get there?',
    promptChipBring: 'What can I bring in?',
    promptChipLeaveTime: 'When should I leave?',
    promptChipReturn: 'Getting back after the match',
  },
  es: {
    setupTitle: 'Bienvenido a KickOff',
    setupVenuePrompt: '¿A qué partido vas a asistir?',
    setupLanguagePrompt: 'Elige tu idioma',
    setupContinue: 'Continuar',
    homeLeaveBy: 'Sal antes de las {time} para llegar con calma',
    chatPlaceholder: 'Pregunta lo que sea sobre cómo llegar a tu partido...',
    chatSend: 'Enviar',
    showVolunteer: 'Mostrar a un voluntario',
    hideVolunteer: 'Ocultar',
    answerError: 'No se pudo obtener una respuesta. Intenta de nuevo.',
    answerRetry: 'Intentar de nuevo',
    sessionCounter: '{count} preguntas respondidas en esta sesión',
    promptChipTransit: '¿Cómo llego?',
    promptChipBring: '¿Qué puedo llevar?',
    promptChipLeaveTime: '¿Cuándo debo salir?',
    promptChipReturn: 'Cómo volver después del partido',
  },
  pt: {
    setupTitle: 'Bem-vindo ao KickOff',
    setupVenuePrompt: 'A qual partida você vai assistir?',
    setupLanguagePrompt: 'Escolha seu idioma',
    setupContinue: 'Continuar',
    homeLeaveBy: 'Saia até as {time} para chegar com tranquilidade',
    chatPlaceholder: 'Pergunte qualquer coisa sobre como chegar à sua partida...',
    chatSend: 'Enviar',
    showVolunteer: 'Mostrar a um voluntário',
    hideVolunteer: 'Ocultar',
    answerError: 'Não foi possível obter uma resposta. Tente novamente.',
    answerRetry: 'Tentar novamente',
    sessionCounter: '{count} perguntas respondidas nesta sessão',
    promptChipTransit: 'Como chego lá?',
    promptChipBring: 'O que posso levar?',
    promptChipLeaveTime: 'Quando devo sair?',
    promptChipReturn: 'Como voltar após a partida',
  },
  fr: {
    setupTitle: 'Bienvenue sur KickOff',
    setupVenuePrompt: 'À quel match assistez-vous ?',
    setupLanguagePrompt: 'Choisissez votre langue',
    setupContinue: 'Continuer',
    homeLeaveBy: 'Partez avant {time} pour arriver tranquillement',
    chatPlaceholder: 'Posez une question sur le trajet vers votre match...',
    chatSend: 'Envoyer',
    showVolunteer: 'Montrer à un bénévole',
    hideVolunteer: 'Masquer',
    answerError: "Impossible d'obtenir une réponse. Veuillez réessayer.",
    answerRetry: 'Réessayer',
    sessionCounter: '{count} questions répondues pendant cette session',
    promptChipTransit: "Comment s'y rendre ?",
    promptChipBring: "Qu'est-ce que je peux apporter ?",
    promptChipLeaveTime: 'Quand dois-je partir ?',
    promptChipReturn: 'Repartir après le match',
  },
  ar: {
    setupTitle: 'مرحبًا بك في KickOff',
    setupVenuePrompt: 'ما هي المباراة التي ستحضرها؟',
    setupLanguagePrompt: 'اختر لغتك',
    setupContinue: 'متابعة',
    homeLeaveBy: 'غادر قبل الساعة {time} للوصول بهدوء',
    chatPlaceholder: 'اسأل أي شيء عن الوصول إلى مباراتك...',
    chatSend: 'إرسال',
    showVolunteer: 'أظهر لمتطوع',
    hideVolunteer: 'إخفاء',
    answerError: 'تعذر الحصول على إجابة. حاول مرة أخرى.',
    answerRetry: 'حاول مرة أخرى',
    sessionCounter: 'تمت الإجابة عن {count} أسئلة في هذه الجلسة',
    promptChipTransit: 'كيف أصل إلى هناك؟',
    promptChipBring: 'ماذا يمكنني إحضاره؟',
    promptChipLeaveTime: 'متى يجب أن أغادر؟',
    promptChipReturn: 'العودة بعد المباراة',
  },
  de: {
    setupTitle: 'Willkommen bei KickOff',
    setupVenuePrompt: 'Welches Spiel besuchst du?',
    setupLanguagePrompt: 'Wähle deine Sprache',
    setupContinue: 'Weiter',
    homeLeaveBy: 'Brich bis {time} auf, um entspannt anzukommen',
    chatPlaceholder: 'Frag alles rund um die Anreise zu deinem Spiel...',
    chatSend: 'Senden',
    showVolunteer: 'Einem Freiwilligen zeigen',
    hideVolunteer: 'Ausblenden',
    answerError: 'Keine Antwort erhalten. Bitte versuche es erneut.',
    answerRetry: 'Erneut versuchen',
    sessionCounter: '{count} Fragen in dieser Sitzung beantwortet',
    promptChipTransit: 'Wie komme ich dorthin?',
    promptChipBring: 'Was darf ich mitbringen?',
    promptChipLeaveTime: 'Wann sollte ich losgehen?',
    promptChipReturn: 'Rückweg nach dem Spiel',
  },
  ja: {
    setupTitle: 'KickOffへようこそ',
    setupVenuePrompt: 'どの試合を観戦しますか?',
    setupLanguagePrompt: '言語を選択してください',
    setupContinue: '続ける',
    homeLeaveBy: '{time}までに出発すると余裕を持って到着できます',
    chatPlaceholder: '試合会場までの行き方について質問してください...',
    chatSend: '送信',
    showVolunteer: 'ボランティアに見せる',
    hideVolunteer: '隠す',
    answerError: '回答を取得できませんでした。もう一度お試しください。',
    answerRetry: '再試行',
    sessionCounter: 'このセッションで{count}件の質問に回答しました',
    promptChipTransit: 'どうやって行きますか?',
    promptChipBring: '何を持ち込めますか?',
    promptChipLeaveTime: 'いつ出発すべきですか?',
    promptChipReturn: '試合後の帰り方',
  },
  ko: {
    setupTitle: 'KickOff에 오신 것을 환영합니다',
    setupVenuePrompt: '어떤 경기를 관람하시나요?',
    setupLanguagePrompt: '언어를 선택하세요',
    setupContinue: '계속',
    homeLeaveBy: '{time}까지 출발하면 여유롭게 도착할 수 있어요',
    chatPlaceholder: '경기장 가는 방법에 대해 무엇이든 물어보세요...',
    chatSend: '보내기',
    showVolunteer: '자원봉사자에게 보여주기',
    hideVolunteer: '숨기기',
    answerError: '답변을 가져오지 못했습니다. 다시 시도해 주세요.',
    answerRetry: '다시 시도',
    sessionCounter: '이번 세션에서 {count}개의 질문에 답변했습니다',
    promptChipTransit: '어떻게 가나요?',
    promptChipBring: '무엇을 가져갈 수 있나요?',
    promptChipLeaveTime: '언제 출발해야 하나요?',
    promptChipReturn: '경기 후 돌아가는 방법',
  },
}

export function formatUiString(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template
  )
}

export function getUiStrings(languageCode: string): UiStrings {
  return uiStrings[languageCode] ?? uiStrings.en
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/ui-strings.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add i18n/ui-strings.ts tests/ui-strings.test.ts
git commit -m "feat: add UI chrome strings for all 8 languages"
```

---

### Task 9: Root layout with default lang/dir + client-side RTL correction

**Files:**
- Modify: `app/layout.tsx`
- Create: `components/RtlSync.tsx`
- Test: `tests/RtlSync.test.tsx`

**Interfaces:**
- Consumes: `getPrefs` from `@/lib/storage` (Task 7), `getLanguage` from `@/data/languages` (Task 3).
- Produces: `<RtlSync />` component rendered once in the root layout; no exported functions consumed elsewhere.

This is the documented tradeoff from the spec (§5): the server always renders `lang="en" dir="ltr"`; `RtlSync` corrects `document.documentElement` after mount. A returning Arabic-preference fan sees one LTR frame before the correction — accepted, documented in the README (Task 19).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/RtlSync.test.tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { RtlSync } from '@/components/RtlSync'
import { savePrefs } from '@/lib/storage'

describe('RtlSync', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.lang = 'en'
    document.documentElement.dir = 'ltr'
  })

  it('sets dir="rtl" and lang="ar" when the saved preference is Arabic', () => {
    savePrefs({ venueId: 'metlife', languageCode: 'ar' })
    render(<RtlSync />)
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('leaves the default ltr/en in place when no preference is saved', () => {
    render(<RtlSync />)
    expect(document.documentElement.lang).toBe('en')
    expect(document.documentElement.dir).toBe('ltr')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/RtlSync.test.tsx`
Expected: FAIL — `Cannot find module '@/components/RtlSync'`

- [ ] **Step 3: Write `components/RtlSync.tsx`**

```tsx
'use client'

import { useEffect } from 'react'
import { getPrefs } from '@/lib/storage'
import { getLanguage } from '@/data/languages'

export function RtlSync() {
  useEffect(() => {
    const prefs = getPrefs()
    if (!prefs) return
    const language = getLanguage(prefs.languageCode)
    if (!language) return
    document.documentElement.lang = language.code
    document.documentElement.dir = language.rtl ? 'rtl' : 'ltr'
  }, [])

  return null
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/RtlSync.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Replace `app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import './globals.css'
import { RtlSync } from '@/components/RtlSync'

export const metadata: Metadata = {
  title: 'KickOff',
  description: 'Your multilingual match-day companion',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <RtlSync />
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 6: Verify the app still builds**

Run: `npm run build`
Expected: succeeds

- [ ] **Step 7: Commit**

```bash
git add app/layout.tsx components/RtlSync.tsx tests/RtlSync.test.tsx
git commit -m "feat: root layout with client-side RTL correction after mount"
```

---

### Task 10: LanguagePicker component

**Files:**
- Create: `components/LanguagePicker.tsx`
- Test: `tests/LanguagePicker.test.tsx`

**Interfaces:**
- Consumes: `languages` from `@/data/languages` (Task 3).
- Produces: `<LanguagePicker value={string} onChange={(code: string) => void} />` — consumed by `Setup` (Task 11).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/LanguagePicker.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { LanguagePicker } from '@/components/LanguagePicker'

describe('LanguagePicker', () => {
  it('renders a button for every supported language', () => {
    render(<LanguagePicker value="en" onChange={() => {}} />)
    expect(screen.getByText('العربية')).toBeInTheDocument()
    expect(screen.getByText('日本語')).toBeInTheDocument()
  })

  it('marks the active language as checked', () => {
    render(<LanguagePicker value="fr" onChange={() => {}} />)
    expect(screen.getByRole('radio', { name: 'Français' })).toHaveAttribute('aria-checked', 'true')
  })

  it('calls onChange with the selected language code', () => {
    const onChange = vi.fn()
    render(<LanguagePicker value="en" onChange={onChange} />)
    fireEvent.click(screen.getByText('한국어'))
    expect(onChange).toHaveBeenCalledWith('ko')
  })

  it('renders every option as a real button with type="button"', () => {
    render(<LanguagePicker value="en" onChange={() => {}} />)
    for (const button of screen.getAllByRole('radio')) {
      expect(button.tagName).toBe('BUTTON')
      expect(button).toHaveAttribute('type', 'button')
    }
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/LanguagePicker.test.tsx`
Expected: FAIL — `Cannot find module '@/components/LanguagePicker'`

- [ ] **Step 3: Write `components/LanguagePicker.tsx`**

```tsx
'use client'

import { languages } from '@/data/languages'

interface LanguagePickerProps {
  value: string
  onChange: (code: string) => void
}

export function LanguagePicker({ value, onChange }: LanguagePickerProps) {
  return (
    <fieldset>
      <legend>Choose your language</legend>
      <div role="radiogroup" aria-label="Language">
        {languages.map((language) => (
          <button
            key={language.code}
            type="button"
            role="radio"
            aria-checked={language.code === value}
            onClick={() => onChange(language.code)}
          >
            {language.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/LanguagePicker.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add components/LanguagePicker.tsx tests/LanguagePicker.test.tsx
git commit -m "feat: add LanguagePicker component"
```

---

### Task 11: Setup component

**Files:**
- Create: `components/Setup.tsx`
- Test: `tests/Setup.test.tsx`

**Interfaces:**
- Consumes: `venues` from `@/data/venues` (Task 4), `LanguagePicker` (Task 10), `savePrefs` from `@/lib/storage` (Task 7), `FanPrefs` from `@/types` (Task 2).
- Produces: `<Setup onComplete={(prefs: FanPrefs) => void} />` — consumed by `page.tsx` (Task 17).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/Setup.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Setup } from '@/components/Setup'

describe('Setup', () => {
  it('defaults to the first venue and English', () => {
    render(<Setup onComplete={() => {}} />)
    expect(screen.getByRole('radio', { name: /MetLife Stadium/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'English' })).toHaveAttribute('aria-checked', 'true')
  })

  it('saves the selected venue and language and calls onComplete', () => {
    const onComplete = vi.fn()
    render(<Setup onComplete={onComplete} />)

    fireEvent.click(screen.getByText(/BMO Field/))
    fireEvent.click(screen.getByText('Français'))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(onComplete).toHaveBeenCalledWith({ venueId: 'bmo-field', languageCode: 'fr' })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/Setup.test.tsx`
Expected: FAIL — `Cannot find module '@/components/Setup'`

- [ ] **Step 3: Write `components/Setup.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { venues } from '@/data/venues'
import { LanguagePicker } from './LanguagePicker'
import { savePrefs } from '@/lib/storage'
import type { FanPrefs } from '@/types'

interface SetupProps {
  onComplete: (prefs: FanPrefs) => void
}

export function Setup({ onComplete }: SetupProps) {
  const [venueId, setVenueId] = useState<string>(venues[0].id)
  const [languageCode, setLanguageCode] = useState<string>('en')

  function handleContinue() {
    const prefs: FanPrefs = { venueId, languageCode }
    savePrefs(prefs)
    onComplete(prefs)
  }

  return (
    <main>
      <h1>Welcome to KickOff</h1>
      <section aria-labelledby="venue-heading">
        <h2 id="venue-heading">Which match are you attending?</h2>
        <div role="radiogroup" aria-label="Venue">
          {venues.map((venue) => (
            <button
              key={venue.id}
              type="button"
              role="radio"
              aria-checked={venue.id === venueId}
              onClick={() => setVenueId(venue.id)}
            >
              {venue.name} — {venue.city}
            </button>
          ))}
        </div>
      </section>
      <section aria-labelledby="language-heading">
        <h2 id="language-heading">Choose your language</h2>
        <LanguagePicker value={languageCode} onChange={setLanguageCode} />
      </section>
      <button type="button" onClick={handleContinue}>
        Continue
      </button>
    </main>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/Setup.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add components/Setup.tsx tests/Setup.test.tsx
git commit -m "feat: add Setup component for first-run venue and language selection"
```

---

### Task 12: AI grounding route handler

**Files:**
- Create: `app/api/assist/route.ts`

**Interfaces:**
- Consumes: `venues` from `@/data/venues` (Task 4), `languages` from `@/data/languages` (Task 3).
- Produces: `POST /api/assist` accepting `{ question: string; languageCode: string; venueId: string }`, returning `{ answerInFanLanguage: string; answerInStaffLanguage: string; grounded: boolean }` on success or `{ error: string }` with a 4xx/502 status on failure. Consumed by `lib/assist.ts` (Task 13).

No test file for this task — per the Global Constraints, Gemini and this route are never mocked. It is verified with a real request in Task 20.

- [ ] **Step 1: Write `app/api/assist/route.ts`**

```ts
import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai'
import { venues } from '@/data/venues'
import { languages } from '@/data/languages'

export const runtime = 'edge'

const MAX_QUESTION_LENGTH = 500
const STAFF_LANGUAGE_CODE = 'en'

interface AssistRequestBody {
  question: string
  languageCode: string
  venueId: string
}

interface AssistResponseBody {
  answerInFanLanguage: string
  answerInStaffLanguage: string
  grounded: boolean
}

function isValidRequestBody(body: unknown): body is AssistRequestBody {
  if (typeof body !== 'object' || body === null) return false
  const candidate = body as Record<string, unknown>
  if (typeof candidate.question !== 'string') return false
  if (candidate.question.length === 0 || candidate.question.length > MAX_QUESTION_LENGTH) return false
  if (typeof candidate.languageCode !== 'string') return false
  if (!languages.some((l) => l.code === candidate.languageCode)) return false
  if (typeof candidate.venueId !== 'string') return false
  if (!venues.some((v) => v.id === candidate.venueId)) return false
  return true
}

function buildContext(venueId: string) {
  const venue = venues.find((v) => v.id === venueId)
  if (!venue) return null
  const { transit, gates, prohibitedItems, permittedNotes, accessibility, timingGuidance, amenities, parking } = venue
  return { transit, gates, prohibitedItems, permittedNotes, accessibility, timingGuidance, amenities, parking }
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  if (!isValidRequestBody(body)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const context = buildContext(body.venueId)
  if (!context) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
  }

  const systemInstruction = `You are a factual match-day logistics assistant. Answer ONLY using the venue context JSON provided below. If the answer is not present in the context, say so plainly and suggest the fan check with venue staff or the official venue website — never invent a transit route, time, or policy that is not in the context.

Venue context:
${JSON.stringify(context)}

Respond as JSON matching the required schema. "answerInFanLanguage" must be written in the language with code "${body.languageCode}". "answerInStaffLanguage" must be the same answer written in the language with code "${STAFF_LANGUAGE_CODE}". Set "grounded" to false if the context did not contain the answer, true otherwise. Keep both answers concise, warm, and practical.`

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            answerInFanLanguage: { type: SchemaType.STRING },
            answerInStaffLanguage: { type: SchemaType.STRING },
            grounded: { type: SchemaType.BOOLEAN },
          },
          required: ['answerInFanLanguage', 'answerInStaffLanguage', 'grounded'],
        },
      },
    })

    const result = await model.generateContent(`Fan question: ${body.question}`)
    const text = result.response.text()
    const parsed = JSON.parse(text) as Partial<AssistResponseBody>

    if (
      typeof parsed.answerInFanLanguage !== 'string' ||
      typeof parsed.answerInStaffLanguage !== 'string' ||
      typeof parsed.grounded !== 'boolean'
    ) {
      return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
    }

    const responseBody: AssistResponseBody = {
      answerInFanLanguage: parsed.answerInFanLanguage,
      answerInStaffLanguage: parsed.answerInStaffLanguage,
      grounded: parsed.grounded,
    }
    return NextResponse.json(responseBody, { status: 200 })
  } catch {
    return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
  }
}
```

Note: Next.js Route Handlers automatically return 405 for any HTTP method not exported from this file, so only exporting `POST` satisfies the "reject non-POST" requirement with no extra code.

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Manual smoke test (requires a real key)**

Create `.env.local` with a real `GEMINI_API_KEY=...` (never commit this file — it's gitignored).

Run: `npm run dev`, then in another terminal:
```bash
curl -X POST http://localhost:3000/api/assist \
  -H "Content-Type: application/json" \
  -d '{"question":"How do I get there without a car?","languageCode":"es","venueId":"metlife"}'
```
Expected: HTTP 200 with a JSON body containing `answerInFanLanguage` (in Spanish), `answerInStaffLanguage` (in English), and `grounded: true`, describing NJ Transit rail / Coach USA bus — not an invented route.

Run also: `curl -X GET http://localhost:3000/api/assist` — expected: 405.
Run also: `curl -X POST http://localhost:3000/api/assist -H "Content-Type: application/json" -d '{"question":"","languageCode":"es","venueId":"metlife"}'` — expected: 400 (empty question).

- [ ] **Step 4: Commit**

```bash
git add app/api/assist/route.ts
git commit -m "feat: add Gemini-backed grounding route handler with server-side venue lookup"
```

---

### Task 13: Client assist wrapper

**Files:**
- Create: `lib/assist.ts`
- Test: `tests/assist.test.ts`

**Interfaces:**
- Produces: `AssistResult` interface, `hashQuestion(question: string, venueId: string, languageCode: string): string`, `isValidAssistResult(value: unknown): value is AssistResult`, `askAssistant(question: string, venueId: string, languageCode: string): Promise<AssistResult>` — consumed by `Home` (Task 17).

Only `hashQuestion` and `isValidAssistResult` are unit-tested (pure, no network). `askAssistant` itself performs the real `fetch('/api/assist')` call and is deliberately left untested per the Global Constraints — it is exercised by the end-to-end smoke test in Task 20.

- [ ] **Step 1: Write the failing test**

```ts
// tests/assist.test.ts
import { describe, it, expect } from 'vitest'
import { hashQuestion, isValidAssistResult } from '@/lib/assist'

describe('assist helpers', () => {
  it('produces the same hash for equivalent questions regardless of case/whitespace', () => {
    const a = hashQuestion('How do I get there?', 'metlife', 'en')
    const b = hashQuestion('  HOW DO I GET THERE?  ', 'metlife', 'en')
    expect(a).toBe(b)
  })

  it('produces different hashes for different venues or languages', () => {
    const a = hashQuestion('How do I get there?', 'metlife', 'en')
    const b = hashQuestion('How do I get there?', 'azteca', 'en')
    const c = hashQuestion('How do I get there?', 'metlife', 'es')
    expect(a).not.toBe(b)
    expect(a).not.toBe(c)
  })

  it('validates a well-formed assist result', () => {
    expect(
      isValidAssistResult({ answerInFanLanguage: 'x', answerInStaffLanguage: 'y', grounded: true })
    ).toBe(true)
  })

  it('rejects a malformed assist result', () => {
    expect(isValidAssistResult({ answerInFanLanguage: 'x' })).toBe(false)
    expect(isValidAssistResult(null)).toBe(false)
    expect(isValidAssistResult('not an object')).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/assist.test.ts`
Expected: FAIL — `Cannot find module '@/lib/assist'`

- [ ] **Step 3: Write `lib/assist.ts`**

```ts
export interface AssistResult {
  answerInFanLanguage: string
  answerInStaffLanguage: string
  grounded: boolean
}

export function hashQuestion(question: string, venueId: string, languageCode: string): string {
  const input = `${venueId}::${languageCode}::${question.trim().toLowerCase()}`
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return hash.toString(36)
}

export function isValidAssistResult(value: unknown): value is AssistResult {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.answerInFanLanguage === 'string' &&
    typeof candidate.answerInStaffLanguage === 'string' &&
    typeof candidate.grounded === 'boolean'
  )
}

const cache = new Map<string, AssistResult>()

export async function askAssistant(question: string, venueId: string, languageCode: string): Promise<AssistResult> {
  const cacheKey = hashQuestion(question, venueId, languageCode)
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const response = await fetch('/api/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, languageCode, venueId }),
  })

  if (!response.ok) {
    throw new Error('assistant unavailable')
  }

  const json: unknown = await response.json()
  if (!isValidAssistResult(json)) {
    throw new Error('assistant returned an invalid response')
  }

  cache.set(cacheKey, json)
  return json
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/assist.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/assist.ts tests/assist.test.ts
git commit -m "feat: add client assist wrapper with cache-key hashing and response validation"
```

---

### Task 14: MatchHeader and PromptChips

**Files:**
- Create: `components/MatchHeader.tsx`
- Create: `components/PromptChips.tsx`
- Test: `tests/MatchHeader.test.tsx`
- Test: `tests/PromptChips.test.tsx`

**Interfaces:**
- Consumes: `getVenue` from `@/lib/venueLookup` (Task 5), `computeLeaveBy` from `@/lib/timing` (Task 6), `getUiStrings`/`formatUiString` from `@/i18n/ui-strings` (Task 8).
- Produces: `<MatchHeader venueId languageCode kickoffISO? />`, `<PromptChips languageCode onSelect={(question: string) => void} />` — both consumed by `Home` (Task 17).

- [ ] **Step 1: Write the failing tests**

```tsx
// tests/MatchHeader.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MatchHeader } from '@/components/MatchHeader'

describe('MatchHeader', () => {
  it('renders the venue name and city', () => {
    render(<MatchHeader venueId="bmo-field" languageCode="en" />)
    expect(screen.getByText('BMO Field')).toBeInTheDocument()
    expect(screen.getByText(/Toronto/)).toBeInTheDocument()
  })

  it('renders nothing for an unknown venue', () => {
    const { container } = render(<MatchHeader venueId="nonexistent" languageCode="en" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows a leave-by time when a kickoff time is provided', () => {
    render(<MatchHeader venueId="metlife" languageCode="en" kickoffISO="2026-07-10T18:00:00.000Z" />)
    expect(screen.getByText(/Leave by/)).toBeInTheDocument()
  })
})
```

```tsx
// tests/PromptChips.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PromptChips } from '@/components/PromptChips'

describe('PromptChips', () => {
  it('renders the four anticipated questions for the active language', () => {
    render(<PromptChips languageCode="es" onSelect={() => {}} />)
    expect(screen.getByText('¿Cómo llego?')).toBeInTheDocument()
  })

  it('fires onSelect with the chip text when tapped', () => {
    const onSelect = vi.fn()
    render(<PromptChips languageCode="en" onSelect={onSelect} />)
    fireEvent.click(screen.getByText('How do I get there?'))
    expect(onSelect).toHaveBeenCalledWith('How do I get there?')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/MatchHeader.test.tsx tests/PromptChips.test.tsx`
Expected: FAIL — modules don't exist yet

- [ ] **Step 3: Write `components/MatchHeader.tsx`**

```tsx
import { getVenue } from '@/lib/venueLookup'
import { computeLeaveBy } from '@/lib/timing'
import { getUiStrings, formatUiString } from '@/i18n/ui-strings'

interface MatchHeaderProps {
  venueId: string
  languageCode: string
  kickoffISO?: string
}

export function MatchHeader({ venueId, languageCode, kickoffISO }: MatchHeaderProps) {
  const venue = getVenue(venueId)
  if (!venue) return null

  const strings = getUiStrings(languageCode)
  const leaveBy = computeLeaveBy(kickoffISO, venueId)

  return (
    <section aria-labelledby="match-header-heading">
      <h1 id="match-header-heading">{venue.name}</h1>
      <p>{venue.city}</p>
      {leaveBy && (
        <p>
          {formatUiString(strings.homeLeaveBy, {
            time: new Date(leaveBy.leaveByISO).toLocaleTimeString(languageCode, {
              hour: 'numeric',
              minute: '2-digit',
            }),
          })}
        </p>
      )}
    </section>
  )
}
```

- [ ] **Step 4: Write `components/PromptChips.tsx`**

```tsx
'use client'

import { getUiStrings } from '@/i18n/ui-strings'

interface PromptChipsProps {
  languageCode: string
  onSelect: (question: string) => void
}

export function PromptChips({ languageCode, onSelect }: PromptChipsProps) {
  const strings = getUiStrings(languageCode)
  const chips = [
    strings.promptChipTransit,
    strings.promptChipBring,
    strings.promptChipLeaveTime,
    strings.promptChipReturn,
  ]

  return (
    <nav aria-label="Suggested questions">
      <ul>
        {chips.map((chip) => (
          <li key={chip}>
            <button type="button" onClick={() => onSelect(chip)}>
              {chip}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/MatchHeader.test.tsx tests/PromptChips.test.tsx`
Expected: PASS (3 tests + 2 tests)

- [ ] **Step 6: Commit**

```bash
git add components/MatchHeader.tsx components/PromptChips.tsx tests/MatchHeader.test.tsx tests/PromptChips.test.tsx
git commit -m "feat: add MatchHeader and PromptChips components"
```

---

### Task 15: AnswerCard component

**Files:**
- Create: `components/AnswerCard.tsx`
- Test: `tests/AnswerCard.test.tsx`

**Interfaces:**
- Consumes: `getUiStrings` from `@/i18n/ui-strings` (Task 8), `AssistResult` from `@/lib/assist` (Task 13).
- Produces: `<AnswerCard languageCode staffLanguageCode? result error onRetry />` — consumed by `Home` (Task 17). This is the concrete "show a volunteer" staff-spillover feature (spec §3).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/AnswerCard.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { AnswerCard } from '@/components/AnswerCard'

const result = {
  answerInFanLanguage: 'Prends le train.',
  answerInStaffLanguage: 'Take the train.',
  grounded: true,
}

describe('AnswerCard', () => {
  it('renders the fan-language answer by default', () => {
    render(<AnswerCard languageCode="fr" result={result} error={false} onRetry={() => {}} />)
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
  })

  it('toggles to the staff-language answer and back', () => {
    render(<AnswerCard languageCode="fr" result={result} error={false} onRetry={() => {}} />)
    fireEvent.click(screen.getByText('Montrer à un bénévole'))
    expect(screen.getByText('Take the train.')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Masquer'))
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
  })

  it('hides the volunteer toggle when the fan language already is the staff language', () => {
    render(<AnswerCard languageCode="en" result={result} error={false} onRetry={() => {}} />)
    expect(screen.queryByText('Show a volunteer')).not.toBeInTheDocument()
  })

  it('renders the fail-closed error state and fires onRetry', () => {
    const onRetry = vi.fn()
    render(<AnswerCard languageCode="en" result={null} error={true} onRetry={onRetry} />)
    expect(screen.getByText("Couldn't get an answer. Please try again.")).toBeInTheDocument()
    fireEvent.click(screen.getByText('Try again'))
    expect(onRetry).toHaveBeenCalled()
  })

  it('renders nothing when there is no result and no error', () => {
    const { container } = render(
      <AnswerCard languageCode="en" result={null} error={false} onRetry={() => {}} />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/AnswerCard.test.tsx`
Expected: FAIL — `Cannot find module '@/components/AnswerCard'`

- [ ] **Step 3: Write `components/AnswerCard.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { getUiStrings } from '@/i18n/ui-strings'
import type { AssistResult } from '@/lib/assist'

interface AnswerCardProps {
  languageCode: string
  staffLanguageCode?: string
  result: AssistResult | null
  error: boolean
  onRetry: () => void
}

export function AnswerCard({
  languageCode,
  staffLanguageCode = 'en',
  result,
  error,
  onRetry,
}: AnswerCardProps) {
  const [showingStaffLanguage, setShowingStaffLanguage] = useState(false)
  const strings = getUiStrings(languageCode)

  if (error) {
    return (
      <article aria-live="polite">
        <p>{strings.answerError}</p>
        <button type="button" onClick={onRetry}>
          {strings.answerRetry}
        </button>
      </article>
    )
  }

  if (!result) return null

  const canShowVolunteer = languageCode !== staffLanguageCode
  const displayedAnswer = showingStaffLanguage ? result.answerInStaffLanguage : result.answerInFanLanguage

  return (
    <article aria-live="polite">
      <p>{displayedAnswer}</p>
      {canShowVolunteer && (
        <button type="button" onClick={() => setShowingStaffLanguage((current) => !current)}>
          {showingStaffLanguage ? strings.hideVolunteer : strings.showVolunteer}
        </button>
      )}
    </article>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/AnswerCard.test.tsx`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add components/AnswerCard.tsx tests/AnswerCard.test.tsx
git commit -m "feat: add AnswerCard with show-a-volunteer toggle and fail-closed error state"
```

---

### Task 16: SessionCounter component

**Files:**
- Create: `components/SessionCounter.tsx`
- Test: `tests/SessionCounter.test.tsx`

**Interfaces:**
- Consumes: `getUiStrings`/`formatUiString` from `@/i18n/ui-strings` (Task 8).
- Produces: `<SessionCounter languageCode count />` — consumed by `Home` (Task 17).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/SessionCounter.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SessionCounter } from '@/components/SessionCounter'

describe('SessionCounter', () => {
  it('renders the honest count with no inferred impact language', () => {
    render(<SessionCounter languageCode="en" count={3} />)
    expect(screen.getByText('3 questions answered this session')).toBeInTheDocument()
  })

  it('renders nothing before any question has been answered', () => {
    const { container } = render(<SessionCounter languageCode="en" count={0} />)
    expect(container).toBeEmptyDOMElement()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/SessionCounter.test.tsx`
Expected: FAIL — `Cannot find module '@/components/SessionCounter'`

- [ ] **Step 3: Write `components/SessionCounter.tsx`**

```tsx
'use client'

import { getUiStrings, formatUiString } from '@/i18n/ui-strings'

interface SessionCounterProps {
  languageCode: string
  count: number
}

export function SessionCounter({ languageCode, count }: SessionCounterProps) {
  const strings = getUiStrings(languageCode)
  if (count === 0) return null
  return <p role="status">{formatUiString(strings.sessionCounter, { count })}</p>
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/SessionCounter.test.tsx`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add components/SessionCounter.tsx tests/SessionCounter.test.tsx
git commit -m "feat: add honest session question-counter component"
```

---

### Task 17: ChatInput, Home assembly, and the mounted-gated root page

**Files:**
- Create: `components/ChatInput.tsx`
- Create: `components/Home.tsx`
- Modify: `app/page.tsx`
- Test: `tests/ChatInput.test.tsx`
- Test: `tests/Page.test.tsx`

**Interfaces:**
- Consumes: `MatchHeader`, `PromptChips` (Task 14), `AnswerCard` (Task 15), `SessionCounter` (Task 16), `askAssistant`/`AssistResult` from `@/lib/assist` (Task 13), `getSessionCount`/`incrementSessionCount` from `@/lib/sessionCounter` (Task 7), `getPrefs` from `@/lib/storage` (Task 7), `Setup` (Task 11), `FanPrefs` from `@/types` (Task 2).
- Produces: `<ChatInput languageCode onSubmit={(question: string) => void} />`; `<Home prefs={FanPrefs} />`; the exported default `Page` component that gates between `Setup` and `Home`.

`Home.tsx` itself is not unit-tested (it orchestrates `askAssistant`, which touches the network — per the Global Constraints that path is verified end-to-end in Task 20, not mocked). Its constituent pieces are already tested individually in Tasks 14–16.

- [ ] **Step 1: Write the failing tests**

```tsx
// tests/ChatInput.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ChatInput } from '@/components/ChatInput'

describe('ChatInput', () => {
  it('submits the trimmed question and clears the field', () => {
    const onSubmit = vi.fn()
    render(<ChatInput languageCode="en" onSubmit={onSubmit} />)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '  How do I get there?  ' } })
    fireEvent.click(screen.getByText('Send'))
    expect(onSubmit).toHaveBeenCalledWith('How do I get there?')
    expect(input).toHaveValue('')
  })

  it('does not submit an empty or whitespace-only question', () => {
    const onSubmit = vi.fn()
    render(<ChatInput languageCode="en" onSubmit={onSubmit} />)
    fireEvent.click(screen.getByText('Send'))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
```

```tsx
// tests/Page.test.tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import Page from '@/app/page'
import { savePrefs } from '@/lib/storage'

describe('Page', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('renders Setup when no preferences are saved', async () => {
    render(<Page />)
    await waitFor(() => expect(screen.getByText('Welcome to KickOff')).toBeInTheDocument())
  })

  it('renders Home when preferences are already saved', async () => {
    savePrefs({ venueId: 'bmo-field', languageCode: 'en' })
    render(<Page />)
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/ChatInput.test.tsx tests/Page.test.tsx`
Expected: FAIL — `ChatInput` doesn't exist; `Page` still renders the Task 1 placeholder text

- [ ] **Step 3: Write `components/ChatInput.tsx`**

```tsx
'use client'

import { useState, type FormEvent } from 'react'
import { getUiStrings } from '@/i18n/ui-strings'

interface ChatInputProps {
  languageCode: string
  onSubmit: (question: string) => void
}

export function ChatInput({ languageCode, onSubmit }: ChatInputProps) {
  const [value, setValue] = useState('')
  const strings = getUiStrings(languageCode)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit(trimmed)
    setValue('')
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="chat-input">{strings.chatPlaceholder}</label>
      <input
        id="chat-input"
        type="text"
        value={value}
        placeholder={strings.chatPlaceholder}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit">{strings.chatSend}</button>
    </form>
  )
}
```

- [ ] **Step 4: Write `components/Home.tsx`**

```tsx
'use client'

import { useState } from 'react'
import type { FanPrefs } from '@/types'
import { MatchHeader } from './MatchHeader'
import { PromptChips } from './PromptChips'
import { ChatInput } from './ChatInput'
import { AnswerCard } from './AnswerCard'
import { SessionCounter } from './SessionCounter'
import { askAssistant, type AssistResult } from '@/lib/assist'
import { getSessionCount, incrementSessionCount } from '@/lib/sessionCounter'

interface HomeProps {
  prefs: FanPrefs
}

export function Home({ prefs }: HomeProps) {
  const [result, setResult] = useState<AssistResult | null>(null)
  const [error, setError] = useState(false)
  const [lastQuestion, setLastQuestion] = useState<string | null>(null)
  const [sessionCount, setSessionCount] = useState(() => getSessionCount())

  async function handleAsk(question: string) {
    setLastQuestion(question)
    setError(false)
    try {
      const answer = await askAssistant(question, prefs.venueId, prefs.languageCode)
      setResult(answer)
      setSessionCount(incrementSessionCount())
    } catch {
      setResult(null)
      setError(true)
    }
  }

  function handleRetry() {
    if (lastQuestion) handleAsk(lastQuestion)
  }

  return (
    <main>
      <MatchHeader venueId={prefs.venueId} languageCode={prefs.languageCode} kickoffISO={prefs.kickoffISO} />
      <PromptChips languageCode={prefs.languageCode} onSelect={handleAsk} />
      <ChatInput languageCode={prefs.languageCode} onSubmit={handleAsk} />
      <AnswerCard languageCode={prefs.languageCode} result={result} error={error} onRetry={handleRetry} />
      <SessionCounter languageCode={prefs.languageCode} count={sessionCount} />
    </main>
  )
}
```

- [ ] **Step 5: Replace `app/page.tsx`**

```tsx
'use client'

import { useEffect, useState } from 'react'
import type { FanPrefs } from '@/types'
import { getPrefs } from '@/lib/storage'
import { Setup } from '@/components/Setup'
import { Home } from '@/components/Home'

export default function Page() {
  const [mounted, setMounted] = useState(false)
  const [prefs, setPrefs] = useState<FanPrefs | null>(null)

  useEffect(() => {
    setPrefs(getPrefs())
    setMounted(true)
  }, [])

  if (!mounted) return null

  if (!prefs) {
    return <Setup onComplete={setPrefs} />
  }

  return <Home prefs={prefs} />
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run tests/ChatInput.test.tsx tests/Page.test.tsx`
Expected: PASS (2 tests + 2 tests)

- [ ] **Step 7: Run the full test suite and the build**

Run: `npm run test`
Expected: all suites pass.

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Commit**

```bash
git add components/ChatInput.tsx components/Home.tsx app/page.tsx tests/ChatInput.test.tsx tests/Page.test.tsx
git commit -m "feat: wire ChatInput, Home, and the mounted-gated root page"
```

---

### Task 18: VenueMap, RouteList, and the VenueGuide route

**Files:**
- Create: `components/VenueMap.tsx`
- Create: `components/RouteList.tsx`
- Create: `app/venue/[id]/page.tsx`
- Test: `tests/RouteList.test.tsx`

**Interfaces:**
- Consumes: `Venue` from `@/types` (Task 2), `getVenue` from `@/lib/venueLookup` (Task 5), `venues` from `@/data/venues` (Task 4, test only).
- Produces: `<VenueMap venue={Venue} />` (client-only via `next/dynamic`), `<RouteList venue={Venue} />` (the always-rendered accessible text equivalent), and the `/venue/[id]` route.

`VenueMap` itself is not unit-tested — Leaflet's DOM/canvas requirements are unreliable under jsdom and the spec's testing list does not include it; it is checked visually during manual verification (Task 20).

- [ ] **Step 1: Write the failing test**

```tsx
// tests/RouteList.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RouteList } from '@/components/RouteList'
import { venues } from '@/data/venues'

describe('RouteList', () => {
  it('lists every transit option and gate for the venue as accessible text', () => {
    const venue = venues.find((v) => v.id === 'azteca')!
    render(<RouteList venue={venue} />)
    for (const option of venue.transit) {
      expect(screen.getByText(new RegExp(option.label.replace(/[()]/g, '\\$&')))).toBeInTheDocument()
    }
    for (const gate of venue.gates) {
      expect(screen.getByText(new RegExp(gate.label.replace(/[()]/g, '\\$&')))).toBeInTheDocument()
    }
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/RouteList.test.tsx`
Expected: FAIL — `Cannot find module '@/components/RouteList'`

- [ ] **Step 3: Write `components/RouteList.tsx`**

```tsx
import type { Venue } from '@/types'

interface RouteListProps {
  venue: Venue
}

export function RouteList({ venue }: RouteListProps) {
  return (
    <section aria-label={`Getting to ${venue.name}, in text form`}>
      <h2>Transit options</h2>
      <ul>
        {venue.transit.map((option) => (
          <li key={`${option.mode}-${option.label}`}>
            <strong>{option.label}</strong>: {option.fromPoint} → {option.toPoint}. {option.note}
          </li>
        ))}
      </ul>
      <h2>Gates</h2>
      <ul>
        {venue.gates.map((gate) => (
          <li key={gate.id}>
            <strong>{gate.label}</strong>: {gate.note}
          </li>
        ))}
      </ul>
    </section>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/RouteList.test.tsx`
Expected: PASS (1 test)

- [ ] **Step 5: Install the Leaflet default-icon assets are already covered by the `leaflet` package; write `components/VenueMap.tsx`**

```tsx
'use client'

import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import 'leaflet/dist/leaflet.css'
import type { Venue } from '@/types'

interface VenueMapProps {
  venue: Venue
}

export function VenueMap({ venue }: VenueMapProps) {
  useEffect(() => {
    delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: markerIcon2x.src,
      iconUrl: markerIcon.src,
      shadowUrl: markerShadow.src,
    })
  }, [])

  const primaryTransitPoint = venue.transit.find(
    (option) => option.lat !== undefined && option.lng !== undefined
  )
  const routeLine: [number, number][] =
    primaryTransitPoint?.lat !== undefined && primaryTransitPoint?.lng !== undefined
      ? [
          [primaryTransitPoint.lat, primaryTransitPoint.lng],
          [venue.lat, venue.lng],
        ]
      : []

  return (
    <MapContainer
      center={[venue.lat, venue.lng]}
      zoom={15}
      style={{ height: '320px', width: '100%' }}
      aria-label={`Map of ${venue.name} and nearby transit points`}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Marker position={[venue.lat, venue.lng]}>
        <Popup>{venue.name}</Popup>
      </Marker>
      {venue.gates.map((gate) => (
        <Marker key={gate.id} position={[gate.lat, gate.lng]}>
          <Popup>{gate.label}</Popup>
        </Marker>
      ))}
      {routeLine.length > 0 && <Polyline positions={routeLine} />}
    </MapContainer>
  )
}
```

- [ ] **Step 6: Write `app/venue/[id]/page.tsx`**

```tsx
'use client'

import { useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import { getVenue } from '@/lib/venueLookup'
import { RouteList } from '@/components/RouteList'

const VenueMap = dynamic(() => import('@/components/VenueMap').then((mod) => mod.VenueMap), {
  ssr: false,
})

export default function VenueGuidePage() {
  const params = useParams<{ id: string }>()
  const venue = getVenue(params.id)

  if (!venue) {
    return <p>We couldn&apos;t find that venue.</p>
  }

  return (
    <main>
      <h1>{venue.name}</h1>
      <VenueMap venue={venue} />
      <RouteList venue={venue} />
      <section>
        <h2>Parking</h2>
        <p>{venue.parking.note}</p>
      </section>
      <section>
        <h2>What you can bring</h2>
        <ul>
          {venue.prohibitedItems.map((item) => (
            <li key={item}>Not permitted: {item}</li>
          ))}
          {venue.permittedNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Accessibility</h2>
        <ul>
          {venue.accessibility.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>
    </main>
  )
}
```

- [ ] **Step 7: Run the full suite and build**

Run: `npm run test`
Expected: all suites pass.

Run: `npm run build`
Expected: succeeds.

- [ ] **Step 8: Manual check in the browser**

Run: `npm run dev`, visit `http://localhost:3000/venue/metlife`.
Expected: map renders with a venue marker and gate marker, tiles load from OpenStreetMap, and the same transit/gate information is visible in the `RouteList` text below the map.

- [ ] **Step 9: Commit**

```bash
git add components/VenueMap.tsx components/RouteList.tsx app/venue/[id]/page.tsx tests/RouteList.test.tsx
git commit -m "feat: add VenueMap (Leaflet/OSM) and its accessible RouteList text equivalent"
```

---

### Task 19: README

**Files:**
- Create: `README.md`

**Interfaces:** none — documentation only.

- [ ] **Step 1: Write `README.md`**

```markdown
# KickOff

A multilingual match-day companion for international fans attending matches at a major international football tournament. KickOff is deliberately generic: no tournament, federation, or team trademarks appear anywhere in the name, UI, copy, or code — see "Trademark note" below.

## Problem alignment

- **Navigation & transportation:** real transit options (rail, bus, streetcar) and parking guidance per venue, plus a map with an always-present accessible text equivalent.
- **Multilingual assistance:** every logistics question is answered and translated into the fan's own language (8 languages supported), grounded in real venue data — the AI translates and explains, it never invents.
- **Accessibility:** semantic HTML, full keyboard support, RTL layout for Arabic, a text equivalent for the map, and each venue's real accessibility services (sensory rooms/bags, accessible entrances and parking).
- **Operations spillover to volunteers/venue staff:** every `AnswerCard` includes a "Show a volunteer" toggle that instantly re-renders the same grounded answer in English, so a fan stuck on something can show it to staff at the point of contact instead of needing a shared language. A session counter ("N questions answered this session") reports only what was actually measured locally — no inferred claims about trips saved.

## Scope rationale

This build goes deep on 3 venues — one per host country (MetLife Stadium, USA; Estadio Azteca, Mexico; BMO Field, Canada) — rather than shallow coverage of all 16. Each venue's transit, parking, prohibited-items, and accessibility data is individually researched and cited (see "Data sources" below). `data/venues.ts` is typed so venues 4+ are pure appends, never a refactor, when the tournament coverage expands later.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in GEMINI_API_KEY
npm run dev
```

Run tests: `npm run test`. Build: `npm run build`.

## Deployment (Vercel)

1. Push this repo to GitHub.
2. Import it in the Vercel dashboard, or run `vercel`.
3. Set `GEMINI_API_KEY` in the Vercel project's Environment Variables (Production **and** Preview).
4. Redeploy after setting the variable — env vars only take effect on the next build.

## Data sources & disclosed assumptions

Every venue's `sources` array in `data/venues.ts` links to the page(s) the transit, parking, bag-policy, and accessibility facts came from. All three venues are marked `modeled: true` because the following specific fields are reasonable approximations rather than literally published figures:

- **`timingGuidance.arriveMinutesBefore`** for all three venues — a synthesized recommended arrival buffer, not a single published "arrive by" instruction.
- **Gate coordinates** (`gates[].lat/lng`) for all three venues — approximated near the stadium's known location, since exact per-gate GPS pins weren't available in the sourced pages.

The prohibited-items lists reflect each venue's published **bag policy** specifically (MetLife, BMO Field) or a fuller published list (Estadio Azteca); they are not guaranteed to be an exhaustive banned-item list. Reconfirm against each venue's live policy page before relying on it for an actual visit.

## Known UX tradeoff: RTL one-frame flash

`app/layout.tsx` is a Server Component and can't read `localStorage`, so it always server-renders `lang="en" dir="ltr"`. A client-side effect (`components/RtlSync.tsx`) corrects `document.documentElement.lang`/`dir` immediately after mount for returning fans with a saved Arabic preference. This means Arabic-preference fans see one LTR frame before the correction on each load — accepted as a reasonable tradeoff rather than adding a cookie + middleware lang-detection layer for a one-frame flash affecting one of eight languages.

## Trademark note

KickOff is a generic name. The app never displays "FIFA," "World Cup," official logos, team crests, or trophy imagery. Stadium names (MetLife Stadium, Estadio Azteca, BMO Field) are used only as real-world place names necessary for navigation — the same way a maps app would show them — not as tournament branding.

## Future improvements

- Add venues 4–16 by appending to `data/venues.ts` (already typed for this).
- Incorporate free transit GTFS-realtime feeds where available, instead of static notes.
- Voice input for the chat box.
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README with problem alignment, scope rationale, data sources, and tradeoffs"
```

---

### Task 20: Deploy to Vercel and verify end-to-end

**Files:** none (operational task).

**Interfaces:** none.

This task requires your own GitHub/Vercel accounts and a real Gemini API key — the steps below are exact commands, but the account actions themselves need you signed in.

- [ ] **Step 1: Push to GitHub**

```bash
gh repo create kickoff --private --source=. --remote=origin
git push -u origin master
```

(If you'd rather use an existing remote, `git remote add origin <url>` then `git push -u origin master`.)

- [ ] **Step 2: Create the Vercel project**

Run: `npx vercel link` (or import the GitHub repo from the Vercel dashboard). Follow the prompts to link it to a new Vercel project.

- [ ] **Step 3: Set the environment variable**

In the Vercel dashboard: Project → Settings → Environment Variables → add `GEMINI_API_KEY` for both **Production** and **Preview**.

- [ ] **Step 4: Deploy**

```bash
npx vercel --prod
```

Expected: a production URL is printed.

- [ ] **Step 5: Verify the exact commit deployed**

Run: `git log origin/master --oneline -3`
Confirm the top commit matches the one you intend to submit, per the standing ruleset's pre-submission checklist.

- [ ] **Step 6: End-to-end verification in an incognito window**

Visit the production URL in incognito and confirm:
- Setup flow: pick a venue, pick a language (try Arabic to see RTL), tap Continue.
- Home renders `MatchHeader`, `PromptChips`, `ChatInput`.
- Tap a prompt chip → a real grounded, translated answer appears in `AnswerCard` (not an error, not an invented fact).
- Tap "Show a volunteer" → the same answer appears in English; toggle hides it again.
- Session counter appears after the first answered question and increments on the second.
- Hard-refresh `/venue/metlife`, `/venue/azteca`, `/venue/bmo-field` directly — each loads with no 404, map renders with OSM tiles, `RouteList` text is present alongside it.
- Every interactive element is reachable and operable via keyboard alone (Tab/Enter/Space).

- [ ] **Step 7: No commit for this task** — it's deployment/verification, not a code change. If verification surfaces a bug, fix it in a new commit and redeploy before considering the build submission-ready.

---

## Plan Self-Review Notes

- **Spec coverage:** every numbered section of `docs/superpowers/specs/2026-07-07-kickoff-design.md` maps to a task — §4/§5 → Task 1; §7 → Task 2; §3 languages → Task 3; §3 venues → Task 4; §8 pure logic → Tasks 5–6; §10 storage → Task 7; i18n → Task 8; §5 RTL → Task 9; components → Tasks 10, 11, 14, 15, 16, 17, 18; §9 grounding contract → Task 12; §8 client wrapper → Task 13; §12/§13 security/accessibility are satisfied inline across Tasks 1, 9–18; §15 README → Task 19; §17 checklist → Task 20.
- **Type consistency checked:** `FanPrefs`, `Venue`, `AssistResult` field names and shapes match verbatim from Task 2/13 through every consuming task. Venue ids (`metlife`, `azteca`, `bmo-field`) are used consistently in every test across Tasks 4–18.
- **No placeholders:** every step has runnable code or an exact command; the two tasks without automated tests (12, 18's `VenueMap`) explicitly state why and name the manual verification that replaces it, per the Global Constraints.
