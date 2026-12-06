import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  DEMO_CLASS_STUDENTS,
  DEMO_NOTICES,
  DEMO_NOTES,
} from '@/services/demoData';

export type DemoMarkStatus = 'present' | 'absent' | 'approved_leave';

interface DemoContextValue {
  submittedAssignmentIds: string[];
  markAssignmentSubmitted: (id: string) => void;
  demoAttendanceMarks: Record<string, DemoMarkStatus>;
  setDemoAttendanceMark: (enrollment: string, status: DemoMarkStatus) => void;
  demoPublishedAttendance: boolean;
  publishDemoAttendance: () => void;
  demoNotices: typeof DEMO_NOTICES;
  addDemoNotice: (title: string, summary: string) => void;
  demoNotes: typeof DEMO_NOTES;
  resetDemoSession: () => void;
}

const DemoContext = createContext<DemoContextValue | undefined>(undefined);

const initialAttendance = () =>
  Object.fromEntries(
    DEMO_CLASS_STUDENTS.map((s) => [s.enrollment, 'present' as DemoMarkStatus])
  );

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [submittedAssignmentIds, setSubmittedAssignmentIds] = useState<string[]>([]);
  const [demoAttendanceMarks, setDemoAttendanceMarks] = useState<Record<string, DemoMarkStatus>>(
    initialAttendance
  );
  const [demoPublishedAttendance, setDemoPublishedAttendance] = useState(false);
  const [demoNotices, setDemoNotices] = useState(DEMO_NOTICES);
  const [demoNotes] = useState(DEMO_NOTES);

  const markAssignmentSubmitted = useCallback((id: string) => {
    setSubmittedAssignmentIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const setDemoAttendanceMark = useCallback((enrollment: string, status: DemoMarkStatus) => {
    setDemoPublishedAttendance(false);
    setDemoAttendanceMarks((prev) => ({ ...prev, [enrollment]: status }));
  }, []);

  const publishDemoAttendance = useCallback(() => {
    setDemoPublishedAttendance(true);
  }, []);

  const addDemoNotice = useCallback((title: string, summary: string) => {
    setDemoNotices((prev) => [
      {
        id: `demo-n-${Date.now()}`,
        title,
        category: 'Event',
        date: 'Simulated Just Now',
        summary,
      },
      ...prev,
    ]);
  }, []);

  const resetDemoSession = useCallback(() => {
    setSubmittedAssignmentIds([]);
    setDemoAttendanceMarks(initialAttendance());
    setDemoPublishedAttendance(false);
    setDemoNotices(DEMO_NOTICES);
  }, []);

  return (
    <DemoContext.Provider
      value={{
        submittedAssignmentIds,
        markAssignmentSubmitted,
        demoAttendanceMarks,
        setDemoAttendanceMark,
        demoPublishedAttendance,
        publishDemoAttendance,
        demoNotices,
        addDemoNotice,
        demoNotes,
        resetDemoSession,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error('useDemo must be used within a DemoProvider');
  }
  return ctx;
}
