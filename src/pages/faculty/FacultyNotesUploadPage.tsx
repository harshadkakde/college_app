import React, { useEffect, useState } from 'react';
import { Edit2, Eye, FileUp, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Progress';
import {
  facultyService,
  type FacultyAllocation,
  type FacultyMaterialRow,
  type FacultyProfileData,
} from '@/services/facultyService';
import { storageService } from '@/services/storageService';

export function FacultyNotesUploadPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<FacultyProfileData | null>(null);
  const [allocations, setAllocations] = useState<FacultyAllocation[]>([]);
  const [materials, setMaterials] = useState<FacultyMaterialRow[]>([]);

  const [subjectId, setSubjectId] = useState('');
  const [unitLabel, setUnitLabel] = useState('Unit 1');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [editing, setEditing] = useState<FacultyMaterialRow | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editUnit, setEditUnit] = useState('');

  const load = async () => {
    const [prof, allocs, mats] = await Promise.all([
      facultyService.getFacultyProfile(),
      facultyService.getAssignedAllocations(),
      facultyService.getFacultyMaterials(),
    ]);
    setProfile(prof);
    setAllocations(allocs);
    setMaterials(mats.filter((m) => m.materialType === 'notes'));
    if (allocs.length > 0 && !subjectId) {
      setSubjectId(allocs[0].subjectId);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !subjectId || !file || !title.trim()) {
      setFeedback('Select an assigned subject, enter a title, and choose a PDF/PPTX/DOCX file.');
      return;
    }
    setSubmitting(true);
    const res = await facultyService.publishMaterial({
      facultyId: profile.id,
      subjectId,
      title: title.trim(),
      description: description.trim(),
      unitLabel,
      materialType: 'notes',
      bucket: 'notes',
      file,
    });
    setSubmitting(false);
    setFeedback(res.message);
    if (res.ok) {
      setTitle('');
      setDescription('');
      setFile(null);
      await load();
    }
  };

  const handlePreview = async (item: FacultyMaterialRow) => {
    const res = await storageService.getSignedUrl(item.storageBucket, item.storagePath, 300);
    if (res.ok && res.url) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } else {
      setFeedback(res.error || 'Unable to preview file.');
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const res = await facultyService.updateMaterial(editing.id, {
      title: editTitle,
      description: editDesc,
      unitLabel: editUnit,
    });
    setFeedback(res.message);
    setEditing(null);
    if (res.ok) await load();
  };

  const handleDelete = async (id: string) => {
    const res = await facultyService.deleteMaterial(id);
    setFeedback(res.message);
    if (res.ok) await load();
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
        title="Notes Upload"
        subtitle="Publish PDF, PPTX, or DOCX notes for your assigned subjects"
      />

      {feedback && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs font-medium">
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Publish Study Material</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePublish} className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Assigned Subject & Semester</label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                  required
                >
                  {uniqueSubjects.length === 0 && <option value="">No assigned subjects</option>}
                  {uniqueSubjects.map((a) => (
                    <option key={a.subjectId} value={a.subjectId}>
                      {a.subjectCode} • {a.subjectName} (Sem {a.semesterNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Unit</label>
                <select
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm"
                >
                  {['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4', 'Unit 5', 'Complete Notes'].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Title"
                placeholder="e.g. DFA & Regular Expressions Lecture Notes"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Description</label>
                <textarea
                  rows={3}
                  placeholder="Key topics covered in this upload..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">File (PDF, PPTX, DOCX • Max 25 MB)</label>
                <input
                  type="file"
                  accept=".pdf,.pptx,.docx"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-primary-soft)] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[var(--color-primary)]"
                  required
                />
              </div>

              <Button type="submit" className="w-full" isLoading={submitting}>
                <FileUp className="h-4 w-4" />
                Publish Material
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Your Published Notes ({materials.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {materials.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No notes published yet.</p>
            ) : (
              materials.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">{m.subjectCode}</Badge>
                      <Badge variant="neutral">{m.unitLabel}</Badge>
                    </div>
                    <h4 className="text-sm font-semibold truncate">{m.title}</h4>
                    {m.description && (
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                        {m.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => handlePreview(m)} title="Preview">
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditing(m);
                        setEditTitle(m.title);
                        setEditDesc(m.description || '');
                        setEditUnit(m.unitLabel);
                      }}
                      title="Edit"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(m.id)}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4 text-[var(--status-danger)]" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Material"
      >
        <div className="space-y-4">
          <Input label="Title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          <Input label="Unit" value={editUnit} onChange={(e) => setEditUnit(e.target.value)} />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">Description</label>
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </PageTransition>
  );
}
