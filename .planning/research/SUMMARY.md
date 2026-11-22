# Project Research Summary

**Project:** C-Inder
**Domain:** Privacy-first, Android-first local Magic: The Gathering trade discovery
**Researched:** 2026-11-21
**Confidence:** MEDIUM

## Executive Summary

C-Inder is not a public card marketplace or a collection-sharing app: it is a privacy-preserving local discovery product. Its core job is to persist a credible opportunity only when two distinct players are mutually eligible by private approximate location, bilateral radius, and reciprocal Have/Want card intersections. Mature implementations put this rule, and the authorization that protects it, in PostgreSQL—not in a React Native client or a permissive API query. The mobile app should manage identity, private inputs, CSV preview, and a deliberately small match feed; it must never be able to query another player's list, location, or a general "nearby cards" endpoint.

The recommended pilot is an Expo/React Native Android client with Expo Router and Supabase Auth, backed by Supabase PostgreSQL, RLS, PostGIS, and narrowly scoped SQL RPCs. Use a versioned local Scryfall-derived catalog to resolve LigaMagic CSV rows to `oracle_id`, require explicit resolution for ambiguity, and persist list revisions. Input changes enqueue bounded work; a private scheduled SQL matcher evaluates `ST_DWithin(..., least(radius_a, radius_b))`, block status, and card overlap, then upserts one canonical match pair. This yields a correct, auditable first vertical slice without exposing private inputs or doing unbounded pair scans in a client transaction.

The decisive risks are privacy disclosure through RLS gaps/views/functions/location-derived data, incorrect CSV normalization, and stale or duplicated matching under concurrent changes. Treat blocks, reports, account deletion/retention, and notification privacy as product safety requirements rather than polish. The roadmap should prove database isolation before UI trust, prove import correctness before matching, and prove matching correctness before chat or reputation. Generic, consented push and operational hardening belong after reliable in-app participant workflows.

## Key Findings

### Recommended Stack

Use TypeScript and Expo SDK 58 with Expo Router for the Android-first client, but use a development build—not Expo Go—as the OAuth/location acceptance environment. Supabase supplies Google authentication, PostgreSQL, RLS, SQL migrations, and private Realtime Broadcast where live participant updates later justify it. PostgreSQL/PostGIS is the transaction and privacy boundary; no service-role credential, direct database credential, or client-built matching SQL belongs in the app. Generate database types after migrations, but do not confuse types with authorization.

**Core technologies:**

- **Expo SDK 58 + React Native + TypeScript**: Android application runtime and typed client contracts — managed native modules cover OAuth, location, file selection, encrypted storage, and SQLite without custom Kotlin for the pilot.
- **Expo Router (`~58.0.32`)**: auth-gated navigation and custom-scheme deep linking — fits the documented Supabase OAuth browser-return flow.
- **Supabase Auth / PostgreSQL / RLS**: Google identity and authoritative private data — RLS and explicit grants protect every Data API surface.
- **PostGIS in `extensions`**: private approximate geographic eligibility — `geography(POINT, 4326)`, GiST indexing, and `ST_DWithin` provide meter-correct, index-aware bilateral checks.
- **Scryfall bulk snapshot to local catalog**: stable card resolution — canonical `oracle_id` prevents matching from depending on live third-party requests.
- **Papa Parse with Document Picker/File System**: safe LigaMagic input — decode BOM-aware UTF-8 with an explicit Windows-1252 recovery path, then parse quoted CSV and report row outcomes.
- **Private SQL queue + pg_cron**: durable matching work — avoids synchronous all-user recomputation and gives retries, revision checks, and idempotent pair writes.

Critical implementation constraints: use the Expo-compatible package versions via `npx expo install`; retain Supabase sessions using encrypted storage and test SecureStore payload size; use `expo-web-browser` plus Supabase OAuth rather than adding a second AuthSession path; install PostGIS outside `public`; and keep Scryfall refresh mechanics as a planning-phase validation because direct source documentation was unavailable to the researcher.

### Expected Features

The MVP must activate real players quickly while disclosing only what a match needs. The table-stakes flow is a private profile with Google sign-in, approximate discovery point/radius, private Have and Want lists, LigaMagic CSV import with preview, match detail, participant communication, an explicit trade outcome, and safety controls. C-Inder's differentiators are bilateral private geographic matching, only revealing reciprocal card evidence, and a community-specific CSV import that makes ambiguity visible rather than silently guessing.

**Must have (table stakes):**

- Google sign-in, alias, private approximate point, and private discovery radius.
- Private, quantity-aware Have and Want lists with safe edit/remove maintenance.
- LigaMagic CSV import with row preview, encoding support, diagnostics, and explicit ambiguity handling.
- Persistent reciprocal matches between distinct accounts, with bilateral-radius eligibility and no duplicate pair.
- Match detail exposing only relevant reciprocal cards, then interest and text conversation tied to that match.
- Block, report, bilateral confirmation/cancellation, and limited post-trade evaluation; synthetic test data, RLS tests, and basic CI.

**Should have (competitive):**

- Private bilateral geographic eligibility rather than map/list discovery.
- A least-privilege evidence projection rather than public binder or wishlist links.
- In-app unread state/badges once the core flow is stable; consented generic push only after delivery reliability is proven.

**Defer (v2+):**

- Public collections/maps, exact location, background tracking, meeting logistics, payments, shipping, escrow, or price/fairness calculations.
- Automatic link synchronization/scraping, external collection integrations, structured multi-card proposals, and expansion outside the initial community.
- iOS/web rollout, public social/reputation features, attachments, presence, audio, and read receipts.

### Architecture Approach

Build a Postgres-centered modular monolith. Expo owns local CSV preview, OAuth/session handling, and screens for the caller's inputs and safe participant projections. Supabase Auth turns the Google session into a JWT; RLS and explicit grants restrict raw tables to their owner. A catalog resolves imports, a narrow owner-derived RPC atomically replaces canonical list rows and increments revisions, and a private work queue plus scheduled SQL procedure is the sole component permitted to join two users' locations and lists. It produces participant-only `match_opportunities` plus direction-specific card evidence, never points, radii, exact distances, raw list rows, or queue state.

**Major components:**

1. **Expo client and secure auth adapter** — Google OAuth/browser return, session persistence, location consent, local CSV preview, own-list UI, and safe match screens.
2. **Catalog/import command** — versioned Scryfall-derived lookup; explicit row resolution; atomic `replace_my_list` write, input revision, and queue enqueue.
3. **Private input store** — owner-only profiles, approximate geography/radius, list rows/versions, blocks, reports, and expiring import diagnostics.
4. **Private matcher** — `SKIP LOCKED` work claims, current-state reads, bilateral PostGIS predicate, block exclusion, canonical pair lock/upsert, stale-match withdrawal, and retry metadata.
5. **Participant projection and safety workflow** — RLS-protected match evidence, interest/chat/trade transitions, blocking/reporting, and later generic notifications.

**Key patterns:** owner-scoped raw data plus minimized participant projections; canonical ordered match pairs with revision/fingerprint stamps; cheap enqueue-only mutations; internal-only privileged procedures with fixed safe `search_path`; and adversarial RLS/RPC testing for owner, participant, third party, blocked user, and anonymous user.

### Critical Pitfalls

1. **Leaking approximate location or a reconstructable distance** — return eligibility and limited card evidence only; keep points/radii/distance out of app, RPC, logs, analytics, and push contracts; test triangulation attempts.
2. **RLS applied only to direct tables** — audit grants, views, RPCs, and `SECURITY DEFINER` functions; private schemas, `security_invoker` views where needed, fixed search paths, and CI negative-access tests are mandatory.
3. **One-sided, stale, or duplicate matches** — evaluate `distance <= least(radius_a, radius_b)` server-side with current revisions, blocks, overlap, ordered-pair uniqueness, conflict-safe upserts, and race/recompute fixtures.
4. **Silent CSV/card misidentification** — explicitly decode and parse real CSV, require `Card (EN)`, retain row-level diagnostics and mapping state, resolve only canonical IDs, and never auto-select ambiguity.
5. **Treating participant safety and notifications as UI polish** — block must suppress match/read/write/push paths; reports need a case owner/status/audit trail; pushes must be generic, consented, idempotent, receipt-processed, and re-authorized on open.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Private Data Foundation and Android Identity

**Rationale:** No client feature is trustworthy until the owner/participant authorization boundary, geographic data treatment, and real OAuth identity are proved. This is also where deletion/retention baseline decisions must begin.

**Delivers:** Supabase migrations for private/public schemas, PostGIS extension and indexes, profiles, owner-only approximate discovery settings, blocks, canonical list/match structures, explicit grants/RLS, generated types, Google OAuth/deep-link return, secure session persistence, consent-led foreground approximate-location input, synthetic seed data, and CI pgTAP/RLS matrix.

**Addresses:** authentication/profile, private location/radius, private list foundation, and verifiability requirements.

**Avoids:** location re-identification, broad Data API access, view/RPC/security-definer bypass, background/fine-location creep, production data in Git, and undefined deletion/retention boundaries.

### Phase 2: Catalog and Safe LigaMagic Import

**Rationale:** Matching cannot be valid before list items have stable, explainable identities. Import is the activation bottleneck and must not turn ambiguity into false opportunities.

**Delivers:** versioned local Scryfall-derived catalog, catalog refresh procedure, device-side encoding detection and quoted CSV parser, `Card (EN)` validation, preview/reconciliation UI, explicit row resolution, import diagnostics, owner-scoped list CRUD, and atomic `replace_my_list` revision/enqueue RPC.

**Addresses:** private Have/Want maintenance and LigaMagic CSV import with preview.

**Avoids:** BOM/Windows-1252 corruption, fuzzy false matches, per-row Scryfall calls/rate limits, unobservable partial imports, and raw CSV retention without purpose.

### Phase 3: Durable Bilateral Matching and Safe Discovery

**Rationale:** This is the first product-value release and the specified initial technical proof: two users can safely receive one correct, persisted opportunity after import. It must precede chat, ratings, and notifications.

**Delivers:** private match-work queue, scheduled private matcher, spatial and list indexes, `ST_DWithin` using the lesser radius, reciprocal oracle-ID intersection, block/self exclusion, canonical pair uniqueness, revision-aware upsert/withdrawal, safe match feed/detail projection, deterministic fixtures, concurrency/idempotency tests, and basic match status UI.

**Addresses:** matching eligibility, minimum disclosure, and the pilot's two-account success case.

**Avoids:** client-side discovery, N² UI-open scans, one-sided radius rules, duplicate/stale pairs, exact-distance leakage, and cross-account collection enumeration.

### Phase 4: Participant Workflow and Trust Safety

**Rationale:** Discovery becomes a useful, safe trade experience only when participants can mutually opt in and stop harmful contact. Do not invite unknown users before this phase passes adversarial UAT.

**Delivers:** interest and conversation gates on existing match participants, textual chat, cancel/confirm transitions, bilateral confirmation, bounded/private evaluation, server-enforced blocks, report cases with status/owner/context audit, rate limits, and moderation operating procedure.

**Addresses:** conversation, trade lifecycle, blocking, reporting, and post-trade feedback.

**Avoids:** arbitrary DMs, blocks that work only in the UI, report dead-ends, retaliatory public reputation, and unmoderated user-generated content.

### Phase 5: Pilot Readiness, Notifications, and Operations

**Rationale:** Push is not required to validate matching. Add it only once in-app state, authorization, and safety rules are reliable; finish the operational privacy controls needed for a real pilot.

**Delivers:** unread/in-app update state; opt-in, generic push using per-device tokens, event idempotency, receipt processing and stale-token cleanup; private Broadcast if live updates are justified; matcher/queue observability, retries/reconciliation, CI migration and race coverage, privacy notice, deletion/deactivation flow, data inventory/retention schedule, incident runbook, and pilot drills.

**Addresses:** missed-update mitigation and Android pilot hardening.

**Avoids:** lock-screen disclosure, duplicate/stale pushes, unauthorized deep links, abandoned queue failures, retention ambiguity, and unprepared incident response.

### Phase Ordering Rationale

- Privacy/RLS, authenticated identity, and private geo storage are dependencies for every cross-account feature; a polished client cannot repair a permissive database boundary.
- Catalog normalization must precede matching because `oracle_id` resolution is the durable identity that makes intersections deterministic and repairable.
- Queue-based matching is isolated as a core phase because it has distinct concurrency, spatial, and privacy invariants; it should be proved with synthetic fixtures before participant communication adds state.
- Safety is deliberately coupled to chat and trade lifecycle, not deferred behind growth features. Push and realtime follow durable in-app state instead of becoming an alternate, leaky source of truth.

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 1:** verify the exact Expo SDK 58/Supabase OAuth redirect and encrypted-session implementation on physical Android; turn LGPD retention/deletion and incident guidance into explicit, proportionate pilot policy.
- **Phase 2:** validate Scryfall bulk-data access, refresh/attribution/redistribution rules, actual LigaMagic fixture variants, and the project’s ambiguity-resolution policy.
- **Phase 3:** design and benchmark the private SQL matcher under actual schema/card-list sizes; decide its pg_cron cadence and pair-concurrency mechanism with query-plan evidence.
- **Phase 4:** define moderation ownership, report taxonomy, retention, appeal/escalation expectations, and whether feedback remains private/aggregated in the pilot.
- **Phase 5:** validate current Android/Expo push permission and receipt behavior on physical devices; conduct deletion and incident tabletop exercises before expanding access.

Phases with standard patterns (skip research-phase unless implementation context changes):

- **Client shell/navigation in Phase 1:** Expo Router, SecureStore, and Supabase OAuth browser-session patterns are documented; focus research on configuration validation rather than selecting alternatives.
- **RLS and PostGIS primitives in Phases 1 and 3:** official Supabase/PostGIS guidance supports the chosen boundaries; phase planning should concentrate on the project-specific policy/test matrix.
- **CSV parsing mechanics in Phase 2:** BOM-aware decode plus a standards-compliant parser is established; the uncertain part is the real LigaMagic data set, not parser selection.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Expo/Supabase/PostGIS choices and package compatibility were checked against official documentation; exact Scryfall ingestion behavior and CSV recovery fixtures require validation. |
| Features | MEDIUM | Product comparisons establish common trade/list patterns, while pilot priorities and moderation design are necessarily product judgement; no direct community interviews yet. |
| Architecture | MEDIUM | Official Supabase/PostGIS patterns strongly support RLS, private worker, `geography`, and idempotent queue design; matcher throughput and exact schema need implementation-level evidence. |
| Pitfalls | MEDIUM | Strong official Android, Supabase, PostGIS, Expo, LGPD/ANPD sources support the risks; moderation operations and notification volume are untested in this community. |

**Overall confidence:** MEDIUM

### Gaps to Address

- **Initial-community discovery expectations:** interview or test with the known Commander group before v1.x to validate acceptable radius, approximate-area wording, privacy comprehension, and whether “Tenho” is understood as trade inventory rather than a complete collection.
- **Scryfall source operations:** confirm direct bulk-data access, cadence, attribution, licensing/redistribution obligations, and a reproducible import/snapshot rollback process during Phase 2 planning.
- **LigaMagic input reality:** create synthetic golden fixtures from observed structural cases without committing real user CSVs; validate encoding, headers, quoted rows, quantities, and ambiguity frequency.
- **Moderation and data governance:** name the pilot moderator/incident owner, define report retention and account-deletion behavior, and obtain appropriate legal review before a broader release; research does not replace legal advice.
- **Pilot scale/performance:** establish acceptance budgets for queue age, matcher execution, and match correctness using synthetic data that approaches 500 accounts; defer extra infrastructure unless measurements require it.
- **Feedback/reputation:** keep ratings private/limited or defer public display until evidence and dispute handling policy exist.

## Sources

### Primary (HIGH confidence)

- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) — policies, grants, exposed views/functions, and authorization test expectations.
- [Supabase PostGIS guide](https://supabase.com/docs/guides/database/extensions/postgis) and [PostGIS `ST_DWithin`](https://postgis.net/docs/ST_DWithin.html) — geography storage, index-aware meter-based queries, and extension placement.
- [Expo documentation](https://docs.expo.dev/versions/latest/) and [Supabase Expo social sign-in](https://supabase.com/docs/guides/auth/quickstarts/with-expo-react-native-social-sign-in) — supported Android client, OAuth/deep-link, and native module patterns.
- [LGPD (Lei 13.709)](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm) and [ANPD incident guidance](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis) — data minimization, security, and incident considerations.

### Secondary (MEDIUM confidence)

- [Supabase Cron](https://supabase.com/docs/guides/cron), [Database Webhooks](https://supabase.com/docs/guides/database/webhooks), and [Realtime subscriptions](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes) — queue scheduling and appropriately scoped realtime/push architecture.
- [Deckbox getting started](https://deckbox.org/help/start), [Deckbox trade guidelines](https://deckbox.org/help/trade_guidelines), and [ManaTrove](https://manatrove.app/) — trade-list, import, conversation, and feedback expectations contrasted with C-Inder’s private model.
- [Android permission minimization](https://developer.android.com/privacy-and-security/minimize-permission-requests) and [Expo push documentation](https://docs.expo.dev/push-notifications/push-notifications-setup/) — permission and notification privacy/reliability controls.
- [Scryfall API FAQ](https://scryfall.com/docs/faqs/i-m-having-trouble-accessing-the-scryfall-api-or-i-m-blocked-17) — local snapshot direction and avoidance of repetitive live lookups.

### Tertiary (LOW confidence)

- npm release metadata recorded in STACK.md — corroborates package versions only; re-run `npx expo install` and validate the resolved lockfile when scaffolding.
- Scryfall bulk-data mechanics — the preferred official reference was inaccessible during research; validate before implementing catalog ingestion.

---
*Research completed: 2026-11-21*
*Ready for roadmap: yes*
