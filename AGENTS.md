<!-- GSD:project-start source:PROJECT.md -->

## Autonomous Continuation

Read `.planning/AUTONOMY-PROTOCOL.md`. Do not stop after a plan, verification finding, or reversible technical checkpoint; continue the GSD chain on the active agent branch until a human-only blocker occurs.

## Project

**C-Inder**

C-Inder (de *Card Binder*) é um aplicativo brasileiro, inicialmente para Android, que ajuda jogadores próximos de Magic: The Gathering a encontrar cartas que procuram nas listas privadas de outros jogadores. Ele substitui a busca manual em grupos de WhatsApp por matching geográfico bilateral, priorizando oportunidades de troca recíproca sem expor coleções completas, e-mail ou localização exata.

**Core Value:** Um jogador deve descobrir com segurança uma oportunidade real de negociação local para as cartas que procura, sem precisar vasculhar listas ou revelar a coleção inteira.

### Constraints

- **Platform**: Android primeiro — decisão do piloto; a arquitetura deve manter caminho para iOS e web posteriores.
- **Tech stack**: TypeScript, React Native, Expo/Expo Router, Supabase, PostgreSQL, PostGIS e RLS — escolhas iniciais da especificação.
- **Privacy**: Nenhuma consulta direta do cliente a listas de terceiros ou geolocalização — proteção de coleções e posições privadas.
- **Matching**: Distância válida é `distância ≤ min(raio de A, raio de B)` — requisito bilateral do produto.
- **Authentication**: Google com Supabase Auth no piloto — UUID de `auth.users.id` referencia perfis e listas; avaliar Apple antes do lançamento iOS.
- **Data sources**: CSV LigaMagic é a única entrada confirmada — links e sincronização dependem de validação posterior.
- **Repository**: Dados de teste somente — arquivos reais, links pessoais, coordenadas e credenciais ficam fora do Git.

<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->

## Technology Stack

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| TypeScript | current Expo-supported release | App and database-contract language | Keeps route parameters, Supabase generated types, CSV-import results, and RPC payloads checked end-to-end. Do not let the mobile client construct untyped matching SQL. **Confidence: HIGH** (project constraint; Expo SDK 58 ships React Native 0.88 / React 19.3). |
| Expo + React Native | Expo SDK 58 (`expo` 58.0.26; React Native 0.88) | Android application runtime and native modules | Expo SDK 58 is the current stable SDK in Expo documentation. It supplies a supported Android build path plus location, file, secure-storage, and SQLite modules without committing the pilot to bespoke Kotlin. Use a development build for production work, not Expo Go as the release target. **Confidence: MEDIUM** |
| Expo Router | `~58.0.32` | File-based navigation, deep linking, auth-gated routes | It is Expo's routing layer and supports the custom scheme needed to return from Google OAuth. Use the default Router integration, a custom app scheme, the `expo-router` config plugin, and typed routes. **Confidence: MEDIUM** |
| Supabase Auth + Data API | `@supabase/supabase-js` 2.119.2 | Google identity, session management, typed access to Supabase | The official Expo quickstart uses this client. Expose only the project URL and publishable key in `EXPO_PUBLIC_*`; database authorization remains RLS, never a client-held privileged key. **Confidence: MEDIUM** |
| Supabase PostgreSQL + RLS | managed platform version | Source of truth for profiles, private lists, eligible matches, conversations, reports, and audit state | PostgreSQL is the correct transaction boundary for bilateral matching and relationship authorization. RLS runs in the database; enable it on every table exposed through the Data API and model policies as if every client request is hostile. **Confidence: MEDIUM** |
| PostGIS | Supabase-managed extension | Private approximate points and bilateral-radius evaluation | Store a private `extensions.geography(POINT, 4326)` per profile and index it with GiST. `ST_DWithin(geography, geography, metres)` uses metre units and is index-aware, avoiding incorrect hand-written latitude/longitude distance math. Install PostGIS in the `extensions` schema, never `public`. **Confidence: MEDIUM** |
| Scryfall Bulk Data | HTTP bulk-data API; no semver | Canonical card-name/oracle-ID catalog snapshot | Import a curated bulk snapshot into a server-side `card_catalog` table, keyed by `oracle_id` where provided, and use that local table for CSV resolution. This avoids live third-party dependency during user imports and keeps matching deterministic. **Confidence: LOW** for current Scryfall API mechanics; official pages were inaccessible to the research provider. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `expo-secure-store` | `~58.0.3` | Encrypted mobile Auth-session storage | Use the official Supabase `ExpoSecureStoreAdapter` on Android. Test the serialized session length: SecureStore warns around values over 2048 bytes. If that threshold is hit, use Supabase's documented encrypted large-store pattern (key in SecureStore; encrypted value in AsyncStorage), rather than silently falling back to plaintext storage. **Confidence: MEDIUM** |
| `expo-web-browser` | `~58.1.0` | OAuth browser session and return to the app | Use with `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } })`, `WebBrowser.openAuthSessionAsync`, and `WebBrowser.maybeCompleteAuthSession()`. The current Supabase Expo social-auth guide uses this mobile flow; do not add `expo-auth-session` for this Supabase OAuth flow. **Confidence: MEDIUM** |
| `react-native-url-polyfill` | `4.0.0` | Browser-compatible URL primitives expected by the Supabase client | Import `react-native-url-polyfill/auto` once before creating the Supabase client, as in the official Expo quickstart. **Confidence: MEDIUM** |
| `expo-location` | `~58.0.22` | One-time foreground location selection/update | Request foreground permission only after an explanatory user action, obtain one fix, round/store only the approved approximate point, then stop. The product explicitly does not need background tracking. **Confidence: MEDIUM** |
| `expo-document-picker` + `expo-file-system` | `~58.0.5` + `~58.0.14` | User-selected LigaMagic CSV and byte-level file access | Use only in the CSV-import flow. Decode BOM UTF-8 and the documented Windows-1252 fallback before parsing; retain import diagnostics, not the raw uploaded file, unless a user-visible recovery need is defined. **Confidence: LOW** for the encoding workflow (package versions verified; CSV behavior is project-specific). |
| `papaparse` | `5.7.1` | Quoted CSV parsing after explicit decoding | Use after bytes are decoded, with headers and error collection enabled. It is a small pure-JS parser suited to the mobile import path; do not split on commas or newlines. **Confidence: LOW** (version verified in npm; validate with the real LigaMagic fixture). |
| `expo-sqlite` | `~58.0.18` | On-device ephemeral cache / optional Supabase localStorage polyfill | Use for a small local cache of card-search suggestions and retryable import state only. It persists across restarts; do not make it the authoritative catalog or an unbounded mirror of private lists or precise location. **Confidence: MEDIUM** |
| Supabase Realtime Broadcast | platform capability | Private live updates for a match conversation and match-status changes | Use a private topic scoped to the match/conversation, trigger `realtime.broadcast_changes()` from Postgres, and enforce Realtime authorization. It is Supabase's recommended route for security and scalability; Postgres Changes is acceptable only as a temporary, explicitly tested pilot simplification. **Confidence: MEDIUM** |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Expo CLI / `expo-doctor` | SDK-aligned dependency installation and health checks | Always use `npx expo install` for Expo and Router packages, then run `npx expo-doctor`; do not hand-pin incompatible React Native package versions. Upgrade SDKs one version at a time. **Confidence: MEDIUM** |
| Supabase CLI + SQL migrations | Reproducible schema, extension, RLS, RPC, trigger, and test changes | Keep every database object in migrations. Generate TypeScript database types after migrations and import them into the Supabase client. Never alter production-only schema manually without recording the migration. **Confidence: MEDIUM** |
| EAS Build | Signed Android development/preview/production builds | Use a development build when exercising native OAuth and location. Expo Go is useful for UI iteration but not the acceptance environment for a release candidate. **Confidence: MEDIUM** |
| Vitest + Supabase database tests | Unit-test parsers and database invariants | Test RLS as both owner and non-owner; test SQL/RPC invariants including `distance <= least(radius_a, radius_b)`, blocks, duplicate prevention, and no third-party list exposure. **Confidence: MEDIUM** |

## Installation

# Router and Expo-native packages (SDK-compatible versions)

# Supabase and JS-only libraries

# Types and test tooling

# Verify the resolved dependency graph

## Required Implementation Guidance

### Auth and mobile session boundary

- Configure an Android custom scheme, register the exact redirect URI with Supabase and Google, and use Supabase OAuth plus Expo WebBrowser. The current Supabase guide explicitly selects `signInWithOAuth` for mobile Google sign-in.
- Keep `service_role`, database passwords, Google client secrets, and any Scryfall ingestion credential out of the app bundle. The publishable key is not a substitute for RLS.
- Initialize `supabase-js` once with `detectSessionInUrl: false`, persistence enabled, and the SecureStore adapter. Subscribe to auth state only to update UI/session state; authorization stays in the database.

### Private geo matching boundary

- The client writes only its own approximate location and discovery radius. It never queries another profile's point, asks for nearby profiles directly, or receives raw distance coordinates.
- Put candidate selection, reciprocal card compatibility, bilateral `ST_DWithin`, block filtering, deduplication, and persisted-match creation in one transaction-owned SQL function. Expose a minimal result through an authenticated RPC or execute it server-side; grant no table-level access that permits reading third-party wants/haves.
- Use `extensions.geography(POINT, 4326)`, `ST_DWithin(..., least(a.radius_m, b.radius_m))`, and a GiST index. `geography` is deliberate: its distance parameter is metres, which is the product unit.
- Design `SECURITY DEFINER` functions cautiously: set a fixed safe `search_path`, validate `auth.uid()`, return only whitelisted columns, revoke default execution where necessary, and test calls from `anon`/unrelated authenticated users. A generic client-callable nearby-search RPC would violate the privacy requirement.

### Catalog and CSV boundary

- Treat Scryfall as an ingestion source, not a per-keystroke mobile dependency. Version each imported snapshot (`source_updated_at`, import timestamp, source name), preserve source IDs, and resolve input `Card (EN)` against the local catalog.
- Decode bytes before parsing: attempt BOM-aware UTF-8, then use a deliberate Windows-1252 recovery path with a visible import warning. Parse quoted fields with Papa Parse and return row-level ambiguity/error results; do not upload an opaque raw CSV for server-side parsing by default.
- Match on `oracle_id` when it exists; retain the original printed-card name/set fields only when needed to explain an unresolved or ambiguous import. This prevents different printings/languages from creating duplicate logical wants/haves.

### Realtime and offline boundary

- For the small pilot, REST refetch after mutations is enough for non-chat screens. When chat/live match state is introduced, use private Supabase Broadcast topics authorized by membership. Do not subscribe clients to an entire messages table.
- Cache non-sensitive read models only. On sign-out, clear local import drafts/card cache according to an explicit retention rule; never cache another user's list, contact information, or precise coordinates.
- Do not request `ACCESS_BACKGROUND_LOCATION`, start a foreground location service, or add a tracking notification. Background capability adds permissions, Play review implications, battery use, and privacy risk without serving the scoped matching flow.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Expo Router | Direct React Navigation imports | Do not use application-level direct `@react-navigation/*` imports in SDK 56+; Expo Router owns navigation. Use Router entry points when a lower-level component is required. |
| Supabase OAuth in WebBrowser | Google native SDK / an additional AuthSession implementation | Consider a native Google SDK only if UX or Google policy requires native credential APIs after the pilot. It adds native setup and must still exchange a verified token with Supabase. The documented Supabase mobile baseline is OAuth in a browser session. |
| PostGIS `geography` + RPC | Client-side Haversine / reading profile coordinates | Never for this product: it leaks the input needed to reconstruct users' locations and makes bilateral authorization unverifiable. |
| Supabase Realtime Broadcast | Postgres Changes | Use Postgres Changes only for a tiny, temporary and narrowly filtered pilot. Broadcast is the documented recommendation for scalable and security-sensitive subscriptions. |
| Server-side Scryfall snapshot | Calling Scryfall from each device/import | Use live Scryfall search only for a future explicitly designed enrichment feature; it creates availability, rate-limit, privacy, and reproducibility problems for core imports. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `service_role` key in Expo, Edge secret exposed as `EXPO_PUBLIC_*`, or a direct privileged database connection | Any client holder can bypass RLS and read private lists or data. | Publishable key plus RLS; narrowly scoped SQL RPCs; secrets only in server/Edge-function configuration. |
| PostGIS in `public` schema | Supabase warns it exposes PostGIS's `spatial_ref_sys` reference table through the Data API. | `create extension postgis with schema extensions` and schema-qualified types/functions. |
| Direct table access for `lists`, list items, locations, matches, messages, blocks, or reports without full RLS policies | Default grants and a missing policy can disclose third-party collection/location data. | Deny by default, RLS per table, then minimal authenticated RPCs/views for the product read models. |
| Background location, continuous tracking, or `expo-location/next` beta | It conflicts with the stated scope and increases permissions, review risk, power cost, and privacy surface. | Stable `expo-location` foreground one-shot selection/update. |
| `expo-auth-session` added alongside Supabase OAuth by habit | It duplicates the browser/deep-link return flow and is not the current Supabase Expo social-auth implementation. | `signInWithOAuth` + `expo-web-browser` + custom scheme. |
| Comma/newline splitting or assuming every CSV is UTF-8 | Quoted fields, BOM, and Windows-1252 bytes in the known LigaMagic input will corrupt cards or rows. | Explicit byte decoding plus Papa Parse and fixture-based parser tests. |
| Raw `ST_Distance` scan across every profile / latitude-longitude decimal comparisons | It is easy to get units wrong and forfeits `ST_DWithin`'s index-aware candidate test. | `geography(POINT)`, GiST index, and `ST_DWithin` with metres. |

## Stack Patterns by Variant

- Keep the Expo managed/CNG workflow and Google OAuth browser return scheme.
- Because it keeps native configuration small while retaining an iOS and web migration path.
- Add Sign in with Apple planning before the store release and re-run the auth test matrix; preserve the same Supabase user/profile mapping.
- Because Apple distribution rules may require its sign-in option when third-party social sign-in is offered.
- Implement private Realtime Broadcast with membership authorization and server-side trigger fan-out.
- Because Supabase documents Broadcast as its scalability/security recommendation; Postgres Changes authorizes each event per subscriber.
- Move the scheduled bulk download/normalization to a controlled server/CI job that writes through a restricted database connection, then atomically switches the active snapshot.
- Because the mobile app should remain independent of catalog-download duration and source availability. Validate Scryfall redistribution, attribution, and refresh rules first.

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `expo@58.0.26` | React Native 0.88 / React 19.3 | SDK 58 is the current stable Expo SDK per official documentation. Use `expo install` to choose module versions. |
| `expo-router@~58.0.32` | Expo SDK 58 | Install its required `react-native-safe-area-context`, `react-native-screens`, `expo-linking`, `expo-constants`, and `expo-status-bar` through Expo. In SDK 58, `expo-symbols` and `@expo/ui` are optional; do not install either unless using its specific APIs. |
| `expo-location@~58.0.22` | Expo SDK 58 | Stable API is the recommended choice. `expo-location/next` is beta and may change between SDK releases. |
| `expo-sqlite@~58.0.18` | Expo SDK 58 | Supports a persisted database and `expo-sqlite/localStorage/install`; use one deliberate session-storage approach, not competing adapters. |
| `@supabase/supabase-js@2.119.2` | `react-native-url-polyfill@4.0.0` | Current npm release observed during research. Official Expo guides require the URL polyfill; re-check the package release when scaffolding because it is independently versioned from Expo. |
| `expo-secure-store@~58.0.3` | Supabase auth adapter | Test session payload size on real Android hardware; use the documented encrypted large-store fallback if it approaches SecureStore's 2048-byte caution threshold. |

## Sources

- [Expo SDK reference](https://docs.expo.dev/versions/latest/) — current SDK 58 compatibility matrix and installation/upgrade guidance. **MEDIUM**
- [Expo Router installation](https://docs.expo.dev/router/installation/) — SDK-compatible Router dependencies, entry point, scheme/config plugin, typed routes. **MEDIUM**
- [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/) and [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) — current package versions and foreground/background/location and persisted-storage behavior. **MEDIUM**
- [Supabase Expo quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native) and [Expo social sign-in guide](https://supabase.com/docs/guides/auth/quickstarts/with-expo-react-native-social-sign-in) — mobile client, storage, OAuth, custom scheme, and SecureStore guidance. **MEDIUM**
- [Supabase RLS documentation](https://supabase.com/docs/guides/database/postgres/row-level-security) — RLS/grant requirements and `auth.uid()` policy model. **MEDIUM**
- [Supabase PostGIS guide](https://supabase.com/docs/guides/database/extensions/postgis) and [PostGIS `ST_DWithin`](https://postgis.net/docs/ST_DWithin.html) — dedicated extension schema, geography points, GiST index, metres, and index-aware distance predicate. **MEDIUM**
- [Supabase Realtime subscriptions](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes) and [Postgres Changes scaling](https://supabase.com/docs/guides/realtime/postgres-changes) — private Broadcast recommendation and per-subscriber authorization behavior. **MEDIUM**
- [Scryfall bulk-data documentation](https://scryfall.com/docs/api/bulk-data) — intended primary source; inaccessible (403) through this research provider. Verify directly during the catalog-ingestion phase. **LOW**
- npm registry release metadata queried 2026-11-21 for the exact package values in this document. **LOW** (version corroboration only; it does not replace official API guidance).

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `$gsd-fast` for a trivial task inline, with no subagents and no PLAN.md
- `$gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `$gsd-debug` for investigation and bug fixing
- `$gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `$gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
