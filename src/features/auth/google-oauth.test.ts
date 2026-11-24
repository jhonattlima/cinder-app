import { expect, test, vi } from 'vitest';

vi.mock('../../lib/supabase', () => ({ supabase: null }));
vi.mock('expo-linking', () => ({ createURL: () => 'cinder-dev://google-auth' }));
vi.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: vi.fn(), openAuthSessionAsync: vi.fn() }));

import { routeForSession } from './auth-state';
import { oauthTokensFromRedirect } from './google-oauth';

test('keeps an authenticated player on a private route after session restoration', () => {
  expect(routeForSession({} as never, '/(app)/settings', true)).toBe('/(app)/settings');
  expect(routeForSession({} as never, '/(app)/onboarding', true)).toBe('/(app)/home');
  expect(routeForSession({} as never, '/(app)/home', false)).toBe('/(app)/onboarding');
});

test('sends a player without a restored session to sign-in', () => {
  expect(routeForSession(null, '/(app)/settings')).toBe('/(auth)/sign-in');
});

test('reads a valid mobile OAuth session from the callback fragment', () => {
  expect(oauthTokensFromRedirect('cinder-dev://google-auth#access_token=access&refresh_token=refresh')).toEqual({ accessToken: 'access', refreshToken: 'refresh' });
});
