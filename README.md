# KickOff

A multilingual match-day companion for international fans attending matches at a major international football tournament. KickOff is deliberately generic: no tournament, federation, or team trademarks appear anywhere in the name, UI, copy, or code — see "Trademark note" below.

## Problem alignment

- **Navigation & transportation:** real transit options (rail, bus, streetcar) and parking guidance per venue, plus a map with an always-present accessible text equivalent.
- **Multilingual assistance:** every logistics question is answered and translated into the fan's own language (8 languages supported), grounded in real venue data — the AI translates and explains, it never invents.
- **Accessibility:** semantic HTML, full keyboard support, RTL layout for Arabic, a text equivalent for the map, and each venue's real accessibility services (sensory rooms/bags, accessible entrances and parking).
- **Operations spillover to volunteers/venue staff:** every `AnswerCard` includes a "Show a volunteer" toggle that instantly re-renders the same grounded answer in English, so a fan stuck on something can show it to staff at the point of contact instead of needing a shared language. A session counter ("N questions answered this session") reports only what was actually measured locally — no inferred claims about trips saved.

## Scope rationale

This build supports 6 venues: the original 3 (one per host country — MetLife Stadium, USA; Estadio Azteca, Mexico; BMO Field, Canada) plus the 3 venues that still have an upcoming fixture as of this writing (AT&T Stadium, Mercedes-Benz Stadium, Hard Rock Stadium — all hosting knockout-stage matches). Venues whose fixtures have all concluded stay supported with their existing data rather than being removed. Each venue's transit, parking, prohibited-items, and accessibility data is individually researched and cited (see "Data sources" below). `data/venues.ts` is typed so the remaining venues are pure appends, never a refactor, if coverage expands further.

## Match selection & timing

Onboarding is fixture-first: a fan picks their match, not their stadium — the venue is derived from it. Fixture and stadium data comes from `openfootball/worldcup.json` (public domain, no API key — see `app/api/fixtures/route.ts`), which lists real 2026 World Cup matches by date, time (with UTC offset), teams, and host city. `lib/fixtureData.ts` resolves each match's host-city string to one of our supported venues by cross-referencing the stadiums dataset's own city field against our real stadium names — never a hand-typed guess — and throws loudly if a stadium is renamed or missing rather than silently returning no fixtures for that venue.

A fixture's status (`upcoming` vs `past`) is derived from its real kickoff instant compared to now, computed in one place (`getFixtureStatus`). Past fixtures are the normal case at this point in the tournament, not an edge case — Setup's picker shows them grouped and clearly labeled rather than hidden. For a past fixture, the entire time-sensitive band (countdown, leave-by, gates time, weather, typical-arrival) is suppressed; everything date-independent (venue guide, transit, accessibility, grounded Q&A) still works normally.

Knockout-stage fixtures reference undetermined teams as placeholder codes (e.g. `"W101"` — winner of match 101) until the prior round resolves. These are never shown to a fan as a raw code; they render as a translated "TBD" label.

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

Every venue's `sources` array in `data/venues.ts` links to the page(s) the transit, parking, bag-policy, and accessibility facts came from. All six venues are marked `modeled: true` because the following specific fields are reasonable approximations rather than literally published figures:

- **`timingGuidance.arriveMinutesBefore`** for all venues except Mercedes-Benz Stadium — a synthesized recommended arrival buffer, not a single published "arrive by" instruction. Mercedes-Benz Stadium's is a genuinely sourced fact: its official FIFA World Cup 26 semi-final event page states gates open at 12:00 PM for a 3:00 PM kickoff.
- **Gate coordinates** (`gates[].lat/lng`) for all venues — approximated near the stadium's known location, since exact per-gate GPS pins weren't published anywhere findable, official or otherwise.
- **`transit[].rideDurationMin`** for MetLife's rail option and AT&T Stadium's Trinity Railway Express leg — both are real published durations ("roughly 10 minutes" and "approximately 1.5 hours" respectively), pulled into a structured field so the visual answer UI can cite them without re-parsing prose.
- **`typicalArrival`** for all six venues — no venue publishes a crowd-arrival curve; these are reasonable synthesized estimates.

The prohibited-items lists reflect each venue's published **bag policy**; they are not guaranteed to be an exhaustive banned-item list. Reconfirm against each venue's live policy page before relying on it for an actual visit. For the three new venues specifically, a few researched facts came from third-party aggregators rather than the stadium's own site (flagged inline in that field's `note`, e.g. AT&T Stadium's sensory-room count, where the stadium's own pages disagree with each other) — these are disclosed as lower-confidence rather than presented as equally authoritative.

## Content Security Policy

CSP is enforced in `middleware.ts` (per-request nonce + `strict-dynamic`) on every response — that is the single source of truth. `next.config.js`'s `headers()` block does not set a CSP header; it doesn't need to, and adding one there would just be a second, redundant place to keep in sync. If CSP errors show up again, fix `middleware.ts`, not `next.config.js`.

## RTL on first paint

`app/layout.tsx` is a Server Component and can't read `localStorage`, but `lib/storage.ts`'s `savePrefs()` mirrors just the language code into a `kickoff-lang` cookie (`SameSite=Lax`, no venue/fixture data) alongside the localStorage write. The layout reads that cookie via `cookies()` — already available since the layout is dynamic for the CSP nonce — validates it against the known language list, and renders the correct `lang`/`dir` on the very first byte; anything missing, unrecognized, or malformed falls back to `en`/`ltr`. The raw cookie value is never interpolated into the DOM, only the looked-up `Language` record. `components/RtlSync.tsx` still corrects `document.documentElement.lang`/`dir` client-side for the in-session Setup → Home transition, which doesn't do a full document reload.

## Trademark note

KickOff is a generic name. The app never displays "FIFA," "World Cup," official logos, team crests, or trophy imagery. Stadium names and real team/country names (e.g. "Mexico vs South Africa") are used only as real-world facts necessary for navigation and identifying a fan's match — the same way a maps or sports-schedule app would show them — not as tournament branding.

## Future improvements

- Add the remaining venues by appending to `data/venues.ts` (already typed for this) once they have fixtures worth supporting again, or on a broader decision to cover all 16 regardless of fixture status.
- Incorporate free transit GTFS-realtime feeds where available, instead of static notes.
- Voice input for the chat box.
