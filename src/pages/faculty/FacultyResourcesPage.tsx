import React, { useEffect, useState } from 'react';
import { BookMarked, Eye, FileUp } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Progress';
import {
  facultyService,
  type FacultyAllocation,
  type FacultyMaterialRow,
  type FacultyMaterialType,
  type FacultyProfileData,
} from '@/services/facultyService';
import { storageService } from '@/services/storageService';

export function FacultyResourcesPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<FacultyProfileData | null>(null);
  const [allocations, setAllocations] = useState<FacultyAllocation[]>([]);
  const [resources, setResources] = useState<FacultyMaterialRow[]>([]);

  const [subjectId, setSubjectId] = useState('');
  const [materialType, setMaterialType] = useState<FacultyMaterialType>('syllabus');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    const [prof, allocs, mats] = await Promise.all([
      facultyService.getFacultyProfile(),
      facultyService.getAssignedAllocations(),
      facultyService.getFacultyMaterials(),
    ]);
    setProfile(prof);
    setAllocations(allocs);
    setResources(mats.filter((m) => m.materialType !== 'notes'));
    if (allocs.length > 0 && !subjectId) setSubjectId(allocs[0].subjectId);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !subjectId || !file || !title.trim()) return;

    setSubmitting(true);
    const bucket = materialType === 'syllabus' ? 'syllabus' : 'notes';
    const res = await facultyService.publishMaterial({
      facultyId: profile.id,
      subjectId,
      title: title.trim(),
      description: '',
      unitLabel: materialType.replace('_', ' '),
      materialType,
      bucket,
      file,
    });
    setSubmitting(false);
    setFeedback(res.message);
    if (res.ok) {
      setTitle('');
      setFile(null);
      await load();
    }
  };

  const handlePreview = async (item: FacultyMaterialRow) => {
    const res = await storageService.getSignedUrl(item.storageBucket, item.storagePath, 300);
    if (res.ok && res.url) window.open(res.url, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const uniqueSubjects = Array.from(
    new Map(allocations.map((a) => [a.subjectId, a])).values()
  );

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Academic Resources"
        subtitle="Upload subject syllabus, reference books, lab manuals, and previous year papers"
      />

      {feedback && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs font-medium">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Upload Academic Resource</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Subject</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  required
                >
                  {uniqueSubjects.map((a) => (
                    <option key={a.subjectId} value={a.subjectId}>
                      {a.subjectCode} • {a.subjectName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Resource Type</label>
                <select
                  value={materialType}
                  onChange={(e) => setMaterialType(e.target.value as FacultyMaterialType)}
                  className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                >
                  <option value="syllabus">Subject Syllabus (PDF)</option>
                  <option value="reference_book">Reference Book / Guide</option>
                  <option value="previous_paper">Previous Year Paper</option>
                  <option value="lab_manual">Lab Manual</option>
                </select>
              </div>

              <Input
                label="Title"
                placeholder="e.g. RGPV CS-501 Dec 2025 Question Paper"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <input
                type="file"
                accept=".pdf,.docx,.pptx"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-primary-soft)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--color-primary)]"
                required
              />

              <Button type="submit" className="w-full" isLoading={submitting}>
                <FileUp className="h-4 w-4" />
                Upload Resource
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Uploaded Academic Resources ({resources.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {resources.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No academic resources uploaded yet.</p>
            ) : (
              resources.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{r.subjectCode}</Badge>
                      <Badge variant="neutral">{r.materialType.replace('_', ' ')}</Badge>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                      <BookMarked className="h-4 w-4 text-[var(--color-primary)]" />
                      <span>{r.title}</span>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => handlePreview(r)}>
                    <Eye className="h-4 w-4" /> Open
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
