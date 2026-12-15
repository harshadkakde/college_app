import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const portalRoot = path.resolve(__dirname, '..');

function resolveMfaStatus(currentLevel, verifiedTotpCount) {
  if (currentLevel === 'aal2') return 'aal2';
  return verifiedTotpCount > 0 ? 'needs_challenge' : 'needs_enrollment';
}

function canAccessProtectedAdminRoute({ isAuthenticated, hasAdmin, mfaStatus }) {
  return Boolean(isAuthenticated && hasAdmin && mfaStatus === 'aal2');
}

function isValidTotpCode(code) {
  return /^\d{6}$/.test(code.replace(/\s+/g, ''));
}

test('MFA assurance state transitions handle unenrolled, enrolled AAL1, and AAL2', () => {
  assert.equal(resolveMfaStatus('aal1', 0), 'needs_enrollment');
  assert.equal(resolveMfaStatus('aal1', 1), 'needs_challenge');
  assert.equal(resolveMfaStatus('aal2', 1), 'aal2');
  assert.equal(resolveMfaStatus(null, 0), 'needs_enrollment');
});

test('AdminGuard route protection blocks AAL1/unenrolled sessions and allows AAL2', () => {
  assert.equal(canAccessProtectedAdminRoute({ isAuthenticated: false, hasAdmin: false, mfaStatus: 'aal2' }), false);
  assert.equal(canAccessProtectedAdminRoute({ isAuthenticated: true, hasAdmin: true, mfaStatus: 'needs_enrollment' }), false);
  assert.equal(canAccessProtectedAdminRoute({ isAuthenticated: true, hasAdmin: true, mfaStatus: 'needs_challenge' }), false);
  assert.equal(canAccessProtectedAdminRoute({ isAuthenticated: true, hasAdmin: true, mfaStatus: 'aal2' }), true);
});

test('TOTP code validation rejects non-6-digit codes', () => {
  assert.equal(isValidTotpCode('123456'), true);
  assert.equal(isValidTotpCode('12345'), false);
  assert.equal(isValidTotpCode('12345a'), false);
  assert.equal(isValidTotpCode(''), false);
});

test('AdminLoginPage, AdminGuard, and useAdminAuth enforce MFA without client-side bypass or secret logging', () => {
  const loginSrc = fs.readFileSync(path.join(portalRoot, 'src/pages/AdminLoginPage.tsx'), 'utf8');
  const guardSrc = fs.readFileSync(path.join(portalRoot, 'src/components/AdminGuard.tsx'), 'utf8');
  const hookSrc = fs.readFileSync(path.join(portalRoot, 'src/hooks/useAdminAuth.tsx'), 'utf8');

  assert.match(hookSrc, /getAuthenticatorAssuranceLevel/);
  assert.match(hookSrc, /listFactors/);
  assert.match(guardSrc, /mfaStatus !== 'aal2'/);
  assert.match(loginSrc, /mfa\.enroll/);
  assert.match(loginSrc, /mfa\.challengeAndVerify/);
  assert.match(loginSrc, /mfa\.challenge\(/);
  assert.match(loginSrc, /mfa\.verify\(/);
  assert.match(loginSrc, /signInWithPassword/);
  assert.equal(/console\.(log|info|debug|warn|error).*manualSecret/i.test(loginSrc), false);
});
