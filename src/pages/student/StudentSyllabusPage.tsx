import { useEffect, useState } from 'react';
import { BookMarked, CheckCircle2, Clock, ExternalLink, FileText } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { studentService, type StudentSubjectData } from '@/services/studentService';
import { cn } from '@/utils/cn';

export function StudentSyllabusPage() {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<StudentSubjectData[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    let active = true;
    studentService.getEnrolledSubjects().then((data) => {
      if (!active) return;
      setSubjects(data);
      if (data.length > 0) setSelectedId(data[0].id);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const activeSubject = subjects.find((s) => s.id === selectedId) ?? subjects[0];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="RGPV Syllabus"
        subtitle="Official unit-wise syllabus, previous year papers, and source verification"
      />

      {subjects.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-muted)]">
            No RGPV syllabus records available for your enrolled subjects yet.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {subjects.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  'rounded-xl border px-4 py-2 text-sm font-medium transition-colors cursor-pointer',
                  item.id === activeSubject?.id
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--state-hover)]'
                )}
              >
                {item.code} • {item.name}
              </button>
            ))}
          </div>

          {activeSubject && (
            <Card>
              <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-lg">
                        {activeSubject.code}: {activeSubject.name}
                      </CardTitle>
                      {activeSubject.sourceVerified && (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" /> RGPV Verified
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {activeSubject.rgpvScheme} • Semester {activeSubject.semesterNumber}
                      {activeSubject.syllabusUpdatedAt &&
                        ` • Last Updated: ${activeSubject.syllabusUpdatedAt}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeSubject.officialSyllabusUrl && (
                      <a
                        href={activeSubject.officialSyllabusUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="secondary" size="sm">
                          Official Syllabus <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                    {activeSubject.previousPapersUrl && (
                      <a
                        href={activeSubject.previousPapersUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" size="sm">
                          <FileText className="h-3.5 w-3.5" /> Prev. Year Papers
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                {activeSubject.syllabusUnits.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)]">
                    Unit-wise breakdown has not been published for this subject yet.
                  </p>
                ) : (
                  activeSubject.syllabusUnits.map((unit) => (
                    <div
                      key={unit.unitNumber}
                      className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface-elevated)] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BookMarked className="h-4 w-4 text-[var(--color-primary)]" />
                          <h4 className="text-sm font-semibold">
                            Unit {unit.unitNumber}: {unit.title}
                          </h4>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                          <Clock className="h-3.5 w-3.5" /> {unit.hours} hrs
                        </span>
                      </div>
                      <ul className="grid gap-1.5 sm:grid-cols-2 text-xs text-[var(--text-secondary)] pl-1">
                        {unit.topics.map((topic) => (
                          <li key={topic} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] shrink-0" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </PageTransition>
  );
}
