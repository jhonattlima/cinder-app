import { expect, test, vi } from 'vitest';

vi.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  hasServicesEnabledAsync: vi.fn(),
  requestForegroundPermissionsAsync: vi.fn(),
  getCurrentPositionAsync: vi.fn(),
}));

import { toApproximatePoint } from './foreground-location';

test('rounds a one-time device fix before it enters private form state', () => {
  expect(toApproximatePoint(-23.550523, -46.633309).latitude).toBe(-23.55);
});
