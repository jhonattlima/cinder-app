import { expect, test, vi } from 'vitest';

vi.mock('react-native', () => ({ Button: () => null, Text: () => null, TextInput: () => null, View: () => null }));
vi.mock('./discovery-api', () => ({ saveMyDiscovery: vi.fn() }));
vi.mock('../location/foreground-location', () => ({ requestOneTimeApproximatePoint: vi.fn() }));

import { validateProfileFields } from './profile-form';

test('validates the nickname before requesting location', () => {
  expect(validateProfileFields({ alias: '  ' }).alias).toBe('Use um apelido entre 3 e 30 caracteres.');
  expect(validateProfileFields({ alias: 'Jogador' })).toEqual({});
});
