# Visual Answer UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the answer card for the 4 known common questions (transit, bring, leave time, return) to render a translated title + intro + icon-labeled step rows instead of a single paragraph, matching the provided mockup, while keeping every fact traceable to real venue data.

**Architecture:** `app/api/assist/route.ts` gains a second Gemini JSON-schema response shape ("visual") selected by an optional `questionKey` the client sends when the tapped question is one of the 4 known ones. The model's job stays translation/organization of facts we hand it — a system-instruction rule forbids stating any number not present in the provided context. `AnswerCard` branches its body on a new `format: 'prose' | 'visual'` discriminator; a new `VisualAnswerBody` component renders the step list. Everything else (loading, error, leave-by chip, source note, volunteer toggle) is shared unchanged.

**Tech Stack:** Next.js 15 App Router, TypeScript strict, `@google/generative-ai` (Gemini JSON mode), Vitest + Testing Library, Tailwind.

## Global Constraints

- Every UI string goes through `getUiStrings()` — no literal text in JSX.
- Never fabricate a fact: a number (minutes, stops, count) may only appear in an AI-generated field if that exact number is present in the real venue context handed to the model; otherwise the field is omitted, never estimated.
- `RouteList` remains the full accessible text equivalent beside the map — untouched by this plan.
- WCAG AA contrast must hold on the light-paper theme for anything newly rendered.
- `npx tsc --noEmit`, `npx vitest run`, and `rm -rf .next && npm run build` (all routes staying `ƒ Dynamic`, no CSP regressions) must all be clean before this plan is considered done.
- This is the first of four independent feature specs from the same initiative (AI-generated follow-ups, location-based onboarding, real-API match timing are separate, later plans) — nothing here should make those harder. In particular: `questionKey` is plumbed as an explicit, typed field (not string-matching on the server) so a later "AI-generated follow-ups" change can reuse the same request shape; the transit step schema treats walk-to-station/walk-to-gate legs as optional-meta by design so a later location/maps feature can fill in real numbers without a schema change.

---

### Task 1: `lib/knownQuestions.ts` — shared known-question list and matcher

**Files:**
- Create: `lib/knownQuestions.ts`
- Test: `tests/knownQuestions.test.ts`

**Interfaces:**
- Produces: `KNOWN_QUESTION_KEYS: readonly ['transit', 'bring', 'leaveTime', 'return']`, `type KnownQuestionKey`, `interface KnownQuestion { key: KnownQuestionKey; text: string; icon: IconName }`, `getKnownQuestions(strings: UiStrings): KnownQuestion[]`, `matchKnownQuestionKey(question: string, strings: UiStrings): KnownQuestionKey | undefined`, `isKnownQuestionKey(value: unknown): value is KnownQuestionKey`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/knownQuestions.test.ts
import { describe, it, expect } from 'vitest'
import { getUiStrings } from '@/i18n/ui-strings'
import { getKnownQuestions, matchKnownQuestionKey, isKnownQuestionKey } from '@/lib/knownQuestions'

describe('knownQuestions', () => {
  it('matches the transit question in English', () => {
    const strings = getUiStrings('en')
    expect(matchKnownQuestionKey('How do I get there?', strings)).toBe('transit')
  })

  it('matches the bring question in Spanish', () => {
    const strings = getUiStrings('es')
    expect(matchKnownQuestionKey('¿Qué puedo llevar?', strings)).toBe('bring')
  })

  it('returns undefined for a free-typed question that matches none of the 4 known ones', () => {
    const strings = getUiStrings('en')
    expect(matchKnownQuestionKey('Is there a cash machine nearby?', strings)).toBeUndefined()
  })

  it('returns all 4 known questions for a language', () => {
    const strings = getUiStrings('fr')
    expect(getKnownQuestions(strings)).toHaveLength(4)
    expect(getKnownQuestions(strings).map((q) => q.key)).toEqual(['transit', 'bring', 'leaveTime', 'return'])
  })

  it('validates known question keys', () => {
    expect(isKnownQuestionKey('transit')).toBe(true)
    expect(isKnownQuestionKey('nonsense')).toBe(false)
    expect(isKnownQuestionKey(undefined)).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/knownQuestions.test.ts`
Expected: FAIL — `Cannot find module '@/lib/knownQuestions'`

- [ ] **Step 3: Write minimal implementation**

```ts
// lib/knownQuestions.ts
import type { UiStrings } from '@/i18n/ui-strings'
import type { IconName } from '@/components/Icon'

export const KNOWN_QUESTION_KEYS = ['transit', 'bring', 'leaveTime', 'return'] as const
export type KnownQuestionKey = (typeof KNOWN_QUESTION_KEYS)[number]

export interface KnownQuestion {
  key: KnownQuestionKey
  text: string
  icon: IconName
}

export function getKnownQuestions(strings: UiStrings): KnownQuestion[] {
  return [
    { key: 'transit', text: strings.promptChipTransit, icon: 'bus' },
    { key: 'bring', text: strings.promptChipBring, icon: 'backpack' },
    { key: 'leaveTime', text: strings.promptChipLeaveTime, icon: 'schedule' },
    { key: 'return', text: strings.promptChipReturn, icon: 'uTurn' },
  ]
}

export function matchKnownQuestionKey(question: string, strings: UiStrings): KnownQuestionKey | undefined {
  return getKnownQuestions(strings).find((q) => q.text === question)?.key
}

export function isKnownQuestionKey(value: unknown): value is KnownQuestionKey {
  return typeof value === 'string' && (KNOWN_QUESTION_KEYS as readonly string[]).includes(value)
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/knownQuestions.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/knownQuestions.ts tests/knownQuestions.test.ts
git commit -m "Add shared known-question list and matcher"
```

---

### Task 2: `lib/visualAnswer.ts` — icon/status clamping helpers

**Files:**
- Create: `lib/visualAnswer.ts`
- Test: `tests/visualAnswer.test.ts`

**Interfaces:**
- Produces: `VALID_ICON_TYPES` (readonly array), `type VisualAnswerIconType`, `clampIconType(value: unknown): VisualAnswerIconType`, `clampStatus(value: unknown): 'ok' | 'warn' | undefined`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/visualAnswer.test.ts
import { describe, it, expect } from 'vitest'
import { clampIconType, clampStatus } from '@/lib/visualAnswer'

describe('visualAnswer', () => {
  it('passes through a valid icon type', () => {
    expect(clampIconType('train')).toBe('train')
    expect(clampIconType('cancelCircle')).toBe('cancelCircle')
  })

  it('falls back to info for an unrecognized icon type', () => {
    expect(clampIconType('rocket')).toBe('info')
    expect(clampIconType(undefined)).toBe('info')
    expect(clampIconType(42)).toBe('info')
  })

  it('passes through a valid status', () => {
    expect(clampStatus('ok')).toBe('ok')
    expect(clampStatus('warn')).toBe('warn')
  })

  it('returns undefined for an invalid or missing status', () => {
    expect(clampStatus('danger')).toBeUndefined()
    expect(clampStatus(undefined)).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/visualAnswer.test.ts`
Expected: FAIL — `Cannot find module '@/lib/visualAnswer'`

- [ ] **Step 3: Write minimal implementation**

```ts
// lib/visualAnswer.ts
export const VALID_ICON_TYPES = [
  'walk',
  'train',
  'bus',
  'gate',
  'backpack',
  'checkCircle',
  'cancelCircle',
  'schedule',
  'uTurn',
  'info',
] as const

export type VisualAnswerIconType = (typeof VALID_ICON_TYPES)[number]

export function clampIconType(value: unknown): VisualAnswerIconType {
  return typeof value === 'string' && (VALID_ICON_TYPES as readonly string[]).includes(value)
    ? (value as VisualAnswerIconType)
    : 'info'
}

export function clampStatus(value: unknown): 'ok' | 'warn' | undefined {
  return value === 'ok' || value === 'warn' ? value : undefined
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/visualAnswer.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/visualAnswer.ts tests/visualAnswer.test.ts
git commit -m "Add icon/status clamping helpers for the visual answer schema"
```

---

### Task 3: `lib/venueLookup.ts` — per-venue staff language

**Files:**
- Modify: `lib/venueLookup.ts`
- Modify: `tests/venueLookup.test.ts`

**Interfaces:**
- Produces: `getStaffLanguageForVenue(venueId: string): string`.

- [ ] **Step 1: Write the failing test**

Append to `tests/venueLookup.test.ts` (add the import and the new `it` block):

```ts
import { describe, it, expect } from 'vitest'
import { getVenue, getTransit, getPolicies, getGates, getAmenities, getStaffLanguageForVenue } from '@/lib/venueLookup'

describe('venueLookup', () => {
  // ...existing tests unchanged...

  it('derives the staff language from the venue country', () => {
    expect(getStaffLanguageForVenue('metlife')).toBe('en')
    expect(getStaffLanguageForVenue('azteca')).toBe('es')
    expect(getStaffLanguageForVenue('bmo-field')).toBe('en')
  })

  it('falls back to English for an unknown venue', () => {
    expect(getStaffLanguageForVenue('nonexistent')).toBe('en')
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/venueLookup.test.ts`
Expected: FAIL — `getStaffLanguageForVenue is not a function`

- [ ] **Step 3: Write minimal implementation**

Add to `lib/venueLookup.ts` (after the existing imports, and append the function at the end of the file):

```ts
import { venues } from '@/data/venues'
import type { Venue, TransitOption, Gate, Amenity } from '@/types'

// ...existing getVenue/getTransit/getPolicies/getGates/getAmenities/getTypicalArrival unchanged...

const STAFF_LANGUAGE_BY_COUNTRY: Record<Venue['country'], string> = {
  USA: 'en',
  Canada: 'en',
  Mexico: 'es',
}

export function getStaffLanguageForVenue(venueId: string): string {
  const venue = getVenue(venueId)
  return venue ? STAFF_LANGUAGE_BY_COUNTRY[venue.country] : 'en'
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/venueLookup.test.ts`
Expected: PASS (8 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/venueLookup.ts tests/venueLookup.test.ts
git commit -m "Derive staff language from venue country instead of hardcoding English"
```

---

### Task 4: Extract MetLife's real rail duration into a structured field

**Files:**
- Modify: `types/index.ts`
- Modify: `data/venues.ts`
- Modify: `tests/venues.test.ts`
- Modify: `README.md`

**Interfaces:**
- Produces: `TransitOption.rideDurationMin?: number`.

- [ ] **Step 1: Write the failing test**

Append to `tests/venues.test.ts`:

```ts
it('MetLife\'s rail option has a structured ride duration matching its sourced note', () => {
  const metlife = venues.find((v) => v.id === 'metlife')!
  const rail = metlife.transit.find((t) => t.mode === 'rail')!
  expect(rail.rideDurationMin).toBe(10)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/venues.test.ts`
Expected: FAIL — `expect(received).toBe(expected)` — `received` is `undefined`

- [ ] **Step 3: Write minimal implementation**

In `types/index.ts`, add the field to `TransitOption`:

```ts
export interface TransitOption {
  mode: 'rail' | 'shuttle' | 'bus' | 'rideshare' | 'walk'
  label: string
  fromPoint: string
  toPoint: string
  lat?: number
  lng?: number
  note: string
  rideDurationMin?: number
}
```

In `data/venues.ts`, set it on MetLife's rail option (the note already states "roughly 10 minutes" — this just structures a fact we already have, no new data is invented):

```ts
      {
        mode: 'rail',
        label: 'NJ Transit Meadowlands Rail Line',
        fromPoint: 'Secaucus Junction',
        toPoint: 'Sports Complex Station',
        rideDurationMin: 10,
        note:
          'Rail service begins about 5 hours before kickoff and continues for about 3 hours after the match ends. The ride from Secaucus Junction takes roughly 10 minutes.',
      },
```

In `README.md`, add a line to the "Data sources & disclosed assumptions" section, right after the existing `arriveMinutesBefore` bullet:

```markdown
- **`transit[].rideDurationMin`** for MetLife's rail option — this is not a new estimate, it's the same "roughly 10 minutes" figure already stated in that option's `note`, pulled into a structured field so the visual answer UI (see `docs/superpowers/specs/2026-07-10-visual-answer-ui-design.md`) can cite it without re-parsing prose.
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/venues.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add types/index.ts data/venues.ts tests/venues.test.ts README.md
git commit -m "Structure MetLife's already-sourced rail ride duration into a real field"
```

---

### Task 5: Add the `cancelCircle` icon

**Files:**
- Modify: `components/Icon.tsx`

**Interfaces:**
- Produces: `IconName` gains `'cancelCircle'`.

- [ ] **Step 1: Add the icon name and path**

In `components/Icon.tsx`, add `'cancelCircle'` to the `IconName` union (after `'checkCircle'`):

```ts
export type IconName =
  | 'language'
  | 'stadium'
  | 'checkCircle'
  | 'cancelCircle'
  | 'chevronRight'
  | 'schedule'
  | 'verified'
  | 'translate'
  | 'swapHorizontal'
  | 'train'
  | 'bus'
  | 'backpack'
  | 'accessible'
  | 'parking'
  | 'gate'
  | 'info'
  | 'uTurn'
  | 'sparkle'
  | 'mic'
  | 'weatherClear'
  | 'weatherCloudy'
  | 'weatherRain'
  | 'weatherSnow'
  | 'weatherStorm'
  | 'weatherFog'
  | 'home'
  | 'map'
  | 'arrowBack'
```

Add the path definition (after `checkCircle`'s entry in the `paths` object):

```ts
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="m8.25 12.25 2.5 2.5 5-5.25" />
    </>
  ),
  cancelCircle: (
    <>
      <circle cx="12" cy="12" r="8.25" />
      <path d="m9.25 9.25 5.5 5.5M14.75 9.25l-5.5 5.5" />
    </>
  ),
```

- [ ] **Step 2: Verify it renders without a type error**

Run: `npx tsc --noEmit`
Expected: no new errors (this is a pure additive change; nothing consumes `cancelCircle` yet, so there's nothing to test in isolation — Task 9's `VisualAnswerBody` test will exercise it).

- [ ] **Step 3: Commit**

```bash
git add components/Icon.tsx
git commit -m "Add cancelCircle icon for prohibited-item rows"
```

---

### Task 6: i18n — volunteer bar language name + footer hint

**Files:**
- Modify: `i18n/ui-strings.ts`

**Interfaces:**
- Produces: `UiStrings.answerVolunteerBarLabel` (replaces `showVolunteer`, now a `{language}` template), `UiStrings.answerFooterHint`.
- Removes: `UiStrings.showVolunteer` (its only consumer, `AnswerCard.tsx`, is updated in Task 10 to use the new template instead — leaving it in place after that point would be a dead, untranslated-looking key).

- [ ] **Step 1: Update the interface**

In the `UiStrings` interface, replace:

```ts
  showVolunteer: string
  hideVolunteer: string
```

with:

```ts
  answerVolunteerBarLabel: string
  hideVolunteer: string
```

and add, after `venueMapAriaLabel: string` (the last field):

```ts
  venueMapAriaLabel: string
  answerFooterHint: string
```

- [ ] **Step 2: Update all 8 language blocks**

For each of the 8 language blocks, replace the `showVolunteer: '...',` line with `answerVolunteerBarLabel: '... · {language}',` (keeping the same verb phrasing that was already there), and add `answerFooterHint: '...'` as the last field in the block, right before its closing `}`.

`en` block — replace:
```ts
  showVolunteer: 'Show a volunteer',
```
with:
```ts
  answerVolunteerBarLabel: 'Show a volunteer · {language}',
```
and add before the closing `}` of the `en` block (after `venueMapAriaLabel: '...'`):
```ts
  answerFooterHint: 'ANSWER · TAP THE DARK BAR TO FLIP →',
```

`es` block — replace:
```ts
  showVolunteer: 'Mostrar a un voluntario',
```
with:
```ts
  answerVolunteerBarLabel: 'Mostrar a un voluntario · {language}',
```
and add:
```ts
  answerFooterHint: 'RESPUESTA · TOCA LA BARRA OSCURA PARA CAMBIAR →',
```

`pt` block — replace:
```ts
  showVolunteer: 'Mostrar a um voluntário',
```
with:
```ts
  answerVolunteerBarLabel: 'Mostrar a um voluntário · {language}',
```
and add:
```ts
  answerFooterHint: 'RESPOSTA · TOQUE NA BARRA ESCURA PARA ALTERNAR →',
```

`fr` block — replace:
```ts
  showVolunteer: 'Montrer à un bénévole',
```
with:
```ts
  answerVolunteerBarLabel: 'Montrer à un bénévole · {language}',
```
and add:
```ts
  answerFooterHint: 'RÉPONSE · TOUCHEZ LA BARRE SOMBRE POUR BASCULER →',
```

`ar` block — replace:
```ts
  showVolunteer: 'أظهر لمتطوع',
```
with:
```ts
  answerVolunteerBarLabel: 'أظهر لمتطوع · {language}',
```
and add:
```ts
  answerFooterHint: 'الإجابة · اضغط على الشريط الداكن للتبديل ←',
```

`de` block — replace:
```ts
  showVolunteer: 'Einem Freiwilligen zeigen',
```
with:
```ts
  answerVolunteerBarLabel: 'Einem Freiwilligen zeigen · {language}',
```
and add:
```ts
  answerFooterHint: 'ANTWORT · TIPPEN SIE AUF DIE DUNKLE LEISTE ZUM WECHSELN →',
```

`ja` block — replace:
```ts
  showVolunteer: 'ボランティアに見せる',
```
with:
```ts
  answerVolunteerBarLabel: 'ボランティアに見せる · {language}',
```
and add:
```ts
  answerFooterHint: '回答 · 暗いバーをタップして切り替え →',
```

`ko` block — replace:
```ts
  showVolunteer: '자원봉사자에게 보여주기',
```
with:
```ts
  answerVolunteerBarLabel: '자원봉사자에게 보여주기 · {language}',
```
and add:
```ts
  answerFooterHint: '답변 · 어두운 바를 탭하여 전환 →',
```

- [ ] **Step 3: Run the existing key-parity test**

Run: `npx vitest run tests/ui-strings.test.ts`
Expected: PASS — this test already asserts every language has the same key set, so it will fail loudly if any block was missed or a key name typo'd.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: errors in `components/AnswerCard.tsx` (still references `strings.showVolunteer`, which no longer exists) — this is expected and fixed in Task 10. Confirm there are no *other* unexpected errors.

- [ ] **Step 5: Commit**

```bash
git add i18n/ui-strings.ts
git commit -m "Add staff-language-aware volunteer bar label and answer footer hint strings"
```

---

### Task 7: `lib/assist.ts` — discriminated union result types

**Files:**
- Modify: `lib/assist.ts`
- Modify: `tests/assist.test.ts`

**Interfaces:**
- Consumes: `KnownQuestionKey` from `lib/knownQuestions.ts` (Task 1), `VisualAnswerIconType` from `lib/visualAnswer.ts` (Task 2).
- Produces: `interface ProseAssistResult { format: 'prose'; answerInFanLanguage: string; answerInStaffLanguage: string; grounded: boolean }`, `interface VisualAnswerStep { iconType: VisualAnswerIconType; labelInFanLanguage: string; labelInStaffLanguage: string; metaInFanLanguage?: string; metaInStaffLanguage?: string; status?: 'ok' | 'warn' }`, `interface VisualAssistResult { format: 'visual'; titleInFanLanguage: string; titleInStaffLanguage: string; introInFanLanguage: string; introInStaffLanguage: string; steps: VisualAnswerStep[]; grounded: boolean }`, `type AssistResult = ProseAssistResult | VisualAssistResult`, `askAssistant(question: string, venueId: string, languageCode: string, questionKey?: KnownQuestionKey): Promise<AssistResult>`.

- [ ] **Step 1: Write the failing test**

Replace `tests/assist.test.ts` in full:

```ts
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

  it('validates a well-formed prose result', () => {
    expect(
      isValidAssistResult({
        format: 'prose',
        answerInFanLanguage: 'x',
        answerInStaffLanguage: 'y',
        grounded: true,
      })
    ).toBe(true)
  })

  it('validates a well-formed visual result', () => {
    expect(
      isValidAssistResult({
        format: 'visual',
        titleInFanLanguage: 'Getting to MetLife Stadium',
        titleInStaffLanguage: 'Getting to MetLife Stadium',
        introInFanLanguage: 'Take the rail line.',
        introInStaffLanguage: 'Take the rail line.',
        steps: [
          { iconType: 'train', labelInFanLanguage: 'Ride the rail line', labelInStaffLanguage: 'Ride the rail line' },
        ],
        grounded: true,
      })
    ).toBe(true)
  })

  it('rejects a result with no recognized format', () => {
    expect(isValidAssistResult({ answerInFanLanguage: 'x' })).toBe(false)
    expect(isValidAssistResult(null)).toBe(false)
    expect(isValidAssistResult('not an object')).toBe(false)
  })

  it('rejects a prose-format result missing a required field', () => {
    expect(isValidAssistResult({ format: 'prose', answerInFanLanguage: 'x' })).toBe(false)
  })

  it('rejects a visual-format result missing a required field', () => {
    expect(
      isValidAssistResult({
        format: 'visual',
        titleInFanLanguage: 'x',
        titleInStaffLanguage: 'y',
        introInFanLanguage: 'z',
        grounded: true,
        // missing introInStaffLanguage and steps
      })
    ).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/assist.test.ts`
Expected: FAIL — the "well-formed prose result"/"well-formed visual result" cases fail because `isValidAssistResult` doesn't yet check `format`.

- [ ] **Step 3: Write minimal implementation**

Replace `lib/assist.ts` in full:

```ts
import type { KnownQuestionKey } from './knownQuestions'
import type { VisualAnswerIconType } from './visualAnswer'

export interface ProseAssistResult {
  format: 'prose'
  answerInFanLanguage: string
  answerInStaffLanguage: string
  grounded: boolean
}

export interface VisualAnswerStep {
  iconType: VisualAnswerIconType
  labelInFanLanguage: string
  labelInStaffLanguage: string
  metaInFanLanguage?: string
  metaInStaffLanguage?: string
  status?: 'ok' | 'warn'
}

export interface VisualAssistResult {
  format: 'visual'
  titleInFanLanguage: string
  titleInStaffLanguage: string
  introInFanLanguage: string
  introInStaffLanguage: string
  steps: VisualAnswerStep[]
  grounded: boolean
}

export type AssistResult = ProseAssistResult | VisualAssistResult

export function hashQuestion(question: string, venueId: string, languageCode: string): string {
  const input = `${venueId}::${languageCode}::${question.trim().toLowerCase()}`
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return hash.toString(36)
}

function isValidProseResult(candidate: Record<string, unknown>): boolean {
  return (
    typeof candidate.answerInFanLanguage === 'string' &&
    typeof candidate.answerInStaffLanguage === 'string' &&
    typeof candidate.grounded === 'boolean'
  )
}

function isValidVisualResult(candidate: Record<string, unknown>): boolean {
  return (
    typeof candidate.titleInFanLanguage === 'string' &&
    typeof candidate.titleInStaffLanguage === 'string' &&
    typeof candidate.introInFanLanguage === 'string' &&
    typeof candidate.introInStaffLanguage === 'string' &&
    Array.isArray(candidate.steps) &&
    typeof candidate.grounded === 'boolean'
  )
}

export function isValidAssistResult(value: unknown): value is AssistResult {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  if (candidate.format === 'prose') return isValidProseResult(candidate)
  if (candidate.format === 'visual') return isValidVisualResult(candidate)
  return false
}

const cache = new Map<string, AssistResult>()

export async function askAssistant(
  question: string,
  venueId: string,
  languageCode: string,
  questionKey?: KnownQuestionKey
): Promise<AssistResult> {
  const cacheKey = hashQuestion(question, venueId, languageCode)
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const response = await fetch('/api/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, languageCode, venueId, questionKey }),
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
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add lib/assist.ts tests/assist.test.ts
git commit -m "Split AssistResult into a prose/visual discriminated union"
```

---

### Task 8: `app/api/assist/route.ts` — visual schema + per-venue staff language

**Files:**
- Modify: `app/api/assist/route.ts`

**Interfaces:**
- Consumes: `ProseAssistResult`, `VisualAssistResult`, `VisualAnswerStep` from `lib/assist.ts` (Task 7); `isKnownQuestionKey`, `KnownQuestionKey` from `lib/knownQuestions.ts` (Task 1); `clampIconType`, `clampStatus` from `lib/visualAnswer.ts` (Task 2); `getStaffLanguageForVenue` from `lib/venueLookup.ts` (Task 3).
- Produces: `POST` now returns `format: 'prose'` responses unchanged in shape (plus the discriminator) when no `questionKey` is sent, and `format: 'visual'` responses when a recognized `questionKey` is sent.

This task has no isolated unit test — this file is not currently unit-tested anywhere in the repo (it calls the live Gemini API), and the existing convention for this route is live verification via Playwright against a running server, which happens in Task 14. The pure validation/clamping logic it depends on is already unit-tested in Tasks 1–2.

- [ ] **Step 1: Replace `app/api/assist/route.ts` in full**

```ts
import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai'
import { venues } from '@/data/venues'
import { languages } from '@/data/languages'
import { getStaffLanguageForVenue } from '@/lib/venueLookup'
import { isKnownQuestionKey, type KnownQuestionKey } from '@/lib/knownQuestions'
import { clampIconType, clampStatus } from '@/lib/visualAnswer'
import type { ProseAssistResult, VisualAssistResult, VisualAnswerStep } from '@/lib/assist'

export const runtime = 'edge'

const MAX_QUESTION_LENGTH = 500

interface AssistRequestBody {
  question: string
  languageCode: string
  venueId: string
  questionKey?: KnownQuestionKey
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
  if (candidate.questionKey !== undefined && !isKnownQuestionKey(candidate.questionKey)) return false
  return true
}

function buildContext(venueId: string) {
  const venue = venues.find((v) => v.id === venueId)
  if (!venue) return null
  const { transit, gates, prohibitedItems, permittedNotes, accessibility, timingGuidance, amenities, parking } = venue
  return { transit, gates, prohibitedItems, permittedNotes, accessibility, timingGuidance, amenities, parking }
}

const proseResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    answerInFanLanguage: { type: SchemaType.STRING },
    answerInStaffLanguage: { type: SchemaType.STRING },
    grounded: { type: SchemaType.BOOLEAN },
  },
  required: ['answerInFanLanguage', 'answerInStaffLanguage', 'grounded'],
}

const visualResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    titleInFanLanguage: { type: SchemaType.STRING },
    titleInStaffLanguage: { type: SchemaType.STRING },
    introInFanLanguage: { type: SchemaType.STRING },
    introInStaffLanguage: { type: SchemaType.STRING },
    steps: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          iconType: { type: SchemaType.STRING },
          labelInFanLanguage: { type: SchemaType.STRING },
          labelInStaffLanguage: { type: SchemaType.STRING },
          metaInFanLanguage: { type: SchemaType.STRING },
          metaInStaffLanguage: { type: SchemaType.STRING },
          status: { type: SchemaType.STRING },
        },
        required: ['iconType', 'labelInFanLanguage', 'labelInStaffLanguage'],
      },
    },
    grounded: { type: SchemaType.BOOLEAN },
  },
  required: [
    'titleInFanLanguage',
    'titleInStaffLanguage',
    'introInFanLanguage',
    'introInStaffLanguage',
    'steps',
    'grounded',
  ],
}

function buildProseSystemInstruction(
  context: NonNullable<ReturnType<typeof buildContext>>,
  languageCode: string,
  staffLanguageCode: string
): string {
  return `You are a factual match-day logistics assistant. Answer ONLY using the venue context JSON provided below. If the answer is not present in the context, say so plainly and suggest the fan check with venue staff or the official venue website — never invent a transit route, time, or policy that is not in the context.

Venue context:
${JSON.stringify(context)}

Respond as JSON matching the required schema. "answerInFanLanguage" must be written in the language with code "${languageCode}". "answerInStaffLanguage" must be the same answer written in the language with code "${staffLanguageCode}". Set "grounded" to false if the context did not contain the answer, true otherwise. Keep both answers concise, warm, and practical.`
}

const VISUAL_QUESTION_GUIDANCE: Record<KnownQuestionKey, string> = {
  transit:
    'This is a "how do I get there" question. Build steps from the venue\'s "transit" array: one step per relevant leg (e.g. a walk step to reach the station/stop using iconType "walk", then a ride step using iconType "train" or "bus" matching the option\'s mode, then a walk step to the gate using iconType "gate"). Only set a step\'s meta field when the context contains an explicit number for that leg (for example a "rideDurationMin" field, or an explicit duration stated in a "note" field) — omit meta entirely otherwise. Never state stop counts, walking minutes, or distances that are not explicitly present in the context.',
  bring:
    'This is a "what can I bring in" question. Build one step per item: prohibited items from "prohibitedItems" get iconType "cancelCircle" and status "warn"; permitted items from "permittedNotes" get iconType "checkCircle" and status "ok". Do not invent a bag-size limit or item that is not listed in the context.',
  leaveTime:
    'This is a "when should I leave" question. Build steps describing timing context only — for example a step for the general arrival guidance using iconType "schedule". Do NOT state a specific leave-by clock time yourself; the app computes and displays that separately. Never invent a number not present in "timingGuidance" or "gates".',
  return:
    'This is a "getting back after the match" question. Build one step from "timingGuidance.postMatchNote" using iconType "uTurn", plus one step per relevant "transit" option (for the return direction) using iconType "train" or "bus" matching its mode. Only include a duration in meta when explicitly present in the context.',
}

function buildVisualSystemInstruction(
  questionKey: KnownQuestionKey,
  context: NonNullable<ReturnType<typeof buildContext>>,
  languageCode: string,
  staffLanguageCode: string
): string {
  return `You are a factual match-day logistics assistant. Answer ONLY using the venue context JSON provided below. ${VISUAL_QUESTION_GUIDANCE[questionKey]}

Venue context:
${JSON.stringify(context)}

Respond as JSON matching the required schema. Every "InFanLanguage" field must be written in the language with code "${languageCode}". Every "InStaffLanguage" field must be the same content written in the language with code "${staffLanguageCode}". Set "grounded" to false if the context does not contain enough information to answer, true otherwise. Keep steps concise and practical. Never add a fact, number, or detail that is not present in the provided context.`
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

  const staffLanguageCode = getStaffLanguageForVenue(body.venueId)

  try {
    const genAI = new GoogleGenerativeAI(apiKey)

    if (body.questionKey) {
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: buildVisualSystemInstruction(body.questionKey, context, body.languageCode, staffLanguageCode),
        generationConfig: { responseMimeType: 'application/json', responseSchema: visualResponseSchema },
      })

      const result = await model.generateContent(`Fan question: ${body.question}`)
      const parsed = JSON.parse(result.response.text()) as Partial<{
        titleInFanLanguage: string
        titleInStaffLanguage: string
        introInFanLanguage: string
        introInStaffLanguage: string
        steps: unknown[]
        grounded: boolean
      }>

      if (
        typeof parsed.titleInFanLanguage !== 'string' ||
        typeof parsed.titleInStaffLanguage !== 'string' ||
        typeof parsed.introInFanLanguage !== 'string' ||
        typeof parsed.introInStaffLanguage !== 'string' ||
        !Array.isArray(parsed.steps) ||
        typeof parsed.grounded !== 'boolean'
      ) {
        return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
      }

      const steps: VisualAnswerStep[] = parsed.steps.flatMap((rawStep) => {
        const step = rawStep as Record<string, unknown>
        if (typeof step.labelInFanLanguage !== 'string' || typeof step.labelInStaffLanguage !== 'string') {
          return []
        }
        const status = clampStatus(step.status)
        const built: VisualAnswerStep = {
          iconType: clampIconType(step.iconType),
          labelInFanLanguage: step.labelInFanLanguage,
          labelInStaffLanguage: step.labelInStaffLanguage,
          ...(typeof step.metaInFanLanguage === 'string' ? { metaInFanLanguage: step.metaInFanLanguage } : {}),
          ...(typeof step.metaInStaffLanguage === 'string' ? { metaInStaffLanguage: step.metaInStaffLanguage } : {}),
          ...(status ? { status } : {}),
        }
        return [built]
      })

      const responseBody: VisualAssistResult = {
        format: 'visual',
        titleInFanLanguage: parsed.titleInFanLanguage,
        titleInStaffLanguage: parsed.titleInStaffLanguage,
        introInFanLanguage: parsed.introInFanLanguage,
        introInStaffLanguage: parsed.introInStaffLanguage,
        steps,
        grounded: parsed.grounded,
      }
      return NextResponse.json(responseBody, { status: 200 })
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: buildProseSystemInstruction(context, body.languageCode, staffLanguageCode),
      generationConfig: { responseMimeType: 'application/json', responseSchema: proseResponseSchema },
    })

    const result = await model.generateContent(`Fan question: ${body.question}`)
    const parsed = JSON.parse(result.response.text()) as Partial<{
      answerInFanLanguage: string
      answerInStaffLanguage: string
      grounded: boolean
    }>

    if (
      typeof parsed.answerInFanLanguage !== 'string' ||
      typeof parsed.answerInStaffLanguage !== 'string' ||
      typeof parsed.grounded !== 'boolean'
    ) {
      return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
    }

    const responseBody: ProseAssistResult = {
      format: 'prose',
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

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors in this file. (Other files touching `AnswerCard`/`AnswerScreen`/`PromptChips`/`Home` will still show errors until Tasks 9–12 land — that's expected at this point.)

- [ ] **Step 3: Commit**

```bash
git add app/api/assist/route.ts
git commit -m "Add visual answer schema and per-venue staff language to the assist route"
```

---

### Task 9: `components/VisualAnswerBody.tsx` — step-row renderer

**Files:**
- Create: `components/VisualAnswerBody.tsx`
- Test: `tests/VisualAnswerBody.test.tsx`

**Interfaces:**
- Consumes: `VisualAssistResult` from `lib/assist.ts` (Task 7), `Icon` + `IconName` from `components/Icon.tsx` (Task 5's `cancelCircle` included).
- Produces: `VisualAnswerBody({ result: VisualAssistResult; showingStaffLanguage: boolean })`.

- [ ] **Step 1: Write the failing test**

```tsx
// tests/VisualAnswerBody.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { VisualAnswerBody } from '@/components/VisualAnswerBody'
import type { VisualAssistResult } from '@/lib/assist'

const result: VisualAssistResult = {
  format: 'visual',
  titleInFanLanguage: 'Getting to MetLife Stadium',
  titleInStaffLanguage: 'Getting to MetLife Stadium (EN)',
  introInFanLanguage: 'Take the rail line, then walk to the gate.',
  introInStaffLanguage: 'Take the rail line, then walk to the gate. (EN)',
  steps: [
    {
      iconType: 'walk',
      labelInFanLanguage: 'Walk to Secaucus Junction',
      labelInStaffLanguage: 'Walk to Secaucus Junction (EN)',
    },
    {
      iconType: 'train',
      labelInFanLanguage: 'NJ Transit Meadowlands Rail Line',
      labelInStaffLanguage: 'NJ Transit Meadowlands Rail Line (EN)',
      metaInFanLanguage: '~10 min',
      metaInStaffLanguage: '~10 min (EN)',
    },
    {
      iconType: 'cancelCircle',
      labelInFanLanguage: 'Backpacks not allowed',
      labelInStaffLanguage: 'Backpacks not allowed (EN)',
      status: 'warn',
    },
  ],
  grounded: true,
}

describe('VisualAnswerBody', () => {
  it('renders the fan-language title, intro, and step labels by default', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={false} />)
    expect(screen.getByText('Getting to MetLife Stadium')).toBeInTheDocument()
    expect(screen.getByText('Take the rail line, then walk to the gate.')).toBeInTheDocument()
    expect(screen.getByText('Walk to Secaucus Junction')).toBeInTheDocument()
    expect(screen.getByText('~10 min')).toBeInTheDocument()
  })

  it('renders the staff-language content when toggled', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={true} />)
    expect(screen.getByText('Getting to MetLife Stadium (EN)')).toBeInTheDocument()
    expect(screen.getByText('~10 min (EN)')).toBeInTheDocument()
  })

  it('omits the meta line for a step with no meta', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={false} />)
    expect(screen.getByText('Walk to Secaucus Junction')).toBeInTheDocument()
    // no meta text was provided for this step, so nothing extra should render under it
    expect(screen.queryByText('undefined')).not.toBeInTheDocument()
  })

  it('renders a warn-status step', () => {
    render(<VisualAnswerBody result={result} showingStaffLanguage={false} />)
    expect(screen.getByText('Backpacks not allowed')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/VisualAnswerBody.test.tsx`
Expected: FAIL — `Cannot find module '@/components/VisualAnswerBody'`

- [ ] **Step 3: Write minimal implementation**

```tsx
// components/VisualAnswerBody.tsx
'use client'

import { Icon } from './Icon'
import type { VisualAssistResult } from '@/lib/assist'

interface VisualAnswerBodyProps {
  result: VisualAssistResult
  showingStaffLanguage: boolean
}

const STATUS_COLOR: Record<'ok' | 'warn' | 'neutral', string> = {
  ok: 'text-pine',
  warn: 'text-amber',
  neutral: 'text-ink-muted',
}

export function VisualAnswerBody({ result, showingStaffLanguage }: VisualAnswerBodyProps) {
  const title = showingStaffLanguage ? result.titleInStaffLanguage : result.titleInFanLanguage
  const intro = showingStaffLanguage ? result.introInStaffLanguage : result.introInFanLanguage

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-base leading-relaxed text-ink">{intro}</p>
      <ol className="mt-4 space-y-3">
        {result.steps.map((step, index) => {
          const label = showingStaffLanguage ? step.labelInStaffLanguage : step.labelInFanLanguage
          const meta = showingStaffLanguage ? step.metaInStaffLanguage : step.metaInFanLanguage
          const colorClass = STATUS_COLOR[step.status ?? 'neutral']
          return (
            <li key={index} className="flex items-start gap-3">
              <Icon name={step.iconType} size={20} className={`mt-0.5 shrink-0 ${colorClass}`} />
              <div className="flex-1">
                <p className="text-sm font-medium text-ink">{label}</p>
                {meta && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">{meta}</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/VisualAnswerBody.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add components/VisualAnswerBody.tsx tests/VisualAnswerBody.test.tsx
git commit -m "Add VisualAnswerBody to render icon-labeled step rows"
```

---

### Task 10: `components/AnswerCard.tsx` — branch on format, staff-language-aware volunteer bar

**Files:**
- Modify: `components/AnswerCard.tsx`
- Modify: `tests/AnswerCard.test.tsx`

**Interfaces:**
- Consumes: `VisualAnswerBody` (Task 9), `answerVolunteerBarLabel` (Task 6), `getLanguage` from `data/languages.ts`.
- No prop signature changes — `AnswerCard`'s existing props are unchanged; only its internal rendering branches.

- [ ] **Step 1: Write the failing test**

Replace `tests/AnswerCard.test.tsx` in full:

```tsx
import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { AnswerCard } from '@/components/AnswerCard'
import type { AssistResult, VisualAssistResult } from '@/lib/assist'

const proseResult: AssistResult = {
  format: 'prose',
  answerInFanLanguage: 'Prends le train.',
  answerInStaffLanguage: 'Take the train.',
  grounded: true,
}

const visualResult: VisualAssistResult = {
  format: 'visual',
  titleInFanLanguage: 'Llegar a Estadio Azteca',
  titleInStaffLanguage: 'Llegar a Estadio Azteca (staff)',
  introInFanLanguage: 'Toma el Tren Ligero.',
  introInStaffLanguage: 'Toma el Tren Ligero. (staff)',
  steps: [
    {
      iconType: 'train',
      labelInFanLanguage: 'Tren Ligero a Estadio Azteca',
      labelInStaffLanguage: 'Tren Ligero a Estadio Azteca (staff)',
    },
  ],
  grounded: true,
}

function ControlledAnswerCard(props: Omit<Parameters<typeof AnswerCard>[0], 'showingStaffLanguage' | 'onToggleStaffLanguage'>) {
  const [showingStaffLanguage, setShowingStaffLanguage] = useState(false)
  return (
    <AnswerCard
      {...props}
      showingStaffLanguage={showingStaffLanguage}
      onToggleStaffLanguage={() => setShowingStaffLanguage((current) => !current)}
    />
  )
}

describe('AnswerCard', () => {
  it('renders the fan-language answer by default', () => {
    render(
      <AnswerCard
        languageCode="fr"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
  })

  it('toggles to the staff-language answer and back', () => {
    render(<ControlledAnswerCard languageCode="fr" result={proseResult} error={false} onRetry={() => {}} />)
    fireEvent.click(screen.getByText('Montrer à un bénévole · English'))
    expect(screen.getByText('Take the train.')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Masquer'))
    expect(screen.getByText('Prends le train.')).toBeInTheDocument()
  })

  it('hides the volunteer toggle when the fan language already is the staff language', () => {
    render(
      <AnswerCard
        languageCode="en"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.queryByText(/Show a volunteer/)).not.toBeInTheDocument()
  })

  it('names the actual staff language in the volunteer bar for a Spanish-staffed venue', () => {
    render(
      <AnswerCard
        languageCode="en"
        staffLanguageCode="es"
        result={proseResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText('Show a volunteer · Español')).toBeInTheDocument()
  })

  it('renders a visual-format result as a title, intro, and step list', () => {
    render(
      <AnswerCard
        languageCode="es"
        result={visualResult}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText('Llegar a Estadio Azteca')).toBeInTheDocument()
    expect(screen.getByText('Toma el Tren Ligero.')).toBeInTheDocument()
    expect(screen.getByText('Tren Ligero a Estadio Azteca')).toBeInTheDocument()
  })

  it('renders the fail-closed error state and fires onRetry', () => {
    const onRetry = vi.fn()
    render(
      <AnswerCard
        languageCode="en"
        result={null}
        error={true}
        onRetry={onRetry}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(screen.getByText("Couldn't get an answer. Please try again.")).toBeInTheDocument()
    fireEvent.click(screen.getByText('Try again'))
    expect(onRetry).toHaveBeenCalled()
  })

  it('renders nothing when there is no result and no error', () => {
    const { container } = render(
      <AnswerCard
        languageCode="en"
        result={null}
        error={false}
        onRetry={() => {}}
        showingStaffLanguage={false}
        onToggleStaffLanguage={() => {}}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/AnswerCard.test.tsx`
Expected: FAIL — the "toggles to staff-language" test looks for `'Montrer à un bénévole · English'` (doesn't exist yet, current button says plain `'Montrer à un bénévole'`); the "names the actual staff language" and "renders a visual-format result" tests fail because `AnswerCard` doesn't branch on `result.format` yet.

- [ ] **Step 3: Write minimal implementation**

Replace `components/AnswerCard.tsx` in full:

```tsx
'use client'

import { getUiStrings, formatUiString } from '@/i18n/ui-strings'
import { getLanguage } from '@/data/languages'
import { Icon } from './Icon'
import { VisualAnswerBody } from './VisualAnswerBody'
import { getVenue } from '@/lib/venueLookup'
import { computeLeaveBy } from '@/lib/timing'
import type { AssistResult } from '@/lib/assist'

interface AnswerCardProps {
  languageCode: string
  staffLanguageCode?: string
  result: AssistResult | null
  error: boolean
  isLoading?: boolean
  onRetry: () => void
  venueId?: string
  kickoffISO?: string
  showingStaffLanguage: boolean
  onToggleStaffLanguage: () => void
}

export function AnswerCard({
  languageCode,
  staffLanguageCode = 'en',
  result,
  error,
  isLoading = false,
  onRetry,
  venueId,
  kickoffISO,
  showingStaffLanguage,
  onToggleStaffLanguage,
}: AnswerCardProps) {
  const strings = getUiStrings(languageCode)

  if (isLoading) {
    return (
      <article
        aria-live="polite"
        className="animate-pulse rounded-2xl border border-line bg-surface p-5 text-sm text-ink-muted"
      >
        {strings.answerLoadingLabel}
      </article>
    )
  }

  if (error) {
    return (
      <article
        aria-live="polite"
        className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4"
      >
        <Icon name="info" size={20} className="mt-0.5 shrink-0 text-amber" />
        <div className="flex-1">
          <p className="text-sm text-ink">{strings.answerError}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-full border border-line px-3 py-1.5 text-sm font-medium text-pine"
          >
            {strings.answerRetry}
          </button>
        </div>
      </article>
    )
  }

  if (!result) return null

  const canShowVolunteer = languageCode !== staffLanguageCode
  const venue = venueId ? getVenue(venueId) : undefined
  const leaveBy = venueId ? computeLeaveBy(kickoffISO, venueId) : undefined
  const staffLanguageName = getLanguage(staffLanguageCode)?.label ?? staffLanguageCode

  return (
    <article
      aria-live="polite"
      className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(23,48,42,0.04),0_14px_30px_-20px_rgba(23,48,42,0.16)]"
    >
      <div
        className={`mb-3 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] ${
          result.grounded ? 'text-pine' : 'text-amber'
        }`}
      >
        <Icon name={result.grounded ? 'verified' : 'info'} size={16} />
        {result.grounded ? strings.answerGroundedLabel : strings.answerNotGroundedLabel}
      </div>

      {result.format === 'visual' ? (
        <VisualAnswerBody result={result} showingStaffLanguage={showingStaffLanguage} />
      ) : (
        <p className="text-base leading-relaxed text-ink">
          {showingStaffLanguage ? result.answerInStaffLanguage : result.answerInFanLanguage}
        </p>
      )}

      {leaveBy && (
        <div className="mt-4 flex items-center gap-2.5 rounded-lg bg-amber-tint px-3.5 py-2.5">
          <Icon name="schedule" size={18} className="shrink-0 text-amber" />
          <span className="text-sm font-medium text-amber-tint-ink">
            {formatUiString(strings.answerLeaveByChip, {
              time: new Date(leaveBy.leaveByISO).toLocaleTimeString(languageCode, {
                hour: 'numeric',
                minute: '2-digit',
              }),
            })}
          </span>
        </div>
      )}

      {result.grounded && venue && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <Icon name="verified" size={14} className="shrink-0 text-pine" />
          {formatUiString(strings.answerSourceNote, { venue: venue.name })}
        </p>
      )}

      {canShowVolunteer && (
        <button
          type="button"
          onClick={onToggleStaffLanguage}
          className="mt-4 flex w-full items-center gap-3 rounded-lg bg-ink px-4 py-3 text-left"
        >
          <Icon name="translate" size={22} className="shrink-0 text-on-dark-amber" />
          <span className="flex-1">
            <span className="block text-sm font-semibold text-on-dark">
              {showingStaffLanguage
                ? strings.hideVolunteer
                : formatUiString(strings.answerVolunteerBarLabel, { language: staffLanguageName })}
            </span>
            <span className="block text-xs text-on-dark-muted">
              {showingStaffLanguage ? strings.answerVolunteerHintHide : strings.answerVolunteerHintShow}
            </span>
          </span>
          <Icon name="swapHorizontal" size={20} className="shrink-0 text-on-dark-muted" />
        </button>
      )}
    </article>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/AnswerCard.test.tsx`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add components/AnswerCard.tsx tests/AnswerCard.test.tsx
git commit -m "Branch AnswerCard body on prose/visual format, name the real staff language"
```

---

### Task 11: `PromptChips` + `AnswerScreen` — shared known-question list, per-venue staff language, footer hint

**Files:**
- Modify: `components/PromptChips.tsx`
- Modify: `components/AnswerScreen.tsx`
- Modify: `tests/PromptChips.test.tsx` (verify only — no behavior change expected)

**Interfaces:**
- Consumes: `getKnownQuestions` from `lib/knownQuestions.ts` (Task 1), `getStaffLanguageForVenue` from `lib/venueLookup.ts` (Task 3), `answerFooterHint` from `i18n/ui-strings.ts` (Task 6).

- [ ] **Step 1: Run the existing PromptChips test first (should still pass, confirming no behavior change is expected)**

Run: `npx vitest run tests/PromptChips.test.tsx`
Expected: PASS (2 tests) — this is the current baseline before the refactor.

- [ ] **Step 2: Replace `components/PromptChips.tsx` in full**

```tsx
'use client'

import { getUiStrings } from '@/i18n/ui-strings'
import { Icon } from './Icon'
import { getKnownQuestions } from '@/lib/knownQuestions'

interface PromptChipsProps {
  languageCode: string
  onSelect: (question: string) => void
}

export function PromptChips({ languageCode, onSelect }: PromptChipsProps) {
  const strings = getUiStrings(languageCode)
  const chips = getKnownQuestions(strings)

  return (
    <nav aria-label={strings.promptChipsAriaLabel}>
      <ul className="space-y-2">
        {chips.map((chip) => (
          <li key={chip.key}>
            <button
              type="button"
              onClick={() => onSelect(chip.text)}
              className="flex w-full items-center gap-3.5 rounded-lg border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-pine/40"
            >
              <Icon name={chip.icon} size={22} className="shrink-0 text-pine" />
              <span className="flex-1 text-base font-medium text-ink">{chip.text}</span>
              <Icon name="chevronRight" size={20} className="shrink-0 text-disabled" />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
```

- [ ] **Step 3: Run the PromptChips test again to confirm no regression**

Run: `npx vitest run tests/PromptChips.test.tsx`
Expected: PASS (2 tests) — same behavior, now sourced from the shared list.

- [ ] **Step 4: Replace `components/AnswerScreen.tsx` in full**

```tsx
'use client'

import { getUiStrings } from '@/i18n/ui-strings'
import { Icon, type IconName } from './Icon'
import { AnswerCard } from './AnswerCard'
import { ChatInput } from './ChatInput'
import { getKnownQuestions } from '@/lib/knownQuestions'
import { getStaffLanguageForVenue } from '@/lib/venueLookup'
import type { AssistResult } from '@/lib/assist'

interface AnswerScreenProps {
  languageCode: string
  venueId: string
  kickoffISO?: string
  question: string
  result: AssistResult | null
  error: boolean
  isLoading?: boolean
  onRetry: () => void
  onAsk: (question: string) => void
  onBack: () => void
  showingStaffLanguage: boolean
  onToggleStaffLanguage: () => void
}

export function AnswerScreen({
  languageCode,
  venueId,
  kickoffISO,
  question,
  result,
  error,
  isLoading = false,
  onRetry,
  onAsk,
  onBack,
  showingStaffLanguage,
  onToggleStaffLanguage,
}: AnswerScreenProps) {
  const strings = getUiStrings(languageCode)
  const staffLanguageCode = getStaffLanguageForVenue(venueId)
  const canShowVolunteer = languageCode !== staffLanguageCode

  const knownQuestions = getKnownQuestions(strings)
  const matched = knownQuestions.find((q) => q.text === question)
  const headerIcon: IconName = matched?.icon ?? 'sparkle'
  const followUps = knownQuestions.filter((q) => q.text !== question)

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={strings.answerBackAriaLabel}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink"
        >
          <Icon name="arrowBack" size={20} />
        </button>
        <Icon name={headerIcon} size={20} className="shrink-0 text-pine" />
        <span className="flex-1 text-lg font-semibold text-ink">{question}</span>
      </div>

      <AnswerCard
        languageCode={languageCode}
        staffLanguageCode={staffLanguageCode}
        result={result}
        error={error}
        isLoading={isLoading}
        onRetry={onRetry}
        venueId={venueId}
        kickoffISO={kickoffISO}
        showingStaffLanguage={showingStaffLanguage}
        onToggleStaffLanguage={onToggleStaffLanguage}
      />

      {result && !error && followUps.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {followUps.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onAsk(chip.text)}
              className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink"
            >
              <Icon name={chip.icon} size={16} className="text-pine" />
              {chip.text}
            </button>
          ))}
        </div>
      )}

      <ChatInput languageCode={languageCode} onSubmit={onAsk} placeholder={strings.followUpPlaceholder} />

      {result && !error && canShowVolunteer && (
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          {strings.answerFooterHint}
        </p>
      )}
    </div>
  )
}
```

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: errors remaining only in `components/Home.tsx` (Task 12 fixes it — `askAssistant` now takes an optional 4th argument that `Home` doesn't yet pass, which is fine/non-breaking, so check specifically that there are no errors about missing `questionKey` usage; if there are zero remaining errors at all, that's fine too).

- [ ] **Step 6: Commit**

```bash
git add components/PromptChips.tsx components/AnswerScreen.tsx
git commit -m "Source common questions from the shared list, add per-venue footer hint"
```

---

### Task 12: `components/Home.tsx` — pass `questionKey` through to the assist call

**Files:**
- Modify: `components/Home.tsx`
- Modify: `tests/Home.test.tsx`

**Interfaces:**
- Consumes: `matchKnownQuestionKey` from `lib/knownQuestions.ts` (Task 1).

- [ ] **Step 1: Update the test fixtures and add a questionKey assertion**

Replace `tests/Home.test.tsx` in full:

```tsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Home } from '@/components/Home'
import type { FanPrefs } from '@/types'

const prefs: FanPrefs = { venueId: 'metlife', languageCode: 'en' }

describe('Home', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        format: 'prose',
        answerInFanLanguage: 'Take the train.',
        answerInStaffLanguage: 'Take the train.',
        grounded: true,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the normal Home view by default', () => {
    render(<Home prefs={prefs} />)
    expect(screen.getByText('How do I get there?')).toBeInTheDocument()
  })

  it('navigates to the answer screen when a prompt chip is tapped, and back returns to Home', async () => {
    render(<Home prefs={prefs} />)

    fireEvent.click(screen.getByText('How do I get there?'))

    expect(screen.queryByRole('heading', { name: 'MetLife Stadium' })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())
    expect(screen.getAllByText('How do I get there?').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('How do I get there?')).toBeInTheDocument()
    expect(screen.queryByText('Take the train.')).not.toBeInTheDocument()
  })

  it('offers the other three common questions as follow-ups on the answer screen', async () => {
    render(<Home prefs={prefs} />)
    fireEvent.click(screen.getByText('How do I get there?'))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    expect(screen.getByText('What can I bring in?')).toBeInTheDocument()
    expect(screen.getByText('When should I leave?')).toBeInTheDocument()
    expect(screen.getByText('Getting back after the match')).toBeInTheDocument()
  })

  it('resets the volunteer toggle to fan-language when a new question is asked', async () => {
    const frPrefs: FanPrefs = { venueId: 'metlife', languageCode: 'fr' }
    render(<Home prefs={frPrefs} />)

    fireEvent.click(screen.getByText("Comment s'y rendre ?"))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Montrer à un bénévole · English'))
    expect(screen.getByText('Masquer')).toBeInTheDocument()

    fireEvent.click(screen.getByText("Qu'est-ce que je peux apporter ?"))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    expect(screen.getByText('Montrer à un bénévole · English')).toBeInTheDocument()
    expect(screen.queryByText('Masquer')).not.toBeInTheDocument()
  })

  it('sends the matching questionKey for a known common question', async () => {
    render(<Home prefs={prefs} />)
    fireEvent.click(screen.getByText('How do I get there?'))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    const [, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    const sentBody = JSON.parse(requestInit.body as string)
    expect(sentBody.questionKey).toBe('transit')
  })

  it('sends no questionKey for a free-typed question that matches none of the 4 known ones', async () => {
    render(<Home prefs={prefs} />)
    const input = screen.getByPlaceholderText('Ask anything about today...')
    fireEvent.change(input, { target: { value: 'Is there a cash machine nearby?' } })
    fireEvent.click(screen.getByText('Send'))
    await waitFor(() => expect(screen.getByText('Take the train.')).toBeInTheDocument())

    const [, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit]
    const sentBody = JSON.parse(requestInit.body as string)
    expect(sentBody.questionKey).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/Home.test.tsx`
Expected: FAIL — the two new `questionKey` tests fail because `Home` doesn't compute/send it yet; the reset test now looks for `'Montrer à un bénévole · English'` (doesn't exist until Task 10 lands, which it already has by this point — if Tasks are executed in order this specific line will actually already pass since Task 10 shipped that label change).

- [ ] **Step 3: Write minimal implementation**

In `components/Home.tsx`, add the import and update `handleAsk`:

```tsx
'use client'

import { useState } from 'react'
import type { FanPrefs } from '@/types'
import { MatchHeader } from './MatchHeader'
import { PromptChips } from './PromptChips'
import { ChatInput } from './ChatInput'
import { AnswerScreen } from './AnswerScreen'
import { SessionCounter } from './SessionCounter'
import { BottomNav } from './BottomNav'
import { askAssistant, type AssistResult } from '@/lib/assist'
import { getSessionCount, incrementSessionCount } from '@/lib/sessionCounter'
import { getUiStrings } from '@/i18n/ui-strings'
import { matchKnownQuestionKey } from '@/lib/knownQuestions'

interface HomeProps {
  prefs: FanPrefs
}

export function Home({ prefs }: HomeProps) {
  const [result, setResult] = useState<AssistResult | null>(null)
  const [error, setError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null)
  const [sessionCount, setSessionCount] = useState(() => getSessionCount())
  const [showingStaffLanguage, setShowingStaffLanguage] = useState(false)

  async function handleAsk(question: string) {
    setActiveQuestion(question)
    setError(false)
    setResult(null)
    setIsLoading(true)
    setShowingStaffLanguage(false)
    try {
      const strings = getUiStrings(prefs.languageCode)
      const questionKey = matchKnownQuestionKey(question, strings)
      const answer = await askAssistant(question, prefs.venueId, prefs.languageCode, questionKey)
      setResult(answer)
      setSessionCount(incrementSessionCount())
    } catch {
      setResult(null)
      setError(true)
    } finally {
      setIsLoading(false)
    }
  }

  function handleRetry() {
    if (activeQuestion) handleAsk(activeQuestion)
  }

  function handleBack() {
    setActiveQuestion(null)
    setResult(null)
    setError(false)
    setShowingStaffLanguage(false)
  }

  return (
    <main className="mx-auto flex max-w-[520px] flex-col gap-4 px-5 py-6 pb-24">
      {activeQuestion ? (
        <AnswerScreen
          languageCode={prefs.languageCode}
          venueId={prefs.venueId}
          kickoffISO={prefs.kickoffISO}
          question={activeQuestion}
          result={result}
          error={error}
          isLoading={isLoading}
          onRetry={handleRetry}
          onAsk={handleAsk}
          onBack={handleBack}
          showingStaffLanguage={showingStaffLanguage}
          onToggleStaffLanguage={() => setShowingStaffLanguage((current) => !current)}
        />
      ) : (
        <>
          <MatchHeader venueId={prefs.venueId} languageCode={prefs.languageCode} kickoffISO={prefs.kickoffISO} />
          <PromptChips languageCode={prefs.languageCode} onSelect={handleAsk} />
          <ChatInput languageCode={prefs.languageCode} onSubmit={handleAsk} />
          <SessionCounter languageCode={prefs.languageCode} count={sessionCount} />
        </>
      )}
      <BottomNav venueId={prefs.venueId} languageCode={prefs.languageCode} />
    </main>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/Home.test.tsx`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add components/Home.tsx tests/Home.test.tsx
git commit -m "Send the matched known-question key from Home to the assist API"
```

---

### Task 13: Full verification pass

**Files:** none (verification only)

- [ ] **Step 1: Full typecheck**

Run: `npx tsc --noEmit`
Expected: clean, zero errors.

- [ ] **Step 2: Full test suite**

Run: `npx vitest run`
Expected: all test files pass, including every one touched in Tasks 1–12.

- [ ] **Step 3: Clean production build**

Run: `rm -rf .next && npm run build`
Expected: build succeeds; route output still shows every route as `ƒ (Dynamic)` (confirms the CSP nonce fix from the prior session still holds — a static `○ /` would mean the dynamic-rendering fix regressed).

- [ ] **Step 4: Live verification (per this project's established pattern)**

Start the production server on an alternate port (checking the log's "Local:" line to confirm the actual bound port, since port 3000 is often occupied on this machine):

```bash
npx next start -p 3010
```

Using Playwright (already installed via `npm install --no-save playwright` in a prior session; run with `NODE_PATH` pointed at the project's `node_modules` if invoked from outside the project root), drive:

1. MetLife Stadium, English: complete Setup, tap "How do I get there?", confirm the answer renders as a title + intro + step rows (not a single paragraph), and that the rail step shows a `~10 min`-equivalent meta line (confirming the real `rideDurationMin` fact reached the screen) while any walk step shows no invented time/distance.
2. MetLife Stadium, English: tap "What can I bring in?" and "Getting back after the match" and confirm both also render as step rows, not a paragraph.
3. Estadio Azteca, English: tap "How do I get there?" and confirm the volunteer bar reads **"Show a volunteer · Español"** (not English) — this is the per-venue staff-language fix.
4. Estadio Azteca, Spanish: confirm the volunteer toggle is now hidden (fan language `es` already equals the venue's staff language `es`).
5. Arabic (any venue): confirm the visual step list mirrors correctly under `dir="rtl"` — icons stay left of their label in reading order, step order isn't reversed.
6. Confirm zero console/CSP errors across all of the above, same as the prior session's verification pattern.

Report each observation plainly (pass/fail per point), the same way the last live-verification pass was reported.

- [ ] **Step 5: Final commit (only if verification uncovered fix-ups)**

If Step 4 surfaces any issue, fix it, re-run the specific failing check, then:

```bash
git add -A
git commit -m "Fix issues found during visual answer UI live verification"
```

If Step 4 is fully clean, no commit is needed for this task.
