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
