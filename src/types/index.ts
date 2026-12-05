export type ThemeMode = 'light' | 'dark';

export type UserRole = 'student' | 'faculty' | 'admin';

export interface NavItem {
  label: string;
  path: string;
  icon: string;
  badge?: string;
}

export interface SubjectItem {
  code: string;
  name: string;
  credits: number;
  faculty: string;
  type: 'Theory' | 'Practical' | 'Elective';
  attendancePercent: number;
  attendedClasses: number;
  totalClasses: number;
  semester: number;
}

export interface NoticeItem {
  id: string;
  title: string;
  category: 'Exam' | 'Academic' | 'Event' | 'Scholarship' | 'General';
  date: string;
  author: string;
  pinned?: boolean;
  summary: string;
}

export interface NoteResource {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  unit: string;
  uploadedBy: string;
  uploadedAt: string;
  fileType: 'PDF' | 'PPTX' | 'DOCX';
  size: string;
}

export interface AssignmentItem {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Evaluated';
  maxMarks: number;
  obtainedMarks?: number;
}

export interface FeeRecord {
  id: string;
  semester: string;
  tuitionFee: number;
  examFee: number;
  labFee: number;
  total: number;
  paid: number;
  dueDate: string;
  status: 'Paid' | 'Pending' | 'Partial';
}

export interface ScholarshipItem {
  id: string;
  name: string;
  provider: string;
  amount: string;
  eligibility: string;
  deadline: string;
  status: 'Eligible' | 'Applied' | 'Approved' | 'Closed';
}

export interface SyllabusUnit {
  unitNumber: number;
  title: string;
  topics: string[];
  hours: number;
}

export interface RgpvSubjectSyllabus {
  code: string;
  title: string;
  semester: number;
  branch: string;
  scheme: string;
  units: SyllabusUnit[];
}
