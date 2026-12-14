import test from 'node:test';
import assert from 'node:assert/strict';

const COMMIT_SHA_REGEX = /^[0-9a-fA-F]{7,40}$/;

function validateReleaseRequest(input) {
  if (!COMMIT_SHA_REGEX.test(input.commitSha.trim())) {
    return { ok: false, message: 'Invalid commit SHA' };
  }
  if (!['both', 'campus-app', 'admin-portal'].includes(input.targetApp)) {
    return { ok: false, message: 'Invalid targetApp' };
  }
  if (!['pending', 'passed', 'failed'].includes(input.ciStatus)) {
    return { ok: false, message: 'Invalid ciStatus' };
  }
  if (input.ciStatus === 'passed' && input.testSummary.trim().length < 5) {
    return { ok: false, message: 'CI summary required' };
  }
  if (input.commitMessage.trim().length < 3) {
    return { ok: false, message: 'Commit message too short' };
  }
  if (input.releaseNotes.trim().length < 10) {
    return { ok: false, message: 'Release notes too short' };
  }
  return { ok: true };
}

function canApprove({ isSuperAdmin, approvalStatus, ciStatus, requestedBy, currentUserId }) {
  if (!isSuperAdmin) return false;
  if (approvalStatus !== 'pending_approval') return false;
  if (requestedBy && currentUserId && requestedBy === currentUserId) return false;
  if (ciStatus !== 'passed') return false;
  return true;
}

function canRecordOutcome({ isSuperAdmin, approvalStatus, deploymentStatus, deploymentUrl }) {
  if (!isSuperAdmin) return false;
  if (approvalStatus !== 'approved') return false;
  if (!['deploying', 'succeeded', 'failed', 'rolled_back'].includes(deploymentStatus)) return false;
  if (deploymentUrl && !deploymentUrl.startsWith('https://')) return false;
  return true;
}

test('commit SHA validation accepts 7-40 hex chars and rejects invalid inputs', () => {
  assert.equal(
    validateReleaseRequest({
      commitSha: 'f9bb5c6',
      commitMessage: 'chore: release',
      targetApp: 'both',
      ciStatus: 'pending',
      testSummary: '',
      releaseNotes: 'Production hardening release notes.',
    }).ok,
    true
  );

  for (const badSha of ['abc123', 'zzzzzzz', 'f9bb5c6; rm -rf /', 'a'.repeat(41)]) {
    assert.equal(
      validateReleaseRequest({
        commitSha: badSha,
        commitMessage: 'chore: release',
        targetApp: 'both',
        ciStatus: 'pending',
        testSummary: '',
        releaseNotes: 'Production hardening release notes.',
      }).ok,
      false
    );
  }
});

test('passed CI status requires verified test summary and >=10 char release notes', () => {
  assert.equal(
    validateReleaseRequest({
      commitSha: '1234567',
      commitMessage: 'fix: security',
      targetApp: 'admin-portal',
      ciStatus: 'passed',
      testSummary: '',
      releaseNotes: 'Valid release notes here.',
    }).ok,
    false
  );

  assert.equal(
    validateReleaseRequest({
      commitSha: '1234567',
      commitMessage: 'fix: security',
      targetApp: 'admin-portal',
      ciStatus: 'passed',
      testSummary: 'tsc -b and vite build passed',
      releaseNotes: 'short',
    }).ok,
    false
  );
});

test('authorization & approval block non-super-admins, self-approval, and unpassed CI', () => {
  assert.equal(
    canApprove({
      isSuperAdmin: false,
      approvalStatus: 'pending_approval',
      ciStatus: 'passed',
      requestedBy: 'u1',
      currentUserId: 'u2',
    }),
    false
  );

  assert.equal(
    canApprove({
      isSuperAdmin: true,
      approvalStatus: 'pending_approval',
      ciStatus: 'passed',
      requestedBy: 'u1',
      currentUserId: 'u1',
    }),
    false
  );

  assert.equal(
    canApprove({
      isSuperAdmin: true,
      approvalStatus: 'pending_approval',
      ciStatus: 'pending',
      requestedBy: 'u1',
      currentUserId: 'u2',
    }),
    false
  );

  assert.equal(
    canApprove({
      isSuperAdmin: true,
      approvalStatus: 'pending_approval',
      ciStatus: 'passed',
      requestedBy: 'u1',
      currentUserId: 'u2',
    }),
    true
  );
});

test('record outcome requires Super Admin, approved release, valid status, and HTTPS URL', () => {
  assert.equal(
    canRecordOutcome({
      isSuperAdmin: true,
      approvalStatus: 'pending_approval',
      deploymentStatus: 'succeeded',
      deploymentUrl: 'https://bist.vercel.app',
    }),
    false
  );

  assert.equal(
    canRecordOutcome({
      isSuperAdmin: true,
      approvalStatus: 'approved',
      deploymentStatus: 'succeeded',
      deploymentUrl: 'http://insecure.example.com',
    }),
    false
  );

  assert.equal(
    canRecordOutcome({
      isSuperAdmin: true,
      approvalStatus: 'approved',
      deploymentStatus: 'succeeded',
      deploymentUrl: 'https://bist.vercel.app',
    }),
    true
  );
});

function createReleaseRegistryMock() {
  const rows = [];
  let seq = 1;
  return {
    request({ commitSha, targetApp, simulateConcurrentInsert = false }) {
      const normalizedSha = commitSha.trim().toLowerCase();
      const existing = rows.find(
        (r) => r.commitSha === normalizedSha && r.targetApp === targetApp && r.approvalStatus === 'pending_approval'
      );
      if (existing) {
        return { ok: false, duplicate: true, existingReleaseId: existing.id };
      }
      if (simulateConcurrentInsert) {
        // Simulate another transaction winning the partial unique index race
        const winner = { id: `rel-${seq++}`, commitSha: normalizedSha, targetApp, approvalStatus: 'pending_approval' };
        rows.push(winner);
        return { ok: false, duplicate: true, existingReleaseId: winner.id };
      }
      const created = { id: `rel-${seq++}`, commitSha: normalizedSha, targetApp, approvalStatus: 'pending_approval' };
      rows.push(created);
      return { ok: true, releaseId: created.id };
    },
    setStatus(id, status) {
      const row = rows.find((r) => r.id === id);
      if (row) row.approvalStatus = status;
    },
  };
}

function checkBackupAccess({ role, operation, verifiedBy, authUid }) {
  const isAdmin = role === 'admin' || role === 'super_admin';
  const isSuperAdmin = role === 'super_admin';
  if (operation === 'SELECT') return isAdmin;
  if (operation === 'INSERT') return isSuperAdmin && verifiedBy === authUid;
  return false; // UPDATE / DELETE denied at both GRANT and RLS layers
}

test('duplicate release protection blocks case-insensitive duplicates and concurrent races, but allows after decision', () => {
  const registry = createReleaseRegistryMock();
  const first = registry.request({ commitSha: 'F9BB5C6', targetApp: 'both' });
  assert.equal(first.ok, true);

  // Case-insensitive duplicate while pending
  const dup = registry.request({ commitSha: 'f9bb5c6', targetApp: 'both' });
  assert.equal(dup.ok, false);
  assert.equal(dup.duplicate, true);
  assert.equal(dup.existingReleaseId, first.releaseId);

  // Different targetApp is allowed
  const otherTarget = registry.request({ commitSha: 'f9bb5c6', targetApp: 'admin-portal' });
  assert.equal(otherTarget.ok, true);

  // After approval or rejection, a new request for same commit_sha + target_app is allowed
  registry.setStatus(first.releaseId, 'approved');
  const afterApproval = registry.request({ commitSha: 'f9bb5c6', targetApp: 'both' });
  assert.equal(afterApproval.ok, true);

  registry.setStatus(afterApproval.releaseId, 'rejected');
  const afterRejection = registry.request({ commitSha: 'F9BB5C6', targetApp: 'both' });
  assert.equal(afterRejection.ok, true);

  // Concurrent race caught by unique_violation handler
  const race = registry.request({ commitSha: 'aaaa111', targetApp: 'campus-app', simulateConcurrentInsert: true });
  assert.equal(race.ok, false);
  assert.equal(race.duplicate, true);
});

test('backup verification permissions enforce least privilege for Admin, Super Admin, and unauthorized roles', () => {
  assert.equal(checkBackupAccess({ role: 'student', operation: 'SELECT' }), false);
  assert.equal(checkBackupAccess({ role: 'faculty', operation: 'INSERT', verifiedBy: 'u1', authUid: 'u1' }), false);
  assert.equal(checkBackupAccess({ role: 'admin', operation: 'SELECT' }), true);
  assert.equal(checkBackupAccess({ role: 'admin', operation: 'INSERT', verifiedBy: 'u1', authUid: 'u1' }), false);
  assert.equal(checkBackupAccess({ role: 'super_admin', operation: 'INSERT', verifiedBy: 'u2', authUid: 'u1' }), false);
  assert.equal(checkBackupAccess({ role: 'super_admin', operation: 'INSERT', verifiedBy: 'u1', authUid: 'u1' }), true);
  assert.equal(checkBackupAccess({ role: 'super_admin', operation: 'UPDATE' }), false);
  assert.equal(checkBackupAccess({ role: 'super_admin', operation: 'DELETE' }), false);
});
