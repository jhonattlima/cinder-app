---
phase: 01-funda-o-privada-e-identidade-android
plan: "05"
subsystem: database-authorization-testing
tags: [supabase, postgres, pgtap, rls, rpc, privacy]
requires:
  - phase: 01-02
    provides: private pilot schema, deny-by-default grants, and narrow participant RPC
  - phase: 01-04
    provides: credential-free local database CI gate
provides:
  - Executable owner, outsider, participant, forged-identity, and anonymous authorization matrix
  - Participant-only opportunity projection proof with safe response-shape enforcement
affects: [phase-01-verification, matching, database-ci, privacy]
tech-stack:
  added: []
  patterns: [transaction-isolated pgTAP actor switching, behavioral RLS/RPC authorization tests]
key-files:
  created: []
  modified: [supabase/tests/003_private_authorization.test.sql]
key-decisions:
  - "Authorization evidence impersonates database roles and JWT subjects instead of relying on grants or policy metadata."
  - "The match projection test asserts its four safe fields without querying coordinates, radius, e-mail, exact distance, or lists."
patterns-established:
  - "Use local fictional auth users, set_config JWT claims, and role changes to prove caller-specific database authorization."
requirements-completed: [FOUND-03, GEO-02]
actuals:
  tokens: 1827
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 477ba4797670736b93e3ad6a27f1a349e60d60da
plan_head_after: aec716e3e4564deaa8202973a337e44dfc895838
duration: 13min
completed: 2026-11-23
status: complete
coverage:
  - id: D1
    description: Owner, outsider, forged-identity, and anonymous callers behaviorally exercise the private-data boundary.
    requirement: FOUND-03
    verification:
      - kind: integration
        ref: npm run ci:database
        status: pass
    human_judgment: false
  - id: D2
    description: Only participants receive the narrow match opportunity projection, with no raw geography or private-list fields.
    requirement: GEO-02
    verification:
      - kind: integration
        ref: npm run ci
        status: pass
    human_judgment: false
---

# Phase 01 Plan 05: Adversarial RLS/RPC Evidence Summary

**Transaction-isolated pgTAP authorization matrix proving owner-only mutations and participant-only match projections without exposing private discovery data.**

## Performance

- **Duration:** 13 min
- **Completed:** 2026-11-23
- **Tasks:** 2/2
- **Files modified:** 1

## Accomplishments

- Exercised approved owner RPCs under synthetic authenticated claims and proved direct private profile, discovery, list, and helper access fails closed.
- Proved a forged outsider call changes only the outsider profile, while anonymous callers cannot invoke authenticated RPCs.
- Added an open synthetic match tested as both participants, an outsider, and anon; the projection is limited to `match_id`, `other_alias`, `lifecycle`, and `created_at`.

## Task Commits

1. **Task 1: Execute the owner-versus-outsider private-data boundary end to end** — `4592a1a`
2. **Task 2: Prove participant-only opportunity projection and CI-enforced negative cases** — `aec716e`

## Verification

- `npm run ci:database` — pass; local migration reset, 40 pgTAP assertions, and identity tracer succeed.
- `npm run ci` — pass; database suite, tracer, TypeScript, Vitest, generated-type, repository-safety, and public-contract checks succeed.

## Decisions Made

- Used explicit local roles plus `request.jwt.claim.sub` switching so every allow/deny assertion executes as the adversarial caller it claims to represent.
- Validated the public match response shape via JSON keys rather than selecting or emitting any protected value.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Corrected the set-returning response-shape assertion**
- **Found during:** Task 2
- **Issue:** PostgreSQL rejects a set-returning RPC directly inside `to_jsonb`.
- **Fix:** Expanded the RPC row through a `LATERAL jsonb_each(to_jsonb(opportunity))` query.
- **Files modified:** `supabase/tests/003_private_authorization.test.sql`
- **Verification:** `npm run ci:database` and `npm run ci` pass.
- **Committed in:** `aec716e`

**Total deviations:** 1 auto-fixed (Rule 1)

## Known Stubs

None.

## User Setup Required

None - the authorization matrix uses only a local Supabase stack and fictional identities.

## Next Phase Readiness

The Phase 1 RLS/RPC privacy boundary has executable hostile-caller evidence in the same database command enforced by CI. Physical Android Google OAuth and SecureStore acceptance remains the separately documented human-only check.

## Self-Check: PASSED

Verified the authorization test and summary exist, and task commits `4592a1a` and `aec716e` are ancestors of `HEAD`.
