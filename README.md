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
- **`transit[].rideDurationMin`** for MetLife's rail option — this is not a new estimate, it's the same "roughly 10 minutes" figure already stated in that option's `note`, pulled into a structured field so the visual answer UI (see `docs/superpowers/specs/2026-07-10-visual-answer-ui-design.md`) can cite it without re-parsing prose.

The prohibited-items lists reflect each venue's published **bag policy** specifically (MetLife, BMO Field) or a fuller published list (Estadio Azteca); they are not guaranteed to be an exhaustive banned-item list. Reconfirm against each venue's live policy page before relying on it for an actual visit.

## Content Security Policy

CSP is enforced in `middleware.ts` (per-request nonce + `strict-dynamic`) on every response — that is the single source of truth. `next.config.js`'s `headers()` block does not set a CSP header; it doesn't need to, and adding one there would just be a second, redundant place to keep in sync. If CSP errors show up again, fix `middleware.ts`, not `next.config.js`.

## Known UX tradeoff: RTL one-frame flash

`app/layout.tsx` is a Server Component and can't read `localStorage`, so it always server-renders `lang="en" dir="ltr"`. A client-side effect (`components/RtlSync.tsx`) corrects `document.documentElement.lang`/`dir` immediately after mount for returning fans with a saved Arabic preference. This means Arabic-preference fans see one LTR frame before the correction on each load — accepted as a reasonable tradeoff rather than adding a cookie + middleware lang-detection layer for a one-frame flash affecting one of eight languages.

## Trademark note

KickOff is a generic name. The app never displays "FIFA," "World Cup," official logos, team crests, or trophy imagery. Stadium names (MetLife Stadium, Estadio Azteca, BMO Field) are used only as real-world place names necessary for navigation — the same way a maps app would show them — not as tournament branding.

## Future improvements

- Add venues 4–16 by appending to `data/venues.ts` (already typed for this).
- Incorporate free transit GTFS-realtime feeds where available, instead of static notes.
- Voice input for the chat box.
