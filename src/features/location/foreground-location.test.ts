import { expect, test } from 'vitest';

import { toApproximatePoint } from './foreground-location';

test('rounds a one-time device fix before it enters private form state', () => {
  expect(toApproximatePoint(-23.550523, -46.633309).latitude).toBe(-23.55);
});
