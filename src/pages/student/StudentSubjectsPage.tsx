import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Progress';
import { studentService, type StudentSubjectData } from '@/services/studentService';

export function StudentSubjectsPage() {
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<StudentSubjectData[]>([]);

  useEffect(() => {
    let active = true;
    studentService.getEnrolledSubjects().then((data) => {
      if (!active) return;
      setSubjects(data);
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
        <Skeleton className="h-44" />
      </div>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title="Enrolled Subjects"
        subtitle="Verified subjects mapped to your active semester enrollment"
      />

      {subjects.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-[var(--text-muted)]">
            No enrolled subjects found in your student record yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subj) => (
            <Card key={subj.id} interactive>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="primary">{subj.code}</Badge>
                  <Badge variant="neutral">{subj.subjectType}</Badge>
                </div>
                <h3 className="text-base font-semibold leading-snug">{subj.name}</h3>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                  <span>{subj.rgpvScheme}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                    <BookOpen className="h-3.5 w-3.5" />
                    {subj.credits} Credits
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
