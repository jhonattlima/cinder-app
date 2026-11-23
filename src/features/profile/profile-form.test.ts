import { expect, test, vi } from 'vitest';

vi.mock('react-native', () => ({ Button: () => null, Text: () => null, TextInput: () => null, View: () => null }));
vi.mock('./discovery-api', () => ({ saveMyDiscovery: vi.fn() }));
vi.mock('../location/foreground-location', () => ({ requestOneTimeApproximatePoint: vi.fn() }));

import { validateProfileFields } from './profile-form';

test('keeps invalid alias and radius fields editable with local feedback', () => {
  expect(validateProfileFields({ alias: '  ', latitude: '-23.5', longitude: '-46.6', radiusMeters: '100' }).alias).toBe('Use um apelido entre 3 e 30 caracteres.');
});
