---
phase: 01-funda-o-privada-e-identidade-android
plan: "01"
subsystem: auth
tags: [expo, expo-router, supabase, postgis, rls, secure-store, oauth]
requires: []
provides:
  - Android Expo Router identity tracer with distinct development and pilot schemes
  - Secure Supabase session client and owner-derived private-discovery RPCs
  - Local synthetic HTTP/RPC and pgTAP privacy contract verification
affects: [01-02, 01-03, 01-04]
tech-stack:
  added: [Expo SDK 58, Expo Router, expo-secure-store, expo-web-browser, Supabase JS, PostGIS, Vitest]
  patterns: [public-config-only client, SecureStore session persistence, owner-derived RPCs, private-schema geodata]
key-files:
  created: [app.config.ts, src/lib/supabase.ts, src/features/auth/google-oauth.ts, supabase/migrations/20261122000100_identity_tracer.sql, scripts/e2e/identity-tracer.mjs]
  modified: [package.json, tsconfig.json, .gitignore]
key-decisions:
  - "Store profiles and approximate discovery points in a non-exposed private schema; expose only owner-derived RPC results."
  - "Use manual approximate-point entry as the baseline onboarding path so denied location permission cannot block setup."
  - "Reject OAuth browser returns unless their scheme, host, and path exactly match the generated app redirect."
patterns-established:
  - "The client has one Supabase instance, configured only from public URL and publishable-key environment values."
  - "SQL RPCs derive the user from auth.uid(), set an empty search path, and return no coordinates, radius, or cross-account data."
requirements-completed: [FOUND-01, AUTH-01, AUTH-02, GEO-01, GEO-02]
actuals:
  tokens: 87047
  tasks: 3
  commits: 5
commits: 5
plan_head_before: 36003aea343156d5ca84f1ef868193b51bce4254
plan_head_after: 3d9b43b885740441617e5e4670ceb3a79b3a08d3
duration: 35min
completed: 2026-11-23
status: complete
coverage:
  - id: D1
    description: "Authenticated owner profile and private-discovery mutations through safe RPC contracts."
    requirement: AUTH-02
    verification:
      - kind: e2e
        ref: "npm run test:e2e:identity"
        status: pass
      - kind: integration
        ref: "npm run test:db"
        status: pass
    human_judgment: false
  - id: D2
    description: "Android Google OAuth browser-return flow with encrypted persisted session storage."
    requirement: AUTH-01
    verification:
      - kind: unit
        ref: "tests/redirect.node-test.ts#accepts only the configured Google OAuth callback URL"
        status: pass
    human_judgment: true
    rationale: "Google dashboard configuration and native Android deep-link return require a configured physical development build."
---

# Phase 01 Plan 01: Private Android Identity Tracer Summary

**Expo Android identity flow with SecureStore-backed Supabase sessions, exact Google callback validation, and private PostGIS discovery settings verified locally through synthetic users.**

## Performance

- **Duration:** 35 min
- **Completed:** 2026-11-23T03:09:09Z
- **Tasks:** 3/3
- **Files modified:** 25

## Accomplishments

- Created development and pilot Android variants with distinct package IDs and deep-link schemes.
- Added a single public-configured Supabase client, Google OAuth browser return, auth gate, recoverable onboarding states, and sign-out.
- Implemented private profile/discovery storage, constrained owner-only RPCs, PostGIS geography indexing, synthetic RPC tracing, and pgTAP schema assertions.

## Task Commits

1. **Task 1: Private signed-in profile and discovery tracer** — `f507d4b` (RED), `23b8843` (GREEN)
2. **Task 2: Safe session and private-setting recovery** — `77b7b5d` (RED), `2c1e830` (GREEN)
3. **Task 3: Credential-free setup documentation** — `3d9b43b`

## Verification

- `npm run test:db` — pass (5 pgTAP assertions)
- `npm run test:e2e:identity` — pass (two synthetic authenticated identities)
- `npm run test:unit` — pass
- `npm run typecheck` — pass

## Decisions Made

- Kept all location and radius data in `private`; the public RPC return contracts expose only the caller's safe identity/configuration status.
- Used manual approximate coordinates as the default rather than requesting device location, preserving a setup path when permission is denied.
- Compared parsed callback scheme, host, and path instead of using a prefix check.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Security] Removed local Supabase runtime artifacts before commit**
- **Found during:** Task 1
- **Issue:** The local CLI generated temporary files, including a runtime environment file, under `supabase/.temp`.
- **Fix:** Removed them from the task commit and ignored Supabase runtime directories, local environment files, and generated planning runtime state.
- **Files modified:** `.gitignore`
- **Verification:** `git status --short` is clean and no runtime artifact is tracked.
- **Committed in:** `23b8843`

**2. [Rule 1 - Bug] Resolved ambiguous PL/pgSQL output names in owner RPCs**
- **Found during:** Task 1 local synthetic tracer
- **Issue:** Output-column names conflicted with `ON CONFLICT` column references, preventing profile/discovery writes.
- **Fix:** Used explicit primary-key constraint names in conflict clauses.
- **Files modified:** `supabase/migrations/20261122000100_identity_tracer.sql`
- **Verification:** Local tracer and pgTAP suite pass.
- **Committed in:** `23b8843`

**3. [Rule 1 - Security] Hardened custom-scheme callback validation**
- **Found during:** Task 2
- **Issue:** A prefix-only redirect check could accept a lookalike host.
- **Fix:** Added parsed scheme/host/path equality validation with a focused RED/GREEN test sequence.
- **Files modified:** `src/features/auth/google-oauth.ts`, `src/features/auth/redirect-validation.ts`
- **Verification:** `tests/redirect.node-test.ts` passes.
- **Committed in:** `2c1e830`

**Total deviations:** 3 auto-fixed (3 Rule 1)

## TDD Gate Compliance

- **RED:** `tests/discovery-api.test.ts` intentionally failed before the discovery validation was implemented; machine evidence returned `RED_EVIDENCE_OK`.
- **GREEN:** validation, secure client, SQL contract, and tracer pass the test and verification suite.
- **RED:** `tests/redirect.node-test.ts` intentionally failed before exact callback validation; machine evidence returned `RED_EVIDENCE_OK`.
- **GREEN:** parsed callback validation passes the focused test, unit suite, and typecheck.

## User Setup Required

Create separate Supabase development/pilot projects and Google OAuth web clients, enable Google in each Supabase dashboard, and register their exact `cinder-dev://google-auth` or `cinder-pilot://google-auth` callbacks. The detailed dashboard and local-stack steps are in `README.md`.

## Next Phase Readiness

Phase 01-02 can build the broader private pilot schema on the versioned private schema and owner-derived RPC pattern. A physical Android development-build OAuth check remains required after dashboard setup.

## Self-Check: PASSED

Verified required tracer artifacts and all five task commits are present in `HEAD`.
