# Visual, icon-heavy answer UI for common questions

## Problem

Today every answer — common question or free-typed follow-up — renders as a single paragraph in `AnswerCard`. The product mockup for "How do I get there?" shows a materially different treatment for the 4 known common questions: a short translated intro, then an ordered list of icon-labeled rows (walk / ride / walk, or checklist-style rows for other questions), a leave-by chip, a source-trust line, and a volunteer hand-off bar that names the actual local staff language. This spec covers building that visual treatment for all 4 common questions, without weakening the project's hard "never fabricate a fact" rule.

This is the first of four independent feature requests from the same conversation (the other three — AI-generated follow-up chips, location-based onboarding via a maps API, and fetching match kickoff time from a real API — are separate, later specs).

Two smaller items are folded in because the mockup surfaces them directly:
- The volunteer hand-off bar should name the *venue's actual local staff language* (e.g. "Show a volunteer · Español" at Estadio Azteca), not always English.
- The "show a volunteer" toggle and a from-scratch language pill on Home were reported as bugs; investigation showed neither is a regression — the toggle is correctly hidden when fan language already equals staff language (verified live in the previous session), and no "language pill" exists anywhere in the code or original spec. Out of scope here.

## Data model

No new "modeled" fields are added to `data/venues.ts` for granular step data (no invented walk distances, stop counts, or per-leg meters). The only data change is extracting a duration that's already stated in the existing MetLife rail option's free-text `note` ("roughly 10 minutes") into a real structured field, so it's available to the AI as a citable fact rather than something it has to parse out of prose:

```ts
// types/index.ts — TransitOption gains one optional field
export interface TransitOption {
  mode: 'rail' | 'shuttle' | 'bus' | 'rideshare' | 'walk'
  label: string
  fromPoint: string
  toPoint: string
  lat?: number
  lng?: number
  note: string
  rideDurationMin?: number // NEW — only set when the source note states an explicit duration
}
```

`data/venues.ts`: set `rideDurationMin: 10` on MetLife's `NJ Transit Meadowlands Rail Line` option (already sourced in its `note`). No other venue gets a new field — Azteca's and BMO Field's transit notes don't state a single explicit ride duration today, so their `rideDurationMin` stays undefined and the corresponding step simply omits a meta line.

Walk-to-station and walk-to-gate legs are rendered as icon+label only (no time/distance) until the location feature (a later spec) supplies a real personalized number from an actual maps/directions API call.

## Backend: `app/api/assist/route.ts`

**Request shape gains one optional field:**

```ts
interface AssistRequestBody {
  question: string
  languageCode: string
  venueId: string
  questionKey?: 'transit' | 'bring' | 'leaveTime' | 'return' // NEW
}
```

`questionKey` is set client-side by matching the tapped question's text against a new shared list (see Frontend section) — the server never does fuzzy/translated-text matching itself.

**Two response shapes, discriminated by `format`:**

```ts
interface ProseAssistResult {
  format: 'prose'
  answerInFanLanguage: string
  answerInStaffLanguage: string
  grounded: boolean
}

interface VisualAssistResult {
  format: 'visual'
  titleInFanLanguage: string
  titleInStaffLanguage: string
  introInFanLanguage: string
  introInStaffLanguage: string
  steps: Array<{
    iconType: 'walk' | 'train' | 'bus' | 'gate' | 'backpack' | 'checkCircle' | 'cancelCircle' | 'schedule' | 'uTurn'
    labelInFanLanguage: string
    labelInStaffLanguage: string
    metaInFanLanguage?: string
    metaInStaffLanguage?: string
    status?: 'ok' | 'warn'
  }>
  grounded: boolean
}

type AssistResult = ProseAssistResult | VisualAssistResult
```

- When `questionKey` is present and recognized, the route builds the visual schema (Gemini JSON mode, `responseSchema` matching the shape above) and a per-`questionKey` system instruction telling the model which venue fields are relevant (transit list for `transit`/`return`, `prohibitedItems`/`permittedNotes` for `bring`, `timingGuidance`/gates for `leaveTime`) and which `iconType`/`status` values to use.
- **Grounding rule, stated explicitly in the system instruction:** "Only include a number (minutes, stops, count) in a step's `meta` field if that exact number appears in the provided context. If it does not appear, omit the `meta` field entirely for that step — never estimate." This is the mechanism that keeps unsourced legs honest.
- **`leaveTime` specifically must not restate a leave-by time.** The exact leave-by time is already computed precisely by `computeLeaveBy()` and rendered as the existing amber chip — that stays the single source of truth. The system instruction for `leaveTime` explicitly tells the model not to state a specific leave-by time itself; its steps describe context only (e.g. gates-open time from `timingGuidance`, the typical-crowd window from `typicalArrival`), so there's never a second, possibly-inconsistent number on screen.
- **`return`** uses `timingGuidance.postMatchNote` plus the same `transit` list (framed for the return direction) — `iconType` is `uTurn` for the general return note and `train`/`bus` for the specific transit rows.
- When `questionKey` is absent (free-typed questions, or anything not matching the 4 known keys), the route behaves exactly as it does today — prose schema, unchanged.
- `iconType` returned by the model is validated server-side against the allowed enum; an unrecognized value falls back to `info` rather than erroring the whole response.
- `STAFF_LANGUAGE_CODE` (currently a single hardcoded `'en'`) becomes `getStaffLanguageForVenue(venueId)`: `'es'` for `azteca`, `'en'` for `metlife` and `bmo-field`. Used for both the prose and visual paths.

## Frontend

**`lib/knownQuestions.ts`** (new, shared) — replaces the duplicated inline lists in `PromptChips.tsx` and `AnswerScreen.tsx`:

```ts
export const KNOWN_QUESTION_KEYS = ['transit', 'bring', 'leaveTime', 'return'] as const
export type KnownQuestionKey = (typeof KNOWN_QUESTION_KEYS)[number]

export function getKnownQuestions(strings: UiStrings): Array<{ key: KnownQuestionKey; text: string; icon: IconName }>
export function matchKnownQuestionKey(question: string, strings: UiStrings): KnownQuestionKey | undefined
```

`Home.handleAsk` calls `matchKnownQuestionKey` and passes the result through `askAssistant(question, venueId, languageCode, questionKey)` → included in the POST body. `PromptChips` and `AnswerScreen`'s follow-up chips both switch to sourcing their chip list from `getKnownQuestions`.

**`AnswerCard.tsx`** keeps owning loading/error states, the leave-by chip, the source-trust line, and the volunteer toggle exactly as today (all driven by real app-computed data, never AI output — the leave-by time in particular stays computed by `computeLeaveBy()`, not stated by the model, so it can never be wrong). Only the body branches:

- `result.format === 'prose'` → today's single paragraph (unchanged).
- `result.format === 'visual'` → translated title + intro, then an ordered list of rows: `Icon` (from `iconType`) + translated `label` + translated `meta` (omitted when absent) + `status`-based color (`ok` → pine, `warn` → amber, default → ink-muted).

Volunteer bar label changes from a bare "Show a volunteer" to a template interpolating the real staff-language name (`getLanguage(staffLanguageCode)?.label`, e.g. "Español"), matching the mockup. A new footer hint string appears under the follow-up input, matching the mockup's small caps line.

One new icon: `cancelCircle` (circle with an X), added to `components/Icon.tsx` for prohibited-item rows.

## i18n

New keys, all 8 languages, all through `getUiStrings()`:
- `answerVolunteerBarTemplate` (e.g. `'Show a volunteer · {language}'`) — replaces the plain `showVolunteer` composition in the visual/prose volunteer bar.
- `answerFooterHint` (e.g. `'ANSWER · TAP THE DARK BAR TO FLIP →'`).

No new strings are needed for step content itself — that text comes from the AI's translated `label`/`meta`/`title`/`intro` fields, same grounding contract as today's prose answers.

## Testing

- `lib/knownQuestions.ts`: unit tests for `matchKnownQuestionKey` across a couple of languages (hit and miss cases).
- `AnswerCard.test.tsx`: new cases for `format: 'visual'` — a step with `meta` present, a step with `meta` omitted, a step with `status: 'warn'`, and the volunteer bar showing the correct staff-language name.
- `app/api/assist/route.ts` (new or extended route test): asserts the visual schema is requested when `questionKey` is present, the per-venue staff language is used, and an unrecognized `iconType` falls back to `info` rather than failing the response.
- Existing prose-path tests (`AnswerCard`, `Home`, `assist`) continue to pass unchanged since the prose path is untouched.
- Live verification (per this project's established pattern): drive the transit question in a production build for MetLife (English + one non-English language) and Estadio Azteca (confirming the staff-language bar reads "Español"), confirm RTL mirroring in Arabic, and confirm a step with no `meta` renders cleanly (icon + label, no dangling separator).

## Out of scope (separate later specs)

- AI-generated follow-up chips (currently deferred; follow-ups keep using the static "other 3 known questions" list for now).
- Location-based onboarding / maps API / personalized walk-time legs.
- Fetching match kickoff time from a real fixture API instead of the fan-entered `datetime-local` input.
- The reported "language pill" — no design exists for it yet; needs its own brainstorm if still wanted.
