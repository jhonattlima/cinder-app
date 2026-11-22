# Phase 1 Discovery — Private Android Identity

**Level:** 2 — external Google OAuth, Supabase authorization, PostGIS, and new SDK packages

## Confirmed integration constraints

- The mobile Google flow uses Supabase `signInWithOAuth`, `expo-web-browser`, a registered custom app scheme, and an app-return URL. The Supabase client persists the session with the Expo SecureStore adapter and has `detectSessionInUrl: false`.
- `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` may be present in a development or pilot build; Google OAuth client secrets, Supabase privileged keys, database passwords, real coordinates, and real CSV exports must not be committed or embedded in the application.
- PostGIS is enabled in the `extensions` schema. The private point uses `extensions.geography(POINT, 4326)` with a GiST index. No client-facing contract returns a coordinate, exact distance, or another account's radius.
- Every API-exposed table has explicit grants and operation-specific RLS. Privileged helpers remain in a non-exposed schema, use a fixed empty `search_path`, schema-qualified relations, derived `auth.uid()`, and restricted `EXECUTE` grants.

## Package Legitimacy Audit

Registry metadata was checked on 2026-11-22 with `npm view <package>@<version> name version repository.url --json`; SDK-managed packages will be installed with `npx expo install` so the lockfile remains the final compatibility authority.

| Package / capability | Planned source | Provenance | Status |
|---|---|---|---|
| `create-expo-app`, `expo`, `expo-router` | Expo CLI and official Expo docs | `github.com/expo/*` repositories | [VERIFIED] |
| `expo-secure-store`, `expo-web-browser`, `expo-location` | Expo SDK-managed install | Expo monorepo | [VERIFIED] |
| `@supabase/supabase-js`, `supabase` CLI | Supabase official docs and local CLI workflow | `github.com/supabase/*` repositories | [VERIFIED] |
| `react-native-url-polyfill` | Supabase Expo guidance | published package repository metadata | [VERIFIED] |
| `vitest` | official Vitest package | `github.com/vitest-dev/vitest` | [VERIFIED] |

No `[ASSUMED]` or `[SUS]` package is planned; no package-legitimacy checkpoint is required.

## Sources checked

- Supabase, “Build a Social Sign-in App with Expo React Native” (updated 2026-11-18): SecureStore-backed client configuration and mobile `signInWithOAuth` plus browser return.
- Expo, “Linking into your app” and Router installation: custom scheme, development-build requirement, and Router config plugin.
- Supabase RLS and PostGIS documentation: operation-specific RLS; fixed `search_path` for security-definer functions; schema-qualified PostGIS in `extensions`.

## Planning consequence

The thin path can be verified locally using synthetic auth identities and the real Supabase Data API/RPC boundary. A physical Android development-build check remains necessary after the developer configures the non-committed Google and Supabase dashboard settings; it is an end-of-phase human check, not a substitute for migration, RLS, and automated contract tests.
