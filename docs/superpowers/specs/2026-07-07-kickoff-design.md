# KickOff — Design Spec

PromptWars Virtual: Challenge 4 (generic tournament companion — no protected marks).

## 1. Overview

KickOff is a multilingual match-day companion for international fans attending matches at a major international football tournament. A fan picks their match/venue and language once (~20 seconds, no account), then asks any logistics question in their own language and gets an answer grounded in that venue's real, published data. The GenAI translates and explains — it never invents logistics.

**Primary user:** international fans.
**Narrative spillover** (stated in README, reflected in one concrete UI feature): every question answered autonomously is one a volunteer or venue staff member — who may not share the fan's language — didn't have to field.

## 2. Hard rules (non-negotiable)

1. **Trademark:** no "FIFA", "World Cup", official logos, team crests, or trophy imagery anywhere — not in the name, UI, copy, or assets. Generic references only: "the tournament", "your match", "host cities". App name: **KickOff**.
2. **Real data only:** every logistics answer is grounded in real, published venue data stored in the app. The AI translates/explains it, never fabricates transit routes, times, or policies. No fake "live" data (no simulated crowd density, traffic, or wait times). Any datum that's modeled/approximated rather than sourced is flagged (`modeled: true` on that venue) and disclosed in the README.
3. **Free APIs only:** maps via Leaflet + OpenStreetMap tiles (no key, no billing). No paid/billing-required services. Match schedule/fixtures sourced from `openfootball/worldcup.json` (CC0, no key).

## 3. Scope decisions

- **Venues:** 3 to start — MetLife Stadium (USA), Estadio Azteca (Mexico), BMO Field (Canada) — one per host country, chosen for maximum contrast (transit-dependent vs. altitude/language context vs. cross-border transit systems). `data/venues.ts` is typed so venues 4+ are pure appends, never a refactor. Rationale for depth-over-breadth goes in the README.
- **Languages:** English, Spanish, Portuguese, French, Arabic (RTL), German, Japanese, Korean (8 total).
- **Fixtures/schedule:** sourced from the openfootball CC0 JSON dataset (104 matches, dates, teams, groups, host city). Venue-level logistics (transit, parking, prohibited items, accessibility) are separately researched and cited per venue, since no API covers this.
- **Staff/volunteer spillover, concretely:** (a) `AnswerCard`'s "Show a volunteer" toggle — instantly re-renders the same grounded answer in a staff language (default English) so a stuck fan can show it at point of contact; hidden when fan language already equals staff language. (b) An honest session counter — "N questions answered this session" — built from real local interaction counts only. No inferred-impact language ("fewer trips to the info desk") anywhere; it states only what's actually measured.

## 4. Tech stack

- Next.js (App Router) + React + TypeScript (strict, no `any`)
- Tailwind CSS
- Leaflet + react-leaflet + OpenStreetMap tiles, loaded client-only via `next/dynamic({ ssr: false })`
- AI: Gemini 2.5 Flash via `@google/generative-ai`, called only from a server-side Next.js Route Handler
- `localStorage` for fan prefs (persist across visits); `sessionStorage` for the session counter (resets per browser session, matching its "this session" label); in-memory fallback for both if storage is unavailable
- Vitest + @testing-library/react
- Deployment: Vercel

## 5. Architecture — deviations from a naive port

- **Routing:** `app/page.tsx` is a client component. A `mounted` flag guards the first render (skeleton) until `localStorage` has been read client-side, then renders `Setup` (no prefs) or `Home` (prefs present) — avoids hydration mismatch, since prefs only exist client-side.
- **`<html lang>`/`dir` (RTL):** `layout.tsx` is a Server Component and can't read `localStorage`, so it renders a fixed default (`lang="en" dir="ltr"`). A client-side effect (same `mounted`-gated pattern) corrects `document.documentElement.lang/dir` after hydration once prefs are read. **Accepted tradeoff:** returning RTL (Arabic) fans see a one-frame LTR flash before correction — no hydration error, since server and initial client render still agree; the fix happens in an effect. Documented in the README rather than solved with cookie+middleware lang detection, which would add a real second sync mechanism for a one-frame flash affecting one of eight languages.
- **AI proxy:** `app/api/assist/route.ts`, Edge runtime, Gemini 2.5 Flash. Key only in `process.env.GEMINI_API_KEY`, never in client code.
- **Leaflet:** `VenueMap` is dynamically imported with `ssr: false` inside the (lazy-loaded) `VenueGuide` route — Leaflet touches `window` and cannot render on the server.
- **Headers/CSP:** set via `next.config.js`'s `headers()` (not a Vite-style `vercel.json` SPA rewrite, which Next.js App Router doesn't need). CSP explicitly allow-lists `*.tile.openstreetmap.org` so Leaflet tiles load.

## 6. File tree

```
kickoff/
├── app/
│   ├── layout.tsx              # Server Component: default lang="en" dir="ltr", fonts, global CSS
│   ├── page.tsx                 # Client, mounted-gated: Setup or Home
│   ├── venue/[id]/page.tsx      # VenueGuide route; dynamically imports VenueMap (ssr: false)
│   └── api/assist/route.ts      # Edge runtime route handler — Gemini 2.5 Flash proxy
├── components/
│   ├── Setup.tsx                 # Pick venue + language, ~20s, no forms/accounts
│   ├── MatchHeader.tsx
│   ├── PromptChips.tsx
│   ├── AnswerCard.tsx            # Grounded answer + "Show a volunteer" toggle
│   ├── SessionCounter.tsx        # "N questions answered this session" — honest, no inferred claims
│   ├── VenueMap.tsx               # Leaflet + OSM; client-only via next/dynamic
│   ├── RouteList.tsx              # Accessible text equivalent to the map, always rendered alongside it
│   ├── ChatInput.tsx
│   └── LanguagePicker.tsx
├── data/
│   ├── venues.ts                  # 3 venues (MetLife, Azteca, BMO Field), typed, extensible, sourced
│   └── languages.ts                # en es pt fr ar de ja ko; rtl flag on ar
├── lib/
│   ├── venueLookup.ts              # Pure: getVenue/getTransit/getPolicies/getGates/getAmenities
│   ├── timing.ts                   # Pure: computeLeaveBy, getPostMatchNote
│   ├── storage.ts                  # FanPrefs get/save (localStorage, in-memory fallback)
│   ├── sessionCounter.ts           # Pure: get/increment session question count (sessionStorage,
│   │                                # resets per browser session; in-memory fallback)
│   └── assist.ts                   # fetch wrapper -> /api/assist, client-side answer cache by hash,
│                                    # re-validates response shape before it reaches AnswerCard
├── i18n/
│   └── ui-strings.ts               # UI chrome strings per language (not AI answers)
├── types/
│   └── index.ts                     # Venue, TransitOption, Gate, Amenity, Language, FanPrefs
├── tests/
│   ├── venueLookup.test.ts
│   ├── timing.test.ts
│   ├── storage.test.ts
│   ├── sessionCounter.test.ts
│   └── components.test.tsx          # PromptChips, AnswerCard toggle + error state, LanguagePicker RTL
├── public/
├── .env.example                      # GEMINI_API_KEY=
├── next.config.js                    # headers(): X-Content-Type-Options, X-Frame-Options,
│                                      # Referrer-Policy, CSP incl. *.tile.openstreetmap.org
├── tailwind.config.ts
├── vitest.config.ts                  # jsdom environment for component tests
└── package.json
```

## 7. Data model (`types/index.ts`)

```ts
export interface Venue {
  id: string
  name: string              // generic stadium name, no trademark
  city: string
  country: 'USA' | 'Canada' | 'Mexico'
  lat: number
  lng: number
  parking: { available: boolean; note: string }
  transit: TransitOption[]
  gates: Gate[]
  prohibitedItems: string[]
  permittedNotes: string[]   // e.g. "One sealed soft plastic bottle up to 590ml"
  accessibility: string[]
  timingGuidance: { arriveMinutesBefore: number; postMatchNote: string }
  amenities: Amenity[]
  modeled?: boolean          // true if any field is approximated, not sourced
  sources: string[]          // URLs / references for the real data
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

export interface Gate { id: string; label: string; lat: number; lng: number; note: string }
export interface Amenity { type: 'food' | 'prayer' | 'firstaid' | 'accessibility' | 'family'; label: string; note: string }
export interface Language { code: string; label: string; rtl: boolean }
export interface FanPrefs { venueId: string; languageCode: string; kickoffISO?: string }
```

## 8. Data flow — asking a question

1. Fan taps a `PromptChip` or types in `ChatInput` → `handleAsk(questionText)`.
2. `lib/assist.ts` computes `cacheKey = hash(question, venueId, languageCode)`; checks a client-side cache. Hit → render immediately, no network call.
3. Miss → `POST /api/assist` with `{ question, languageCode, venueId }` only — **not** a client-supplied venue data blob (see grounding contract, §9).
4. Route handler validates, loads the real venue record server-side, calls Gemini, returns a structured answer.
5. Client re-validates the response shape, caches it, renders `AnswerCard`, increments the session counter (counts answers delivered, including cache hits — it measures what the fan experienced).
6. `AnswerCard`'s "Show a volunteer" toggle switches instantly to the pre-fetched staff-language rendering (same API call returned both) — no second round-trip. Hidden if fan language already equals staff language.

## 9. The grounding contract (`app/api/assist/route.ts`)

**Deliberate deviation:** the client sends only `venueId`, not a full venue-data object. The route handler imports `data/venues.ts` and looks the venue up server-side by a validated `venueId`. Reasons: `data/venues.ts` is bundled client-side anyway (not secret), so nothing is lost; and accepting a client-supplied "ground truth" object would let a tampered request inject false facts the model would then confidently repeat — defeating the real-data guarantee. Server-side lookup by enum-validated id removes that vector and caps payload size for free.

**Request validation** (any failure → 400, generic message, no upstream error ever reflected):
- Method must be `POST`.
- `question`: non-empty string, ≤500 chars.
- `languageCode`: one of the 8 supported codes.
- `venueId`: one of the known venues.

**Prompt construction:** context block built server-side from only the answer-relevant fields (`transit`, `gates`, `prohibitedItems`, `permittedNotes`, `accessibility`, `timingGuidance`, `amenities`, `parking`). `sources`/`modeled` are excluded from the prompt — they're a data-provenance concern for the README, not something the assistant should surface mid-conversation.

**System instruction:** answer only from the provided context; if the context doesn't contain the answer, say so plainly in the fan's language and suggest what to check (venue staff/official site) — never invent a transit route, time, or policy. Kept even though structured output also returns a `grounded` flag — belt and suspenders.

**Structured output:** Gemini's JSON mode with a schema — `{ answerInFanLanguage, answerInStaffLanguage, grounded: boolean }` — instead of parsed prose. Makes "answer only from context" mechanically checkable via the `grounded` flag, and the staff-language translation returns in the same call (powers the instant toggle in §8.6).

**Failure handling:** upstream Gemini error/timeout, or a response that fails JSON parse/schema validation → **fail closed**: generic "assistant unavailable, try again" (502-equivalent). The route never forwards an unvalidated shape to the client.

## 10. Error handling (beyond the API route)

- **Client fetch layer:** re-validates response shape before `AnswerCard` ever sees it. Network or shape failure → calm, localized "couldn't get an answer, try again" state with retry — never a raw error, never a partial render.
- **Map degradation:** if OSM tiles fail (offline/blocked), `VenueMap` fails silently; `RouteList` is always rendered alongside (not conditionally) so logistics info stays fully usable without the map.
- **Storage degradation:** `storage.ts` (`localStorage`) and `sessionCounter.ts` (`sessionStorage`) each wrap their storage access in try/catch; if unavailable (private browsing), both degrade to in-memory-only for that page load — everything still works, just doesn't persist.

## 11. Testing

- **TDD, pure, thorough:** `venueLookup.test.ts`, `timing.test.ts` — failing test first, then implementation.
- **Alongside implementation:** `storage.test.ts` (round-trip + fallback), `sessionCounter.test.ts` (increment/get + fallback).
- **Component tests:** `PromptChips` fires correct question; `AnswerCard` toggles fan/staff language and hides the toggle when equal, and renders the fail-closed error state on malformed/failed response; `LanguagePicker` sets RTL/`dir` correctly.
- **Explicitly not tested:** `app/api/assist/route.ts` itself — no mocking Gemini. Verified instead via a real end-to-end smoke test during pre-submission (ask a real question, get a real grounded answer), not a unit test with a fake.

## 12. Security

- `GEMINI_API_KEY` only in server/Edge env; `.env` gitignored; `.env.example` shipped.
- No `dangerouslySetInnerHTML`.
- All inbound fields validated and capped in the route handler (§9).
- `next.config.js` headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, CSP allow-listing OSM tile domains.
- Raw upstream error bodies never reflected to the client.

## 13. Accessibility

- Semantic HTML only (`<button type="button">`, `<nav>`, `<main>`, `<section>`, `<article>`); never `div role="button"`.
- Every hover/pointer interaction has a keyboard equivalent; visible focus rings everywhere.
- Full RTL support when Arabic is active (`dir`, mirrored layout, logical CSS properties) — subject to the one-frame flash tradeoff in §5.
- Map is never the sole source of information — `RouteList` text equivalent always present.
- Contrast ≥ 4.5:1; respects `prefers-reduced-motion`; language picker properly labeled and announces the active language.

## 14. Code quality gate (per component, continuous)

No magic numbers/hardcoded strings (shared constants in one module); no duplicated logic/styles (extract on first duplication); single responsibility per component; hooks unconditional and top-level; no dead code/unused imports; strict TypeScript throughout. Run `code-simplifier` after each component, not in batches; `code-review` after all components are built and again pre-submit.

## 15. README requirements

1. Problem-alignment map: each feature → the challenge statement's verbs (navigation, transportation, multilingual assistance, accessibility) + the staff/volunteer spillover narrative.
2. Scope rationale: fans-first with staff spillover; why 3 deep venues (one per host country) over broad-shallow coverage.
3. Setup + deployment (install, env vars, Vercel).
4. Data sources per venue, including any `modeled: true` fields as stated assumptions.
5. The RTL one-frame flash tradeoff (§5), stated plainly.
6. Trademark note: generic by design, no protected marks.
7. Future improvements: additional venues (4–6+), richer transit feeds where free ones exist, voice input.

## 16. Build order

1. Scaffold Next.js (App Router) + TS strict + Tailwind + Vitest + react-leaflet.
2. `types/index.ts`.
3. `data/languages.ts`, then `data/venues.ts` (real data, 3 venues, sources + `modeled` flags, cited).
4. TDD: `venueLookup.test.ts` + `timing.test.ts` (fail first) → implement `lib/venueLookup.ts` + `lib/timing.ts` → `code-simplifier`.
5. `lib/storage.ts` + `lib/sessionCounter.ts` (+ tests).
6. `i18n/ui-strings.ts`.
7. `layout.tsx` + `page.tsx` skeleton (mounted-gate) + `LanguagePicker` (RTL wiring).
8. `app/api/assist/route.ts` + `lib/assist.ts` (security-guidance active throughout).
9. `Setup` (pick venue + language → save → localize).
10. `MatchHeader` + `PromptChips` + `AnswerCard` (with "Show a volunteer" + fail-closed error state) + `ChatInput` + `SessionCounter` → Home flow.
11. `VenueMap` (Leaflet, dynamic/`ssr:false`) + `RouteList` → `VenueGuide` route (lazy-loaded).
12. `code-simplifier` over all components.
13. `security-guidance` review (route handler + inputs) — resolve all.
14. `/code-review` full pass — resolve high-confidence findings.
15. Accessibility audit: RTL, keyboard, contrast, map text-equivalent, aria.
16. `next.config.js` headers/CSP, `.gitignore`, README.
17. Deploy to Vercel; verify live end-to-end.

## 17. Pre-submission checklist

- [ ] TDD followed for `venueLookup` + `timing`
- [ ] `code-simplifier` after each module/component; `code-review` passed
- [ ] `security-guidance` clean; key only in server/Edge env
- [ ] No trademark terms/imagery anywhere; app is generic
- [ ] All logistics answers grounded in real venue data; no fake live data; `modeled` data disclosed
- [ ] Leaflet/OSM only; no billing-required APIs
- [ ] RTL correct for Arabic (minus the documented one-frame flash); keyboard + contrast pass; map has text equivalent
- [ ] Live deploy: pick venue + language, ask a question, get a real grounded translated answer end-to-end
- [ ] README complete incl. data sources + modeled-data assumptions + RTL tradeoff
- [ ] `git log origin/main` confirms the exact commit being submitted
