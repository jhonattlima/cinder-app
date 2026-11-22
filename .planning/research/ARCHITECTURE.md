# Architecture Research

**Domain:** Privacy-first local trading discovery for Magic: The Gathering players
**Researched:** 2026-11-21
**Confidence:** MEDIUM

## Standard Architecture

### System Overview

```
┌──────────────────────────── Expo / Android app ────────────────────────────┐
│ Expo Router screens · local CSV parser/preview · Supabase auth client       │
│ Secure session storage · no service key · never queries another user's data │
└─────────────────────┬─────────────────────────────┬────────────────────────┘
                      │ authenticated REST/RPC       │ OAuth deep-link return
┌─────────────────────▼─────────────────────────────▼────────────────────────┐
│ Supabase Auth + Data API                                                    │
│ Google identity → JWT (auth.uid) → RLS → owner-scoped tables / match feed   │
└─────────────────────┬──────────────────────────────────────────────────────┘
                      │ controlled mutations / internal SQL only
┌─────────────────────▼──────────────────────────────────────────────────────┐
│ PostgreSQL + PostGIS                                                        │
│ Public API-facing data: profile, own lists, scoped match feed               │
│ Private/internal data: exact point, import staging, work queue, matcher     │
│ PostGIS geography + GiST index; catalog keyed by Scryfall oracle_id         │
└───────────┬───────────────────────────────────────┬────────────────────────┘
            │ enqueue-only trigger                  │ pg_cron batch
┌───────────▼───────────────┐            ┌──────────▼────────────────────────┐
│ Matching work queue        │            │ Private matching procedure         │
│ deduplicated account work  │───────────►│ claims work, evaluates pairs,      │
│ retry metadata + revisions │            │ upserts/withdraws durable matches  │
└───────────────────────────┘            └───────────────────────────────────┘
```

This should remain a Postgres-centered modular monolith for the pilot and the expected first-year scale (about 500 accounts). The critical boundary is not an HTTP service layer: it is the database authorization boundary. Expo receives a normal Supabase user session and can read or mutate only the caller's data plus an intentionally minimized match projection. The database job, not the client, is the only component permitted to inspect two users' lists and geographic points together.

Keep canonical private inputs out of broad API responses. `user_locations`, import diagnostics/source rows, matching queue rows, and raw parsed list rows must not be selectable by another user. Prefer an internal schema (for example `private`) that is not exposed through the Data API for queue/staging/matcher objects. If user-owned list rows live in an exposed schema so the app can maintain them directly, enable RLS and give only the owner access; there must be no policy that grants discovery by card, nickname, or geography. Supabase says exposed tables require both grants and RLS policies, and policies are evaluated for every access. [Supabase RLS documentation](https://supabase.com/docs/guides/database/postgres/row-level-security) (MEDIUM; official source, verified through web search).

### Component Responsibilities

| Component | Responsibility | Typical implementation / hard boundary |
|-----------|----------------|------------------------------------------|
| Expo app | Google sign-in, local CSV decoding/preview, ambiguity resolution, profile/list UI, match feed | TypeScript + Expo Router. Holds user session only; never holds Supabase service credentials or executes match SQL. |
| Auth/session adapter | Starts OAuth, handles return deep link, restores/refreshes session | Supabase Auth plus Expo SecureStore (or Expo's documented SQLite local-storage setup). JWT identity is the authority for all client requests. |
| Import command API | Atomically replaces one caller's canonical Have/Wanted list after preview confirmation and creates work | A narrow RPC/transaction. Validates `auth.uid()`, normalized card IDs and quantities; does not retain the original CSV unless a specific support need is later approved. |
| Card catalog | Resolves only `Card (EN)` to a local Scryfall-derived card identity, preferably `oracle_id` | Read-only catalog maintained by migrations/admin process. Ambiguous or unmatched rows return a resolution state, not a guessed card. |
| Privacy-owned data | Stores a user's approximate discovery point/radius and canonical Have/Wanted rows | Owner-only RLS. `geography(Point, 4326)` is never included in a match view or RPC response. |
| Match queue and worker | Recomputes durable opportunities after relevant versions change | Enqueue is cheap/transactional; a private, scheduled SQL batch is the sole cross-account reader. |
| Match projection | Supplies participants with a safe, persistent opportunity and actions | Participant-only RLS. Stores no coordinates and only the smallest card evidence needed for the recipient's discovery experience. |
| Safety layer | Blocks/reports, suppresses prohibited pairs, retains audit metadata | Owner/action-scoped RLS; matcher excludes blocked pairs before writing an opportunity. |

### Recommended Project Structure

```
app/
├── (auth)/                       # Google sign-in and OAuth return screens
├── (tabs)/                       # My lists, matches, profile
└── import/                       # Preview, row resolution, confirmation
src/
├── features/
│   ├── auth/                     # Supabase session and redirect handling
│   ├── imports/                  # decoder, CSV parser, normalization, preview state
│   ├── lists/                    # own-list queries and replace command
│   ├── location/                 # permission + approximate-point input only
│   └── matches/                  # safe match-feed projection and participant actions
├── lib/
│   ├── supabase.ts               # client initialized with secure session storage
│   └── validation/               # shared client command/input validation
└── types/                         # generated database types and domain DTOs
supabase/
├── migrations/                   # schemas, tables, indexes, RLS, functions, cron
├── tests/                         # pgTAP: RLS, matcher, idempotency, block cases
└── seed.sql                       # fictional cards, points, and accounts only
```

The client is organized by user-facing feature so the CSV pipeline cannot become a generic privileged data client. Database migrations own all authorization and matching rules; generated types can describe APIs but must not replace server-side validation or RLS tests.

## Architectural Patterns

### Pattern 1: Owner-scoped data plus a deliberately minimized match projection

**What:** Separate raw list/location tables from `match_opportunities` and a participant-facing scoped-card projection. A user can update and view their own inputs. They may read a match only when their UUID is one of its two participants; the returned shape has a match ID, counterpart alias, status, and narrowly relevant card evidence/counts—not the counterpart's list, radius, point, email, or exact distance.

**When to use:** Always for C-Inder. A direct list search would make a private collection enumerable and breaks the product promise even if the UI simply hides it.

**Trade-offs:** The matcher and migrations are more involved than client-side filtering, and results may be eventually consistent by one batch interval. In exchange, every client—including a modified app—receives the same hard database boundary.

Suggested data classes and policies:

| Data class | Client access | Worker access | Notes |
|------------|---------------|---------------|-------|
| `profiles` (alias, non-sensitive settings) | owner write; only approved display fields in counterpart projection | read | Do not use `auth.users` metadata as mutable profile authority. |
| `user_locations` (`geography`, radius, revision) | owner read/write only | read | No counterpart SELECT and no location-derived column in a public view. |
| `list_items` / `list_versions` | owner CRUD or replace-RPC only | read | `(owner_id, list_kind, oracle_id)` is unique; quantity is positive. |
| import staging/errors | owner during draft only | optional read | Delete/expire after commit; do not log raw CSV content. |
| `match_work` | no client access | claim/update only | Internal schema, no Data API grant. |
| `match_opportunities`, `match_card_evidence` | participants only | write | Evidence must be direction-specific: show A only cards A seeks that B offers, never B's whole list. |
| `blocks`, `reports` | reporter/blocker only as appropriate | read for exclusion | Blocking must immediately suppress current/future match visibility. |

Do not create a default view over protected tables: Supabase documents that views can bypass underlying RLS unless made `security_invoker` (Postgres 15+) or otherwise protected. [RLS view and function guidance](https://supabase.com/docs/guides/database/postgres/row-level-security) (MEDIUM; official source, verified through web search).

### Pattern 2: SQL-side bilateral geospatial predicate

**What:** Store the private approximate point as `extensions.geography(Point, 4326)` and the opted-in radius in meters. The matcher calculates candidate eligibility only internally:

```sql
-- Executed only inside the private matching procedure.
extensions.st_dwithin(
  a.location,
  b.location,
  least(a.discovery_radius_m, b.discovery_radius_m)
)
```

The predicate is necessary but not sufficient: require distinct account IDs, active discovery settings, no block in either direction, current list versions, and at least one allowed directional card overlap. A unique ordered pair such as `(participant_low_id, participant_high_id)` with a check constraint prevents A↔B and B↔A duplicates.

**When to use:** On list, location, radius, activation, or block changes. Never use a client-provided distance or a point returned to the device as the authority.

**Trade-offs:** `geography` gives meter-based semantics suitable for user-selected radii, rather than unsafe degree calculations; it requires PostGIS and index maintenance. Add a GiST index on the point and normal B-tree indexes for list joins and participant lookup. `ST_DWithin` on `geography` accepts meters and makes an index-aware bounding-box comparison. [PostGIS ST_DWithin](https://postgis.net/docs/ST_DWithin.html) and [Supabase PostGIS guide](https://supabase.com/docs/guides/database/extensions/postgis) (MEDIUM; official sources, verified through web search).

### Pattern 3: Transactional outbox-style matching queue and idempotent pair upsert

**What:** Mutations do only bounded work in their transaction: update the owner input, increment an owner discovery/list revision, and `INSERT ... ON CONFLICT` an account into `private.match_work`. A trigger must enqueue; it must not synchronously scan other accounts, call HTTP, or generate matches.

A scheduled private procedure claims a small batch with `FOR UPDATE SKIP LOCKED`, recomputes each affected account against eligible candidates, then writes pair results in the same transaction. Use `pg_cron` initially; it can run database functions with no network hop and retains job-run history. [Supabase Cron](https://supabase.com/docs/guides/cron) (MEDIUM; official source, verified through web search).

```sql
-- Conceptual pair identity; the actual procedure also validates current revisions.
insert into public.match_opportunities (
  participant_low_id, participant_high_id,
  low_input_revision, high_input_revision, state, refreshed_at
)
values ($1, $2, $3, $4, 'eligible', now())
on conflict (participant_low_id, participant_high_id) do update
  set low_input_revision = excluded.low_input_revision,
      high_input_revision = excluded.high_input_revision,
      state = excluded.state,
      refreshed_at = excluded.refreshed_at
  where (match_opportunities.low_input_revision,
         match_opportunities.high_input_revision)
        is distinct from
        (excluded.low_input_revision, excluded.high_input_revision);
```

**Idempotency requirements:**

1. Canonicalize pair order and give the pair a database unique constraint; never deduplicate in Expo memory.
2. Include both participants' input revisions (or a deterministic eligibility fingerprint) in every result. A retry may repeat work but cannot create another opportunity.
3. Claim queue rows atomically, record attempt/error/next-at, and leave failed work retryable. A later revision enqueues again, so stale work is harmless only if the procedure re-reads current state before committing.
4. Serialize a pair update when two account jobs overlap—by deterministic pair locking/advisory transaction locking, or by a single conflict-safe upsert plus revision-aware stale withdrawal. Test the A-then-B and B-then-A races.
5. Reconcile/withdraw stale matches in the same revision-aware transaction. A relationship that no longer passes distance, overlap, or block checks must cease to be visible; it must not be deleted if an audit/state transition needs preservation.

Use an Edge Function only later for work that truly leaves Postgres (notifications, moderated content, third-party sync). Database webhooks are asynchronous trigger wrappers and can call Edge Functions, but do not confer exactly-once delivery; background functions likewise need retries. They are not a substitute for a durable idempotency key. [Database Webhooks](https://supabase.com/docs/guides/database/webhooks) and [Background Tasks](https://supabase.com/docs/guides/functions/background-tasks) (MEDIUM; official sources, verified through web search).

### Pattern 4: Narrow privileged database functions

**What:** Keep user-facing mutations few: for example `replace_my_list`, `set_my_discovery_area`, `mark_match_interest`, and `block_account`. The client supplies domain inputs, and each function establishes the caller from `auth.uid()` rather than accepting an owner UUID. The private matcher has no public `EXECUTE` grant and is invoked only by Cron/admin context.

**When to use:** For multi-row atomic operations (list replacement + revision + enqueue) and state transitions involving a match pair.

**Trade-offs:** RPCs require tests and migration discipline, but eliminate client-side partial writes. Prefer ordinary invoker functions plus RLS where possible. If a `SECURITY DEFINER` function is essential, put it in an unexposed schema, pin `search_path` to empty, schema-qualify objects, minimize grants, and never trust a passed account ID. Supabase specifically warns that exposed security-definer functions are callable with creator privileges. [Supabase RLS function guidance](https://supabase.com/docs/guides/database/postgres/row-level-security) (MEDIUM; official source, verified through web search).

## Data Flow

### Authentication and session flow

```
User taps Google sign-in
  → Expo opens OAuth session with custom app scheme
  → provider / Supabase Auth redirects to the registered app URL
  → app exchanges/sets Supabase session in encrypted device storage
  → every Data API/RPC request carries user JWT
  → Postgres derives auth.uid() and enforces grants + RLS
```

Configure a custom URL scheme and allow-list its redirect in Supabase Auth. Expo documents storing device key-value secrets with SecureStore, while Supabase documents the mobile deep-link return/session exchange. [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/), [Expo with Supabase](https://docs.expo.dev/guides/using-supabase/), and [Supabase native deep linking](https://supabase.com/docs/guides/auth/native-mobile-deep-linking) (MEDIUM; official sources, verified through web search). The session store improves confidentiality at rest but never replaces RLS.

### Import-to-match flow

```
LigaMagic CSV (device only)
  → decoder handles BOM / declared fallback encoding
  → parser extracts only Card (EN), kind and quantity
  → local catalog lookup + user ambiguity preview
  → replace_my_list(resolved oracle_ids, expected revision)
  → transaction: validate owner, replace canonical rows, increment revision,
                 enqueue owner (unique work key)
  → immediate response: committed version / pending-match status
  → scheduled matcher claims queue, reads private inputs, checks cards + distance + blocks
  → pair-keyed upsert/withdraw of safe match projections
  → participant RLS exposes only the resulting feed
```

The raw file should remain device-local after confirmation. If server-side staging is required to support multi-step resolution, scope it to the owner, expire it, and store neither raw location nor raw CSV in logs/error telemetry. The import service should reject unrecognized card names until a person resolves them; a fuzzy match must be a suggestion, not a silent canonical write.

### Match refresh and bilateral radius flow

```
location/list/radius/active/block change
  → owner-scoped transaction increments discovery revision + queues owner
  → worker locks work item and snapshots current owner revision
  → joins private list overlaps + candidate active locations
  → ST_DWithin(pointA, pointB, LEAST(radiusA, radiusB))
  → removes blocked/self pairs; computes limited directional evidence
  → locks/upserts canonical pair and revision stamps
  → participant-only match feed changes (never coordinates or full lists)
```

The product rule is exactly `distance ≤ min(radius A, radius B)`. Persist an opportunity, not a distance; even a precise distance can be a location side channel over repeated updates. If UX needs proximity language, generate broad, non-sensitive buckets only after a separate privacy review, and do not use them in filtering.

### Authorization boundaries

| Boundary | Allowed | Forbidden / enforcement |
|----------|---------|-------------------------|
| Device → Supabase | Authenticated user token, anon key, app deep link | Service-role key, direct SQL credentials, background location tracking. |
| User → own input | Own profile, own approximate point/radius, own list drafts/canonical rows | Any selection by another account, card name, or proximity. `owner_id = (select auth.uid())` policies plus explicit grants. |
| User → match feed | Rows where `auth.uid()` is a participant; limited counterpart alias and scoped evidence | Coordinates, radius, email, raw list rows, queue state, another user's reports/blocks. |
| Matching procedure | Read all needed private data, write safe projections | Public execution. Internal schema, no client grant, scheduled/admin caller only. |
| Moderation/support | Least-privileged reviewed workflow | Reusing a client service role or bypassing audit. Not part of initial mobile client. |

Test this boundary as an adversarial matrix: owner/non-owner/anonymous selects and writes; both match participants; a third authenticated user; blocked users; and attempts to invoke every exposed RPC with a forged UUID. Supabase provides pgTAP-oriented RLS testing guidance and recommends separate policies per operation. [Supabase RLS testing guidance](https://supabase.com/docs/guides/database/postgres/row-level-security) (MEDIUM; official source, verified through web search).

## Suggested Build Order and Phase Implications

1. **Database privacy foundation.** Enable PostGIS in the `extensions` schema; create accounts/profile, own location/radius, canonical list, catalog, block, and match tables; add constraints, GiST/B-tree indexes, explicit grants, RLS, and pgTAP tests. This phase must prove that a non-owner cannot select another list or point before any UI is trusted.
2. **Android identity and private-input vertical slice.** Implement Expo Google OAuth/deep-link return, secure session persistence, profile/discovery-area editing, and a fictional-data RLS smoke test. Do not begin matching until OAuth identity maps reliably to `auth.users.id`.
3. **CSV import and catalog resolution.** Build decode/parse/preview/ambiguity handling and the atomic `replace_my_list` RPC. Validate an import can update only its owner, produces canonical `oracle_id` rows, and enqueues work exactly once per changed revision.
4. **Durable bilateral matching.** Add the queue trigger, private scheduled worker, pair uniqueness/revision stamps, PostGIS bilateral predicate, block suppression, safe match projection, and deterministic fixtures for the required two-account case. This is the first end-to-end product-value release.
5. **Participant workflows and safety.** Add interest, conversation, report/block, confirmation, and rating as separate state transitions that read only an existing participant match. Re-run/reconcile matching when blocks or eligibility change.
6. **Operations hardening.** Add cron/run observability, queue retry/dead-letter alerting, privacy log review, CI migrations + RLS/matcher race tests, and a bounded reconciliation job. Notifications may be introduced here behind the same idempotency model.

The ordering deliberately makes privacy and identity prerequisites of import, and makes durable match semantics prerequisite to chat/reputation. An MVP that builds a chat before proving pair uniqueness, RLS isolation, and bilateral geospatial matching would validate the wrong system.

## Scaling Considerations

| Scale | Architecture adjustments |
|-------|--------------------------|
| 0–1k users | One Postgres database, private SQL matcher, small Cron batches, GiST geography index, and queue metrics are sufficient. Prefer correctness/reconciliation over immediate matching. |
| 1k–100k users | Partition/restrict candidate scans by active status and geography index; process bounded queues; retain revision-based outcomes; observe query plans and queue age. Consider coarse geospatial prefiltering only inside the worker. |
| 100k+ users | Separate notification/analytics from transactional matching, partition operational history, and introduce rate-limited regional work partitioning. Do not split the authorization source of truth without a demonstrated bottleneck. |

**First bottleneck:** repeated all-user list joins after imports. Fix with canonical card IDs, owner/list/card B-tree indexes, active eligibility prefilters, and bounded queue batches—not an external search index that exposes holdings.

**Second bottleneck:** job backlog or concurrent refresh races. Fix with `SKIP LOCKED`, revision-aware retries, idempotent pair upserts, worker metrics, and periodic reconciliation.

## Anti-Patterns

### Anti-Pattern 1: Client-side discovery or a permissive “search cards near me” policy

**What people do:** Let a mobile query join all lists/locations then hide fields in the UI.

**Why it's wrong:** A modified client can enumerate private collections and infer location. UI concealment is not authorization.

**Do this instead:** Allow direct access only to owner inputs and participant-safe match projections. Perform all cross-account joins in an internal matcher.

### Anti-Pattern 2: Matching inside import/location triggers

**What people do:** Recompute every possible pair synchronously in an `INSERT`/`UPDATE` trigger.

**Why it's wrong:** User saves become slow, retries are unclear, and concurrent imports create duplicate/stale results or transaction contention.

**Do this instead:** Transactionally enqueue a revision, then use a scheduled idempotent worker and reconciliation.

### Anti-Pattern 3: SECURITY DEFINER as a shortcut around RLS

**What people do:** Expose a privileged public RPC that accepts an arbitrary user ID or leaves `search_path` mutable.

**Why it's wrong:** It turns one authorization mistake into cross-account disclosure or privilege escalation.

**Do this instead:** Use invoker + RLS for owner operations; restrict privileged functions to a private schema, fixed search path, minimal grants, and an internal caller.

### Anti-Pattern 4: Persisting location-derived detail in the feed or logs

**What people do:** Store exact distance, coordinate pairs, raw geocoding responses, or verbose matcher debug payloads with a visible match.

**Why it's wrong:** Repeated results can triangulate a person, and telemetry becomes an unplanned sensitive-data store.

**Do this instead:** Persist eligibility and revision stamps; keep any operational diagnostics access-controlled, redacted, and short-lived.

## Integration Points

### External Services

| Service | Integration pattern | Notes |
|---------|---------------------|-------|
| Google OAuth via Supabase Auth | Expo browser auth session → custom/deep link → Supabase JWT | Register production and development redirect URLs. Apple sign-in needs a separate decision before iOS release. |
| Scryfall catalog snapshot | Admin/migration-managed local catalog imported into Postgres | It is a reference dataset, not a client-side authority. Cache `oracle_id`; retain printed-name normalization/ambiguity records. |
| LigaMagic CSV | User-selected local file → parse/preview → normalized mutation | No link syncing or third-party credentials in MVP. Respect encoding edge cases before parser assumptions. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Import module ↔ list persistence | `replace_my_list` RPC | Atomic replacement/revision/queue; caller identity comes from JWT. |
| Input tables ↔ matcher | database enqueue plus private SQL read | No public trigger payload or Edge HTTP required for matching. |
| Matcher ↔ feed | constrained projection tables | One canonical pair; participant policies enforce delivery boundary. |
| Block/report ↔ matcher | revision/enqueue and predicate | A new block makes both current and future pair discovery unavailable. |
| Expo ↔ all data | Supabase client using user JWT | Generated TypeScript types are convenience, not access control. |

## Sources

- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) — MEDIUM (official source reached through web search; grants, policies, views, security-definer precautions, pgTAP guidance)
- [Supabase: PostGIS geo queries](https://supabase.com/docs/guides/database/extensions/postgis) — MEDIUM (official source reached through web search; dedicated extension schema, `geography`, GiST)
- [PostGIS: ST_DWithin](https://postgis.net/docs/ST_DWithin.html) — MEDIUM (official source reached through web search; geography/meter semantics and index-aware predicate)
- [Supabase: Cron](https://supabase.com/docs/guides/cron) and [Database Webhooks](https://supabase.com/docs/guides/database/webhooks) — MEDIUM (official sources reached through web search; scheduled SQL and asynchronous trigger/webhook behavior)
- [Expo: Using Supabase](https://docs.expo.dev/guides/using-supabase/), [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/), and [Supabase native mobile deep linking](https://supabase.com/docs/guides/auth/native-mobile-deep-linking) — MEDIUM (official sources reached through web search; device session storage and OAuth return flow)

---
*Architecture research for: C-Inder*
*Researched: 2026-11-21*
