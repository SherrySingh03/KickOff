# Change Match / Back to Onboarding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give a fan a way back into Setup to change venue, language, or kickoff time, entered via a small edit button next to the venue name on Home.

**Architecture:** `app/page.tsx` gains an `isEditing` boolean alongside its existing `prefs` state. `Setup` gains an optional `initialPrefs` prop so re-entry pre-fills current selections instead of defaulting. `MatchHeader` gains an `onChangeMatch` callback wired through `Home` from `page.tsx`.

**Tech Stack:** Next.js App Router, TypeScript strict, Vitest + Testing Library.

## Global Constraints

- Every UI string via `getUiStrings()` — no literal JSX text.
- No confirmation dialog needed — this entry point only exists on the idle Home view, nothing is in-flight to lose.
- Session-question counter is untouched by this change (already decided: it keeps counting across a match change).
- `npx tsc --noEmit`, `npx vitest run`, and `rm -rf .next && npm run build` (all routes `ƒ Dynamic`) must be clean before this is done.

---

### Task 1: Add the `edit` icon and `changeMatchLabel` string

**Files:**
- Modify: `components/Icon.tsx`
- Modify: `i18n/ui-strings.ts`

**Interfaces:**
- Produces: `IconName` gains `'edit'`; `UiStrings` gains `changeMatchLabel: string`.

- [ ] **Step 1: Add the icon**

In `components/Icon.tsx`, add `'edit'` to the `IconName` union (after `'arrowBack'`):

```ts
  | 'arrowBack'
  | 'edit'
```

Add the path definition (after `arrowBack`'s entry in the `paths` object):

```ts
  arrowBack: <path d="M11 5.5 4.5 12l6.5 6.5M4.5 12h15" />,
  edit: (
    <>
      <path d="M4 20h4L18.5 9.5a2 2 0 0 0 0-2.83l-1.17-1.17a2 2 0 0 0-2.83 0L4 15v5Z" />
      <path d="M13.5 6.5 17.5 10.5" />
    </>
  ),
```

- [ ] **Step 2: Add the string**

In `i18n/ui-strings.ts`, add to the `UiStrings` interface (after `answerFooterHint: string`, the last field):

```ts
  answerFooterHint: string
  changeMatchLabel: string
}
```

Add to each of the 8 language blocks, right before that block's closing `}` (after `answerFooterHint`):

`en`: `changeMatchLabel: 'Change match or language',`
`es`: `changeMatchLabel: 'Cambiar partido o idioma',`
`pt`: `changeMatchLabel: 'Alterar partida ou idioma',`
`fr`: `changeMatchLabel: 'Changer de match ou de langue',`
`ar`: `changeMatchLabel: 'تغيير المباراة أو اللغة',`
`de`: `changeMatchLabel: 'Spiel oder Sprache ändern',`
`ja`: `changeMatchLabel: '試合や言語を変更',`
`ko`: `changeMatchLabel: '경기 또는 언어 변경',`

- [ ] **Step 3: Verify via the existing key-parity test**

Run: `npx vitest run tests/ui-strings.test.ts`
Expected: PASS — this test already asserts every language has the same key set.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: errors in `components/MatchHeader.tsx` do NOT yet appear (nothing consumes these new additions yet) — should be clean.

- [ ] **Step 5: Commit**

```bash
git add components/Icon.tsx i18n/ui-strings.ts
git commit -m "Add edit icon and changeMatchLabel string for the change-match entry point"
```

---

### Task 2: `MatchHeader` — add the change-match button

**Files:**
- Modify: `components/MatchHeader.tsx`
- Modify: `tests/MatchHeader.test.tsx`

**Interfaces:**
- Produces: `MatchHeader` requires a new `onChangeMatch: () => void` prop.

- [ ] **Step 1: Write the failing test**

Replace `tests/MatchHeader.test.tsx` in full:

```tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MatchHeader } from '@/components/MatchHeader'

describe('MatchHeader', () => {
  it('renders the venue name and city', () => {
    render(<MatchHeader venueId="bmo-field" languageCode="en" onChangeMatch={() => {}} />)
    expect(screen.getByText('BMO Field')).toBeInTheDocument()
    expect(screen.getByText(/Toronto/)).toBeInTheDocument()
  })

  it('renders nothing for an unknown venue', () => {
    const { container } = render(
      <MatchHeader venueId="nonexistent" languageCode="en" onChangeMatch={() => {}} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('shows kickoff and gates times when a kickoff time is provided', () => {
    render(
      <MatchHeader
        venueId="metlife"
        languageCode="en"
        kickoffISO="2026-07-10T18:00:00.000Z"
        onChangeMatch={() => {}}
      />
    )
    expect(screen.getByText('Kickoff')).toBeInTheDocument()
    expect(screen.getByText('Gates')).toBeInTheDocument()
  })

  it('shows the typical-arrival advisory when a kickoff time is provided', () => {
    render(
      <MatchHeader
        venueId="metlife"
        languageCode="en"
        kickoffISO="2026-07-10T18:00:00.000Z"
        onChangeMatch={() => {}}
      />
    )
    expect(screen.getByText(/Typically busiest/)).toBeInTheDocument()
  })

  it('does not show kickoff/gates when no kickoff time is provided', () => {
    render(<MatchHeader venueId="metlife" languageCode="en" onChangeMatch={() => {}} />)
    expect(screen.queryByText('Kickoff')).not.toBeInTheDocument()
  })

  it('fires onChangeMatch when the edit button is tapped', () => {
    const onChangeMatch = vi.fn()
    render(<MatchHeader venueId="metlife" languageCode="en" onChangeMatch={onChangeMatch} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))
    expect(onChangeMatch).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/MatchHeader.test.tsx`
Expected: FAIL — TypeScript error (`onChangeMatch` prop doesn't exist yet) and/or the last test fails to find the button.

- [ ] **Step 3: Write minimal implementation**

In `components/MatchHeader.tsx`, add the prop and the button:

```tsx
interface MatchHeaderProps {
  venueId: string
  languageCode: string
  kickoffISO?: string
  onChangeMatch: () => void
}
```

```tsx
export function MatchHeader({ venueId, languageCode, kickoffISO, onChangeMatch }: MatchHeaderProps) {
```

Replace the venue name/city block:

```tsx
        <h1 id="match-header-heading" className="text-xl font-semibold text-on-dark">
          {venue.name}
        </h1>
        <p className="text-sm text-on-dark-muted">{venue.city}</p>
```

with:

```tsx
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 id="match-header-heading" className="text-xl font-semibold text-on-dark">
              {venue.name}
            </h1>
            <p className="text-sm text-on-dark-muted">{venue.city}</p>
          </div>
          <button
            type="button"
            onClick={onChangeMatch}
            aria-label={strings.changeMatchLabel}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-on-dark-muted"
          >
            <Icon name="edit" size={16} />
          </button>
        </div>
```

Note: `strings` is computed a few lines below the current venue-name block (`const strings = getUiStrings(languageCode)` currently sits after the `if (!venue) return null` guard but before the JSX). No reordering is needed — the JSX already runs after that line.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/MatchHeader.test.tsx`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add components/MatchHeader.tsx tests/MatchHeader.test.tsx
git commit -m "Add change-match edit button to MatchHeader"
```

---

### Task 3: `Setup` — pre-fill from `initialPrefs`

**Files:**
- Modify: `components/Setup.tsx`
- Modify: `tests/Setup.test.tsx`

**Interfaces:**
- Produces: `Setup` gains an optional `initialPrefs?: FanPrefs` prop.

- [ ] **Step 1: Write the failing test**

Add to `tests/Setup.test.tsx` (new `it` block, after the existing RTL test):

```tsx
  it('pre-fills venue, language, and kickoff time from initialPrefs when re-entering Setup', () => {
    render(
      <Setup
        onComplete={() => {}}
        initialPrefs={{ venueId: 'bmo-field', languageCode: 'fr', kickoffISO: '2026-08-01T18:30:00.000Z' }}
      />
    )
    expect(screen.getByRole('radio', { name: /BMO Field/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Français' })).toHaveAttribute('aria-checked', 'true')
  })
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/Setup.test.tsx`
Expected: FAIL — TypeScript error (`initialPrefs` doesn't exist on `SetupProps` yet), or the venue/language defaults (MetLife/English) render instead of BMO Field/Français.

- [ ] **Step 3: Write minimal implementation**

In `components/Setup.tsx`:

```tsx
interface SetupProps {
  onComplete: (prefs: FanPrefs) => void
  initialPrefs?: FanPrefs
}

function defaultKickoffLocal(): string {
  const date = new Date(Date.now() + 3 * 60 * 60 * 1000)
  date.setMinutes(Math.round(date.getMinutes() / 30) * 30, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function kickoffLocalFromISO(iso: string): string {
  const date = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function Setup({ onComplete, initialPrefs }: SetupProps) {
  const [venueId, setVenueId] = useState<string>(initialPrefs?.venueId ?? venues[0]!.id)
  const [languageCode, setLanguageCode] = useState<string>(initialPrefs?.languageCode ?? 'en')
  const [kickoffLocal, setKickoffLocal] = useState<string>(() =>
    initialPrefs?.kickoffISO ? kickoffLocalFromISO(initialPrefs.kickoffISO) : defaultKickoffLocal()
  )
  const strings = getUiStrings(languageCode)
```

The rest of `Setup` (`handleContinue`, JSX) is unchanged.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/Setup.test.tsx`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add components/Setup.tsx tests/Setup.test.tsx
git commit -m "Let Setup pre-fill from initialPrefs when a fan re-enters it"
```

---

### Task 4: `Home` — forward `onChangeMatch` to `MatchHeader`

**Files:**
- Modify: `components/Home.tsx`
- Modify: `tests/Home.test.tsx`

**Interfaces:**
- Produces: `Home` requires a new `onChangeMatch: () => void` prop.

- [ ] **Step 1: Update the test call sites**

In `tests/Home.test.tsx`, every `render(<Home prefs={...} />)` call needs `onChangeMatch={() => {}}` added. There are 6 such call sites across the file (one per `it` block). Add the prop to each, e.g.:

```tsx
render(<Home prefs={prefs} onChangeMatch={() => {}} />)
```

Apply this same addition (`onChangeMatch={() => {}}`) to all 6 `render(<Home ...>)` calls in the file — the ones using `prefs`, `frPrefs`, and `bmoPrefs`.

Also add one new test, after the "resets the volunteer toggle..." test:

```tsx
  it('fires onChangeMatch when the MatchHeader edit button is tapped', () => {
    const onChangeMatch = vi.fn()
    render(<Home prefs={prefs} onChangeMatch={onChangeMatch} />)
    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))
    expect(onChangeMatch).toHaveBeenCalledTimes(1)
  })
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/Home.test.tsx`
Expected: FAIL — TypeScript error (`onChangeMatch` missing from `HomeProps`) and the new test can't find the button.

- [ ] **Step 3: Write minimal implementation**

In `components/Home.tsx`:

```tsx
interface HomeProps {
  prefs: FanPrefs
  onChangeMatch: () => void
}

export function Home({ prefs, onChangeMatch }: HomeProps) {
```

And update the `MatchHeader` usage:

```tsx
          <MatchHeader
            venueId={prefs.venueId}
            languageCode={prefs.languageCode}
            kickoffISO={prefs.kickoffISO}
            onChangeMatch={onChangeMatch}
          />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/Home.test.tsx`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add components/Home.tsx tests/Home.test.tsx
git commit -m "Forward onChangeMatch from Home to MatchHeader"
```

---

### Task 5: `page.tsx` — wire the edit flow end-to-end

**Files:**
- Modify: `app/page.tsx`
- Modify: `tests/Page.test.tsx`

**Interfaces:**
- Consumes: `Setup`'s new `initialPrefs` prop (Task 3), `Home`'s new `onChangeMatch` prop (Task 4).

- [ ] **Step 1: Write the failing test**

Add to `tests/Page.test.tsx` (new `it` block, after the existing "renders Home" test):

```tsx
  it('returns to Setup pre-filled when the change-match button is tapped, and back to Home on completion', async () => {
    savePrefs({ venueId: 'bmo-field', languageCode: 'en' })
    render(<Page />)
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Change match or language' }))

    await waitFor(() => expect(screen.getByText('Welcome to KickOff')).toBeInTheDocument())
    expect(screen.getByRole('radio', { name: /BMO Field/ })).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await waitFor(() => expect(screen.getByText('BMO Field')).toBeInTheDocument())
  })
```

Add `fireEvent` to the existing `@testing-library/react` import at the top of the file.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/Page.test.tsx`
Expected: FAIL — `Page` doesn't render an edit button or handle re-entry yet (TypeScript error on the missing `Home` prop, then a failed `getByRole` lookup).

- [ ] **Step 3: Write minimal implementation**

Replace `app/page.tsx` in full:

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
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    setPrefs(getPrefs())
    setMounted(true)
  }, [])

  if (!mounted) return null

  if (!prefs || isEditing) {
    return (
      <Setup
        initialPrefs={prefs ?? undefined}
        onComplete={(next) => {
          setPrefs(next)
          setIsEditing(false)
        }}
      />
    )
  }

  return <Home prefs={prefs} onChangeMatch={() => setIsEditing(true)} />
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/Page.test.tsx`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add app/page.tsx tests/Page.test.tsx
git commit -m "Wire the change-match edit flow through page.tsx"
```

---

### Task 6: Full verification

- [ ] **Step 1: Full typecheck**

Run: `npx tsc --noEmit`
Expected: clean.

- [ ] **Step 2: Full test suite**

Run: `npx vitest run`
Expected: all test files pass.

- [ ] **Step 3: Clean production build**

Run: `rm -rf .next && npm run build`
Expected: succeeds, all routes still `ƒ (Dynamic)`.

- [ ] **Step 4: Note on live verification**

This feature touches no AI/Gemini call paths (Setup/Home/MatchHeader/page.tsx only), so it does not need to wait on the Gemini quota reset. A quick manual/Playwright click-through (Home → tap edit → Setup pre-filled → Continue → back to Home) is worth doing once a server is available, but isn't blocked by anything external.
