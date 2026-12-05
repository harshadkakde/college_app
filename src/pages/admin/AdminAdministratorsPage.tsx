import React, { useEffect, useState } from 'react';
import { Copy, KeyRound, ShieldCheck, UserX } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  ADMIN_PERMISSION_KEYS,
  adminService,
  type AdminInvitationRow,
  type AdminProfileRow,
} from '@/services/adminService';

export function AdminAdministratorsPage() {
  const [admins, setAdmins] = useState<AdminProfileRow[]>([]);
  const [invitations, setInvitations] = useState<AdminInvitationRow[]>([]);
  const [invitedEmail, setInvitedEmail] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([
    'manage_students',
    'manage_notices',
  ]);
  const [expiresHours, setExpiresHours] = useState('24');
  const [generatedKey, setGeneratedKey] = useState('');
  const [feedback, setFeedback] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    const [a, inv] = await Promise.all([
      adminService.listAdminProfiles(),
      adminService.listInvitations(),
    ]);
    setAdmins(a);
    setInvitations(inv);
  };

  useEffect(() => {
    load();
  }, []);

  const togglePerm = (key: string) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setGeneratedKey('');
    const res = await adminService.createInvitation(
      invitedEmail,
      selectedPerms,
      Number(expiresHours) || 24
    );
    setCreating(false);
    setFeedback(res.message);
    if (res.ok && res.oneTimeKey) {
      setGeneratedKey(res.oneTimeKey);
      setInvitedEmail('');
      await load();
    }
  };

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Administrator & Invitation Governance"
        subtitle="Super Admin only: issue one-time invitations, manage permissions, deactivate accounts, and revoke sessions"
      />

      {feedback && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs font-medium">
          {feedback}
        </div>
      )}

      {generatedKey && (
        <Card className="border-[var(--color-primary)]">
          <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--color-primary)]">
                One-Time Invitation Key (Copy Now — Not Stored in Plaintext)
              </p>
              <code className="text-sm font-bold">{generatedKey}</code>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigator.clipboard.writeText(generatedKey)}
            >
              <Copy className="h-4 w-4" /> Copy Key
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--color-primary)]" />
              <CardTitle>Create Admin Invitation</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateInvitation} className="space-y-4">
              <Input
                label="Authorized Person's Email"
                type="email"
                placeholder="name@bistbhopal.ac.in"
                value={invitedEmail}
                onChange={(e) => setInvitedEmail(e.target.value)}
                required
              />
              <Input
                label="Expiry (Hours)"
                type="number"
                min="1"
                max="168"
                value={expiresHours}
                onChange={(e) => setExpiresHours(e.target.value)}
              />
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Assign Permissions
                </p>
                <div className="grid gap-2">
                  {ADMIN_PERMISSION_KEYS.map((p) => (
                    <label key={p.key} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPerms.includes(p.key)}
                        onChange={() => togglePerm(p.key)}
                        className="accent-[var(--color-primary)]"
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <Button type="submit" className="w-full" isLoading={creating}>
                Generate Hashed One-Time Invitation
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Active & Pending Invitations ({invitations.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {invitations.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No invitations created yet.</p>
            ) : (
              invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{inv.invitedEmail}</span>
                      <Badge
                        variant={
                          inv.status === 'pending'
                            ? 'warning'
                            : inv.status === 'used'
                            ? 'success'
                            : 'danger'
                        }
                      >
                        {inv.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Expires: {new Date(inv.expiresAt).toLocaleString('en-IN')} • Permissions:{' '}
                      {inv.assignedPermissions.length}
                    </p>
                  </div>
                  {inv.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        await adminService.revokeInvitation(inv.id);
                        await load();
                      }}
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
            <CardTitle>Administrator Accounts ({admins.length})</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {admins.map((adm) => (
            <div
              key={adm.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{adm.fullName}</span>
                  <Badge variant={adm.isSuperAdmin ? 'primary' : 'neutral'}>
                    {adm.isSuperAdmin ? 'Super Admin' : adm.adminCode}
                  </Badge>
                  <Badge variant={adm.accountStatus === 'active' ? 'success' : 'danger'}>
                    {adm.accountStatus}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {adm.verifiedEmail} • Permissions: {adm.isSuperAdmin ? 'All' : adm.permissions.join(', ') || 'None'}
                </p>
              </div>

              {!adm.isSuperAdmin && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await adminService.revokeSessions(adm.userId);
                      setFeedback(`Revoked active sessions for ${adm.verifiedEmail}.`);
                    }}
                  >
                    Revoke Sessions
                  </Button>
                  <Button
                    size="sm"
                    variant={adm.accountStatus === 'active' ? 'danger' : 'outline'}
                    onClick={async () => {
                      await adminService.setAdminStatus(
                        adm.id,
                        adm.accountStatus === 'active' ? 'deactivated' : 'active'
                      );
                      await load();
                    }}
                  >
                    <UserX className="h-3.5 w-3.5" />
                    {adm.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
