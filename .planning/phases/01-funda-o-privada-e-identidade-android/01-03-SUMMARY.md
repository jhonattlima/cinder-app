---
phase: 01-funda-o-privada-e-identidade-android
plan: "03"
subsystem: android-auth-profile
tags: [expo, react-native, supabase-auth, oauth, location, privacy]
requires:
  - phase: 01-01
    provides: SecureStore-backed Supabase client and exact OAuth callback validation
  - phase: 01-02
    provides: public-only typed owner RPC contracts for profile and discovery settings
provides:
  - Session-derived route protection and Google callback session restoration
  - Private alias and approximate discovery-radius editing through owner-only RPCs
  - Consent-led, foreground-only, one-time approximate location assistance
affects: [01-04, android, onboarding, privacy]
tech-stack:
  added: [expo-location]
  patterns: [session-derived route access, owner-only RPC form commands, one-time rounded foreground location]
key-files:
  created: [src/features/auth/auth-state.tsx, src/features/auth/google-oauth.test.ts, src/features/profile/profile-form.tsx, src/features/profile/profile-form.test.ts, src/features/location/foreground-location.ts, src/features/location/foreground-location.test.ts, app/(app)/settings.tsx]
  modified: [app/_layout.tsx, app/(auth)/sign-in.tsx, app/(app)/onboarding.tsx, src/features/auth/google-oauth.ts, src/features/profile/discovery-api.ts, app.config.ts, package.json, package-lock.json]
key-decisions:
  - "Private route access is derived from the restored Supabase session, never from optimistic screen-local state."
  - "Location help requests foreground access only after an explicit explanation and rounds the one-time fix before form state."
  - "Profile settings call only public owner-derived RPCs and render no e-mail, raw coordinate, exact distance, or counterpart data."
patterns-established:
  - "Keep session restoration and sign-out state in a shared auth provider."
  - "Keep manual approximate coordinates available as the fallback for all location outcomes."
requirements-completed: [FOUND-01, AUTH-01, AUTH-02, GEO-01, GEO-02]
actuals:
  tokens: 5827
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 038e99c38fafe4ac311dc2f9574cbd64f96dadcf
plan_head_after: 10ac073aee359d2ab4437bafa32a9cb4a878e790
duration: 8min
completed: 2026-11-23
status: complete
coverage:
  - id: D1
    description: Session restoration, protected route choice, and OAuth callback token parsing are deterministic and tested.
    requirement: AUTH-01
    verification:
      - kind: unit
        ref: npm run test:unit
        status: pass
    human_judgment: false
  - id: D2
    description: Alias and discovery settings validate locally and write only through public owner RPCs.
    requirement: AUTH-02
    verification:
      - kind: unit
        ref: src/features/profile/profile-form.test.ts
        status: pass
    human_judgment: false
  - id: D3
    description: Optional location assistance is foreground-only, one-time, rounded, and leaves manual entry usable.
    requirement: GEO-01
    verification:
      - kind: unit
        ref: src/features/location/foreground-location.test.ts
        status: pass
    human_judgment: false
---

# Phase 01 Plan 03: Private Android Identity Experience Summary

**Session-gated Android onboarding now saves only the player’s own alias and approximate discovery settings, with optional one-time foreground location help.**

## Performance

- **Duration:** 8 min
- **Completed:** 2026-11-23T03:32:07Z
- **Tasks:** 3/3
- **Files modified:** 14

## Accomplishments

- Added a session-aware provider and route guard that restore Supabase state before opening private screens, clear in-memory access before sign-out, and parse valid OAuth callback fragments without displaying payloads.
- Delivered reusable onboarding/settings profile controls with local field errors and typed public RPC commands; the screens omit e-mail, counterpart information, raw coordinates, and exact distances.
- Added Expo foreground-location support behind an explicit explanation and button; a one-time fix is rounded before it reaches form state, while denial and failures preserve manual entry.

## Task Commits

1. **Task 1: Make Google session restoration and route protection deterministic** — `2e028de` (RED), `5551886` (GREEN)
2. **Task 2: Deliver alias and discovery-radius editing through the owner-only contract** — `ae2facd` (RED), `ba313d6` (GREEN)
3. **Task 3: Add consent-led foreground location assistance with a manual private fallback** — `27affaf` (RED), `10ac073` (GREEN)

## Verification

- `npm run test:unit` — pass (4 files, 6 tests)
- `npm run typecheck` — pass
- `npx expo config --type public` — pass
- `npx expo-doctor` — 19/20 checks pass; reports a pre-existing TypeScript 7.0.2 versus Expo SDK 58 expected `~6.0.3` mismatch.

## Decisions Made

- Route authorization depends on the restored Supabase session rather than a boolean maintained by individual screens.
- A one-time device fix is rounded to two decimal places before it enters the private submission form, then is not logged or cached.
- The optional Expo Location config plugin is registered so Android builds include the foreground location capability.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Parsed OAuth fragment credentials as well as query credentials**
- **Found during:** Task 1
- **Issue:** Mobile OAuth callbacks commonly place session tokens in the URL fragment, which `searchParams` does not read.
- **Fix:** Added fragment-aware callback token parsing and a focused unit test.
- **Files modified:** `src/features/auth/google-oauth.ts`, `src/features/auth/google-oauth.test.ts`
- **Verification:** `npm run test:unit`
- **Commit:** `5551886`

**2. [Rule 2 - Security] Registered the Expo Location config plugin**
- **Found during:** Task 3
- **Issue:** The foreground location module needs Android native configuration for a reliable development build.
- **Fix:** Added the official `expo-location` plugin while retaining foreground-only APIs.
- **Files modified:** `app.config.ts`
- **Verification:** `npx expo config --type public`
- **Commit:** `10ac073`

## Issues Encountered

`expo-doctor` reports an existing TypeScript version mismatch (`7.0.2` installed; Expo SDK 58 expects `~6.0.3`). It predates this plan and is outside its files/behavioral scope; typecheck remains green.

## Known Stubs

None.

## TDD Gate Compliance

- **RED:** Each task produced machine-validated `RED_EVIDENCE_OK` records under ignored `.gsd/tdd-evidence/01-03/` before implementation.
- **GREEN:** Focused tests, the complete unit suite, and TypeScript typecheck pass after the implementation commits.

## Self-Check: PASSED

Verified all fourteen implementation artifacts exist and all six task commits are ancestors of `HEAD`.
