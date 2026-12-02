import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  SchoolProfile,
  Student,
  Teacher,
  FinancialReceipt,
  NotificationItem,
  Exam,
  Grade,
  PaymentTransaction,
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

export function buildStudentPayload(
  student: Student,
  schoolId: string,
  ownerId: string,
  isCreate: boolean
) {
  const safeId = sanitizeId(student.id, 'std');
  const base: Record<string, unknown> = {
    id: safeId,
    schoolId,
    ownerId,
    matricule: clampStr(student.matricule, 64, `STD-${Date.now()}`),
    firstName: clampStr(student.firstName, 80, 'Student'),
    lastName: clampStr(student.lastName, 80, ''),
    fullName: clampStr(student.fullName, 160, 'Student'),
    classGroup: clampStr(student.classGroup, 80, '6ème A'),
    status: student.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    avatarUrl: clampStr(student.avatarUrl, 1000, ''),
    birthDate: clampStr(student.birthDate, 60, ''),
    bloodGroup: clampStr(student.bloodGroup, 16, 'O+'),
    nationality: clampStr(student.nationality, 80, ''),
    address: clampStr(student.address, 200, ''),
    gradeAverage: Number.isFinite(student.gradeAverage)
      ? Math.min(20, Math.max(0, student.gradeAverage))
      : 15,
    rankInClass: clampStr(student.rankInClass, 40, '1 / 20'),
    attendanceRate: Number.isFinite(student.attendanceRate)
      ? Math.min(100, Math.max(0, student.attendanceRate))
      : 98,
    absencesCount: Math.max(0, Math.floor(student.absencesCount || 0)),
    tardinessCount: Math.max(0, Math.floor(student.tardinessCount || 0)),
    parents: Array.isArray(student.parents) ? student.parents.slice(0, 10) : [],
    transactions: Array.isArray(student.transactions) ? student.transactions.slice(0, 100) : [],
    updatedAt: serverTimestamp(),
  };

  if (student.subjectGrades && typeof student.subjectGrades === 'object') {
    base.subjectGrades = student.subjectGrades;
  }

  if (isCreate) {
    base.createdAt = serverTimestamp();
  }
  return { safeId, payload: base };
}

export function buildTeacherPayload(
  teacher: Teacher,
  schoolId: string,
  ownerId: string,
  isCreate: boolean
) {
  const safeId = sanitizeId(teacher.id, 'prof');
  const payload: Record<string, unknown> = {
    id: safeId,
    schoolId,
    ownerId,
    fullName: clampStr(teacher.fullName, 160, 'Teacher'),
    subject: clampStr(teacher.subject, 100, 'General'),
    classGroups: Array.isArray(teacher.classGroups)
      ? teacher.classGroups.slice(0, 20).map((c) => clampStr(c, 80))
      : [],
    email: clampStr(teacher.email, 160, ''),
    phone: clampStr(teacher.phone, 40, ''),
    status: teacher.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    avatarUrl: clampStr(teacher.avatarUrl, 1000, ''),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return { safeId, payload };
}

export function buildReceiptPayload(
  receipt: FinancialReceipt,
  schoolId: string,
  ownerId: string,
  isCreate: boolean
) {
  const safeId = sanitizeId(receipt.id, 'rec');
  const payload: Record<string, unknown> = {
    id: safeId,
    schoolId,
    ownerId,
    studentName: clampStr(receipt.studentName, 160, 'Student'),
    studentInitials: clampStr(receipt.studentInitials, 8, 'ST'),
    matricule: clampStr(receipt.matricule, 64, 'STD-001'),
    amount: Math.max(0, Number(receipt.amount) || 0),
    currency: clampStr(receipt.currency, 8, '€'),
    date: clampStr(receipt.date, 60, ''),
    status: ['CONFIRMED', 'PARTIAL', 'PENDING'].includes(receipt.status)
      ? receipt.status
      : 'CONFIRMED',
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return { safeId, payload };
}

export function buildNotificationPayload(
  notif: NotificationItem,
  schoolId: string,
  ownerId: string,
  isCreate: boolean
) {
  const safeId = sanitizeId(notif.id, 'notif');
  const payload: Record<string, unknown> = {
    id: safeId,
    schoolId,
    ownerId,
    type: ['warning', 'registration', 'attendance', 'finance'].includes(notif.type)
      ? notif.type
      : 'registration',
    title: clampStr(notif.title, 140, ''),
    message: clampStr(notif.message, 500, ''),
    timeAgo: clampStr(notif.timeAgo, 60, 'Now'),
    read: Boolean(notif.read),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return { safeId, payload };
}

export async function createSchoolAndUser(
  user: User,
  profileInput: Omit<SchoolProfile, 'id' | 'ownerId'>,
  includeSampleData: boolean
): Promise<SchoolProfile> {
  const schoolId = user.uid;
  const userPath = `users/${user.uid}`;
  const schoolPath = `schools/${schoolId}`;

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
    preferredLang: profileInput.preferredLang || 'en',
  };

  try {
    const userRef = doc(db, 'users', user.uid);
    const existingUser = await getDoc(userRef);
    if (existingUser.exists()) {
      await updateDoc(userRef, {
        displayName: clampStr(user.displayName || profileInput.principalName || 'Administrator', 120, 'Administrator'),
        email: clampStr(user.email || '', 160),
        schoolId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: clampStr(user.displayName || profileInput.principalName || 'Administrator', 120, 'Administrator'),
        email: clampStr(user.email || '', 160),
        schoolId,
        role: 'school_admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  try {
    const schoolRef = doc(db, 'schools', schoolId);
    const existingSchool = await getDoc(schoolRef);
    if (existingSchool.exists()) {
      await updateSchoolProfileDoc(schoolId, schoolDoc);
    } else {
      await setDoc(schoolRef, {
        ...schoolDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, schoolPath);
  }

  if (includeSampleData) {
    try {
      const batch = writeBatch(db);
      // Seed up to 15 sample students, all teachers, receipts, notifications, exams, grades, expenses
      INITIAL_STUDENTS.slice(0, 15).forEach((s) => {
        const { safeId, payload } = buildStudentPayload(s, schoolId, user.uid, true);
        batch.set(doc(db, 'schools', schoolId, 'students', safeId), payload);
      });
      INITIAL_TEACHERS.forEach((tc) => {
        const { safeId, payload } = buildTeacherPayload(tc, schoolId, user.uid, true);
        batch.set(doc(db, 'schools', schoolId, 'teachers', safeId), payload);
      });
      INITIAL_RECEIPTS.forEach((rc) => {
        const { safeId, payload } = buildReceiptPayload(rc, schoolId, user.uid, true);
        batch.set(doc(db, 'schools', schoolId, 'receipts', safeId), payload);
      });
      INITIAL_NOTIFICATIONS.forEach((nf) => {
        const { safeId, payload } = buildNotificationPayload(nf, schoolId, user.uid, true);
        batch.set(doc(db, 'schools', schoolId, 'notifications', safeId), payload);
      });
      INITIAL_EXAMS.forEach((ex: Exam) => {
        const safeId = sanitizeId(ex.id, 'exam');
        batch.set(doc(db, 'schools', schoolId, 'exams', safeId), {
          id: safeId,
          schoolId,
          ownerId: user.uid,
          title: clampStr(ex.title, 160),
          subject: clampStr(ex.subject, 100),
          classGroup: clampStr(ex.classGroup, 80),
          date: clampStr(ex.date, 60),
          totalPoints: ex.totalPoints,
          averageGrade: ex.averageGrade,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      INITIAL_GRADES.forEach((gr: Grade, idx: number) => {
        const safeId = sanitizeId(gr.id || `grade-${idx + 1}`, 'grade');
        batch.set(doc(db, 'schools', schoolId, 'grades', safeId), {
          id: safeId,
          schoolId,
          ownerId: user.uid,
          studentId: clampStr(gr.studentId, 128),
          studentName: clampStr(gr.studentName, 160),
          examId: clampStr(gr.examId, 128),
          score: gr.score,
          remarks: clampStr(gr.remarks, 300),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      INITIAL_LEDGER.forEach((exp: PaymentTransaction) => {
        const safeId = sanitizeId(exp.id, 'led');
        batch.set(doc(db, 'schools', schoolId, 'expenses', safeId), {
          id: safeId,
          schoolId,
          ownerId: user.uid,
          date: clampStr(exp.date, 60),
          description: clampStr(exp.description, 200),
          amount: exp.amount,
          currency: clampStr(exp.currency, 8, '€'),
          paymentMethod: clampStr(exp.paymentMethod, 60),
          status: exp.status,
          type: exp.type,
          category: clampStr(exp.category || 'General', 80),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `schools/${schoolId}/seed`);
    }
  }

  return schoolDoc;
}

export async function updateSchoolProfileDoc(
  schoolId: string,
  updates: Partial<SchoolProfile>
): Promise<void> {
  const path = `schools/${schoolId}`;
  const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.schoolName !== undefined) sanitized.schoolName = clampStr(updates.schoolName, 120);
  if (updates.schoolSubtitle !== undefined) sanitized.schoolSubtitle = clampStr(updates.schoolSubtitle, 160);
  if (updates.schoolLogoUrl !== undefined) sanitized.schoolLogoUrl = clampStr(updates.schoolLogoUrl, 250000);
  if (updates.schoolAddress !== undefined) sanitized.schoolAddress = clampStr(updates.schoolAddress, 200);
  if (updates.schoolPhone !== undefined) sanitized.schoolPhone = clampStr(updates.schoolPhone, 40);
  if (updates.schoolEmail !== undefined) sanitized.schoolEmail = clampStr(updates.schoolEmail, 160);
  if (updates.principalName !== undefined) sanitized.principalName = clampStr(updates.principalName, 100);
  if (updates.academicYear !== undefined) sanitized.academicYear = clampStr(updates.academicYear, 40);
  if (updates.preferredLang !== undefined) sanitized.preferredLang = updates.preferredLang;

  try {
    await updateDoc(doc(db, 'schools', schoolId), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveStudentToFirestore(student: Student, schoolId: string, ownerId: string) {
  const { safeId, payload } = buildStudentPayload(student, schoolId, ownerId, true);
  const path = `schools/${schoolId}/students/${safeId}`;
  try {
    await setDoc(doc(db, 'schools', schoolId, 'students', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudentInFirestore(student: Student, schoolId: string) {
  const safeId = sanitizeId(student.id, 'std');
  const path = `schools/${schoolId}/students/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'students', safeId), {
      matricule: clampStr(student.matricule, 64, `STD-${Date.now()}`),
      firstName: clampStr(student.firstName, 80, 'Student'),
      lastName: clampStr(student.lastName, 80, ''),
      fullName: clampStr(student.fullName, 160, 'Student'),
      classGroup: clampStr(student.classGroup, 80, '6ème A'),
      status: student.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      birthDate: clampStr(student.birthDate, 60, ''),
      bloodGroup: clampStr(student.bloodGroup, 16, 'O+'),
      nationality: clampStr(student.nationality, 80, ''),
      address: clampStr(student.address, 200, ''),
      attendanceRate: Number.isFinite(student.attendanceRate)
        ? Math.min(100, Math.max(0, student.attendanceRate))
        : 98,
      absencesCount: Math.max(0, Math.floor(student.absencesCount || 0)),
      tardinessCount: Math.max(0, Math.floor(student.tardinessCount || 0)),
      parents: Array.isArray(student.parents) ? student.parents.slice(0, 10) : [],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudentFromFirestore(studentId: string, schoolId: string) {
  const safeId = sanitizeId(studentId, 'std');
  const path = `schools/${schoolId}/students/${safeId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'students', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateStudentGradesInFirestore(
  studentId: string,
  gradeAverage: number,
  subjectGrades: Record<string, number>,
  schoolId: string
) {
  const safeId = sanitizeId(studentId, 'std');
  const path = `schools/${schoolId}/students/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'students', safeId), {
      gradeAverage: Math.min(20, Math.max(0, gradeAverage)),
      subjectGrades,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateStudentTransactionsInFirestore(
  studentId: string,
  transactions: PaymentTransaction[],
  schoolId: string
) {
  const safeId = sanitizeId(studentId, 'std');
  const path = `schools/${schoolId}/students/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'students', safeId), {
      transactions: transactions.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveReceiptToFirestore(
  receipt: FinancialReceipt,
  schoolId: string,
  ownerId: string
) {
  const { safeId, payload } = buildReceiptPayload(receipt, schoolId, ownerId, true);
  const path = `schools/${schoolId}/receipts/${safeId}`;
  try {
    await setDoc(doc(db, 'schools', schoolId, 'receipts', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateReceiptInFirestore(
  receipt: FinancialReceipt,
  schoolId: string
) {
  const safeId = sanitizeId(receipt.id, 'rec');
  const path = `schools/${schoolId}/receipts/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'receipts', safeId), {
      studentName: clampStr(receipt.studentName, 160, 'Student'),
      studentInitials: clampStr(receipt.studentInitials, 8, 'ST'),
      matricule: clampStr(receipt.matricule, 64, 'STD-001'),
      amount: Math.max(0, Number(receipt.amount) || 0),
      currency: clampStr(receipt.currency, 8, '€'),
      date: clampStr(receipt.date, 60, ''),
      status: ['CONFIRMED', 'PARTIAL', 'PENDING'].includes(receipt.status)
        ? receipt.status
        : 'CONFIRMED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReceiptFromFirestore(receiptId: string, schoolId: string) {
  const safeId = sanitizeId(receiptId, 'rec');
  const path = `schools/${schoolId}/receipts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'receipts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function buildExpensePayload(
  expense: PaymentTransaction,
  schoolId: string,
  ownerId: string,
  isCreate: boolean
) {
  const safeId = sanitizeId(expense.id, 'led');
  const payload: Record<string, unknown> = {
    id: safeId,
    schoolId,
    ownerId,
    date: clampStr(expense.date, 60, ''),
    description: clampStr(expense.description, 200, 'Expense'),
    amount: Math.max(0, Number(expense.amount) || 0),
    currency: clampStr(expense.currency, 8, '€'),
    paymentMethod: clampStr(expense.paymentMethod, 60, 'Virement'),
    status: ['PAID', 'PARTIAL', 'UNPAID'].includes(expense.status) ? expense.status : 'PAID',
    type: expense.type === 'REVENUE' ? 'REVENUE' : 'EXPENSE',
    category: clampStr(expense.category || 'General', 80, 'General'),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return { safeId, payload };
}

export async function saveExpenseToFirestore(
  expense: PaymentTransaction,
  schoolId: string,
  ownerId: string
) {
  const { safeId, payload } = buildExpensePayload(expense, schoolId, ownerId, true);
  const path = `schools/${schoolId}/expenses/${safeId}`;
  try {
    await setDoc(doc(db, 'schools', schoolId, 'expenses', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpenseInFirestore(
  expense: PaymentTransaction,
  schoolId: string
) {
  const safeId = sanitizeId(expense.id, 'led');
  const path = `schools/${schoolId}/expenses/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'expenses', safeId), {
      date: clampStr(expense.date, 60, ''),
      description: clampStr(expense.description, 200, 'Expense'),
      amount: Math.max(0, Number(expense.amount) || 0),
      currency: clampStr(expense.currency, 8, '€'),
      paymentMethod: clampStr(expense.paymentMethod, 60, 'Virement'),
      status: ['PAID', 'PARTIAL', 'UNPAID'].includes(expense.status) ? expense.status : 'PAID',
      type: expense.type === 'REVENUE' ? 'REVENUE' : 'EXPENSE',
      category: clampStr(expense.category || 'General', 80, 'General'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpenseFromFirestore(expenseId: string, schoolId: string) {
  const safeId = sanitizeId(expenseId, 'led');
  const path = `schools/${schoolId}/expenses/${safeId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'expenses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTeacherToFirestore(teacher: Teacher, schoolId: string, ownerId: string) {
  const { safeId, payload } = buildTeacherPayload(teacher, schoolId, ownerId, true);
  const path = `schools/${schoolId}/teachers/${safeId}`;
  try {
    await setDoc(doc(db, 'schools', schoolId, 'teachers', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeacherInFirestore(teacher: Teacher, schoolId: string) {
  const safeId = sanitizeId(teacher.id, 'prof');
  const path = `schools/${schoolId}/teachers/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'teachers', safeId), {
      fullName: clampStr(teacher.fullName, 160, 'Teacher'),
      subject: clampStr(teacher.subject, 100, 'Coran et Tajwid'),
      classGroups: Array.isArray(teacher.classGroups)
        ? teacher.classGroups.slice(0, 20).map((c) => clampStr(c, 80)).filter(Boolean)
        : [],
      email: clampStr(teacher.email, 160, ''),
      phone: clampStr(teacher.phone, 40, ''),
      status: teacher.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeacherFromFirestore(teacherId: string, schoolId: string) {
  const safeId = sanitizeId(teacherId, 'prof');
  const path = `schools/${schoolId}/teachers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'teachers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleTeacherStatusInFirestore(
  teacherId: string,
  nextStatus: 'ACTIVE' | 'INACTIVE',
  schoolId: string
) {
  const safeId = sanitizeId(teacherId, 'prof');
  const path = `schools/${schoolId}/teachers/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'teachers', safeId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveNotificationToFirestore(
  notif: NotificationItem,
  schoolId: string,
  ownerId: string
) {
  const { safeId, payload } = buildNotificationPayload(notif, schoolId, ownerId, true);
  const path = `schools/${schoolId}/notifications/${safeId}`;
  try {
    await setDoc(doc(db, 'schools', schoolId, 'notifications', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveStudentsBatchToFirestore(
  newStudents: Student[],
  associatedReceipts: FinancialReceipt[] | undefined,
  schoolId: string,
  ownerId: string
) {
  const path = `schools/${schoolId}/students/batch`;
  try {
    const batch = writeBatch(db);
    newStudents.forEach((s) => {
      const { safeId, payload } = buildStudentPayload(s, schoolId, ownerId, true);
      batch.set(doc(db, 'schools', schoolId, 'students', safeId), payload);
    });
    if (associatedReceipts) {
      associatedReceipts.forEach((r) => {
        const { safeId, payload } = buildReceiptPayload(r, schoolId, ownerId, true);
        batch.set(doc(db, 'schools', schoolId, 'receipts', safeId), payload);
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTeachersBatchToFirestore(
  newTeachers: Teacher[],
  schoolId: string,
  ownerId: string
) {
  const path = `schools/${schoolId}/teachers/batch`;
  try {
    const batch = writeBatch(db);
    newTeachers.forEach((tc) => {
      const { safeId, payload } = buildTeacherPayload(tc, schoolId, ownerId, true);
      batch.set(doc(db, 'schools', schoolId, 'teachers', safeId), payload);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveReceiptsBatchToFirestore(
  newReceipts: FinancialReceipt[],
  schoolId: string,
  ownerId: string
) {
  const path = `schools/${schoolId}/receipts/batch`;
  try {
    const batch = writeBatch(db);
    newReceipts.forEach((r) => {
      const { safeId, payload } = buildReceiptPayload(r, schoolId, ownerId, true);
      batch.set(doc(db, 'schools', schoolId, 'receipts', safeId), payload);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateStudentAttendanceInFirestore(
  studentId: string,
  attendanceRate: number,
  absencesCount: number,
  schoolId: string
) {
  const safeId = sanitizeId(studentId, 'std');
  const path = `schools/${schoolId}/students/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'students', safeId), {
      attendanceRate: Math.min(100, Math.max(0, attendanceRate)),
      absencesCount: Math.max(0, Math.floor(absencesCount)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markNotificationReadInFirestore(
  notificationId: string,
  schoolId: string
) {
  const safeId = sanitizeId(notificationId, 'notif');
  const path = `schools/${schoolId}/notifications/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'notifications', safeId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveExamToFirestore(
  exam: Exam,
  schoolId: string,
  ownerId: string
) {
  const safeId = sanitizeId(exam.id, 'exam');
  const path = `schools/${schoolId}/exams/${safeId}`;
  try {
    await setDoc(doc(db, 'schools', schoolId, 'exams', safeId), {
      id: safeId,
      schoolId,
      ownerId,
      title: clampStr(exam.title, 160, 'Exam'),
      subject: clampStr(exam.subject, 100, 'Coran et Tajwid'),
      classGroup: clampStr(exam.classGroup, 80, '6ème A'),
      date: clampStr(exam.date, 60, ''),
      totalPoints: Math.min(100, Math.max(1, Number(exam.totalPoints) || 20)),
      averageGrade: Math.min(100, Math.max(0, Number(exam.averageGrade) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExamAverageInFirestore(
  examId: string,
  averageGrade: number,
  schoolId: string
) {
  const safeId = sanitizeId(examId, 'exam');
  const path = `schools/${schoolId}/exams/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'exams', safeId), {
      averageGrade: Math.min(100, Math.max(0, Number(averageGrade) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExamFromFirestore(examId: string, schoolId: string) {
  const safeId = sanitizeId(examId, 'exam');
  const path = `schools/${schoolId}/exams/${safeId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'exams', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertGradeInFirestore(
  grade: Grade,
  schoolId: string,
  ownerId: string
) {
  const safeId = sanitizeId(grade.id || `${grade.examId}_${grade.studentId}`, 'grade');
  const path = `schools/${schoolId}/grades/${safeId}`;
  const ref = doc(db, 'schools', schoolId, 'grades', safeId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        score: Math.min(100, Math.max(0, Number(grade.score) || 0)),
        remarks: clampStr(grade.remarks, 300, ''),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        schoolId,
        ownerId,
        studentId: clampStr(grade.studentId, 128),
        studentName: clampStr(grade.studentName, 160, 'Student'),
        examId: clampStr(grade.examId, 128),
        score: Math.min(100, Math.max(0, Number(grade.score) || 0)),
        remarks: clampStr(grade.remarks, 300, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGradeFromFirestore(gradeId: string, schoolId: string) {
  const safeId = sanitizeId(gradeId, 'grade');
  const path = `schools/${schoolId}/grades/${safeId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'grades', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

