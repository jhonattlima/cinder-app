import { expect, test } from 'vitest';

import { routeForSession } from './auth-state';

test('keeps an authenticated player on a private route after session restoration', () => {
  expect(routeForSession({} as never, '/(app)/settings')).toBe('/(app)/settings');
});

test('sends a player without a restored session to sign-in', () => {
  expect(routeForSession(null, '/(app)/settings')).toBe('/(auth)/sign-in');
});
