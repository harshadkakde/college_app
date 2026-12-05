import { useEffect, useState } from 'react';
import { Download, FileText, Search } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Progress';
import { storageService } from '@/services/storageService';
import { studentService, type StudyMaterialData } from '@/services/studentService';

export function StudentNotesPage() {
  const [loading, setLoading] = useState(true);
  const [materials, setMaterials] = useState<StudyMaterialData[]>([]);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'notes' | 'syllabus' | 'lab_manual'>('all');
  const [downloadErr, setDownloadErr] = useState('');

  useEffect(() => {
    let active = true;
    studentService.getStudyMaterials().then((data) => {
      if (!active) return;
      setMaterials(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleDownload = async (item: StudyMaterialData) => {
    setDownloadErr('');
    const res = await storageService.getSignedUrl(item.storageBucket, item.storagePath, 300);
    if (res.ok && res.url) {
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } else {
      setDownloadErr(res.error || 'Unable to generate secure download link.');
    }
  };

  const filtered = materials.filter((m) => {
    const matchesType = typeFilter === 'all' || m.materialType === typeFilter;
    const q = query.toLowerCase();
    const matchesQuery =
      m.title.toLowerCase().includes(q) ||
      m.subjectCode.toLowerCase().includes(q) ||
      m.subjectName.toLowerCase().includes(q) ||
      m.unitLabel.toLowerCase().includes(q);
    return matchesType && matchesQuery;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-44" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Notes & Study Materials"
        subtitle="Faculty-uploaded unit notes, lab manuals, and presentations via secure signed URLs"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-md w-full">
          <Input
            placeholder="Search by subject code, unit, or title..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="h-11 rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-sm focus:border-[var(--input-focus-border)] focus:outline-none"
        >
          <option value="all">All Material Types</option>
          <option value="notes">Lecture Notes</option>
          <option value="lab_manual">Lab Manuals</option>
          <option value="syllabus">Syllabus PDFs</option>
        </select>
      </div>

      {downloadErr && (
        <div className="rounded-xl bg-[var(--status-danger-soft)] px-4 py-2.5 text-xs font-medium text-[var(--status-danger)]">
          {downloadErr}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((item) => {
          const sizeMb = (item.fileSizeBytes / (1024 * 1024)).toFixed(2);
          return (
            <Card key={item.id} interactive>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary">{item.subjectCode}</Badge>
                    <Badge variant="neutral">{item.unitLabel}</Badge>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{sizeMb} MB</span>
                </div>

                <div>
                  <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {item.subjectName} • {item.facultyName} •{' '}
                    {new Date(item.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>

                <div className="pt-1 flex justify-end">
                  <Button variant="secondary" size="sm" onClick={() => handleDownload(item)}>
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <Card className="sm:col-span-2">
            <CardContent className="p-8 text-center text-sm text-[var(--text-muted)] flex flex-col items-center gap-2">
              <FileText className="h-6 w-6" />
              <span>No study materials found.</span>
            </CardContent>
          </Card>
        )}
      </div>
    </PageTransition>
  );
}
