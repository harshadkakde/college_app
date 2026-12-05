import { isSupabaseConfigured, supabase } from '@/integrations/supabase/client';
import { storageService, type StorageBucket } from '@/services/storageService';

export type FacultyMaterialType =
  | 'notes'
  | 'syllabus'
  | 'lab_manual'
  | 'reference_book'
  | 'previous_paper';

export interface FacultyProfileData {
  id: string;
  userId: string;
  facultyId: string;
  fullName: string;
  email: string;
  departmentName: string;
  designation: string;
  phone: string | null;
  officeLocation: string | null;
}

export interface FacultyAllocation {
  id: string;
  section: string;
  academicSessionId: string;
  academicSessionLabel: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  credits: number;
  branchId: string;
  branchCode: string;
  branchName: string;
  semesterId: string;
  semesterNumber: number;
  semesterLabel: string;
}

export interface AssignedStudentRow {
  studentId: string;
  enrollmentNumber: string;
  fullName: string;
  email: string;
  branchCode: string;
  branchName: string;
  semesterNumber: number;
  section: string;
  batch: string;
  cgpa: number | null;
  subjectAttendance: Array<{
    subjectId: string;
    subjectCode: string;
    subjectName: string;
    attended: number;
    total: number;
    percentage: number;
  }>;
}

export interface AttendanceSessionSummary {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  section: string;
  sessionDate: string;
  sessionSlot: string;
  topic: string | null;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
}

export interface AttendanceSessionRecord {
  recordId: string;
  studentId: string;
  enrollmentNumber: string;
  studentName: string;
  status: 'present' | 'absent' | 'late' | 'approved_leave';
}

export interface AttendanceCorrectionRow {
  id: string;
  studentId: string;
  previousStatus: string;
  newStatus: string;
  reason: string;
  correctedAt: string;
}

export interface FacultyMaterialRow {
  id: string;
  title: string;
  description: string | null;
  unitLabel: string;
  materialType: FacultyMaterialType;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  semesterNumber: number;
  storageBucket: StorageBucket;
  storagePath: string;
  fileMime: string;
  fileSizeBytes: number;
  createdAt: string;
}

export interface FacultyNoticeRow {
  id: string;
  title: string;
  summary: string;
  body: string | null;
  category: 'Exam' | 'Academic' | 'Event' | 'Scholarship' | 'General' | 'Holiday';
  targetRole: 'all' | 'student' | 'faculty';
  publishedAt: string;
  expiresAt: string | null;
  attachmentPath: string | null;
}

export interface FacultyAssignmentRow {
  id: string;
  title: string;
  description: string | null;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  section: string;
  dueDate: string;
  maxMarks: number;
  attachmentPath: string | null;
  submissionCount: number;
}

export interface AssignmentSubmissionRow {
  id: string;
  studentId: string;
  enrollmentNumber: string;
  studentName: string;
  storagePath: string;
  status: 'Submitted' | 'Evaluated' | 'Late';
  obtainedMarks: number | null;
  remarks: string | null;
  submittedAt: string;
}

export const facultyService = {
  isConfigured: isSupabaseConfigured,

  async getFacultyProfile(): Promise<FacultyProfileData | null> {
    if (!isSupabaseConfigured || !supabase) return null;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('faculty')
      .select(
        `
        id, user_id, faculty_id, institutional_email, full_name, designation, phone, office_location,
        departments ( name )
      `
      )
      .eq('user_id', user.id)
      .single();

    if (error || !data) return null;
    const dept = Array.isArray(data.departments) ? data.departments[0] : data.departments;

    return {
      id: data.id,
      userId: user.id,
      facultyId: data.faculty_id,
      fullName: data.full_name,
      email: data.institutional_email,
      departmentName: dept?.name ?? 'Engineering',
      designation: data.designation,
      phone: data.phone,
      officeLocation: data.office_location,
    };
  },

  async getAssignedAllocations(): Promise<FacultyAllocation[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('faculty_subjects')
      .select(
        `
        id, section,
        academic_sessions ( id, label ),
        subjects (
          id, code, name, credits,
          branches ( id, code, name ),
          semesters ( id, number, label )
        )
      `
      );

    if (error || !data) return [];

    return data
      .map((row) => {
        const sess = Array.isArray(row.academic_sessions)
          ? row.academic_sessions[0]
          : row.academic_sessions;
        const subj = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
        if (!sess || !subj) return null;
        const br = Array.isArray(subj.branches) ? subj.branches[0] : subj.branches;
        const sem = Array.isArray(subj.semesters) ? subj.semesters[0] : subj.semesters;
        return {
          id: row.id,
          section: row.section,
          academicSessionId: sess.id,
          academicSessionLabel: sess.label,
          subjectId: subj.id,
          subjectCode: subj.code,
          subjectName: subj.name,
          credits: subj.credits,
          branchId: br?.id ?? '',
          branchCode: br?.code ?? '',
          branchName: br?.name ?? '',
          semesterId: sem?.id ?? '',
          semesterNumber: sem?.number ?? 1,
          semesterLabel: sem?.label ?? 'Semester 1',
        } as FacultyAllocation;
      })
      .filter((x): x is FacultyAllocation => x !== null);
  },

  async getAssignedStudents(): Promise<AssignedStudentRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const allocations = await this.getAssignedAllocations();
    const subjectIds = Array.from(new Set(allocations.map((a) => a.subjectId)));
    if (subjectIds.length === 0) return [];

    const { data: enrollments } = await supabase
      .from('student_subjects')
      .select(
        `
        subject_id,
        subjects ( code, name ),
        students (
          id, enrollment_number, full_name, institutional_email, section, batch, cgpa,
          branches ( code, name ),
          semesters ( number )
        )
      `
      )
      .in('subject_id', subjectIds);

    const { data: records } = await supabase
      .from('attendance_records')
      .select(
        `
        student_id, status,
        attendance_sessions ( subject_id )
      `
      );

    const attLookup = new Map<string, { attended: number; total: number }>();
    for (const r of records ?? []) {
      const sess = Array.isArray(r.attendance_sessions)
        ? r.attendance_sessions[0]
        : r.attendance_sessions;
      if (!sess) continue;
      const key = `${r.student_id}:${sess.subject_id}`;
      const cur = attLookup.get(key) ?? { attended: 0, total: 0 };
      cur.total += 1;
      if (r.status === 'present' || r.status === 'late') cur.attended += 1;
      attLookup.set(key, cur);
    }

    const studentMap = new Map<string, AssignedStudentRow>();

    for (const row of enrollments ?? []) {
      const st = Array.isArray(row.students) ? row.students[0] : row.students;
      const subj = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
      if (!st || !subj) continue;

      const br = Array.isArray(st.branches) ? st.branches[0] : st.branches;
      const sem = Array.isArray(st.semesters) ? st.semesters[0] : st.semesters;

      const existing = studentMap.get(st.id) ?? {
        studentId: st.id,
        enrollmentNumber: st.enrollment_number,
        fullName: st.full_name,
        email: st.institutional_email,
        branchCode: br?.code ?? '',
        branchName: br?.name ?? '',
        semesterNumber: sem?.number ?? 1,
        section: st.section,
        batch: st.batch,
        cgpa: st.cgpa,
        subjectAttendance: [] as AssignedStudentRow['subjectAttendance'],
      };

      const stats = attLookup.get(`${st.id}:${row.subject_id}`) ?? { attended: 0, total: 0 };
      if (!existing.subjectAttendance.some((s) => s.subjectId === row.subject_id)) {
        existing.subjectAttendance.push({
          subjectId: row.subject_id,
          subjectCode: subj.code,
          subjectName: subj.name,
          attended: stats.attended,
          total: stats.total,
          percentage: stats.total > 0 ? Math.round((stats.attended / stats.total) * 100) : 0,
        });
      }

      studentMap.set(st.id, existing);
    }

    return Array.from(studentMap.values()).sort((a, b) =>
      a.enrollmentNumber.localeCompare(b.enrollmentNumber)
    );
  },

  async fetchStudentsForSession(
    subjectId: string,
    academicSessionId: string,
    section: string
  ): Promise<Array<{ id: string; enrollmentNumber: string; fullName: string }>> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('student_subjects')
      .select('students ( id, enrollment_number, full_name, section )')
      .eq('subject_id', subjectId)
      .eq('academic_session_id', academicSessionId);

    if (error || !data) return [];

    return data
      .map((row) => (Array.isArray(row.students) ? row.students[0] : row.students))
      .filter(
        (s): s is { id: string; enrollment_number: string; full_name: string; section: string } =>
          Boolean(s && (!section || s.section === section))
      )
      .map((s) => ({
        id: s.id,
        enrollmentNumber: s.enrollment_number,
        fullName: s.full_name,
      }))
      .sort((a, b) => a.enrollmentNumber.localeCompare(b.enrollmentNumber));
  },

  async checkDuplicateSession(
    subjectId: string,
    section: string,
    sessionDate: string
  ): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;
    const { data } = await supabase
      .from('attendance_sessions')
      .select('id')
      .eq('subject_id', subjectId)
      .eq('section', section)
      .eq('session_date', sessionDate)
      .maybeSingle();
    return Boolean(data);
  },

  async saveAttendanceSession(params: {
    facultyId: string;
    subjectId: string;
    academicSessionId: string;
    section: string;
    sessionDate: string;
    sessionSlot: string;
    topic: string;
    records: Array<{ studentId: string; status: 'present' | 'absent' | 'approved_leave' }>;
  }): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const duplicate = await this.checkDuplicateSession(
      params.subjectId,
      params.section,
      params.sessionDate
    );
    if (duplicate) {
      return {
        ok: false,
        message: `Duplicate attendance prevented: a session for ${params.section} on ${params.sessionDate} already exists.`,
      };
    }

    const { data: sessionRow, error: sessError } = await supabase
      .from('attendance_sessions')
      .insert({
        faculty_id: params.facultyId,
        subject_id: params.subjectId,
        academic_session_id: params.academicSessionId,
        section: params.section,
        session_date: params.sessionDate,
        session_slot: params.sessionSlot,
        topic: params.topic || null,
      })
      .select('id')
      .single();

    if (sessError || !sessionRow) {
      return { ok: false, message: sessError?.message ?? 'Failed to create attendance session.' };
    }

    if (params.records.length > 0) {
      const { error: recError } = await supabase.from('attendance_records').insert(
        params.records.map((r) => ({
          session_id: sessionRow.id,
          student_id: r.studentId,
          status: r.status,
        }))
      );
      if (recError) {
        return { ok: false, message: recError.message };
      }
    }

    await supabase.rpc('log_audit_event', {
      p_action: 'faculty.attendance_published',
      p_entity_type: 'attendance_sessions',
      p_entity_id: sessionRow.id,
      p_metadata: {
        subject_id: params.subjectId,
        section: params.section,
        session_date: params.sessionDate,
        count: params.records.length,
      },
    });

    return { ok: true, message: 'Attendance session saved and published.' };
  },

  async getRecentAttendanceSessions(): Promise<AttendanceSessionSummary[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('attendance_sessions')
      .select(
        `
        id, subject_id, section, session_date, session_slot, topic,
        subjects ( code, name ),
        attendance_records ( status )
      `
      )
      .order('session_date', { ascending: false })
      .limit(15);

    if (error || !data) return [];

    return data.map((s) => {
      const subj = Array.isArray(s.subjects) ? s.subjects[0] : s.subjects;
      const recs = Array.isArray(s.attendance_records) ? s.attendance_records : [];
      return {
        id: s.id,
        subjectId: s.subject_id,
        subjectCode: subj?.code ?? '',
        subjectName: subj?.name ?? '',
        section: s.section,
        sessionDate: s.session_date,
        sessionSlot: s.session_slot ?? 'Regular Lecture',
        topic: s.topic,
        presentCount: recs.filter((r) => r.status === 'present' || r.status === 'late').length,
        absentCount: recs.filter((r) => r.status === 'absent').length,
        leaveCount: recs.filter((r) => r.status === 'approved_leave').length,
      };
    });
  },

  async getSessionRecords(sessionId: string): Promise<AttendanceSessionRecord[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('attendance_records')
      .select('id, status, students ( id, enrollment_number, full_name )')
      .eq('session_id', sessionId);

    if (error || !data) return [];

    return data
      .map((r) => {
        const st = Array.isArray(r.students) ? r.students[0] : r.students;
        if (!st) return null;
        return {
          recordId: r.id,
          studentId: st.id,
          enrollmentNumber: st.enrollment_number,
          studentName: st.full_name,
          status: r.status,
        } as AttendanceSessionRecord;
      })
      .filter((x): x is AttendanceSessionRecord => x !== null);
  },

  async getSessionCorrections(sessionId: string): Promise<AttendanceCorrectionRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('attendance_corrections')
      .select('id, student_id, previous_status, new_status, reason, corrected_at')
      .eq('session_id', sessionId)
      .order('corrected_at', { ascending: false });

    if (error || !data) return [];

    return data.map((c) => ({
      id: c.id,
      studentId: c.student_id,
      previousStatus: c.previous_status,
      newStatus: c.new_status,
      reason: c.reason,
      correctedAt: c.corrected_at,
    }));
  },

  async correctAttendanceRecord(params: {
    sessionId: string;
    recordId: string;
    studentId: string;
    facultyId: string;
    previousStatus: string;
    newStatus: 'present' | 'absent' | 'approved_leave';
    reason: string;
  }): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const { error: updError } = await supabase
      .from('attendance_records')
      .update({ status: params.newStatus })
      .eq('id', params.recordId);

    if (updError) return { ok: false, message: updError.message };

    const { error: corrError } = await supabase.from('attendance_corrections').insert({
      session_id: params.sessionId,
      record_id: params.recordId,
      student_id: params.studentId,
      corrected_by: params.facultyId,
      previous_status: params.previousStatus,
      new_status: params.newStatus,
      reason: params.reason,
    });

    if (corrError) return { ok: false, message: corrError.message };

    await supabase.rpc('log_audit_event', {
      p_action: 'faculty.attendance_corrected',
      p_entity_type: 'attendance_records',
      p_entity_id: params.recordId,
      p_metadata: {
        previous_status: params.previousStatus,
        new_status: params.newStatus,
        reason: params.reason,
      },
    });

    return { ok: true, message: 'Attendance corrected and logged.' };
  },

  async getFacultyMaterials(): Promise<FacultyMaterialRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('study_materials')
      .select(
        `
        id, title, description, unit_label, material_type, storage_bucket, storage_path,
        file_mime, file_size_bytes, created_at, subject_id,
        subjects ( code, name, semesters ( number ) )
      `
      )
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map((m) => {
      const subj = Array.isArray(m.subjects) ? m.subjects[0] : m.subjects;
      const sem = subj?.semesters
        ? Array.isArray(subj.semesters)
          ? subj.semesters[0]
          : subj.semesters
        : null;
      return {
        id: m.id,
        title: m.title,
        description: m.description ?? null,
        unitLabel: m.unit_label,
        materialType: m.material_type as FacultyMaterialType,
        subjectId: m.subject_id,
        subjectCode: subj?.code ?? '',
        subjectName: subj?.name ?? '',
        semesterNumber: sem?.number ?? 1,
        storageBucket: (m.storage_bucket as StorageBucket) || 'notes',
        storagePath: m.storage_path,
        fileMime: m.file_mime,
        fileSizeBytes: m.file_size_bytes,
        createdAt: m.created_at,
      };
    });
  },

  async publishMaterial(params: {
    facultyId: string;
    subjectId: string;
    title: string;
    description: string;
    unitLabel: string;
    materialType: FacultyMaterialType;
    bucket: StorageBucket;
    file: File;
  }): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const path = `${params.subjectId}/${Date.now()}-${params.file.name}`;
    const upload = await storageService.uploadPrivateFile(params.bucket, path, params.file);
    if (!upload.ok || !upload.path) {
      return { ok: false, message: upload.error || 'File upload failed.' };
    }

    const { data, error } = await supabase
      .from('study_materials')
      .insert({
        subject_id: params.subjectId,
        uploaded_by: params.facultyId,
        title: params.title,
        description: params.description || null,
        unit_label: params.unitLabel,
        material_type: params.materialType,
        storage_bucket: params.bucket,
        storage_path: upload.path,
        file_mime: params.file.type,
        file_size_bytes: params.file.size,
      })
      .select('id')
      .single();

    if (error) return { ok: false, message: error.message };

    await supabase.rpc('log_audit_event', {
      p_action: 'faculty.material_published',
      p_entity_type: 'study_materials',
      p_entity_id: data?.id ?? null,
      p_metadata: { title: params.title, material_type: params.materialType },
    });

    return { ok: true, message: 'Material published and visible to enrolled students.' };
  },

  async updateMaterial(
    id: string,
    updates: { title: string; description: string; unitLabel: string }
  ): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const { error } = await supabase
      .from('study_materials')
      .update({
        title: updates.title,
        description: updates.description || null,
        unit_label: updates.unitLabel,
      })
      .eq('id', id);

    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Material updated.' };
  },

  async deleteMaterial(id: string): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const { error } = await supabase.from('study_materials').delete().eq('id', id);
    if (error) return { ok: false, message: error.message };

    await supabase.rpc('log_audit_event', {
      p_action: 'faculty.material_deleted',
      p_entity_type: 'study_materials',
      p_entity_id: id,
    });

    return { ok: true, message: 'Material removed.' };
  },

  async getFacultyNotices(): Promise<FacultyNoticeRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('notices')
      .select('id, title, summary, body, category, target_role, published_at, expires_at, attachment_path')
      .order('published_at', { ascending: false })
      .limit(20);

    if (error || !data) return [];

    return data.map((n) => ({
      id: n.id,
      title: n.title,
      summary: n.summary,
      body: n.body,
      category: n.category,
      targetRole: n.target_role,
      publishedAt: n.published_at,
      expiresAt: n.expires_at,
      attachmentPath: n.attachment_path,
    }));
  },

  async publishNotice(params: {
    userId: string;
    title: string;
    body: string;
    category: FacultyNoticeRow['category'];
    targetRole: 'all' | 'student' | 'faculty';
    publishedAt: string;
    expiresAt: string;
    attachment?: File | null;
  }): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    let attachmentPath: string | null = null;
    if (params.attachment) {
      const res = await storageService.uploadPrivateFile(
        'notices',
        `faculty/${Date.now()}-${params.attachment.name}`,
        params.attachment
      );
      if (!res.ok) return { ok: false, message: res.error || 'Attachment upload failed.' };
      attachmentPath = res.path ?? null;
    }

    const { data, error } = await supabase
      .from('notices')
      .insert({
        title: params.title,
        summary: params.body.slice(0, 180),
        body: params.body,
        category: params.category,
        target_role: params.targetRole,
        published_by: params.userId,
        published_at: params.publishedAt || new Date().toISOString(),
        expires_at: params.expiresAt || null,
        attachment_path: attachmentPath,
      })
      .select('id')
      .single();

    if (error) return { ok: false, message: error.message };

    await supabase.rpc('log_audit_event', {
      p_action: 'faculty.notice_published',
      p_entity_type: 'notices',
      p_entity_id: data?.id ?? null,
      p_metadata: { title: params.title, target_role: params.targetRole },
    });

    return { ok: true, message: 'Notice published.' };
  },

  async getFacultyAssignments(): Promise<FacultyAssignmentRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('assignments')
      .select(
        `
        id, title, description, subject_id, section, due_date, max_marks, attachment_path,
        subjects ( code, name ),
        submissions ( id )
      `
      )
      .order('due_date', { ascending: false });

    if (error || !data) return [];

    return data.map((a) => {
      const subj = Array.isArray(a.subjects) ? a.subjects[0] : a.subjects;
      const subs = Array.isArray(a.submissions) ? a.submissions : [];
      return {
        id: a.id,
        title: a.title,
        description: a.description,
        subjectId: a.subject_id,
        subjectCode: subj?.code ?? '',
        subjectName: subj?.name ?? '',
        section: a.section,
        dueDate: a.due_date,
        maxMarks: a.max_marks,
        attachmentPath: a.attachment_path,
        submissionCount: subs.length,
      };
    });
  },

  async createAssignment(params: {
    facultyId: string;
    subjectId: string;
    section: string;
    title: string;
    description: string;
    dueDate: string;
    maxMarks: number;
    attachment?: File | null;
  }): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    let attachmentPath: string | null = null;
    if (params.attachment) {
      const res = await storageService.uploadPrivateFile(
        'assignments',
        `briefs/${params.subjectId}/${Date.now()}-${params.attachment.name}`,
        params.attachment
      );
      if (!res.ok) return { ok: false, message: res.error || 'Attachment upload failed.' };
      attachmentPath = res.path ?? null;
    }

    const { data, error } = await supabase
      .from('assignments')
      .insert({
        subject_id: params.subjectId,
        faculty_id: params.facultyId,
        section: params.section,
        title: params.title,
        description: params.description,
        due_date: params.dueDate,
        max_marks: params.maxMarks,
        attachment_path: attachmentPath,
      })
      .select('id')
      .single();

    if (error) return { ok: false, message: error.message };

    await supabase.rpc('log_audit_event', {
      p_action: 'faculty.assignment_created',
      p_entity_type: 'assignments',
      p_entity_id: data?.id ?? null,
    });

    return { ok: true, message: 'Assignment published to class.' };
  },

  async getAssignmentSubmissions(assignmentId: string): Promise<AssignmentSubmissionRow[]> {
    if (!isSupabaseConfigured || !supabase) return [];

    const { data, error } = await supabase
      .from('submissions')
      .select(
        `
        id, student_id, storage_path, status, obtained_marks, remarks, submitted_at,
        students ( enrollment_number, full_name )
      `
      )
      .eq('assignment_id', assignmentId)
      .order('submitted_at', { ascending: false });

    if (error || !data) return [];

    return data.map((s) => {
      const st = Array.isArray(s.students) ? s.students[0] : s.students;
      return {
        id: s.id,
        studentId: s.student_id,
        enrollmentNumber: st?.enrollment_number ?? '',
        studentName: st?.full_name ?? 'Student',
        storagePath: s.storage_path,
        status: s.status,
        obtainedMarks: s.obtained_marks,
        remarks: s.remarks,
        submittedAt: s.submitted_at,
      };
    });
  },

  async gradeSubmission(
    submissionId: string,
    marks: number,
    remarks: string
  ): Promise<{ ok: boolean; message: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase is not configured in .env.local.' };
    }

    const { error } = await supabase
      .from('submissions')
      .update({
        obtained_marks: marks,
        remarks: remarks || null,
        status: 'Evaluated',
        evaluated_at: new Date().toISOString(),
      })
      .eq('id', submissionId);

    if (error) return { ok: false, message: error.message };
    return { ok: true, message: 'Evaluation saved.' };
  },
};
