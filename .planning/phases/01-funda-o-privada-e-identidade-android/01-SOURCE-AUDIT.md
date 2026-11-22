# Phase 1 Source Coverage Audit

All in-scope source items are assigned to executable plans. No deferred idea or another phase's requirement has been added.

| Source | ID | Feature / constraint | Plan | Status | Notes |
|---|---|---|---|---|---|
| GOAL | — | Android players authenticate and configure private profile/discovery data on a protected data foundation. | 01–04 | COVERED | Tracer, full privacy model, Android UX, and delivery gates form the reachable path. |
| REQ | FOUND-01 | TypeScript Expo/React Native/Expo Router with separated development and pilot environments. | 01, 03 | COVERED | Variant config, custom schemes, typed routing, auth-gated app. |
| REQ | FOUND-02 | Persist profiles, private locations, lists/items/imports, matches, messages, safety, trade, evaluation, notification entities. | 02 | COVERED | Complete pilot model and fictional seed contract. |
| REQ | FOUND-03 | RLS/server operations prevent unapproved third-party data access. | 02, 04 | COVERED | Grants/RLS/RPC matrix plus contract regression gate. |
| REQ | FOUND-04 | Synthetic-only repository, no secrets/PII, CI for types and central rules. | 01, 04 | COVERED | Placeholder config, ignores, local verifier, CI and tracked-file safety gate. |
| REQ | AUTH-01 | Google Supabase Auth session persists securely on Android. | 01, 03 | COVERED | Browser-return implementation, SecureStore client, restoration/sign-out tests. |
| REQ | AUTH-02 | Player creates/updates alias without exposing e-mail. | 01, 03 | COVERED | Owner-derived profile RPC and tested alias form. |
| REQ | GEO-01 | Player saves private approximate point/radius; foreground location may assist. | 01–03 | COVERED | Private PostGIS point/RPC, manual fallback, foreground one-shot helper. |
| REQ | GEO-02 | No background tracking or exact coordinate/distance disclosure. | 01–04 | COVERED | App restriction, DB/public-contract test, safety scan, physical-device check. |
| RESEARCH | OAuth / secure mobile session | Exact Expo custom scheme, WebBrowser, SecureStore, and non-committed dashboard configuration. | 01, 03, 04 | COVERED | Discovery records verified official guidance and human device check. |
| RESEARCH | PostGIS / private boundaries | `extensions.geography`, GiST, server-side policy, no public raw geo query. | 01, 02, 04 | COVERED | Initial storage/RPC, full schema/RLS, client-surface gate. |
| RESEARCH | Adversarial RLS/RPC proof | Owner, outsider, participant, blocked, and anonymous cases. | 02, 04 | COVERED | pgTAP suite and CI execution. |
| RESEARCH | Synthetic-only fixtures and credential-free CI | No hosted secrets or personal exports in repository/test flow. | 01, 02, 04 | COVERED | Fake seed identities plus safety scanner/CI. |
| RESEARCH | Privacy retention/deletion baseline | Inventory stored categories, purposes, boundaries, deletion triggers, and policy inputs without making unsupported legal claims. | 04 | COVERED | Baseline document; the full operational policy remains scoped by OPS-02. |
| CONTEXT | D-01 | Android-first Expo/React Native/Expo Router/TypeScript, reusable route architecture. | 01, 03 | COVERED | Decisions cited in tracer and Android expansion actions. |
| CONTEXT | D-02 | Google Supabase Auth, SecureStore session, UUID-backed profile/list ownership. | 01, 03 | COVERED | Decisions cited in tracer and auth expansion actions. |
| CONTEXT | D-03 | Private approximate manual/foreground point, no background tracking/exact display. | 01, 03 | COVERED | Decisions cited in UI and location actions. |
| CONTEXT | D-04 | Database/server authorization; no direct third-party private queries. | 02, 04 | COVERED | Decisions cited in RLS and regression-gate actions. |
| CONTEXT | D-05 | PostGIS geography/GiST and authorized cross-user functions only. | 02 | COVERED | Decision cited in schema task. |
| CONTEXT | D-06 | Versioned local Supabase/migrations, fake data, CI, no credentials/coordinates/exports. | 01, 04 | COVERED | Decisions cited in setup and repository-gate tasks. |
| CONTEXT | D-07 | Model pilot entities now; limit Phase-1 screens to auth/profile/discovery. | 02 | COVERED | Decision cited in data-model task. |

## Explicit Exclusions

- Import, card-catalog behavior, bilateral matching, chat, reports, reputation, and push workflows are modeled only as persistence contracts because their requirements belong to Phases 2–5.
- iOS/web rollout, payments, maps, background tracking, public collections, and third-party link synchronization remain outside Phase 1 under PROJECT.md and REQUIREMENTS.md scope fences.
