import assert from 'node:assert/strict';
import test from 'node:test';

import { validateDiscoveryInput } from '../src/features/profile/discovery-api.ts';

test('accepts an alias and an approximate point inside the discovery boundary', () => {
  assert.deepEqual(
    validateDiscoveryInput({
      alias: 'Naya',
      latitude: -23.5505,
      longitude: -46.6333,
      radiusMeters: 5_000,
    }),
    { ok: true },
  );
});
