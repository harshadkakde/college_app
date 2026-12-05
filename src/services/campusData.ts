import type {
  AssignmentItem,
  FeeRecord,
  NoteResource,
  NoticeItem,
  RgpvSubjectSyllabus,
  ScholarshipItem,
  SubjectItem,
} from '@/types';

export const STUDENT_PROFILE_SAMPLE = {
  name: 'Aarav Sharma',
  enrollmentNumber: '0112CS231042',
  branch: 'Computer Science & Engineering',
  semester: 5,
  section: 'A',
  batch: '2023 – 2027',
  cgpa: 8.46,
  email: 'aarav.sharma@bistbhopal.ac.in',
  phone: '+91 98765 43210',
  mentor: 'Prof. Neha Tiwari',
  university: 'RGPV, Bhopal',
};

export const FACULTY_PROFILE_SAMPLE = {
  name: 'Dr. Rajesh Kumar Verma',
  facultyId: 'BIST-FAC-204',
  department: 'Computer Science & Engineering',
  designation: 'Associate Professor',
  email: 'rajesh.verma@bistbhopal.ac.in',
  phone: '+91 94250 11223',
  office: 'Block A, Room 208',
};

export const STUDENT_SUBJECTS: SubjectItem[] = [
  {
    code: 'CS-501',
    name: 'Theory of Computation',
    credits: 4,
    faculty: 'Dr. Rajesh Verma',
    type: 'Theory',
    attendancePercent: 86,
    attendedClasses: 31,
    totalClasses: 36,
    semester: 5,
  },
  {
    code: 'CS-502',
    name: 'Database Management Systems',
    credits: 4,
    faculty: 'Prof. Neha Tiwari',
    type: 'Theory',
    attendancePercent: 91,
    attendedClasses: 32,
    totalClasses: 35,
    semester: 5,
  },
  {
    code: 'CS-503',
    name: 'Data Analytics & Visualization',
    credits: 3,
    faculty: 'Prof. Amitabh Saxena',
    type: 'Elective',
    attendancePercent: 78,
    attendedClasses: 25,
    totalClasses: 32,
    semester: 5,
  },
  {
    code: 'CS-504',
    name: 'Internet & Web Technology',
    credits: 3,
    faculty: 'Prof. Priya Deshmukh',
    type: 'Theory',
    attendancePercent: 83,
    attendedClasses: 29,
    totalClasses: 35,
    semester: 5,
  },
  {
    code: 'CS-505',
    name: 'DBMS & Web Technology Lab',
    credits: 2,
    faculty: 'Prof. Neha Tiwari',
    type: 'Practical',
    attendancePercent: 95,
    attendedClasses: 19,
    totalClasses: 20,
    semester: 5,
  },
];

export const CAMPUS_NOTICES: NoticeItem[] = [
  {
    id: 'n-1',
    title: 'RGPV End-Semester Examination Form Submission (Dec 2026)',
    category: 'Exam',
    date: '05 Dec 2026',
    author: 'Examination Cell, BIST',
    pinned: true,
    summary:
      'All B.Tech 3rd, 5th, and 7th semester students must verify their subject codes and submit RGPV exam forms before 15 Dec 2026 without late fee.',
  },
  {
    id: 'n-2',
    title: 'MP Post-Matric & Medhavi Vidyarthi Scholarship Renewal',
    category: 'Scholarship',
    date: '03 Dec 2026',
    author: 'Scholarship Desk',
    pinned: true,
    summary:
      'Eligible students are advised to upload Aadhaar-seeded bank passbook and previous semester marksheet on the MP Scholarship Portal 2.0.',
  },
  {
    id: 'n-3',
    title: 'Mid-Semester Test II Timetable Published',
    category: 'Academic',
    date: '01 Dec 2026',
    author: 'Dean Academics',
    summary:
      'MST-II for all B.Tech branches will commence from 18 Dec 2026 in morning and afternoon shifts. Minimum 75% attendance is mandatory.',
  },
  {
    id: 'n-4',
    title: 'BIST TechFest & Smart India Hackathon Internal Round',
    category: 'Event',
    date: '28 Nov 2026',
    author: 'Innovation & E-Cell',
    summary:
      'Register your 4-member team for the internal hackathon screening at Auditorium Block B. Top 5 teams advance to the national round.',
  },
];

export const SAMPLE_NOTES: NoteResource[] = [
  {
    id: 'note-1',
    title: 'Unit 1 & 2: Finite Automata, DFA, NFA & Regular Expressions',
    subjectCode: 'CS-501',
    subjectName: 'Theory of Computation',
    unit: 'Unit 1–2',
    uploadedBy: 'Dr. Rajesh Verma',
    uploadedAt: '02 Dec 2026',
    fileType: 'PDF',
    size: '2.4 MB',
  },
  {
    id: 'note-2',
    title: 'Normalization (1NF to BCNF) & Transaction Concurrency Control',
    subjectCode: 'CS-502',
    subjectName: 'Database Management Systems',
    unit: 'Unit 3',
    uploadedBy: 'Prof. Neha Tiwari',
    uploadedAt: '30 Nov 2026',
    fileType: 'PDF',
    size: '3.1 MB',
  },
  {
    id: 'note-3',
    title: 'RESTful APIs, React Architecture & Modern Web Standards',
    subjectCode: 'CS-504',
    subjectName: 'Internet & Web Technology',
    unit: 'Unit 4',
    uploadedBy: 'Prof. Priya Deshmukh',
    uploadedAt: '27 Nov 2026',
    fileType: 'PPTX',
    size: '4.8 MB',
  },
  {
    id: 'note-4',
    title: 'Exploratory Data Analysis & Regression Models Workbook',
    subjectCode: 'CS-503',
    subjectName: 'Data Analytics & Visualization',
    unit: 'Unit 2',
    uploadedBy: 'Prof. Amitabh Saxena',
    uploadedAt: '24 Nov 2026',
    fileType: 'DOCX',
    size: '1.6 MB',
  },
];

export const SAMPLE_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'asg-1',
    title: 'Construct Minimal DFA & Prove Pumping Lemma Examples',
    subjectCode: 'CS-501',
    subjectName: 'Theory of Computation',
    dueDate: '10 Dec 2026',
    status: 'Pending',
    maxMarks: 20,
  },
  {
    id: 'asg-2',
    title: 'ER Diagram & SQL Schema for Hospital Management System',
    subjectCode: 'CS-502',
    subjectName: 'Database Management Systems',
    dueDate: '08 Dec 2026',
    status: 'Submitted',
    maxMarks: 20,
  },
  {
    id: 'asg-3',
    title: 'Responsive Portfolio Layout using Semantic HTML & CSS Grid',
    subjectCode: 'CS-504',
    subjectName: 'Internet & Web Technology',
    dueDate: '01 Dec 2026',
    status: 'Evaluated',
    maxMarks: 20,
    obtainedMarks: 18,
  },
];

export const SAMPLE_FEES: FeeRecord[] = [
  {
    id: 'fee-sem5',
    semester: 'Semester V (2026–27)',
    tuitionFee: 38500,
    examFee: 2150,
    labFee: 3500,
    total: 44150,
    paid: 30000,
    dueDate: '20 Dec 2026',
    status: 'Partial',
  },
  {
    id: 'fee-sem4',
    semester: 'Semester IV (2025–26)',
    tuitionFee: 38500,
    examFee: 2000,
    labFee: 3500,
    total: 44000,
    paid: 44000,
    dueDate: '15 Jun 2026',
    status: 'Paid',
  },
  {
    id: 'fee-sem3',
    semester: 'Semester III (2025–26)',
    tuitionFee: 38500,
    examFee: 2000,
    labFee: 3500,
    total: 44000,
    paid: 44000,
    dueDate: '18 Dec 2025',
    status: 'Paid',
  },
];

export const SAMPLE_SCHOLARSHIPS: ScholarshipItem[] = [
  {
    id: 'sch-1',
    name: 'Mukhyamantri Medhavi Vidyarthi Yojana (MMVY)',
    provider: 'Govt. of Madhya Pradesh',
    amount: 'Up to 100% Tuition Fee',
    eligibility: 'MP Domicile, >= 70% in MP Board / >= 85% CBSE 12th, Family income < ₹6 LPA',
    deadline: '31 Dec 2026',
    status: 'Approved',
  },
  {
    id: 'sch-2',
    name: 'MP Post-Matric Scholarship (OBC / SC / ST)',
    provider: 'Tribal & Backward Classes Welfare Dept.',
    amount: '₹28,000 – ₹45,000 / year',
    eligibility: 'Valid Caste & Income Certificate, 75% Attendance',
    deadline: '25 Dec 2026',
    status: 'Applied',
  },
  {
    id: 'sch-3',
    name: 'BIST Academic Merit Grant',
    provider: 'Bansal Group of Institutes',
    amount: '₹15,000 Semester Waiver',
    eligibility: 'Top 5% SGPA in RGPV University Examinations',
    deadline: '15 Jan 2027',
    status: 'Eligible',
  },
];

export const RGPV_SYLLABUS_DATA: RgpvSubjectSyllabus[] = [
  {
    code: 'CS-501',
    title: 'Theory of Computation',
    semester: 5,
    branch: 'CSE',
    scheme: 'RGPV Choice Based Credit System (CBCS)',
    units: [
      {
        unitNumber: 1,
        title: 'Introduction & Finite Automata',
        hours: 9,
        topics: ['Alphabets, Strings & Languages', 'Deterministic Finite Automata (DFA)', 'NFA & Equivalence with DFA', 'Mealy and Moore Machines'],
      },
      {
        unitNumber: 2,
        title: 'Regular Expressions & Grammars',
        hours: 8,
        topics: ['Regular Expressions & Identities', 'Arden’s Theorem', 'Pumping Lemma for Regular Languages', 'Myhill-Nerode Theorem'],
      },
      {
        unitNumber: 3,
        title: 'Context-Free Grammars & PDA',
        hours: 9,
        topics: ['CFG & Parse Trees', 'Ambiguity & Simplification', 'Chomsky & Greibach Normal Forms', 'Pushdown Automata (PDA)'],
      },
      {
        unitNumber: 4,
        title: 'Turing Machines',
        hours: 8,
        topics: ['Turing Machine Model', 'Variants of Turing Machines', 'Recursive & Recursively Enumerable Languages', 'Church-Turing Thesis'],
      },
      {
        unitNumber: 5,
        title: 'Undecidability & Complexity',
        hours: 6,
        topics: ['Halting Problem', 'Post Correspondence Problem', 'P, NP & NP-Complete Classes'],
      },
    ],
  },
  {
    code: 'CS-502',
    title: 'Database Management Systems',
    semester: 5,
    branch: 'CSE',
    scheme: 'RGPV Choice Based Credit System (CBCS)',
    units: [
      {
        unitNumber: 1,
        title: 'DBMS Architecture & ER Modeling',
        hours: 8,
        topics: ['Three-Schema Architecture', 'Data Independence', 'ER & Enhanced ER Diagrams', 'Relational Model Concepts'],
      },
      {
        unitNumber: 2,
        title: 'Relational Algebra & SQL',
        hours: 9,
        topics: ['Relational Algebra & Calculus', 'DDL, DML, DCL & Joins', 'Nested Queries, Views & Triggers'],
      },
      {
        unitNumber: 3,
        title: 'Database Design & Normalization',
        hours: 8,
        topics: ['Functional Dependencies', '1NF, 2NF, 3NF, BCNF & 4NF', 'Lossless Join & Dependency Preservation'],
      },
      {
        unitNumber: 4,
        title: 'Transaction & Concurrency Control',
        hours: 8,
        topics: ['ACID Properties', 'Serializability & Precedence Graph', 'Two-Phase Locking (2PL) & Timestamping'],
      },
      {
        unitNumber: 5,
        title: 'Recovery & Query Optimization',
        hours: 7,
        topics: ['Log-Based Recovery & Checkpoints', 'B+ Tree Indexing', 'Query Cost Estimation'],
      },
    ],
  },
];

export const FACULTY_CLASSES = [
  { id: 'cls-1', subject: 'CS-501 • Theory of Computation', section: 'CSE 5th Sem — A', students: 64, nextSlot: 'Mon, 10:30 AM' },
  { id: 'cls-2', subject: 'CS-501 • Theory of Computation', section: 'CSE 5th Sem — B', students: 62, nextSlot: 'Tue, 11:30 AM' },
  { id: 'cls-3', subject: 'CS-702 • Compiler Design', section: 'CSE 7th Sem — A', students: 58, nextSlot: 'Wed, 09:30 AM' },
];

export const FACULTY_STUDENTS_SAMPLE = [
  { enrollment: '0112CS231042', name: 'Aarav Sharma', semester: '5th', section: 'A', attendance: 86, status: 'Regular' },
  { enrollment: '0112CS231018', name: 'Ananya Verma', semester: '5th', section: 'A', attendance: 93, status: 'Regular' },
  { enrollment: '0112CS231077', name: 'RohanPatel', semester: '5th', section: 'A', attendance: 71, status: 'Low Attendance' },
  { enrollment: '0112CS231091', name: 'Sneha Joshi', semester: '5th', section: 'B', attendance: 88, status: 'Regular' },
  { enrollment: '0112CS231105', name: 'Vikram Singh', semester: '5th', section: 'B', attendance: 64, status: 'Detained Risk' },
];
