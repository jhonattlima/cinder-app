---
phase: 01-funda-o-privada-e-identidade-android
plan: "04"
subsystem: ci-privacy
tags: [github-actions, supabase, pgtap, vitest, privacy, android]
requires:
  - phase: 01-01
    provides: local Supabase identity tracer and public-only client setup
  - phase: 01-02
    provides: private schema, RLS suites, and generated public database types
  - phase: 01-03
    provides: Android session, profile, and foreground-location experience
provides:
  - Credential-free local CI command and GitHub Actions verification workflow
  - Repository safety and public contract privacy regression gates
  - Android device acceptance path and Phase-1 data baseline
affects: [phase-02, ci, release, android, privacy]
tech-stack:
  added: []
  patterns: [local-Supabase CI, tracked-file privacy scanning, explicit public RPC allow-list]
key-files:
  created: [.github/workflows/ci.yml, scripts/ci/check-generated-types.mjs, scripts/ci/check-repository-safety.mjs, scripts/ci/check-public-contract.mjs, docs/privacy-data-baseline.md]
  modified: [package.json, README.md, .env.example]
key-decisions:
  - "CI runs a fully local Supabase reset and all app/database/privacy gates through one npm command."
  - "The mobile contract is a small explicit RPC-return allow-list, while owner-only RPC arguments remain separately typed."
  - "Audit and moderation retention require policy approval inputs instead of an invented retention period."
requirements-completed: [FOUND-03, FOUND-04, GEO-02]
actuals:
  tokens: 3463
  tasks: 3
  commits: 3
commits: 3
plan_head_before: a1a0c5df94f66e5a304c33d6e0579b8dce8b0cea
plan_head_after: 9f4d9003789282e53e9fae465e9f2985790a2bad
duration: 64min
completed: 2026-11-23
status: complete
coverage:
  - id: D1
    description: Local CI resets migrations and proves database/RLS, tracer, TypeScript, unit, and generated-type contracts.
    requirement: FOUND-03
    verification:
      - kind: integration
        ref: npm run ci
        status: pass
    human_judgment: false
  - id: D2
    description: Tracked repository content and the client-visible database contract are checked for privacy regressions.
    requirement: FOUND-04
    verification:
      - kind: integration
        ref: npm run check:repo-safety && npm run check:public-contract
        status: pass
    human_judgment: false
  - id: D3
    description: Android OAuth, SecureStore, foreground permission, and privacy screen boundary have a documented physical-device acceptance path.
    requirement: GEO-02
    verification:
      - kind: manual_procedural
        ref: README.md#aceite-android-de-privacidade-build-de-desenvolvimento
        status: unknown
    human_judgment: true
    rationale: Google dashboard callback configuration and native Android permissions require a developer-owned physical development build.
---

# Phase 01 Plan 04: Privacy Delivery Gate Summary

**Credential-free local Supabase CI now guards RLS, generated types, repository content, and the narrow mobile RPC contract, with a concrete Android privacy acceptance path.**

## Performance

- **Duration:** 64 min
- **Started:** 2026-11-23T01:01:17-03:00
- **Completed:** 2026-11-23T04:05:23Z
- **Tasks:** 3/3
- **Files modified:** 8

## Accomplishments

- Added `npm run ci` and pull-request automation that reset the local Supabase stack and run pgTAP/RLS, authenticated tracing, TypeScript, Vitest, and generated-type checks.
- Added deterministic gates for tracked credential/export/fixture risks and an approved public RPC return contract that excludes private discovery and counterpart data.
- Published the Phase-1 data inventory, policy-approval inputs, repository hygiene rules, and Android OAuth/location manual acceptance path.

## Task Commits

1. **Task 1: Make migration, type, unit, and adversarial RLS verification mandatory in CI** — `7be6232`
2. **Task 2: Add repository and public-contract privacy regression gates** — `837a074`
3. **Task 3: Publish the operational verification path for the Android privacy boundary** — `9f4d900`

## Verification

- `npm run ci` — pass (local reset, 25 pgTAP assertions, authenticated tracer, 6 unit tests, typecheck, and all privacy/type gates)
- `npm run check:generated-types` — pass
- `npm run check:repo-safety` — pass
- `npm run check:public-contract` — pass

## Decisions Made

- The canonical CI command uses local Docker Supabase only and never reads hosted credentials.
- Public RPC return fields are guarded by a named allow-list; owner-only RPC inputs are intentionally not treated as cross-account response data.
- Retention periods are not invented: audit/report data must have stated purpose, boundary, deletion trigger, and approval before retention is enabled.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## User Setup Required

For the physical Android acceptance check only, configure a developer-owned Supabase/Google OAuth dashboard and its exact custom-scheme callback outside Git. The full procedure is in `README.md`.

## Next Phase Readiness

Future work inherits a single local verification command and fails closed if it widens the mobile-facing database contract or commits sensitive repository material.

## Self-Check: PASSED

Verified all eight implementation artifacts exist and task commits `7be6232`, `837a074`, and `9f4d900` are ancestors of `HEAD`.
