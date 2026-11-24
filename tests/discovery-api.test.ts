import { expect, test } from 'vitest';

import { validateDiscoveryInput } from '../src/features/profile/discovery-validation';

test('accepts an alias and an approximate point inside the discovery boundary', () => {
  expect(
    validateDiscoveryInput({
      alias: 'Naya',
      latitude: -23.5505,
      longitude: -46.6333,
      radiusMeters: 5_000,
    }),
  ).toEqual({ ok: true });
});

test('accepts the range endpoints and rejects values outside the slider steps', () => {
  const input = { alias: 'Naya', latitude: -23.55, longitude: -46.63, radiusMeters: 1000 };
  expect(validateDiscoveryInput(input).ok).toBe(true);
  expect(validateDiscoveryInput({ ...input, radiusMeters: 100000 }).ok).toBe(true);
  expect(validateDiscoveryInput({ ...input, radiusMeters: 3000 }).ok).toBe(false);
  expect(validateDiscoveryInput({ ...input, radiusMeters: 105000 }).ok).toBe(false);
});
