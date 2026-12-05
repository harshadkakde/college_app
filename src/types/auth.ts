import type { UserRole } from '@/types';

export type AccountStatus =
  | 'pending_verification'
  | 'pending_approval'
  | 'active'
  | 'suspended';

export type FacultyApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface AuthProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  facultyApprovalStatus?: FacultyApprovalStatus;
  enrollmentNumber?: string;
  facultyId?: string;
  isSuperAdmin?: boolean;
  adminCode?: string;
  adminAccountStatus?: 'active' | 'deactivated';
  adminPermissions?: string[];
  mfaVerified?: boolean;
}
