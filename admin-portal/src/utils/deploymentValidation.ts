export const COMMIT_SHA_REGEX = /^[0-9a-fA-F]{7,40}$/;
export const ALLOWED_TARGET_APPS = ['both', 'campus-app', 'admin-portal'] as const;
export const ALLOWED_CI_STATUSES = ['pending', 'passed', 'failed'] as const;
export const ALLOWED_DEPLOYMENT_OUTCOMES = ['deploying', 'succeeded', 'failed', 'rolled_back'] as const;

export type TargetApp = (typeof ALLOWED_TARGET_APPS)[number];
export type CiStatus = (typeof ALLOWED_CI_STATUSES)[number];
export type DeploymentOutcome = (typeof ALLOWED_DEPLOYMENT_OUTCOMES)[number];

export interface ReleaseValidationInput {
  commitSha: string;
  commitMessage: string;
  targetApp: TargetApp;
  ciStatus: CiStatus;
  testSummary: string;
  releaseNotes: string;
}

export function isValidCommitSha(sha: string): boolean {
  return COMMIT_SHA_REGEX.test(sha.trim());
}

export function validateReleaseRequestInput(input: ReleaseValidationInput): { ok: boolean; message?: string } {
  if (!isValidCommitSha(input.commitSha)) {
    return { ok: false, message: 'Commit SHA must be 7 to 40 hexadecimal characters.' };
  }
  if (!ALLOWED_TARGET_APPS.includes(input.targetApp)) {
    return { ok: false, message: 'Invalid target application.' };
  }
  if (!ALLOWED_CI_STATUSES.includes(input.ciStatus)) {
    return { ok: false, message: 'Invalid CI status.' };
  }
  if (input.ciStatus === 'passed' && input.testSummary.trim().length < 5) {
    return { ok: false, message: 'Verified CI/test summary is required when CI status is Passed.' };
  }
  if (input.commitMessage.trim().length < 3) {
    return { ok: false, message: 'Commit message must be at least 3 characters.' };
  }
  if (input.releaseNotes.trim().length < 10) {
    return { ok: false, message: 'Release notes must be at least 10 characters.' };
  }
  return { ok: true };
}

export function canApproveRelease(params: {
  isSuperAdmin: boolean;
  approvalStatus: 'pending_approval' | 'approved' | 'rejected';
  ciStatus: CiStatus;
  requestedBy: string | null;
  currentUserId: string | undefined;
}): { allowed: boolean; reason?: string } {
  if (!params.isSuperAdmin) {
    return { allowed: false, reason: 'Super Admin role is required.' };
  }
  if (params.approvalStatus !== 'pending_approval') {
    return { allowed: false, reason: 'Release is not pending approval.' };
  }
  if (params.requestedBy && params.currentUserId && params.requestedBy === params.currentUserId) {
    return { allowed: false, reason: 'Self-approval of production deployments is prohibited.' };
  }
  if (params.ciStatus !== 'passed') {
    return { allowed: false, reason: 'Cannot approve release until CI status is passed.' };
  }
  return { allowed: true };
}

export function canRecordOutcome(params: {
  isSuperAdmin: boolean;
  approvalStatus: 'pending_approval' | 'approved' | 'rejected';
  deploymentStatus: DeploymentOutcome;
  deploymentUrl?: string | null;
}): { allowed: boolean; reason?: string } {
  if (!params.isSuperAdmin) {
    return { allowed: false, reason: 'Super Admin role is required.' };
  }
  if (params.approvalStatus !== 'approved') {
    return { allowed: false, reason: 'Cannot record outcome for an unapproved release.' };
  }
  if (!ALLOWED_DEPLOYMENT_OUTCOMES.includes(params.deploymentStatus)) {
    return { allowed: false, reason: 'Invalid deployment status.' };
  }
  const url = params.deploymentUrl?.trim();
  if (url && !url.startsWith('https://')) {
    return { allowed: false, reason: 'Deployment URL must use https://.' };
  }
  return { allowed: true };
}
