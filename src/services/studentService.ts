import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { storageService, type StorageBucket } from '@/services/storageService';

export interface NotificationPreferences {
  email_notices: boolean;
  attendance_alerts: boolean;
  assignment_reminders: boolean;
  fee_reminders: boolean;
}

export interface StudentProfileData {
  id: string;
  userId: string;
  fullName: string;
  enrollmentNumber: string;
  email: string;
  phone: string | null;
  section: string;
  batch: string;
  cgpa: number | null;
  departmentName: string;
  branchName: string;
  branchCode: string;
  semesterNumber: number;
  semesterLabel: string;
  academicYear: string;
  avatarPath: string | null;
  avatarUrl: string | null;
  notificationPreferences: NotificationPreferences;
}

export interface StudentSubjectData {
  id: string;
  code: string;
  name: string;
  credits: number;
  subjectType: 'Theory' | 'Practical' | 'Elective';
  rgpvScheme: string;
  semesterNumber: number;
  syllabusUnits: Array<{ unitNumber: number; title: string; hours: number; topics: string[] }>;
  officialSyllabusUrl: string | null;
  previousPapersUrl: string | null;
  sourceVerified: boolean;
  syllabusUpdatedAt: string | null;
}

export interface AttendanceRecordRow {
  id: string;
  status: 'present' | 'absent' | 'late' | 'approved_leave';
  sessionDate: string;
  topic: string | null;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
}

export interface SubjectAttendanceSummary {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  totalClasses: number;
  attendedClasses: number;
  missedClasses: number;
  approvedLeaves: number;
  percentage: number;
}

export interface MonthlyAttendancePoint {
  month: string;
  attended: number;
  total: number;
  percentage: number;
}

export interface StudentFeeData {
  id: string;
  semesterLabel: string;
  academicYear: string;
  tuitionFee: number;
  examFee: number;
  labFee: number;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: 'Paid' | 'Partial' | 'Pending';
  receiptPath: string | null;
}

export interface FeePaymentHistoryRow {
  id: string;
  amount: number;
  paymentMode: string;
  transactionRef: string;
  paidAt: string;
  receiptPath: string | null;
  verified: boolean;
}

export interface StudentScholarshipData {
  id: string;
  schemeName: string;
  provider: string;
  amountLabel: string;
  eligibilityNotes: string | null;
  deadline: string | null;
  status: 'Eligible' | 'Applied' | 'Approved' | 'Closed';
  applicationUrl: string | null;
}

export interface StudyMaterialData {
  id: string;
  title: string;
  unitLabel: string;
  materialType: 'notes' | 'syllabus' | 'lab_manual';
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  storageBucket: StorageBucket;
  storagePath: string;
  fileMime: string;
  fileSizeBytes: number;
  createdAt: string;
}

export interface NoticeData {
  id: string;
  title: string;
  summary: string;
  body: string | null;
  category: 'Exam' | 'Academic' | 'Event' | 'Scholarship' | 'General' | 'Holiday';
  isPinned: boolean;
  publishedAt: string;
  departmentName: string | null;
  attachmentPath: string | null;
}

export interface AssignmentWithSubmission {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  maxMarks: number;
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  submission: {
    id: string;
    status: 'Submitted' | 'Evaluated' | 'Late';
    storagePath: string;
    obtainedMarks: number | null;
    remarks: string | null;
    submittedAt: string;
  } | null;
}

const DEFAULT_PREFS: NotificationPreferences = {
  email_notices: true,
  attendance_alerts: true,
  assignment_reminders: true,
  fee_reminders: true,
};

export const studentService = {
  isConfigured: isSupabaseConfigured,

  async getStudentProfile(): Promise<StudentProfileData | null> {
    if (!isSupabaseConfigured || !supabase) return null;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: userRow } = await supabase
      .from('users')
      .select('email, full_name, phone, avatar_path, notification_preferences')
      .eq('id', user.id)
      .single();

    const { data: studentRow, error } = await supabase
      .from('students')
      .select(
        `
        id, user_id, enrollment_number, institutional_email, full_name, section, batch, cgpa, phone,
        branches ( code, name, departments ( name ) ),
        semesters ( number, label ),
        academic_sessions ( label )
      `
      )
      .eq('user_id', user.id)
      .single();

    if (error || !studentRow) return null;

    const branch = Array.isArray(studentRow.branches)
      ? studentRow.branches[0]
      : studentRow.branches;
    const dept = branch?.departments
      ? Array.isArray(branch.departments)
        ? branch.departments[0]
        : branch.departments
      : null;
    const sem = Array.isArray(studentRow.semesters)
      ? studentRow.semesters[0]
      : studentRow.semesters;
    const sess = Array.isArray(studentRow.academic_sessions)
      ? studentRow.academic_sessions[0]
      : studentRow.academic_sessions;

    let avatarUrl: string | null = null;
    if (userRow?.avatar_path) {
      const signed = await storageService.getSignedUrl('profile-photos', userRow.avatar_path, 3600);
      if (signed.ok && signed.url) avatarUrl = signed.url;
    }

    return {
      id: studentRow.id,
      userId: user.id,
      fullName: studentRow.full_name || userRow?.full_name || 'Student',
      enrollmentNumber: studentRow.enrollment_number,
      email: studentRow.institutional_email || userRow?.email || '',
      phone: studentRow.phone || userRow?.phone || null,
      section: studentRow.section,
      batch: studentRow.batch,
      cgpa: studentRow.cgpa,
      departmentName: dept?.name || 'Engineering',
      branchName: branch?.name || 'B.Tech',
      branchCode: branch?.code || '',
      semesterNumber: sem?.number || 1,
      semesterLabel: sem?.label || 'Semester 1',
      academicYear: sess?.label || '2026-27',
      avatarPath: userRow?.avatar_path || null,
      avatarUrl,
      notificationPreferences: {
        ...DEFAULT_PREFS,
        ...(userRow?.notification_preferences as Partial<NotificationPreferences> | undefined),
      },
    };
  },

  async getEnrolledSubjects(): Promise<StudentSubjectData[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('student_subjects')
      .select(
        `
        subjects (
          id, code, name, credits, subject_type, rgpv_scheme,
          syllabus_units, official_syllabus_url, previous_papers_url,
          source_verified, syllabus_updated_at,
          semesters ( number )
        )
      `
      );

    if (error || !data) return [];

    return data
      .map((row) => {
        const s = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
        if (!s) return null;
        const sem = Array.isArray(s.semesters) ? s.semesters[0] : s.semesters;
        return {
          id: s.id,
          code: s.code,
          name: s.name,
          credits: s.credits,
          subjectType: s.subject_type,
          rgpvScheme: s.rgpv_scheme,
          semesterNumber: sem?.number ?? 1,
          syllabusUnits: Array.isArray(s.syllabus_units) ? s.syllabus_units : [],
          officialSyllabusUrl: s.official_syllabus_url ?? null,
          previousPapersUrl: s.previous_papers_url ?? null,
          sourceVerified: Boolean(s.source_verified),
          syllabusUpdatedAt: s.syllabus_updated_at ?? null,
        } as StudentSubjectData;
      })
      .filter((x): x is StudentSubjectData => x !== null);
  },

  async getAttendanceData(): Promise<{
    records: AttendanceRecordRow[];
    bySubject: SubjectAttendanceSummary[];
    monthly: MonthlyAttendancePoint[];
    overall: { total: number; attended: number; missed: number; approvedLeaves: number; percentage: number };
  }> {
    const empty = {
      records: [],
      bySubject: [],
      monthly: [],
      overall: { total: 0, attended: 0, missed: 0, approvedLeaves: 0, percentage: 0 },
    };

    if (!isSupabaseConfigured || !supabase) return empty;

    const { data, error } = await supabase
      .from('attendance_records')
      .select(
        `
        id, status,
        attendance_sessions (
          session_date, topic, subject_id,
          subjects ( code, name )
        )
      `
      )
      .order('marked_at', { ascending: false });

    if (error || !data) return empty;

    const records: AttendanceRecordRow[] = data
      .map((r) => {
        const sess = Array.isArray(r.attendance_sessions)
          ? r.attendance_sessions[0]
          : r.attendance_sessions;
        if (!sess) return null;
        const subj = Array.isArray(sess.subjects) ? sess.subjects[0] : sess.subjects;
        return {
          id: r.id,
          status: r.status as AttendanceRecordRow['status'],
          sessionDate: sess.session_date,
          topic: sess.topic ?? null,
          subjectId: sess.subject_id,
          subjectCode: subj?.code ?? 'SUBJ',
          subjectName: subj?.name ?? 'Subject',
        };
      })
      .filter((x): x is AttendanceRecordRow => x !== null);

    // Approved leave policy: counted in total classes; tracked distinctly as approvedLeaves (not marked as attended).
    const subjMap = new Map<string, SubjectAttendanceSummary>();
    const monthMap = new Map<string, { attended: number; total: number }>();

    let total = 0;
    let attended = 0;
    let missed = 0;
    let approvedLeaves = 0;

    for (const rec of records) {
      total += 1;
      const isAttended = rec.status === 'present' || rec.status === 'late';
      const isLeave = rec.status === 'approved_leave';
      if (isAttended) attended += 1;
      else if (isLeave) approvedLeaves += 1;
      else missed += 1;

      const cur = subjMap.get(rec.subjectId) ?? {
        subjectId: rec.subjectId,
        subjectCode: rec.subjectCode,
        subjectName: rec.subjectName,
        totalClasses: 0,
        attendedClasses: 0,
        missedClasses: 0,
        approvedLeaves: 0,
        percentage: 0,
      };
      cur.totalClasses += 1;
      if (isAttended) cur.attendedClasses += 1;
      else if (isLeave) cur.approvedLeaves += 1;
      else cur.missedClasses += 1;
      cur.percentage = Math.round((cur.attendedClasses / cur.totalClasses) * 100);
      subjMap.set(rec.subjectId, cur);

      const monthKey = rec.sessionDate.slice(0, 7);
      const m = monthMap.get(monthKey) ?? { attended: 0, total: 0 };
      m.total += 1;
      if (isAttended) m.attended += 1;
      monthMap.set(monthKey, m);
    }

    const monthly: MonthlyAttendancePoint[] = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, m]) => ({
        month,
        attended: m.attended,
        total: m.total,
        percentage: Math.round((m.attended / m.total) * 100),
      }));

    return {
      records,
      bySubject: Array.from(subjMap.values()),
      monthly,
      overall: {
        total,
        attended,
        missed,
        approvedLeaves,
        percentage: total > 0 ? Math.round((attended / total) * 100) : 0,
      },
    };
  },

  async getFeesAndPayments(): Promise<{
    fees: StudentFeeData[];
    payments: FeePaymentHistoryRow[];
  }> {
    if (!isSupabaseConfigured || !supabase) return { fees: [], payments: [] };

    const [{ data: feesRows }, { data: paymentRows }] = await Promise.all([
      supabase
        .from('fees')
        .select(
          `
          id, tuition_fee, exam_fee, lab_fee, paid_amount, due_date, status, receipt_path,
          semesters ( label ),
          academic_sessions ( label )
        `
        )
        .order('due_date', { ascending: false }),
      supabase
        .from('fee_payments')
        .select('id, amount, payment_mode, transaction_ref, paid_at, receipt_path, verified')
        .eq('verified', true)
        .order('paid_at', { ascending: false }),
    ]);

    const fees: StudentFeeData[] = (feesRows ?? []).map((f) => {
      const sem = Array.isArray(f.semesters) ? f.semesters[0] : f.semesters;
      const sess = Array.isArray(f.academic_sessions)
        ? f.academic_sessions[0]
        : f.academic_sessions;
      const total = Number(f.tuition_fee) + Number(f.exam_fee) + Number(f.lab_fee);
      const paid = Number(f.paid_amount);
      return {
        id: f.id,
        semesterLabel: sem?.label ?? 'Semester',
        academicYear: sess?.label ?? '',
        tuitionFee: Number(f.tuition_fee),
        examFee: Number(f.exam_fee),
        labFee: Number(f.lab_fee),
        totalFee: total,
        paidAmount: paid,
        pendingAmount: Math.max(0, total - paid),
        dueDate: f.due_date,
        status: f.status,
        receiptPath: f.receipt_path,
      };
    });

    const payments: FeePaymentHistoryRow[] = (paymentRows ?? []).map((p) => ({
      id: p.id,
      amount: Number(p.amount),
      paymentMode: p.payment_mode,
      transactionRef: p.transaction_ref,
      paidAt: p.paid_at,
      receiptPath: p.receipt_path,
      verified: p.verified,
    }));

    return { fees, payments };
  },

  async getScholarships(): Promise<StudentScholarshipData[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('scholarships')
      .select('id, scheme_name, provider, amount_label, eligibility_notes, deadline, status, application_url')
      .order('deadline', { ascending: true });

    if (error || !data) return [];

    return data.map((s) => ({
      id: s.id,
      schemeName: s.scheme_name,
      provider: s.provider,
      amountLabel: s.amount_label,
      eligibilityNotes: s.eligibility_notes,
      deadline: s.deadline,
      status: s.status,
      applicationUrl: s.application_url,
    }));
  },

  async getStudyMaterials(): Promise<StudyMaterialData[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('study_materials')
      .select(
        `
        id, title, unit_label, material_type, storage_bucket, storage_path, file_mime, file_size_bytes, created_at,
        subjects ( code, name ),
        faculty ( full_name )
      `
      )
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map((m) => {
      const subj = Array.isArray(m.subjects) ? m.subjects[0] : m.subjects;
      const fac = Array.isArray(m.faculty) ? m.faculty[0] : m.faculty;
      return {
        id: m.id,
        title: m.title,
        unitLabel: m.unit_label,
        materialType: m.material_type,
        subjectCode: subj?.code ?? '',
        subjectName: subj?.name ?? '',
        facultyName: fac?.full_name ?? 'Faculty',
        storageBucket: (m.storage_bucket as StorageBucket) || 'notes',
        storagePath: m.storage_path,
        fileMime: m.file_mime,
        fileSizeBytes: m.file_size_bytes,
        createdAt: m.created_at,
      };
    });
  },

  async getNotices(): Promise<NoticeData[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('notices')
      .select(
        `
        id, title, summary, body, category, is_pinned, published_at, attachment_path,
        departments ( name )
      `
      )
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false });

    if (error || !data) return [];

    return data.map((n) => {
      const dept = Array.isArray(n.departments) ? n.departments[0] : n.departments;
      return {
        id: n.id,
        title: n.title,
        summary: n.summary,
        body: n.body,
        category: n.category,
        isPinned: n.is_pinned,
        publishedAt: n.published_at,
        departmentName: dept?.name ?? null,
        attachmentPath: n.attachment_path,
      };
    });
  },

  async getAssignments(): Promise<AssignmentWithSubmission[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data: assignmentsData, error } = await supabase
      .from('assignments')
      .select(
        `
        id, title, description, due_date, max_marks,
        subjects ( code, name ),
        faculty ( full_name )
      `
      )
      .order('due_date', { ascending: true });

    if (error || !assignmentsData) return [];

    const { data: submissionsData } = await supabase
      .from('submissions')
      .select('id, assignment_id, status, storage_path, obtained_marks, remarks, submitted_at');

    const subMap = new Map(
      (submissionsData ?? []).map((s) => [s.assignment_id, s])
    );

    return assignmentsData.map((a) => {
      const subj = Array.isArray(a.subjects) ? a.subjects[0] : a.subjects;
      const fac = Array.isArray(a.faculty) ? a.faculty[0] : a.faculty;
      const sub = subMap.get(a.id);
      return {
        id: a.id,
        title: a.title,
        description: a.description,
        dueDate: a.due_date,
        maxMarks: a.max_marks,
        subjectCode: subj?.code ?? '',
        subjectName: subj?.name ?? '',
        facultyName: fac?.full_name ?? 'Faculty',
        submission: sub
          ? {
              id: sub.id,
              status: sub.status,
              storagePath: sub.storage_path,
              obtainedMarks: sub.obtained_marks,
              remarks: sub.remarks,
              submittedAt: sub.submitted_at,
            }
          : null,
      };
    });
  },

  async submitAssignment(
    assignmentId: string,
    studentId: string,
    userId: string,
    file: File
  ): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const objectPath = `${userId}/${assignmentId}/${Date.now()}-${file.name}`;
    const uploadRes = await storageService.uploadPrivateFile('assignments', objectPath, file);
    if (!uploadRes.ok || !uploadRes.path) {
      return { ok: false, message: uploadRes.error || 'File upload failed.' };
    }

    const { error } = await supabase.from('submissions').upsert(
      {
        assignment_id: assignmentId,
        student_id: studentId,
        storage_path: uploadRes.path,
        status: 'Submitted',
        submitted_at: new Date().toISOString(),
      },
      { onConflict: 'assignment_id,student_id' }
    );

    if (error) {
      return { ok: false, message: error.message };
    }

    return { ok: true, message: 'Assignment submitted successfully.' };
  },

  async updateNotificationPreferences(
    prefs: NotificationPreferences
  ): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated.' };

    const { error } = await supabase
      .from('users')
      .update({ notification_preferences: prefs })
      .eq('id', user.id);

    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Notification preferences saved.' };
  },

  async uploadProfilePhoto(file: File): Promise<{ ok: boolean; url?: string; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated.' };

    const path = `${user.id}/avatar-${Date.now()}.${file.name.split('.').pop() || 'png'}`;
    const upload = await storageService.uploadPrivateFile('profile-photos', path, file);
    if (!upload.ok || !upload.path) {
      return { ok: false, message: upload.error || 'Upload failed.' };
    }

    const { error } = await supabase
      .from('users')
      .update({ avatar_path: upload.path })
      .eq('id', user.id);

    if (error) return { ok: false, message: error.message };

    const signed = await storageService.getSignedUrl('profile-photos', upload.path, 3600);
    return {
      ok: true,
      url: signed.url,
      message: 'Profile photo updated.',
    };
  },
};
