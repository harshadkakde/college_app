import React, { useEffect, useState } from 'react';
import { BookOpen, Building2, Camera, GraduationCap, Mail, Phone } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import {
  studentService,
  type StudentProfileData,
  type StudentSubjectData,
} from '@/services/studentService';

export function StudentProfilePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [subjects, setSubjects] = useState<StudentSubjectData[]>([]);
  const [uploadMsg, setUploadMsg] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      studentService.getStudentProfile(),
      studentService.getEnrolledSubjects(),
    ]).then(([prof, subjs]) => {
      if (!active) return;
      setProfile(prof);
      setSubjects(subjs);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadMsg('Uploading...');
    const res = await studentService.uploadProfilePhoto(file);
    setUploadMsg(res.message);
    if (res.ok && res.url && profile) {
      setProfile({ ...profile, avatarUrl: res.url });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!profile) {
    return (
      <PageTransition className="space-y-6">
        <PageHeader title="Academic Profile" subtitle="Verified student profile record" />
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-secondary)]">
            No student profile record found for your account yet.
          </CardContent>
        </Card>
      </PageTransition>
    );
  }

  const rows = [
    { label: 'Enrollment Number', value: profile.enrollmentNumber },
    { label: 'Academic Year', value: profile.academicYear },
    { label: 'Department', value: profile.departmentName },
    { label: 'Branch', value: `${profile.branchName} (${profile.branchCode})` },
    { label: 'Semester & Section', value: `${profile.semesterLabel} • Section ${profile.section}` },
    { label: 'Batch', value: profile.batch },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Academic Profile"
        subtitle="Verified student identity and RGPV enrollment details"
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-4">
            <div className="relative">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="h-24 w-24 rounded-full object-cover border-2 border-[var(--color-primary)]"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-2xl font-bold text-[var(--color-primary)]">
                  {profile.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </div>
              )}
              <label
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow cursor-pointer"
                title="Upload profile photo"
              >
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>

            {uploadMsg && <p className="text-xs text-[var(--text-muted)]">{uploadMsg}</p>}

            <div>
              <h2 className="text-lg font-bold">{profile.fullName}</h2>
              <p className="text-xs text-[var(--text-muted)]">{profile.enrollmentNumber}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <Badge variant="primary">{profile.branchCode || 'B.Tech'}</Badge>
              {profile.cgpa !== null && <Badge variant="success">CGPA {profile.cgpa}</Badge>}
            </div>

            <div className="w-full space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-left text-xs text-[var(--text-secondary)]">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[var(--color-primary)]" />
                <span className="truncate">{profile.email}</span>
              </div>
              {profile.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>{profile.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[var(--color-primary)]" />
                <span>BIST Bhopal</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[var(--color-primary)]" />
                <CardTitle>Institutional & Academic Details</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border-subtle)]">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    {row.label}
                  </span>
                  <span className="text-sm font-semibold">{row.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[var(--color-primary)]" />
                <CardTitle>Enrolled Subjects ({subjects.length})</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2">
              {subjects.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No subjects mapped to your enrollment yet.
                </p>
              ) : (
                subjects.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[var(--color-primary)]">{s.code}</p>
                      <p className="truncate text-sm font-medium">{s.name}</p>
                    </div>
                    <Badge variant="neutral">{s.credits} Cr</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}
