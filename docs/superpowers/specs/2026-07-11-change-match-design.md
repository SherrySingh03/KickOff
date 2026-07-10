# Change match / back to onboarding

## Problem

Once a fan completes Setup, there's no way back into it — no way to switch venues, change language, or edit the kickoff time without clearing browser storage manually. Fans need a way to revisit those choices.

## Design

`app/page.tsx` gains an `isEditing` boolean state alongside its existing `prefs` state. Rendering becomes: `!prefs → Setup` (first-time, unchanged), `isEditing → Setup` (re-entry, new), else `Home`.

`Setup.tsx` gains an optional `initialPrefs?: FanPrefs` prop. When present, `venueId`/`languageCode`/`kickoffLocal` state initialize from it instead of the current first-time defaults (`venues[0]!.id`, `'en'`, `defaultKickoffLocal()`). `handleContinue`'s save/RTL-sync/`onComplete` logic is unchanged.

`MatchHeader.tsx` gains an `onChangeMatch: () => void` prop and a new small icon button next to the venue name/city block — a new `edit` icon (pencil, matching the existing inline-SVG style in `components/Icon.tsx`) with `aria-label={strings.changeMatchLabel}` (new `getUiStrings()` key, all 8 languages). `Home.tsx` receives `onChangeMatch` as a prop and passes it straight through to `MatchHeader`; `page.tsx` passes `() => setIsEditing(true)` as that prop, and passes `initialPrefs={prefs}` plus an `onComplete` that does `setPrefs(newPrefs); setIsEditing(false)` to `Setup`.

No confirmation dialog: the entry point only exists on the idle Home view (`MatchHeader` isn't rendered while `AnswerScreen` is showing), so there's nothing in-flight to lose. The session-question counter (`lib/sessionCounter.ts`, `sessionStorage`-backed) is left untouched — it keeps counting across a match change, per explicit decision.

## Testing

- `Setup.test.tsx`: new case asserting that passing `initialPrefs` pre-selects that venue/language/kickoff time instead of the defaults.
- `MatchHeader.test.tsx`: new case asserting the edit button fires `onChangeMatch`.
- `Page.test.tsx`: new case asserting tapping the edit affordance swaps `Home` back out for `Setup`, and completing it again returns to `Home` with the updated prefs.
- `ui-strings.test.ts`'s existing key-parity check covers the new `changeMatchLabel` string automatically.
