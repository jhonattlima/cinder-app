---
phase: 01-funda-o-privada-e-identidade-android
plan: "02"
subsystem: database
tags: [supabase, postgres, postgis, rls, pgtap, typescript]
requires:
  - phase: 01-01
    provides: private-schema identity tracer and owner-derived profile RPCs
provides:
  - Complete private pilot entity model with lifecycle constraints and indexes
  - Deny-by-default grants, owner/participant RLS, and a narrow match projection
  - Reproducible public-only TypeScript database contract with pgTAP coverage
affects: [01-03, 01-04, matching, imports, messaging, moderation]
tech-stack:
  added: []
  patterns: [private-schema persistence, operation-specific RLS, owner-derived RPCs, generated public-only types]
key-files:
  created: [supabase/migrations/20261122000200_pilot_data_model.sql, supabase/migrations/20261122000300_private_authorization.sql, supabase/seed.sql, supabase/tests/002_pilot_data_model.test.sql, supabase/tests/003_private_authorization.test.sql]
  modified: [package.json, src/types/database.types.ts]
key-decisions:
  - "All pilot work objects remain in the non-exposed private schema; the public schema contains only approved owner-derived RPCs."
  - "The generated client contract is limited to the public schema so private geography and matcher state cannot be named by app code."
patterns-established:
  - "Authorize ownership and participation in database policies, never through client filtering."
  - "Security-definer public functions use auth.uid(), an empty fixed search path, qualified private dependencies, and narrow return columns."
requirements-completed: [FOUND-02, FOUND-03, GEO-01, GEO-02]
actuals:
  tokens: 8136
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 780cbc00d17cc6c12949afa8fb461120b1192d24
plan_head_after: 7a7aeeb2b75e7e2e018a9e58f0d562fb2e258cc3
duration: 22min
completed: 2026-11-23
status: complete
coverage:
  - id: D1
    description: Complete private pilot entities, constraints, lifecycle fields, indexes, and fictional local fixtures.
    requirement: FOUND-02
    verification:
      - kind: integration
        ref: npm run supabase:reset && npm run test:db
        status: pass
    human_judgment: false
  - id: D2
    description: Deny-by-default database authorization with owner/participant RLS and safe public RPC contracts.
    requirement: FOUND-03
    verification:
      - kind: integration
        ref: supabase/tests/003_private_authorization.test.sql
        status: pass
    human_judgment: false
  - id: D3
    description: Private indexed geography remains outside public responses and generated client types.
    requirement: GEO-01
    verification:
      - kind: integration
        ref: supabase/tests/002_pilot_data_model.test.sql && npm run supabase:types
        status: pass
    human_judgment: false
  - id: D4
    description: Synthetic fixture points and bilateral matching storage are private and free of exact-distance output.
    requirement: GEO-02
    verification:
      - kind: integration
        ref: npm run test:db
        status: pass
    human_judgment: false
---

# Phase 01 Plan 02: Private Pilot Data Contract Summary

**Complete private PostGIS pilot schema with lifecycle safeguards, deny-by-default RLS, and a generated public-only TypeScript contract.**

## Performance

- **Duration:** 22 min
- **Completed:** 2026-11-23T03:22:17Z
- **Tasks:** 3/3
- **Files modified:** 7

## Accomplishments

- Modeled private profiles, lists, imports, catalog metadata, matches, conversations, safety workflows, trade evaluations, notifications, device state, and worker queue state with ownership, lifecycle, and query indexes.
- Added explicit private-schema revocations, owner/participant RLS policies, restricted helper execution, and a safe match participant projection that reveals no coordinates, radius, email, or list contents.
- Generated types from only the `public` schema and added schema plus authorization pgTAP contracts.

## Task Commits

1. **Task 1: Add every pilot entity with private geospatial and lifecycle invariants** — `51de3d2`
2. **Task 2: Lock down public API grants, RLS, and privileged helpers with adversarial tests** — `0515c5e` (RED), `e4614be` (GREEN)
3. **Task 3: Generate the typed public database contract after the secure schema passes** — `7a7aeeb`

## Verification

- `npm run supabase:reset` — pass
- `npm run test:db` — pass (25 pgTAP assertions)
- `npm run test:e2e:identity` — pass
- `npm run test:unit` — pass
- `npm run typecheck` — pass
- `npm run supabase:types && git diff --exit-code -- src/types/database.types.ts` — pass

## Decisions Made

- Kept all pilot data relations, raw approximate points, import diagnostics, moderation state, and worker queue state in `private`; the public schema has approved functions only.
- Exposed a participant-only opportunity projection instead of any generic nearby-user, profile, list, or location search interface.
- Constrained type generation to `--schema public`, preventing app code from importing private model names or PostGIS state.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Corrected the device installation identifier type**
- **Found during:** Task 1
- **Issue:** A UUID column was validated with `char_length`, which PostgreSQL cannot apply to UUID values.
- **Fix:** Stored the external installation identifier as bounded text.
- **Files modified:** `supabase/migrations/20261122000200_pilot_data_model.sql`
- **Verification:** Fresh local reset passes.
- **Committed in:** `51de3d2`

**2. [Rule 1 - Bug] Split invalid multi-table RLS syntax into valid per-table statements**
- **Found during:** Task 1
- **Issue:** PostgreSQL does not accept multiple table names in a single `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` statement.
- **Fix:** Applied RLS explicitly to every private pilot table.
- **Files modified:** `supabase/migrations/20261122000200_pilot_data_model.sql`
- **Verification:** Fresh local reset passes.
- **Committed in:** `51de3d2`

**3. [Rule 2 - Security] Restricted generated types to the public schema**
- **Found during:** Task 3
- **Issue:** Default type generation also emitted the non-app `graphql_public` schema, widening the client-visible contract beyond approved application RPCs.
- **Fix:** Made `supabase:types` generate `--schema public` only and regenerated the committed artifact.
- **Files modified:** `package.json`, `src/types/database.types.ts`
- **Verification:** Regeneration is byte-identical and schema tests pass.
- **Committed in:** `7a7aeeb`

**Total deviations:** 3 auto-fixed (2 Rule 1, 1 Rule 2)

## TDD Gate Compliance

- **RED:** `supabase/tests/003_private_authorization.test.sql` failed with five expected assertions before the authorization migration existed.
- **GREEN:** The migration added the policies, grants, restricted worker helper, and participant projection; the focused pgTAP matrix and full database suite pass.

## Known Stubs

None.

## User Setup Required

None - the local schema, fictional fixtures, tests, and generated types are reproducible without external credentials.

## Next Phase Readiness

Later import, matching, conversation, and safety features can use the private contracts without adding direct table access or exposing geometry.

## Self-Check: PASSED

Verified migrations, seed, database tests, public type artifact, and all four task commits are present in `HEAD`.
