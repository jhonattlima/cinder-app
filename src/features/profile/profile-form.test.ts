import { expect, test } from 'vitest';

import { validateProfileFields } from './profile-form';

test('keeps invalid alias and radius fields editable with local feedback', () => {
  expect(validateProfileFields({ alias: '  ', latitude: '-23.5', longitude: '-46.6', radiusMeters: '100' }).alias).toBe('Use um apelido entre 3 e 30 caracteres.');
});
