# Walking Skeleton — C-Inder

**Phase:** 1
**Generated:** 2026-11-22

## Capability Proven End-to-End

An authenticated Android player can return from Google OAuth, save an alias and private approximate discovery setting through an authorized Supabase RPC, and reopen the app with a secure persisted session.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Framework | TypeScript, Expo, React Native, Expo Router | D-01 makes Android the pilot platform while retaining portable file-based routes. |
| Data layer | Supabase PostgreSQL, PostGIS, migrations, RLS | D-04/D-05 put cross-account privacy enforcement at the transaction boundary. |
| Auth | Supabase Google OAuth, Expo WebBrowser, Expo SecureStore | D-02 provides a portable Google browser-return flow without placing a privileged key in the client. |
| Development target | Local Supabase plus Android development build | It exercises migrations and privacy tests without repository credentials; dashboard setup remains developer-owned. |
| Directory layout | `app/` routes, `src/features/` user capabilities, `src/lib/` shared clients, `supabase/` migrations/tests | Separates client feature code from the database authorization contract. |

## Stack Touched in Phase 1

- [ ] Project scaffold, typed build, test runner, and CI scripts
- [ ] Auth-gated Expo Router routes
- [ ] Authorized profile/discovery read/write path over a local Supabase migration
- [ ] Interactive Google sign-in, alias, radius, and approximate-point onboarding
- [ ] Documented local full-stack and Android development-build verification commands

## Out of Scope (Deferred to Later Slices)

- Card-catalog ingestion and LigaMagic CSV parsing
- Persistent bilateral match computation and match feed
- Participant chat, blocks/reports workflows, confirmations, and evaluations
- Push notifications, production pilot operations, iOS, web, payments, and background tracking

## Subsequent Slice Plan

Each later phase adds a vertical slice without weakening the Phase 1 privacy boundary:

- Phase 2: catalog resolution and private Have/Want import.
- Phase 3: durable bilateral geographic matching and safe discovery projection.
- Phase 4: participant negotiation and trust/safety state transitions.
- Phase 5: notifications, operational safeguards, and pilot readiness.
