# Pitfalls Research

**Domain:** Privacy-first local Magic: The Gathering trade matching for Android
**Researched:** 2026-11-21
**Confidence:** MEDIUM — findings are cross-checked against primary Android, Supabase, PostGIS, Scryfall, Expo, and Brazilian government sources; marketplace-moderation implementation details remain product judgement.

## Critical Pitfalls

### Pitfall 1: Treating an approximate pin or a match result as non-sensitive

**What goes wrong:** Exact coordinates, a reverse-geocoded address, radius, or enough distance/match metadata to triangulate a player leaks through a client query, RPC result, log, analytics event, push body, screenshot, or a chat message. A small local player pool makes re-identification much easier than the UI suggests.

**Why it happens:** The app stores a location field then exposes a convenient `profiles` view or returns both positions to calculate distance on the device. “Approximate” is mistaken for anonymous, and exact location is retained after it is no longer needed.

**How to avoid:** Store the private point only in a protected table; never select it to the mobile client or the other participant. Compute eligibility server-side with `ST_DWithin(geography, geography, least(radius_a, radius_b))`, and return only the minimum match projection (opaque match ID, nickname, mutual card opportunity, and coarse eligibility). Default to user-entered approximate area or Android coarse location, allow permission denial, do not request background/fine location, and document a retention/deletion path. Treat card lists plus nearby location as personal data under the LGPD minimization and security principles.

**Warning signs:** A React Native screen receives latitude/longitude, raw radius, `ST_Distance`, map URLs, or another player’s list ID; logs contain coordinates; a developer can infer a home/work location from two changing radii.

**Detection:** Add contract tests asserting that authenticated clients cannot `SELECT` location tables/views or invoke location-returning RPCs; inspect API schemas and push payload fixtures for coordinate/address/card-name fields; run a two-account triangulation test before pilot access.

**Phase to address:** Phase 1 — Private data foundation; verify again in Phase 3 matching and Phase 5 release hardening.

---

### Pitfall 2: RLS that protects direct tables but not views, RPCs, or privileged functions

**What goes wrong:** A policy protects a list table, yet an exposed view, broad grant, or `SECURITY DEFINER` matcher lets any authenticated account enumerate private collections, messages, blocks, reports, or location-derived matches. Fixing this late means breaking the data/API model after clients depend on it.

**Why it happens:** Developers rely on client-side filtering, write `USING (true)` for speed, expose a view without `security_invoker`, or place a privileged function in an API-exposed schema. Security is evaluated only with the owner account, not two adversarial authenticated accounts.

**How to avoid:** Enable RLS and explicit grants on every exposed table; grant no direct access to raw locations or other users’ list rows. Use operation-specific policies with both `USING` and `WITH CHECK`. Put privileged helpers in a non-exposed schema, pin `search_path = ''`, schema-qualify all relations, restrict `EXECUTE`, and expose one narrow RPC that creates/recomputes matches without returning source data. Use `security_invoker` for any exposed view. Test owner, matched participant, blocked participant, unrelated user, and anonymous user on every table/RPC.

**Warning signs:** The app needs an admin/service-role key; a view works even after RLS is enabled; an RPC returns more fields than its screen needs; one permissive policy covers all operations.

**Detection:** pgTAP/Supabase database tests run in CI for positive and negative cross-account cases; migration review rejects exposed `SECURITY DEFINER` functions, views without `security_invoker`, and `public`/`authenticated` grants on private tables.

**Phase to address:** Phase 1 — Private data foundation, before any mobile integration.

---

### Pitfall 3: Implementing one-sided, stale, or duplicate matching

**What goes wrong:** C-Inder shows a match when only one user is in range, creates duplicate opportunities after each import, preserves an opportunity after a list/radius/block changes, or lets users infer someone’s inventory from repeated match churn. The product’s core promise becomes unreliable.

**Why it happens:** Matching is implemented as a client query or a simple distance predicate (`distance <= A.radius`) without canonical pair ordering, input versions, lifecycle/status, block filtering, and transactional upsert semantics.

**How to avoid:** Make one server-side, idempotent matching command the source of truth. Require `distance <= least(radius_a, radius_b)`, distinct account IDs, an active mutual want/have intersection keyed by canonical `oracle_id`, no active block either direction, and canonical participant ordering (`least(user_a,user_b)`, `greatest(...)`) protected by a unique index. Version or timestamp imports, preferences, and locations; recompute/invalidate matches when any input changes. Return a privacy-safe opportunity summary, not the intersection of entire lists.

**Warning signs:** Results differ by which user ran the search; repeated imports grow match count; changing radius/list does not remove a match; background jobs can run concurrently with user edits.

**Detection:** Deterministic fixture matrix covering reciprocal/non-reciprocal wants, boundary distance, self-match, block both directions, re-import, list deletion, and concurrent recomputation. In production, monitor unique-pair violations, stale-source-version matches, and match creation/removal rates per import.

**Phase to address:** Phase 3 — Bilateral matching (its acceptance suite is the MVP’s primary technical proof).

---

### Pitfall 4: Silent CSV/card-catalog misidentification

**What goes wrong:** Quoted fields, UTF-8 BOM/Windows-1252 bytes, duplicate English card names, split/adventure/transform cards, localized naming, or a changing catalogue turn a user’s imported `Tenho`/`Procuro` list into wrong matches. A bad import silently tells two people that a trade is possible when it is not.

**Why it happens:** The importer assumes UTF-8 and a fixed column order, maps every name by a fuzzy first result, discards raw rows, or calls Scryfall live once per row. Normalizing to printing IDs can also make same-game-object cards fail to match.

**How to avoid:** Treat the LigaMagic CSV parser as an explicit compatibility boundary: detect/decode BOM and allowed legacy bytes, parse real CSV quoting, require `Card (EN)`, show row-level preview/errors, and never auto-choose ambiguous results. Keep raw source row plus import batch/version, normalized quantity/list type, mapping state, and an explicit user resolution. Ship a versioned local Scryfall-derived catalogue; match only resolved canonical `oracle_id` values when that is the stated product identity. Use bulk data/controlled refresh, not per-row online lookups; preserve source evidence to repair catalogue changes.

**Warning signs:** Many rows become “unknown”; accented/punctuated names change; import success has fewer resolved quantities than input; an import can complete with zero visible diagnostics; Scryfall 429s appear.

**Detection:** Golden fixtures for BOM, Windows-1252, embedded commas/quotes/newlines, duplicate/ambiguous names, quantities, and malformed headers. Report import metrics (total/resolved/ambiguous/rejected) and require the user to see unresolved rows before activating a batch.

**Phase to address:** Phase 2 — Catalogue and safe CSV import, before matching consumes real data.

---

### Pitfall 5: Treating chat, blocking, reporting, and ratings as optional polish

**What goes wrong:** An unwanted participant can still see new matches or message after being blocked; reports disappear without a case/status; harassment, scam attempts, or doxxing escalate through chat; retaliatory ratings become public assertions. This is unsafe for the first interaction with strangers and undermines Android distribution expectations for user-generated content.

**Why it happens:** Product flow is modeled only as “two users can chat,” while block/report are UI flags. There is no server-side relationship gate, moderation owner, evidence retention rule, report taxonomy, or decision audit trail.

**How to avoid:** Build a minimal safety system with the first chat release: a bilateral `blocks` relation that suppresses candidate matching, existing-match visibility, notifications, and message writes; an in-app report form with category/free text, immutable reporter/target/context snapshot, status, and a named pilot moderator queue; and a documented response/escalation path. Make conversation and ratings accessible only to both match participants; rate limits and idempotency prevent spam. Keep ratings private/aggregated or defer public reputation until abuse policy and dispute handling exist—do not claim a score is a verified transaction history.

**Warning signs:** Blocked users keep receiving pushes or seeing an old thread; a report reaches only email/logs; there is no person/account responsible for pilot review; a rating can be submitted without a confirmed negotiation state.

**Detection:** Two-account adversarial UAT: block before/after match and attempt read/write/push; submit every report category and confirm a moderator can act/audit it; fuzz message authorization with a third account. Audit weekly that open reports have an owner and status.

**Phase to address:** Phase 4 — Participant communication and trust safety. Do not invite unknown users before this phase is complete.

---

### Pitfall 6: Putting private match context in unreliable push notifications

**What goes wrong:** Lock-screen notifications expose a card sought, nickname, nearby status, or chat text; an at-least-once delivery creates duplicate alerts; stale/unregistered tokens continue to receive requests; notification taps reveal a deleted/blocked conversation.

**Why it happens:** Notification is treated as a UI convenience, not an external disclosure channel with best-effort delivery and token lifecycle. A database trigger sends immediately without an authorization recheck or receipt processing.

**How to avoid:** Make in-app state authoritative and push a generic, non-sensitive hint only (for example, “You have an update in C-Inder”). On tap, refetch authorization and current status. Store token per device with consent and timestamps; register/update when the token rolls, process Expo receipts, deactivate `DeviceNotRegistered` tokens, deduplicate by domain event/device, and re-check block/match state in the server-side delivery job. Ask notification permission contextually, not during onboarding.

**Warning signs:** Payload fixtures include card names, location, or message text; the same event yields several alerts; invalid-token errors accumulate; a tapped push opens an unauthorized screen.

**Detection:** Device tests on locked screen, duplicate-event integration tests, receipt-processing tests with invalid tokens, and telemetry for send/ticket/receipt failures without storing notification content.

**Phase to address:** Phase 5 — Notifications and pilot hardening, after the in-app match/chat flows are reliable.

---

### Pitfall 7: No deletion, retention, or incident-ready path for private lists and location

**What goes wrong:** A player cannot remove their account/list/location or understand what remains in matches, reports, backups, analytics, and push tokens. A compromised database or mistaken export has no inventory, containment plan, or communication owner.

**Why it happens:** Pilot data is mistaken for disposable, audit/diagnostic logs absorb raw payloads, and “soft delete forever” is chosen without a retention purpose. Legal compliance is deferred until scale despite sensitive context being present on day one.

**How to avoid:** Publish a short, truthful in-app privacy notice that identifies purposes, stored categories, controls, retention, and contact path; collect only data needed for matching. Design deletion/deactivation with cascading removal from active matching and device tokens, while specifying narrowly justified safety-report/audit retention. Use fixture-only repository data, access-controlled production operations, backup/restore ownership, and an incident runbook with roles, evidence capture, containment, and LGPD risk-assessment/notification decisions.

**Warning signs:** There is no account deletion or data export/support path; production coordinates appear in developer tools/analytics; nobody can name retention periods or incident owner; real CSVs are requested for Git.

**Detection:** Quarterly deletion drill using a synthetic account, repository secret/PII scanning, data-inventory review for every table/event/log, and a tabletop incident exercise before expanding beyond the known community.

**Phase to address:** Phase 1 — privacy baseline; Phase 5 — pilot readiness verification.

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|---|---|---|---|
| Client-side filtering of other players’ lists/locations | Fast prototype | Irreversible privacy boundary breach and API redesign | Never |
| One broad `authenticated` RLS policy or service key in app | Less SQL initially | Cross-account data leak | Never |
| Fuzzy auto-resolution of every CSV name | High apparent import success | Wrong trades, unrepairable trust loss | Never for ambiguous rows |
| Rebuild all user-pair matches on every UI open | Easy demo | N² scans, inconsistent results, existence leakage | Only synthetic four-user spike, never pilot |
| Public reputation score after a single interaction | Visible trust signal | Retaliation, brigading, moderation debt | Defer beyond MVP |
| Push content with match/card/chat details | Higher engagement | Lock-screen disclosure and stale authorization | Never |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|---|---|---|
| LigaMagic CSV | Assume UTF-8/simple comma split and fixed data quality | Parse quoted CSV; decode BOM/expected legacy bytes; validate `Card (EN)`; preview row outcomes and preserve raw batch rows. |
| Scryfall catalogue | Call card API for every import row/retry through 429 | Maintain a versioned local catalogue/bulk refresh; cache mappings; respect rate limits; require resolution for ambiguity. |
| Supabase/PostgREST | Expose tables/views/RPCs and rely on hidden UI controls | Explicit grants plus RLS; private raw tables; narrow RPC projection; security-invoker views; pgTAP cross-user tests. |
| PostGIS | Use geometry degrees or `ST_Distance` full scans | Store/cast to `geography`, use meters and indexed `ST_DWithin`; enforce the bilateral `least(radius)` rule server-side. |
| Expo/FCM push | Treat token as permanent and push as exactly once | Consent-aware device tokens, token-roll updates, receipt processing, invalid-token cleanup, idempotent generic notifications. |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|---|---|---|---|
| Cartesian comparison of all accounts and all list rows | Matching gets slower after imports; database CPU spikes | Index geography and match keys; use spatial candidate filtering then normalized intersection; persist/upsert only changed pairs | Can be noticeable well before 500 users if collections are large or matching runs synchronously |
| RLS predicates without indexes | Mobile list/match reads slow as accounts grow | Index each `user_id`/participant/status column used by policies; inspect query plans | Often appears first when test data becomes multi-account, not at one-user development |
| Per-row catalogue network lookup | Import waits, errors/rate limits, non-deterministic results | Versioned local catalogue and bulk refresh | Any moderately sized import or several concurrent users |
| Fan-out notification per recompute | Battery/noise complaints, duplicate alerts | Generate domain events only for meaningful state changes; per-device idempotency and receipts | As soon as list edits/reimports become frequent |

## Security Mistakes

| Mistake | Risk | Prevention |
|---|---|---|
| Client can query another account’s raw list or private point | High: inventory/location disclosure | Negative RLS/RPC tests from unrelated and blocked accounts; only return approved match projection. |
| Exposed `SECURITY DEFINER` function or non-invoker view | High: bypasses RLS | Private schema, fixed empty `search_path`, qualified names, least privilege, security review/migration lint. |
| Block is only a UI state | High: stalking/continued contact | Enforce block relationship in matching, reads, writes, and notification job. |
| Chat/report text or location in push/log/analytics payload | High: third-party/lock-screen disclosure | Data-minimized generic payloads; structured logging redaction; access controls and retention. |
| Production CSV/location fixtures committed or copied to dev tools | High: permanent disclosure | Synthetic fixtures only; ignore patterns, secret/PII scan, restricted production exports. |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---|---|---|
| Permission prompt at first launch with no explanation | Users deny and matching appears broken | Explain private approximate-area use at the moment it improves matching; allow manual approximate area and later changes. |
| “Import complete” hides unresolved card rows | User believes a wanted/have card is matched when it was ignored/wrong | Show resolved/ambiguous/rejected counts, row reasons, and activation only for confirmed rows. |
| Match appears as a guarantee of a trade | Wasted/unsafe contact when availability differs | Label as an opportunity; show only mutually relevant card summary; support decline/block/report. |
| Notification previews reveal cards or message text | Privacy loss in public/shared-device contexts | Generic opt-in alerts and full authorization/state check after opening. |
| Rating implies verified transaction | False trust and retaliation | Tie any feedback to explicit confirmation; keep it minimal/private in MVP or defer it. |

## Looks Done But Isn't Checklist

- [ ] **Location matching:** exact coordinates, radii, distances, and address-like derived data are absent from all client/API/push/log contracts; bilateral boundary-distance test passes.
- [ ] **RLS/RPC:** unrelated, blocked, anonymous, and deleted/deactivated accounts have negative tests for every table, view, RPC, and storage path.
- [ ] **CSV import:** BOM, Windows-1252, quotes/newlines, missing `Card (EN)`, ambiguity, and re-import fixtures have visible deterministic outcomes.
- [ ] **Match lifecycle:** canonical pair uniqueness, self-match exclusion, bidirectional blocks, source-version invalidation, and concurrent recompute tests pass.
- [ ] **Safety:** a report becomes a case with owner/status; a block immediately stops read/write/match/push; moderator action is auditable.
- [ ] **Notifications:** payloads contain no sensitive context; permission denial, token rollover, receipt errors, duplicate delivery, and stale deep links are handled.
- [ ] **Pilot privacy:** synthetic-only repository data, user deletion path, data inventory, and incident owner/runbook are verified.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---|---|---|
| Location/list exposure | HIGH | Disable affected API/RPC/push path; rotate credentials/revoke grants; preserve audit evidence; assess incident/notification obligations; patch and independently re-test negative access. |
| Incorrect card normalization/matches | MEDIUM | Freeze affected import batch; keep raw rows; correct catalogue mapping; recompute idempotently; notify only affected pilot users. |
| Duplicate/stale matches | MEDIUM | Pause job; deduplicate by canonical pair/source version; invalidate stale statuses; replay from current inputs; add concurrency regression test. |
| Block/report failure | HIGH | Disable contact/matching for implicated accounts; preserve report evidence; manual moderation; patch all enforcement points and run adversarial UAT. |
| Push leak/duplicate | MEDIUM | Stop job/rotate provider access token if needed; remove bad device tokens; send no corrective sensitive alert; patch payload/event idempotency and verify receipts. |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---|---|---|
| Location re-identification/disclosure | Phase 1 — Private data foundation | No client location access plus two-account triangulation/API contract tests. |
| RLS/view/RPC privilege bypass | Phase 1 — Private data foundation | CI pgTAP negative access matrix and migration security review. |
| CSV/catalogue corruption | Phase 2 — Catalogue and safe CSV import | Golden file suite and visible row-level import reconciliation. |
| One-sided/stale/duplicate matching | Phase 3 — Bilateral matching | Deterministic two-user fixture matrix and idempotency/concurrency tests. |
| Unsafe chat, blocks, reports, ratings | Phase 4 — Communication and trust safety | Adversarial block/report/moderator UAT across read/write/push. |
| Notification privacy/reliability | Phase 5 — Notifications and pilot hardening | Physical-device lock-screen tests, receipt/error handling, stale-link authorization. |
| Deletion/retention/incident unpreparedness | Phases 1 and 5 | Synthetic-account deletion drill, data inventory, and tabletop incident exercise. |

## Sources

- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) — MEDIUM confidence (official documentation; independently checked against functions/views guidance).
- [Supabase: Database functions](https://supabase.com/docs/guides/database/functions) and [Database views](https://supabase.com/docs/guides/database/views) — MEDIUM confidence (official documentation).
- [PostGIS: `ST_DWithin`](https://postgis.net/docs/ST_DWithin.html) — MEDIUM confidence (official documentation).
- [Android: minimize permission requests](https://developer.android.com/privacy-and-security/minimize-permission-requests) and [runtime location permissions](https://developer.android.com/develop/sensors-and-location/location/permissions/runtime) — MEDIUM confidence (official documentation).
- [Lei Geral de Proteção de Dados Pessoais — Lei 13.709](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm) and [ANPD incident communication](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis) — MEDIUM confidence (primary legal/regulatory sources; obtain legal review before launch decisions).
- [Scryfall API rate-limit and bulk-data guidance](https://scryfall.com/docs/faqs/i-m-having-trouble-accessing-the-scryfall-api-or-i-m-blocked-17) — MEDIUM confidence (official service documentation).
- [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/), [delivery/token FAQ](https://docs.expo.dev/push-notifications/faq/), and [sending/security](https://docs.expo.dev/push-notifications/sending-notifications/) — MEDIUM confidence (official documentation).
- [Google Play PolicyBytes: User Generated Content](https://www.youtube.com/watch?v=flOHEONHXG0) — MEDIUM confidence (official Google developer education; use current Play Console policy review before store submission).

---
*Pitfalls research for: C-Inder — privacy-first local MTG trading matches*
*Researched: 2026-11-21*
