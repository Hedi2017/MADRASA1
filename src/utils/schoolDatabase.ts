import { supabase, AppUser, isSchemaMissingError } from '../supabase';
import {
  SchoolProfile,
  Student,
  Teacher,
  FinancialReceipt,
  NotificationItem,
  Exam,
  Grade,
  PaymentTransaction,
  ParentInfo,
} from '../types';
import {
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
  INITIAL_RECEIPTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_EXAMS,
  INITIAL_GRADES,
  INITIAL_LEDGER,
} from '../data/mockData';

export function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(val: unknown, max: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const sliced = val.slice(0, max);
  return sliced.trim().length === 0 && fallback ? fallback : sliced;
}

function throwDbError(error: unknown, operation: string, table: string): never {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error);
  console.error(`Supabase error (${operation} on ${table}):`, error);
  throw new Error(`${operation} failed on ${table}: ${message}`);
}

// ---- Row Mappers (snake_case DB <-> camelCase App) ----

function rowToSchoolProfile(row: Record<string, unknown>): SchoolProfile {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    schoolName: String(row.school_name || 'My School'),
    schoolSubtitle: String(row.school_subtitle || ''),
    schoolLogoUrl: String(row.school_logo_url || ''),
    schoolAddress: String(row.school_address || ''),
    schoolPhone: String(row.school_phone || ''),
    schoolEmail: String(row.school_email || ''),
    principalName: String(row.principal_name || ''),
    academicYear: String(row.academic_year || '2025 - 2026'),
    preferredLang: (['it', 'ar', 'fr', 'en'].includes(String(row.preferred_lang))
      ? row.preferred_lang
      : 'fr') as SchoolProfile['preferredLang'],
  };
}

function rowToStudent(row: Record<string, unknown>): Student {
  return {
    id: String(row.id),
    matricule: String(row.matricule || ''),
    firstName: String(row.first_name || ''),
    lastName: String(row.last_name || ''),
    fullName: String(row.full_name || ''),
    classGroup: String(row.class_group || ''),
    status: row.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    avatarUrl: String(row.avatar_url || ''),
    birthDate: String(row.birth_date || ''),
    bloodGroup: String(row.blood_group || 'O+'),
    nationality: String(row.nationality || ''),
    address: String(row.address || ''),
    gradeAverage: Number(row.grade_average ?? 15),
    rankInClass: String(row.rank_in_class || '1 / 20'),
    attendanceRate: Number(row.attendance_rate ?? 98),
    absencesCount: Number(row.absences_count ?? 0),
    tardinessCount: Number(row.tardiness_count ?? 0),
    parents: Array.isArray(row.parents) ? (row.parents as ParentInfo[]) : [],
    transactions: Array.isArray(row.transactions)
      ? (row.transactions as PaymentTransaction[])
      : [],
    subjectGrades:
      row.subject_grades && typeof row.subject_grades === 'object'
        ? (row.subject_grades as Record<string, number>)
        : {},
  };
}

function rowToTeacher(row: Record<string, unknown>): Teacher {
  return {
    id: String(row.id),
    fullName: String(row.full_name || ''),
    subject: String(row.subject || ''),
    classGroups: Array.isArray(row.class_groups) ? (row.class_groups as string[]) : [],
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    status: row.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    avatarUrl: String(row.avatar_url || ''),
  };
}

function rowToReceipt(row: Record<string, unknown>): FinancialReceipt {
  return {
    id: String(row.id),
    studentName: String(row.student_name || ''),
    studentInitials: String(row.student_initials || 'ST'),
    matricule: String(row.matricule || ''),
    amount: Number(row.amount ?? 0),
    currency: String(row.currency || '€'),
    date: String(row.date || ''),
    status: (['CONFIRMED', 'PARTIAL', 'PENDING'].includes(String(row.status))
      ? row.status
      : 'CONFIRMED') as FinancialReceipt['status'],
  };
}

function rowToExpense(row: Record<string, unknown>): PaymentTransaction {
  return {
    id: String(row.id),
    date: String(row.date || ''),
    description: String(row.description || ''),
    amount: Number(row.amount ?? 0),
    currency: String(row.currency || '€'),
    paymentMethod: String(row.payment_method || 'Virement'),
    status: (['PAID', 'PARTIAL', 'UNPAID'].includes(String(row.status))
      ? row.status
      : 'PAID') as PaymentTransaction['status'],
    type: row.type === 'REVENUE' ? 'REVENUE' : 'EXPENSE',
    category: String(row.category || 'General'),
  };
}

function rowToNotification(row: Record<string, unknown>): NotificationItem {
  return {
    id: String(row.id),
    type: (['warning', 'registration', 'attendance', 'finance'].includes(String(row.type))
      ? row.type
      : 'registration') as NotificationItem['type'],
    title: String(row.title || ''),
    message: String(row.message || ''),
    timeAgo: String(row.time_ago || ''),
    read: Boolean(row.read),
  };
}

function rowToExam(row: Record<string, unknown>): Exam {
  return {
    id: String(row.id),
    title: String(row.title || ''),
    subject: String(row.subject || ''),
    classGroup: String(row.class_group || ''),
    date: String(row.date || ''),
    totalPoints: Number(row.total_points ?? 20),
    averageGrade: Number(row.average_grade ?? 0),
  };
}

function rowToGrade(row: Record<string, unknown>): Grade {
  return {
    id: String(row.id),
    studentId: String(row.student_id || ''),
    studentName: String(row.student_name || ''),
    examId: String(row.exam_id || ''),
    score: Number(row.score ?? 0),
    remarks: String(row.remarks || ''),
  };
}

// ---- Payload Builders ----

function buildStudentRow(student: Student, schoolId: string, ownerId: string) {
  const safeId = sanitizeId(student.id, 'std');
  return {
    id: safeId,
    school_id: schoolId,
    owner_id: ownerId,
    matricule: clampStr(student.matricule, 64, `STD-${Date.now()}`),
    first_name: clampStr(student.firstName, 80, 'Student'),
    last_name: clampStr(student.lastName, 80, ''),
    full_name: clampStr(student.fullName, 160, 'Student'),
    class_group: clampStr(student.classGroup, 80, '6ème A'),
    status: student.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    avatar_url: clampStr(student.avatarUrl, 1000, ''),
    birth_date: clampStr(student.birthDate, 60, ''),
    blood_group: clampStr(student.bloodGroup, 16, 'O+'),
    nationality: clampStr(student.nationality, 80, ''),
    address: clampStr(student.address, 200, ''),
    grade_average: Number.isFinite(student.gradeAverage)
      ? Math.min(20, Math.max(0, student.gradeAverage))
      : 15,
    rank_in_class: clampStr(student.rankInClass, 40, '1 / 20'),
    attendance_rate: Number.isFinite(student.attendanceRate)
      ? Math.min(100, Math.max(0, student.attendanceRate))
      : 98,
    absences_count: Math.max(0, Math.floor(student.absencesCount || 0)),
    tardiness_count: Math.max(0, Math.floor(student.tardinessCount || 0)),
    parents: Array.isArray(student.parents) ? student.parents.slice(0, 10) : [],
    transactions: Array.isArray(student.transactions) ? student.transactions.slice(0, 100) : [],
    subject_grades:
      student.subjectGrades && typeof student.subjectGrades === 'object'
        ? student.subjectGrades
        : {},
    updated_at: new Date().toISOString(),
  };
}

function buildTeacherRow(teacher: Teacher, schoolId: string, ownerId: string) {
  const safeId = sanitizeId(teacher.id, 'prof');
  return {
    id: safeId,
    school_id: schoolId,
    owner_id: ownerId,
    full_name: clampStr(teacher.fullName, 160, 'Teacher'),
    subject: clampStr(teacher.subject, 100, 'General'),
    class_groups: Array.isArray(teacher.classGroups)
      ? teacher.classGroups.slice(0, 20).map((c) => clampStr(c, 80)).filter(Boolean)
      : [],
    email: clampStr(teacher.email, 160, ''),
    phone: clampStr(teacher.phone, 40, ''),
    status: teacher.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    avatar_url: clampStr(teacher.avatarUrl, 1000, ''),
    updated_at: new Date().toISOString(),
  };
}

function buildReceiptRow(receipt: FinancialReceipt, schoolId: string, ownerId: string) {
  const safeId = sanitizeId(receipt.id, 'rec');
  return {
    id: safeId,
    school_id: schoolId,
    owner_id: ownerId,
    student_name: clampStr(receipt.studentName, 160, 'Student'),
    student_initials: clampStr(receipt.studentInitials, 8, 'ST'),
    matricule: clampStr(receipt.matricule, 64, 'STD-001'),
    amount: Math.max(0, Number(receipt.amount) || 0),
    currency: clampStr(receipt.currency, 8, '€'),
    date: clampStr(receipt.date, 60, ''),
    status: ['CONFIRMED', 'PARTIAL', 'PENDING'].includes(receipt.status)
      ? receipt.status
      : 'CONFIRMED',
    updated_at: new Date().toISOString(),
  };
}

function buildExpenseRow(expense: PaymentTransaction, schoolId: string, ownerId: string) {
  const safeId = sanitizeId(expense.id, 'led');
  return {
    id: safeId,
    school_id: schoolId,
    owner_id: ownerId,
    date: clampStr(expense.date, 60, ''),
    description: clampStr(expense.description, 200, 'Expense'),
    amount: Math.max(0, Number(expense.amount) || 0),
    currency: clampStr(expense.currency, 8, '€'),
    payment_method: clampStr(expense.paymentMethod, 60, 'Virement'),
    status: ['PAID', 'PARTIAL', 'UNPAID'].includes(expense.status) ? expense.status : 'PAID',
    type: expense.type === 'REVENUE' ? 'REVENUE' : 'EXPENSE',
    category: clampStr(expense.category || 'General', 80, 'General'),
    updated_at: new Date().toISOString(),
  };
}

function buildNotificationRow(notif: NotificationItem, schoolId: string, ownerId: string) {
  const safeId = sanitizeId(notif.id, 'notif');
  return {
    id: safeId,
    school_id: schoolId,
    owner_id: ownerId,
    type: ['warning', 'registration', 'attendance', 'finance'].includes(notif.type)
      ? notif.type
      : 'registration',
    title: clampStr(notif.title, 140, ''),
    message: clampStr(notif.message, 500, ''),
    time_ago: clampStr(notif.timeAgo, 60, 'Now'),
    read: Boolean(notif.read),
    updated_at: new Date().toISOString(),
  };
}

// ---- Queries & Subscriptions ----

export async function fetchSchoolProfile(
  userId: string
): Promise<{ profile: SchoolProfile | null; schemaMissing: boolean }> {
  const { data, error } = await supabase
    .from('schools')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    if (isSchemaMissingError(error)) {
      return { profile: null, schemaMissing: true };
    }
    throwDbError(error, 'SELECT', 'schools');
  }

  return {
    profile: data ? rowToSchoolProfile(data as Record<string, unknown>) : null,
    schemaMissing: false,
  };
}

export async function fetchAllSchoolData(schoolId: string, ownerId: string) {
  const [
    studentsRes,
    teachersRes,
    receiptsRes,
    expensesRes,
    notifsRes,
    examsRes,
    gradesRes,
  ] = await Promise.all([
    supabase
      .from('students')
      .select('*')
      .eq('school_id', schoolId)
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('teachers')
      .select('*')
      .eq('school_id', schoolId)
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('receipts')
      .select('*')
      .eq('school_id', schoolId)
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('expenses')
      .select('*')
      .eq('school_id', schoolId)
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('notifications')
      .select('*')
      .eq('school_id', schoolId)
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('exams')
      .select('*')
      .eq('school_id', schoolId)
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false }),
    supabase
      .from('grades')
      .select('*')
      .eq('school_id', schoolId)
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false }),
  ]);

  if (studentsRes.error) throwDbError(studentsRes.error, 'SELECT', 'students');
  if (teachersRes.error) throwDbError(teachersRes.error, 'SELECT', 'teachers');
  if (receiptsRes.error) throwDbError(receiptsRes.error, 'SELECT', 'receipts');
  if (expensesRes.error) throwDbError(expensesRes.error, 'SELECT', 'expenses');
  if (notifsRes.error) throwDbError(notifsRes.error, 'SELECT', 'notifications');
  if (examsRes.error) throwDbError(examsRes.error, 'SELECT', 'exams');
  if (gradesRes.error) throwDbError(gradesRes.error, 'SELECT', 'grades');

  return {
    students: (studentsRes.data || []).map((r) => rowToStudent(r as Record<string, unknown>)),
    teachers: (teachersRes.data || []).map((r) => rowToTeacher(r as Record<string, unknown>)),
    receipts: (receiptsRes.data || []).map((r) => rowToReceipt(r as Record<string, unknown>)),
    expenses: (expensesRes.data || []).map((r) => rowToExpense(r as Record<string, unknown>)),
    notifications: (notifsRes.data || []).map((r) => rowToNotification(r as Record<string, unknown>)),
    exams: (examsRes.data || []).map((r) => rowToExam(r as Record<string, unknown>)),
    grades: (gradesRes.data || []).map((r) => rowToGrade(r as Record<string, unknown>)),
  };
}

export function subscribeToSchoolTables(schoolId: string, onTableChange: () => void) {
  const channel = supabase
    .channel(`school-sync-${schoolId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'schools', filter: `id=eq.${schoolId}` },
      onTableChange
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'students', filter: `school_id=eq.${schoolId}` },
      onTableChange
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'teachers', filter: `school_id=eq.${schoolId}` },
      onTableChange
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'receipts', filter: `school_id=eq.${schoolId}` },
      onTableChange
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'expenses', filter: `school_id=eq.${schoolId}` },
      onTableChange
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notifications', filter: `school_id=eq.${schoolId}` },
      onTableChange
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'exams', filter: `school_id=eq.${schoolId}` },
      onTableChange
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'grades', filter: `school_id=eq.${schoolId}` },
      onTableChange
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ---- Mutations ----

export async function createSchoolAndUser(
  user: AppUser,
  profileInput: Omit<SchoolProfile, 'id' | 'ownerId'>,
  includeSampleData: boolean
): Promise<SchoolProfile> {
  const schoolId = user.uid;

  const schoolDoc: SchoolProfile = {
    id: schoolId,
    ownerId: user.uid,
    schoolName: clampStr(profileInput.schoolName, 120, 'My School'),
    schoolSubtitle: clampStr(profileInput.schoolSubtitle, 160, ''),
    schoolLogoUrl: clampStr(profileInput.schoolLogoUrl, 250000, ''),
    schoolAddress: clampStr(profileInput.schoolAddress, 200, ''),
    schoolPhone: clampStr(profileInput.schoolPhone, 40, ''),
    schoolEmail: clampStr(profileInput.schoolEmail, 160, user.email || ''),
    principalName: clampStr(profileInput.principalName, 100, user.displayName || ''),
    academicYear: clampStr(profileInput.academicYear, 40, '2025 - 2026'),
    preferredLang: profileInput.preferredLang || 'fr',
  };

  const { error: schoolError } = await supabase.from('schools').upsert(
    {
      id: schoolDoc.id,
      owner_id: schoolDoc.ownerId,
      school_name: schoolDoc.schoolName,
      school_subtitle: schoolDoc.schoolSubtitle,
      school_logo_url: schoolDoc.schoolLogoUrl,
      school_address: schoolDoc.schoolAddress,
      school_phone: schoolDoc.schoolPhone,
      school_email: schoolDoc.schoolEmail,
      principal_name: schoolDoc.principalName,
      academic_year: schoolDoc.academicYear,
      preferred_lang: schoolDoc.preferredLang,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (schoolError) {
    throwDbError(schoolError, 'UPSERT', 'schools');
  }

  if (includeSampleData) {
    const studentRows = INITIAL_STUDENTS.slice(0, 15).map((s) =>
      buildStudentRow(s, schoolId, user.uid)
    );
    const teacherRows = INITIAL_TEACHERS.map((tc) => buildTeacherRow(tc, schoolId, user.uid));
    const receiptRows = INITIAL_RECEIPTS.map((rc) => buildReceiptRow(rc, schoolId, user.uid));
    const notifRows = INITIAL_NOTIFICATIONS.map((nf) => buildNotificationRow(nf, schoolId, user.uid));
    const examRows = INITIAL_EXAMS.map((ex: Exam) => ({
      id: sanitizeId(ex.id, 'exam'),
      school_id: schoolId,
      owner_id: user.uid,
      title: clampStr(ex.title, 160),
      subject: clampStr(ex.subject, 100),
      class_group: clampStr(ex.classGroup, 80),
      date: clampStr(ex.date, 60),
      total_points: ex.totalPoints,
      average_grade: ex.averageGrade,
      updated_at: new Date().toISOString(),
    }));
    const gradeRows = INITIAL_GRADES.map((gr: Grade, idx: number) => ({
      id: sanitizeId(gr.id || `grade-${idx + 1}`, 'grade'),
      school_id: schoolId,
      owner_id: user.uid,
      student_id: clampStr(gr.studentId, 128),
      student_name: clampStr(gr.studentName, 160),
      exam_id: clampStr(gr.examId, 128),
      score: gr.score,
      remarks: clampStr(gr.remarks, 300),
      updated_at: new Date().toISOString(),
    }));
    const expenseRows = INITIAL_LEDGER.map((exp: PaymentTransaction) =>
      buildExpenseRow(exp, schoolId, user.uid)
    );

    const results = await Promise.all([
      studentRows.length
        ? supabase.from('students').upsert(studentRows, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
      teacherRows.length
        ? supabase.from('teachers').upsert(teacherRows, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
      receiptRows.length
        ? supabase.from('receipts').upsert(receiptRows, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
      notifRows.length
        ? supabase.from('notifications').upsert(notifRows, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
      examRows.length
        ? supabase.from('exams').upsert(examRows, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
      gradeRows.length
        ? supabase.from('grades').upsert(gradeRows, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
      expenseRows.length
        ? supabase.from('expenses').upsert(expenseRows, { onConflict: 'id' })
        : Promise.resolve({ error: null }),
    ]);

    for (const res of results) {
      if (res.error) throwDbError(res.error, 'SEED', 'school_data');
    }
  }

  return schoolDoc;
}

export async function updateSchoolProfileDoc(
  schoolId: string,
  updates: Partial<SchoolProfile>
): Promise<void> {
  const sanitized: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.schoolName !== undefined) sanitized.school_name = clampStr(updates.schoolName, 120);
  if (updates.schoolSubtitle !== undefined)
    sanitized.school_subtitle = clampStr(updates.schoolSubtitle, 160);
  if (updates.schoolLogoUrl !== undefined)
    sanitized.school_logo_url = clampStr(updates.schoolLogoUrl, 250000);
  if (updates.schoolAddress !== undefined)
    sanitized.school_address = clampStr(updates.schoolAddress, 200);
  if (updates.schoolPhone !== undefined) sanitized.school_phone = clampStr(updates.schoolPhone, 40);
  if (updates.schoolEmail !== undefined) sanitized.school_email = clampStr(updates.schoolEmail, 160);
  if (updates.principalName !== undefined)
    sanitized.principal_name = clampStr(updates.principalName, 100);
  if (updates.academicYear !== undefined)
    sanitized.academic_year = clampStr(updates.academicYear, 40);
  if (updates.preferredLang !== undefined) sanitized.preferred_lang = updates.preferredLang;

  const { error } = await supabase.from('schools').update(sanitized).eq('id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'schools');
}

export async function saveStudentToDb(student: Student, schoolId: string, ownerId: string) {
  const row = buildStudentRow(student, schoolId, ownerId);
  const { error } = await supabase.from('students').upsert(row, { onConflict: 'id' });
  if (error) throwDbError(error, 'UPSERT', 'students');
}

export async function updateStudentInDb(student: Student, schoolId: string) {
  const safeId = sanitizeId(student.id, 'std');
  const { error } = await supabase
    .from('students')
    .update({
      matricule: clampStr(student.matricule, 64, `STD-${Date.now()}`),
      first_name: clampStr(student.firstName, 80, 'Student'),
      last_name: clampStr(student.lastName, 80, ''),
      full_name: clampStr(student.fullName, 160, 'Student'),
      class_group: clampStr(student.classGroup, 80, '6ème A'),
      status: student.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      birth_date: clampStr(student.birthDate, 60, ''),
      blood_group: clampStr(student.bloodGroup, 16, 'O+'),
      nationality: clampStr(student.nationality, 80, ''),
      address: clampStr(student.address, 200, ''),
      attendance_rate: Number.isFinite(student.attendanceRate)
        ? Math.min(100, Math.max(0, student.attendanceRate))
        : 98,
      absences_count: Math.max(0, Math.floor(student.absencesCount || 0)),
      tardiness_count: Math.max(0, Math.floor(student.tardinessCount || 0)),
      parents: Array.isArray(student.parents) ? student.parents.slice(0, 10) : [],
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'students');
}

export async function deleteStudentFromDb(studentId: string, schoolId: string) {
  const safeId = sanitizeId(studentId, 'std');
  const { error } = await supabase
    .from('students')
    .delete()
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'DELETE', 'students');
}

export async function updateStudentGradesInDb(
  studentId: string,
  gradeAverage: number,
  subjectGrades: Record<string, number>,
  schoolId: string
) {
  const safeId = sanitizeId(studentId, 'std');
  const { error } = await supabase
    .from('students')
    .update({
      grade_average: Math.min(20, Math.max(0, gradeAverage)),
      subject_grades: subjectGrades,
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'students');
}

export async function updateStudentTransactionsInDb(
  studentId: string,
  transactions: PaymentTransaction[],
  schoolId: string
) {
  const safeId = sanitizeId(studentId, 'std');
  const { error } = await supabase
    .from('students')
    .update({
      transactions: transactions.slice(0, 100),
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'students');
}

export async function updateStudentAttendanceInDb(
  studentId: string,
  attendanceRate: number,
  absencesCount: number,
  schoolId: string
) {
  const safeId = sanitizeId(studentId, 'std');
  const { error } = await supabase
    .from('students')
    .update({
      attendance_rate: Math.min(100, Math.max(0, attendanceRate)),
      absences_count: Math.max(0, Math.floor(absencesCount)),
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'students');
}

export async function saveReceiptToDb(
  receipt: FinancialReceipt,
  schoolId: string,
  ownerId: string
) {
  const row = buildReceiptRow(receipt, schoolId, ownerId);
  const { error } = await supabase.from('receipts').upsert(row, { onConflict: 'id' });
  if (error) throwDbError(error, 'UPSERT', 'receipts');
}

export async function updateReceiptInDb(receipt: FinancialReceipt, schoolId: string) {
  const safeId = sanitizeId(receipt.id, 'rec');
  const { error } = await supabase
    .from('receipts')
    .update({
      student_name: clampStr(receipt.studentName, 160, 'Student'),
      student_initials: clampStr(receipt.studentInitials, 8, 'ST'),
      matricule: clampStr(receipt.matricule, 64, 'STD-001'),
      amount: Math.max(0, Number(receipt.amount) || 0),
      currency: clampStr(receipt.currency, 8, '€'),
      date: clampStr(receipt.date, 60, ''),
      status: ['CONFIRMED', 'PARTIAL', 'PENDING'].includes(receipt.status)
        ? receipt.status
        : 'CONFIRMED',
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'receipts');
}

export async function deleteReceiptFromDb(receiptId: string, schoolId: string) {
  const safeId = sanitizeId(receiptId, 'rec');
  const { error } = await supabase
    .from('receipts')
    .delete()
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'DELETE', 'receipts');
}

export async function saveExpenseToDb(
  expense: PaymentTransaction,
  schoolId: string,
  ownerId: string
) {
  const row = buildExpenseRow(expense, schoolId, ownerId);
  const { error } = await supabase.from('expenses').upsert(row, { onConflict: 'id' });
  if (error) throwDbError(error, 'UPSERT', 'expenses');
}

export async function updateExpenseInDb(expense: PaymentTransaction, schoolId: string) {
  const safeId = sanitizeId(expense.id, 'led');
  const { error } = await supabase
    .from('expenses')
    .update({
      date: clampStr(expense.date, 60, ''),
      description: clampStr(expense.description, 200, 'Expense'),
      amount: Math.max(0, Number(expense.amount) || 0),
      currency: clampStr(expense.currency, 8, '€'),
      payment_method: clampStr(expense.paymentMethod, 60, 'Virement'),
      status: ['PAID', 'PARTIAL', 'UNPAID'].includes(expense.status) ? expense.status : 'PAID',
      type: expense.type === 'REVENUE' ? 'REVENUE' : 'EXPENSE',
      category: clampStr(expense.category || 'General', 80, 'General'),
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'expenses');
}

export async function deleteExpenseFromDb(expenseId: string, schoolId: string) {
  const safeId = sanitizeId(expenseId, 'led');
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'DELETE', 'expenses');
}

export async function saveTeacherToDb(teacher: Teacher, schoolId: string, ownerId: string) {
  const row = buildTeacherRow(teacher, schoolId, ownerId);
  const { error } = await supabase.from('teachers').upsert(row, { onConflict: 'id' });
  if (error) throwDbError(error, 'UPSERT', 'teachers');
}

export async function updateTeacherInDb(teacher: Teacher, schoolId: string) {
  const safeId = sanitizeId(teacher.id, 'prof');
  const { error } = await supabase
    .from('teachers')
    .update({
      full_name: clampStr(teacher.fullName, 160, 'Teacher'),
      subject: clampStr(teacher.subject, 100, 'Coran et Tajwid'),
      class_groups: Array.isArray(teacher.classGroups)
        ? teacher.classGroups.slice(0, 20).map((c) => clampStr(c, 80)).filter(Boolean)
        : [],
      email: clampStr(teacher.email, 160, ''),
      phone: clampStr(teacher.phone, 40, ''),
      status: teacher.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'teachers');
}

export async function deleteTeacherFromDb(teacherId: string, schoolId: string) {
  const safeId = sanitizeId(teacherId, 'prof');
  const { error } = await supabase
    .from('teachers')
    .delete()
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'DELETE', 'teachers');
}

export async function toggleTeacherStatusInDb(
  teacherId: string,
  nextStatus: 'ACTIVE' | 'INACTIVE',
  schoolId: string
) {
  const safeId = sanitizeId(teacherId, 'prof');
  const { error } = await supabase
    .from('teachers')
    .update({
      status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'teachers');
}

export async function saveNotificationToDb(
  notif: NotificationItem,
  schoolId: string,
  ownerId: string
) {
  const row = buildNotificationRow(notif, schoolId, ownerId);
  const { error } = await supabase.from('notifications').upsert(row, { onConflict: 'id' });
  if (error) throwDbError(error, 'UPSERT', 'notifications');
}

export async function markNotificationReadInDb(notificationId: string, schoolId: string) {
  const safeId = sanitizeId(notificationId, 'notif');
  const { error } = await supabase
    .from('notifications')
    .update({
      read: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'notifications');
}

export async function saveStudentsBatchToDb(
  newStudents: Student[],
  associatedReceipts: FinancialReceipt[] | undefined,
  schoolId: string,
  ownerId: string
) {
  if (newStudents.length > 0) {
    const rows = newStudents.map((s) => buildStudentRow(s, schoolId, ownerId));
    const { error } = await supabase.from('students').upsert(rows, { onConflict: 'id' });
    if (error) throwDbError(error, 'BATCH_UPSERT', 'students');
  }
  if (associatedReceipts && associatedReceipts.length > 0) {
    const receiptRows = associatedReceipts.map((r) => buildReceiptRow(r, schoolId, ownerId));
    const { error } = await supabase.from('receipts').upsert(receiptRows, { onConflict: 'id' });
    if (error) throwDbError(error, 'BATCH_UPSERT', 'receipts');
  }
}

export async function saveTeachersBatchToDb(
  newTeachers: Teacher[],
  schoolId: string,
  ownerId: string
) {
  if (newTeachers.length === 0) return;
  const rows = newTeachers.map((tc) => buildTeacherRow(tc, schoolId, ownerId));
  const { error } = await supabase.from('teachers').upsert(rows, { onConflict: 'id' });
  if (error) throwDbError(error, 'BATCH_UPSERT', 'teachers');
}

export async function saveReceiptsBatchToDb(
  newReceipts: FinancialReceipt[],
  schoolId: string,
  ownerId: string
) {
  if (newReceipts.length === 0) return;
  const rows = newReceipts.map((r) => buildReceiptRow(r, schoolId, ownerId));
  const { error } = await supabase.from('receipts').upsert(rows, { onConflict: 'id' });
  if (error) throwDbError(error, 'BATCH_UPSERT', 'receipts');
}

export async function saveExamToDb(exam: Exam, schoolId: string, ownerId: string) {
  const safeId = sanitizeId(exam.id, 'exam');
  const { error } = await supabase.from('exams').upsert(
    {
      id: safeId,
      school_id: schoolId,
      owner_id: ownerId,
      title: clampStr(exam.title, 160, 'Exam'),
      subject: clampStr(exam.subject, 100, 'Coran et Tajwid'),
      class_group: clampStr(exam.classGroup, 80, '6ème A'),
      date: clampStr(exam.date, 60, ''),
      total_points: Math.min(100, Math.max(1, Number(exam.totalPoints) || 20)),
      average_grade: Math.min(100, Math.max(0, Number(exam.averageGrade) || 0)),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) throwDbError(error, 'UPSERT', 'exams');
}

export async function updateExamAverageInDb(
  examId: string,
  averageGrade: number,
  schoolId: string
) {
  const safeId = sanitizeId(examId, 'exam');
  const { error } = await supabase
    .from('exams')
    .update({
      average_grade: Math.min(100, Math.max(0, Number(averageGrade) || 0)),
      updated_at: new Date().toISOString(),
    })
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'UPDATE', 'exams');
}

export async function deleteExamFromDb(examId: string, schoolId: string) {
  const safeId = sanitizeId(examId, 'exam');
  const { error } = await supabase
    .from('exams')
    .delete()
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'DELETE', 'exams');
}

export async function upsertGradeToDb(grade: Grade, schoolId: string, ownerId: string) {
  const safeId = sanitizeId(grade.id || `${grade.examId}_${grade.studentId}`, 'grade');
  const { error } = await supabase.from('grades').upsert(
    {
      id: safeId,
      school_id: schoolId,
      owner_id: ownerId,
      student_id: clampStr(grade.studentId, 128),
      student_name: clampStr(grade.studentName, 160, 'Student'),
      exam_id: clampStr(grade.examId, 128),
      score: Math.min(100, Math.max(0, Number(grade.score) || 0)),
      remarks: clampStr(grade.remarks, 300, ''),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) throwDbError(error, 'UPSERT', 'grades');
}

export async function deleteGradeFromDb(gradeId: string, schoolId: string) {
  const safeId = sanitizeId(gradeId, 'grade');
  const { error } = await supabase
    .from('grades')
    .delete()
    .eq('id', safeId)
    .eq('school_id', schoolId);
  if (error) throwDbError(error, 'DELETE', 'grades');
}
