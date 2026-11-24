import assert from 'node:assert/strict';
import test from 'node:test';

import { isExpectedOAuthRedirect } from '../src/features/auth/redirect-validation.ts';

test('accepts only the configured Google OAuth callback URL', () => {
  assert.equal(isExpectedOAuthRedirect('cinder-dev://google-auth?access_token=token&refresh_token=refresh', 'cinder-dev://google-auth'), true);
  assert.equal(isExpectedOAuthRedirect('exp://172.22.6.130:8081/--/google-auth/#access_token=token&refresh_token=refresh', 'exp://172.22.6.130:8081/--/google-auth'), true);
  assert.equal(isExpectedOAuthRedirect('cinder-dev://google-auth.evil?access_token=token', 'cinder-dev://google-auth'), false);
});
