/**
 * ISOLATED DEMO DATASET — 100% SYNTHETIC & FICTIONAL DATA
 * Never connects to Supabase or exposes real student/faculty records.
 */

export const DEMO_STUDENT_PROFILE = {
  fullName: 'Demo Student (Sample)',
  enrollmentNumber: '0000DEMO1001',
  branch: 'Computer Science & Engineering (Demo)',
  semester: 'Semester 5 (Sample)',
  section: 'Demo-A',
  academicYear: '2026–27 (Sample)',
  email: 'demo.student@example.invalid',
  cgpa: 8.5,
};

export const DEMO_FACULTY_PROFILE = {
  fullName: 'Prof. Demo Evaluator',
  facultyId: 'DEMO-FAC-001',
  department: 'Computer Science & Engineering (Demo)',
  designation: 'Associate Professor (Sample)',
  email: 'demo.faculty@example.invalid',
};

export interface DemoSubjectAttendance {
  code: string;
  name: string;
  attended: number;
  total: number;
  percentage: number;
}

export const DEMO_SUBJECTS: DemoSubjectAttendance[] = [
  { code: 'DEMO-501', name: 'Theory of Computation (Sample)', attended: 28, total: 32, percentage: 88 },
  { code: 'DEMO-502', name: 'Database Management Systems (Sample)', attended: 30, total: 34, percentage: 88 },
  { code: 'DEMO-503', name: 'Web Technologies (Sample)', attended: 22, total: 30, percentage: 73 },
  { code: 'DEMO-504', name: 'Data Analytics (Sample)', attended: 25, total: 28, percentage: 89 },
];

export const DEMO_NOTICES = [
  {
    id: 'demo-n1',
    title: 'Sample Mid-Semester Examination Schedule',
    category: 'Exam' as const,
    date: 'Sample Date • 18 Dec',
    summary: 'Illustrative notice showing how examination timetables appear in Student & Faculty portals.',
  },
  {
    id: 'demo-n2',
    title: 'Sample Scholarship Renewal Reminder',
    category: 'Scholarship' as const,
    date: 'Sample Date • 25 Dec',
    summary: 'Demonstrates scholarship deadline alerts and category filtering in Demo Mode.',
  },
  {
    id: 'demo-n3',
    title: 'Sample Campus Tech Symposium',
    category: 'Event' as const,
    date: 'Sample Date • 05 Jan',
    summary: 'Example campus event circular integrated with the Academic Calendar.',
  },
];

export const DEMO_NOTES = [
  {
    id: 'demo-m1',
    code: 'DEMO-501',
    unit: 'Unit 1',
    title: 'Finite Automata & DFA Basics (Sample PDF)',
    faculty: 'Prof. Demo Evaluator',
    size: '1.8 MB',
    preview: 'Sample overview: Deterministic Finite Automata (DFA) state transitions, formal 5-tuple definition, and regular language acceptance.',
  },
  {
    id: 'demo-m2',
    code: 'DEMO-502',
    unit: 'Unit 3',
    title: 'Normalization 1NF to BCNF (Sample PPTX)',
    faculty: 'Prof. Demo Evaluator',
    size: '2.4 MB',
    preview: 'Sample overview: Functional dependencies, lossless join decomposition, and Boyce-Codd Normal Form examples.',
  },
  {
    id: 'demo-m3',
    code: 'DEMO-503',
    unit: 'Unit 2',
    title: 'Modern React & TypeScript Patterns (Sample PDF)',
    faculty: 'Prof. Demo Evaluator',
    size: '1.5 MB',
    preview: 'Sample overview: Component composition, hooks, and responsive layout architecture.',
  },
];

export const DEMO_ASSIGNMENTS = [
  {
    id: 'demo-a1',
    code: 'DEMO-501',
    title: 'Sample Assignment: Construct Minimal DFA',
    dueDate: 'Sample Due • 12 Dec',
    maxMarks: 20,
    initialStatus: 'Pending' as const,
  },
  {
    id: 'demo-a2',
    code: 'DEMO-502',
    title: 'Sample Assignment: ER Diagram & SQL Schema',
    dueDate: 'Sample Due • 16 Dec',
    maxMarks: 20,
    initialStatus: 'Evaluated' as const,
    obtainedMarks: 18,
    feedback: 'Clean schema normalization (Sample Feedback).',
  },
];

export const DEMO_CALENDAR_EVENTS = [
  { id: 'dc-1', title: 'Sample MST-II Exam Window', type: 'exam', date: '2026-12-18' },
  { id: 'dc-2', title: 'Sample Assignment Submission', type: 'assignment', date: '2026-12-12' },
  { id: 'dc-3', title: 'Sample Winter Break Holiday', type: 'holiday', date: '2026-12-25' },
  { id: 'dc-4', title: 'Sample Tech Symposium', type: 'event', date: '2027-01-05' },
];

export const DEMO_FEES = [
  { id: 'df-1', semester: 'Sample Semester 5', total: 42000, paid: 30000, status: 'Partial' as const },
  { id: 'df-2', semester: 'Sample Semester 4', total: 42000, paid: 42000, status: 'Paid' as const },
];

export const DEMO_SCHOLARSHIPS = [
  {
    id: 'ds-1',
    name: 'Sample Merit Grant Scheme',
    provider: 'Demo Institutional Grant',
    amount: 'Sample ₹15,000 Waiver',
    deadline: '31 Dec (Sample)',
    status: 'Eligible' as const,
  },
  {
    id: 'ds-2',
    name: 'Sample State Post-Matric Scheme',
    provider: 'Demo Welfare Portal',
    amount: 'Sample ₹30,000 / year',
    deadline: '15 Jan (Sample)',
    status: 'Applied' as const,
  },
];

export const DEMO_CLASS_STUDENTS = [
  { enrollment: '0000DEMO1001', name: 'Demo Student One (Sample)', attendance: 88 },
  { enrollment: '0000DEMO1002', name: 'Demo Student Two (Sample)', attendance: 92 },
  { enrollment: '0000DEMO1003', name: 'Demo Student Three (Sample)', attendance: 71 },
  { enrollment: '0000DEMO1004', name: 'Demo Student Four (Sample)', attendance: 84 },
];
