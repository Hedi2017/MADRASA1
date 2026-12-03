/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { AppUser, mapSupabaseUser, supabase } from './supabase';
import {
  NavigationTab,
  Student,
  Teacher,
  Exam,
  Grade,
  FinancialReceipt,
  PaymentTransaction,
  NotificationItem,
  SchoolProfile,
} from './types';
import { Language, translations } from './i18n/translations';
import {
  fetchSchoolProfile,
  fetchAllSchoolData,
  subscribeToSchoolTables,
  createSchoolAndUser,
  updateSchoolProfileDoc,
  saveStudentToDb,
  updateStudentInDb,
  deleteStudentFromDb,
  updateStudentGradesInDb,
  updateStudentTransactionsInDb,
  updateStudentAttendanceInDb,
  saveReceiptToDb,
  updateReceiptInDb,
  deleteReceiptFromDb,
  saveExpenseToDb,
  updateExpenseInDb,
  deleteExpenseFromDb,
  saveTeacherToDb,
  updateTeacherInDb,
  deleteTeacherFromDb,
  toggleTeacherStatusInDb,
  saveNotificationToDb,
  markNotificationReadInDb,
  saveExamToDb,
  updateExamAverageInDb,
  deleteExamFromDb,
  upsertGradeToDb,
  deleteGradeFromDb,
  saveStudentsBatchToDb,
  saveTeachersBatchToDb,
  saveReceiptsBatchToDb,
} from './utils/schoolDatabase';

import { AuthScreen } from './components/AuthScreen';
import { SchoolOnboardingModal } from './components/SchoolOnboardingModal';
import { SchoolSettingsPanel } from './components/SchoolSettingsPanel';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { StudentProfileView } from './components/StudentProfileView';
import { FinanceView } from './components/FinanceView';
import { TeachersView } from './components/TeachersView';
import { ExamsView } from './components/ExamsView';
import { ReportsView } from './components/ReportsView';

import {
  AddStudentModal,
  EditStudentModal,
  EditTeacherModal,
  EditPaymentModal,
  EditStudentTransactionModal,
  EditExpenseModal,
  ConfirmDeleteModal,
  AttendanceModal,
  AddPaymentModal,
  PrintableReceiptModal,
  PlanningModal,
  NotificationsModal,
} from './components/Modals';
import { PrintableReportCardModal } from './components/PrintableReportCardModal';
import { ExcelImportModal } from './components/ExcelImportModal';
import { RubricCategory, ParsedExamRow } from './utils/excelParser';
import {
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
  INITIAL_RECEIPTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_EXAMS,
  INITIAL_GRADES,
  INITIAL_LEDGER,
  SCHOOL_LOGO,
  ADMIN_AVATAR,
} from './data/mockData';

const OPEN_ACCESS_MODE = true;
const DEMO_TEST_STORAGE_KEY = 'madrasa_open_test_state_v1';

const DEMO_USER: AppUser = {
  uid: 'demo-admin-local',
  email: 'direction@institut-alnoor.org',
  displayName: 'Direction Générale',
  photoURL: ADMIN_AVATAR,
  emailVerified: true,
  providerIds: ['email'],
};

const DEFAULT_DEMO_SCHOOL: SchoolProfile = {
  id: 'demo-school-local',
  ownerId: 'demo-admin-local',
  schoolName: 'Institut Al-Noor',
  schoolSubtitle: 'École Coranique & Langue Arabe',
  schoolLogoUrl: SCHOOL_LOGO,
  schoolAddress: '14 Rue des Oliviers, Lyon',
  schoolPhone: '+33 4 72 00 00 00',
  schoolEmail: 'direction@institut-alnoor.org',
  principalName: 'Ahmed Benali',
  academicYear: '2025 - 2026',
  preferredLang: 'fr',
};

interface DemoStateSnapshot {
  schoolProfile: SchoolProfile;
  students: Student[];
  teachers: Teacher[];
  exams: Exam[];
  grades: Grade[];
  receipts: FinancialReceipt[];
  expenses: PaymentTransaction[];
  notifications: NotificationItem[];
}

function loadDemoSnapshot(): DemoStateSnapshot {
  try {
    const raw = localStorage.getItem(DEMO_TEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoStateSnapshot>;
      if (parsed.schoolProfile && Array.isArray(parsed.students)) {
        return {
          schoolProfile: parsed.schoolProfile,
          students: parsed.students,
          teachers: Array.isArray(parsed.teachers) ? parsed.teachers : INITIAL_TEACHERS,
          exams: Array.isArray(parsed.exams) ? parsed.exams : INITIAL_EXAMS,
          grades: Array.isArray(parsed.grades) ? parsed.grades : INITIAL_GRADES,
          receipts: Array.isArray(parsed.receipts) ? parsed.receipts : INITIAL_RECEIPTS,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : INITIAL_LEDGER,
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : INITIAL_NOTIFICATIONS,
        };
      }
    }
  } catch {
    // Fallback to fresh initial data
  }
  return {
    schoolProfile: DEFAULT_DEMO_SCHOOL,
    students: INITIAL_STUDENTS,
    teachers: INITIAL_TEACHERS,
    exams: INITIAL_EXAMS,
    grades: INITIAL_GRADES,
    receipts: INITIAL_RECEIPTS,
    expenses: INITIAL_LEDGER,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

export default function App() {
  const [initialDemo] = useState<DemoStateSnapshot | null>(() =>
    OPEN_ACCESS_MODE ? loadDemoSnapshot() : null
  );
  const [currentLang, setCurrentLang] = useState<Language>(
    initialDemo?.schoolProfile.preferredLang || 'fr'
  );
  const t = translations[currentLang];

  // Auth & Tenant state
  const [authReady, setAuthReady] = useState(OPEN_ACCESS_MODE);
  const [user, setUser] = useState<AppUser | null>(OPEN_ACCESS_MODE ? DEMO_USER : null);
  const [, setVerifyTick] = useState(0);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(
    initialDemo ? initialDemo.schoolProfile : null
  );
  const [schoolLoading, setSchoolLoading] = useState(!OPEN_ACCESS_MODE);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [recoverySaving, setRecoverySaving] = useState(false);
  const [recoveryFeedback, setRecoveryFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Domain state
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [students, setStudents] = useState<Student[]>(initialDemo ? initialDemo.students : []);
  const [teachers, setTeachers] = useState<Teacher[]>(initialDemo ? initialDemo.teachers : []);
  const [exams, setExams] = useState<Exam[]>(initialDemo ? initialDemo.exams : []);
  const [grades, setGrades] = useState<Grade[]>(initialDemo ? initialDemo.grades : []);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(
    initialDemo ? initialDemo.students[0] || null : null
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    initialDemo ? initialDemo.notifications : []
  );
  const [receipts, setReceipts] = useState<FinancialReceipt[]>(
    initialDemo ? initialDemo.receipts : []
  );
  const [expenses, setExpenses] = useState<PaymentTransaction[]>(
    initialDemo ? initialDemo.expenses : []
  );

  // Modal Dialog states
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingReceipt, setEditingReceipt] = useState<FinancialReceipt | null>(null);
  const [editingExpense, setEditingExpense] = useState<PaymentTransaction | null>(null);
  const [editingStudentTx, setEditingStudentTx] = useState<{
    student: Student;
    tx: PaymentTransaction;
  } | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<{
    type: 'student' | 'teacher' | 'payment' | 'expense' | 'exam';
    id: string;
    name: string;
    studentId?: string;
  } | null>(null);
  const [isAttendanceOpen, setIsAttendanceOpen] = useState(false);
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isPlanningOpen, setIsPlanningOpen] = useState(false);
  const [isPrintableReceiptOpen, setIsPrintableReceiptOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isReportCardOpen, setIsReportCardOpen] = useState(false);
  const [isExcelImportOpen, setIsExcelImportOpen] = useState(false);
  const [excelImportTarget, setExcelImportTarget] = useState<RubricCategory>('students');
  const [selectedReceiptForPrint, setSelectedReceiptForPrint] = useState<FinancialReceipt | undefined>();

  // Persist open-access test state locally
  useEffect(() => {
    if (!OPEN_ACCESS_MODE || !schoolProfile) return;
    try {
      const snapshot: DemoStateSnapshot = {
        schoolProfile,
        students,
        teachers,
        exams,
        grades,
        receipts,
        expenses,
        notifications,
      };
      localStorage.setItem(DEMO_TEST_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }, [schoolProfile, students, teachers, exams, grades, receipts, expenses, notifications]);

  // Listen to Supabase Auth state (disabled in OPEN_ACCESS_MODE)
  useEffect(() => {
    if (OPEN_ACCESS_MODE) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const mapped = mapSupabaseUser(data.session?.user ?? null);
      setUser(mapped);
      setAuthReady(true);
      if (!mapped) {
        setSchoolLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      const mapped = mapSupabaseUser(session?.user ?? null);
      setUser(mapped);
      setAuthReady(true);
      if (!mapped) {
        setSchoolProfile(null);
        setSchemaMissing(false);
        setDbError(null);
        setStudents([]);
        setTeachers([]);
        setExams([]);
        setGrades([]);
        setReceipts([]);
        setExpenses([]);
        setNotifications([]);
        setSelectedStudent(null);
        setSchoolLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const loadSchoolProfile = useCallback(async () => {
    if (OPEN_ACCESS_MODE) return;
    if (!authReady || !user || !user.emailVerified) {
      setSchoolLoading(false);
      return;
    }

    setSchoolLoading(true);
    setDbError(null);
    try {
      const { profile, schemaMissing: isMissing } = await fetchSchoolProfile(user.uid);
      setSchemaMissing(isMissing);
      setSchoolProfile(profile);
      if (
        profile?.preferredLang &&
        ['it', 'ar', 'fr', 'en'].includes(profile.preferredLang)
      ) {
        setCurrentLang(profile.preferredLang);
      }
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Database connection error');
    } finally {
      setSchoolLoading(false);
    }
  }, [authReady, user]);

  // Load Tenant School Profile when verified user is signed in
  useEffect(() => {
    void loadSchoolProfile();
  }, [loadSchoolProfile]);

  const loadSchoolData = useCallback(async (schoolId: string, ownerId: string) => {
    if (OPEN_ACCESS_MODE) return;
    try {
      const data = await fetchAllSchoolData(schoolId, ownerId);
      setStudents(data.students);
      setSelectedStudent((prev) => {
        if (prev) {
          return data.students.find((s) => s.id === prev.id) || data.students[0] || null;
        }
        return data.students[0] || null;
      });
      setTeachers(data.teachers);
      setReceipts(data.receipts);
      setExpenses(data.expenses);
      setNotifications(data.notifications);
      setExams(data.exams);
      setGrades(data.grades);
    } catch (err) {
      console.error('Failed to load school data from Supabase:', err);
    }
  }, []);

  // Load and subscribe to Supabase Realtime updates once School Profile is active
  useEffect(() => {
    if (OPEN_ACCESS_MODE) return;
    if (!authReady || !user || !user.emailVerified || !schoolProfile) return;

    const schoolId = schoolProfile.id;
    const ownerId = user.uid;

    void loadSchoolData(schoolId, ownerId);

    const unsubscribe = subscribeToSchoolTables(schoolId, () => {
      void loadSchoolData(schoolId, ownerId);
    });

    return () => {
      unsubscribe();
    };
  }, [authReady, user, schoolProfile, loadSchoolData]);

  // Ensure HTML dir attribute updates for Arabic RTL support
  useEffect(() => {
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLang;
  }, [currentLang]);

  const getNowLabel = () => {
    if (currentLang === 'it') return 'Adesso';
    if (currentLang === 'ar') return 'الآن';
    if (currentLang === 'en') return 'Just now';
    return "À l'instant";
  };

  const handleLanguageChange = async (lang: Language) => {
    setCurrentLang(lang);
    setSchoolProfile((prev) => (prev ? { ...prev, preferredLang: lang } : prev));
    if (!OPEN_ACCESS_MODE && schoolProfile) {
      await updateSchoolProfileDoc(schoolProfile.id, { preferredLang: lang });
    }
  };

  const handleLogout = async () => {
    if (OPEN_ACCESS_MODE) {
      setCurrentTab('dashboard');
      return;
    }
    await supabase.auth.signOut();
  };

  const handleVerifiedRefresh = async () => {
    const { data } = await supabase.auth.getUser();
    if (data?.user) {
      setUser(mapSupabaseUser(data.user));
    }
    setVerifyTick((v) => v + 1);
  };

  const handleUpdateRecoveredPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasswordInput.length < 6) {
      setRecoveryFeedback({
        type: 'error',
        text:
          currentLang === 'fr'
            ? 'Le mot de passe doit contenir au moins 6 caractères.'
            : currentLang === 'it'
            ? 'La password deve contenere almeno 6 caratteri.'
            : currentLang === 'ar'
            ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
            : 'Password must be at least 6 characters.',
      });
      return;
    }
    setRecoverySaving(true);
    setRecoveryFeedback(null);
    const { error } = await supabase.auth.updateUser({ password: newPasswordInput });
    setRecoverySaving(false);
    if (error) {
      setRecoveryFeedback({ type: 'error', text: error.message });
    } else {
      setRecoveryFeedback({
        type: 'success',
        text:
          currentLang === 'fr'
            ? 'Mot de passe mis à jour avec succès.'
            : currentLang === 'it'
            ? 'Password aggiornata con successo.'
            : currentLang === 'ar'
            ? 'تم تحديث كلمة المرور بنجاح.'
            : 'Password updated successfully.',
      });
      setTimeout(() => {
        setIsPasswordRecovery(false);
        setNewPasswordInput('');
        setRecoveryFeedback(null);
      }, 1200);
    }
  };

  const handleCompleteOnboarding = async (
    profileInput: Omit<SchoolProfile, 'id' | 'ownerId'>,
    includeSampleData: boolean
  ) => {
    if (!user) return;
    localStorage.removeItem(`pending_school_${user.uid}`);
    const created = await createSchoolAndUser(user, profileInput, includeSampleData);
    setSchoolProfile(created);
    await loadSchoolData(created.id, user.uid);
  };

  const handleSaveSchoolProfile = async (updates: Partial<SchoolProfile>) => {
    if (!schoolProfile) return;
    setSchoolProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    if (!OPEN_ACCESS_MODE) {
      await updateSchoolProfileDoc(schoolProfile.id, updates);
    }
  };

  // Domain Handlers
  const handleUpdateStudentAverage = async (
    studentId: string,
    newAverage: number,
    subjectGrades: Record<string, number>
  ) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, gradeAverage: newAverage, subjectGrades } : s))
    );
    setSelectedStudent((prev) =>
      prev?.id === studentId ? { ...prev, gradeAverage: newAverage, subjectGrades } : prev
    );
    if (!OPEN_ACCESS_MODE && schoolProfile) {
      await updateStudentGradesInDb(studentId, newAverage, subjectGrades, schoolProfile.id);
    }
  };

  const handleSelectStudent = (student: Student) => {
    setSelectedStudent(student);
    setCurrentTab('student-detail');
  };

  const handleQuickAction = (action: 'inscrire' | 'pointer' | 'paiement' | 'planning') => {
    if (action === 'inscrire') setIsAddStudentOpen(true);
    else if (action === 'pointer') setIsAttendanceOpen(true);
    else if (action === 'paiement') setIsAddPaymentOpen(true);
    else if (action === 'planning') setIsPlanningOpen(true);
  };

  const handleAddStudentSubmit = async (newStudentData: Partial<Student>) => {
    if (!schoolProfile || !user) return;
    const newId = `std-${Date.now()}`;
    const newMatricule = `STD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const newStudent: Student = {
      id: newId,
      matricule: newMatricule,
      firstName: newStudentData.firstName || t.newStudent,
      lastName: newStudentData.lastName || t.colStudentSingle,
      fullName: newStudentData.fullName || t.newStudent,
      classGroup: newStudentData.classGroup || '6ème A',
      status: 'ACTIVE',
      avatarUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuB0kzmMKjFclYLzsEKEXZK7LaTmRLGCpTd_xaNEosCFQ9rI2XoBPzYcKXlLVt8Kb8Bx0I4UW6U_VPdXmUydIi7ES2Ye4Sv4VitHn9VB9EtI1XByFFH71wL3egvW1P5JUSyZ09QcPLWG528xTkHio8NNBQ6qZjmAdbG1VMTdY391rg2nZpExjbAT-puCIYYXTAeLvq_5Pxx2MkKzY2KHt99VWWLHnC0KSDEeP8-GqibWokU79gJT7EhkbtjMzxEgLm5maejcyTJm7g4',
      birthDate: '15 Jan 2013',
      bloodGroup: 'O+',
      nationality: '-',
      address: schoolProfile.schoolAddress || '-',
      gradeAverage: 15.0,
      rankInClass: '1 / 30',
      attendanceRate: 98,
      absencesCount: 0,
      tardinessCount: 0,
      parents: newStudentData.parents || [
        {
          relation: 'Tuteur / Parent',
          fullName: `${newStudentData.firstName || ''} (${t.primaryParent})`,
          phone: '+39 340 000 0000',
          email: 'contact@family.org',
          isPrimary: true,
        },
      ],
      transactions: [],
    };

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'registration',
      title: t.modalAddStudentTitle,
      message: `${newStudent.fullName} - ${newStudent.classGroup}`,
      timeAgo: getNowLabel(),
      read: false,
    };

    setStudents((prev) => [newStudent, ...prev]);
    setNotifications((prev) => [notif, ...prev]);

    if (!OPEN_ACCESS_MODE) {
      await saveStudentToDb(newStudent, schoolProfile.id, user.uid);
      await saveNotificationToDb(notif, schoolProfile.id, user.uid);
    }

    setSelectedStudent(newStudent);
    setCurrentTab('student-detail');
  };

  const handleAddPaymentAdded = async (
    newReceipt: FinancialReceipt,
    meta?: { description: string; paymentMethod: string }
  ) => {
    if (!schoolProfile || !user) return;

    setReceipts((prev) => [newReceipt, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveReceiptToDb(newReceipt, schoolProfile.id, user.uid);
    }

    const matched = students.find(
      (s) => s.matricule === newReceipt.matricule || s.fullName === newReceipt.studentName
    );
    if (matched) {
      const txStatus: PaymentTransaction['status'] =
        newReceipt.status === 'CONFIRMED'
          ? 'PAID'
          : newReceipt.status === 'PARTIAL'
          ? 'PARTIAL'
          : 'UNPAID';
      const updatedTxs: PaymentTransaction[] = [
        {
          id: newReceipt.id,
          date: newReceipt.date,
          description: meta?.description || t.tuitionFees,
          amount: newReceipt.amount,
          currency: newReceipt.currency || '€',
          paymentMethod: meta?.paymentMethod || 'Espèces',
          status: txStatus,
          type: 'REVENUE',
        },
        ...matched.transactions,
      ];
      setStudents((prev) =>
        prev.map((s) => (s.id === matched.id ? { ...s, transactions: updatedTxs } : s))
      );
      setSelectedStudent((prev) =>
        prev?.id === matched.id ? { ...prev, transactions: updatedTxs } : prev
      );
      if (!OPEN_ACCESS_MODE) {
        await updateStudentTransactionsInDb(matched.id, updatedTxs, schoolProfile.id);
      }
    }

    setSelectedReceiptForPrint(newReceipt);
    setIsPrintableReceiptOpen(true);
  };

  const handleUpdateReceiptSubmit = async (updatedReceipt: FinancialReceipt) => {
    if (!schoolProfile) return;
    setReceipts((prev) => prev.map((r) => (r.id === updatedReceipt.id ? updatedReceipt : r)));
    if (!OPEN_ACCESS_MODE) {
      await updateReceiptInDb(updatedReceipt, schoolProfile.id);
    }

    const mappedStatus: PaymentTransaction['status'] =
      updatedReceipt.status === 'CONFIRMED'
        ? 'PAID'
        : updatedReceipt.status === 'PARTIAL'
        ? 'PARTIAL'
        : 'UNPAID';

    for (const stud of students) {
      if (stud.transactions.some((tx) => tx.id === updatedReceipt.id)) {
        const nextTxs = stud.transactions.map((tx) =>
          tx.id === updatedReceipt.id
            ? {
                ...tx,
                amount: updatedReceipt.amount,
                currency: updatedReceipt.currency || '€',
                date: updatedReceipt.date,
                status: mappedStatus,
              }
            : tx
        );
        setStudents((prev) =>
          prev.map((s) => (s.id === stud.id ? { ...s, transactions: nextTxs } : s))
        );
        setSelectedStudent((prev) =>
          prev?.id === stud.id ? { ...prev, transactions: nextTxs } : prev
        );
        if (!OPEN_ACCESS_MODE) {
          await updateStudentTransactionsInDb(stud.id, nextTxs, schoolProfile.id);
        }
      }
    }
  };

  const handleAddExpense = async (newExpense: PaymentTransaction) => {
    if (!schoolProfile || !user) return;
    setExpenses((prev) => [newExpense, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveExpenseToDb(newExpense, schoolProfile.id, user.uid);
    }
  };

  const handleUpdateExpenseSubmit = async (updatedExpense: PaymentTransaction) => {
    if (!schoolProfile) return;
    setExpenses((prev) => prev.map((e) => (e.id === updatedExpense.id ? updatedExpense : e)));
    if (!OPEN_ACCESS_MODE) {
      await updateExpenseInDb(updatedExpense, schoolProfile.id);
    }
  };

  const handleUpdateStudentTransactionSubmit = async (updatedTx: PaymentTransaction) => {
    if (!schoolProfile || !editingStudentTx) return;
    const targetStudent = editingStudentTx.student;
    const nextTxs = targetStudent.transactions.map((tx) =>
      tx.id === updatedTx.id ? updatedTx : tx
    );

    setStudents((prev) =>
      prev.map((s) => (s.id === targetStudent.id ? { ...s, transactions: nextTxs } : s))
    );
    setSelectedStudent((prev) =>
      prev?.id === targetStudent.id ? { ...prev, transactions: nextTxs } : prev
    );
    if (!OPEN_ACCESS_MODE) {
      await updateStudentTransactionsInDb(targetStudent.id, nextTxs, schoolProfile.id);
    }

    const matchingReceipt = receipts.find((r) => r.id === updatedTx.id);
    if (matchingReceipt) {
      const nextStatus: FinancialReceipt['status'] =
        updatedTx.status === 'PAID'
          ? 'CONFIRMED'
          : updatedTx.status === 'PARTIAL'
          ? 'PARTIAL'
          : 'PENDING';
      const nextReceipt: FinancialReceipt = {
        ...matchingReceipt,
        amount: updatedTx.amount,
        currency: updatedTx.currency || '€',
        date: updatedTx.date,
        status: nextStatus,
      };
      setReceipts((prev) => prev.map((r) => (r.id === nextReceipt.id ? nextReceipt : r)));
      if (!OPEN_ACCESS_MODE) {
        await updateReceiptInDb(nextReceipt, schoolProfile.id);
      }
    }
  };

  const handleOpenReceiptPrint = (receipt?: FinancialReceipt) => {
    setSelectedReceiptForPrint(receipt || receipts[0]);
    setIsPrintableReceiptOpen(true);
  };

  const handleSaveAttendance = async (
    absentIds: string[],
    presentIds: string[],
    selectedClass: string
  ) => {
    if (!schoolProfile || !user) return;

    const absentSet = new Set(absentIds);
    const presentSet = new Set(presentIds);

    const updates: Array<{ id: string; nextRate: number; nextAbsences: number }> = [];
    const updateMap = new Map<string, { nextRate: number; nextAbsences: number }>();

    students.forEach((stud) => {
      if (absentSet.has(stud.id)) {
        const nextAbsences = (stud.absencesCount || 0) + 1;
        const nextRate = Math.max(0, Math.min(100, (stud.attendanceRate ?? 98) - 2));
        const item = { id: stud.id, nextRate, nextAbsences };
        updates.push(item);
        updateMap.set(stud.id, item);
      } else if (presentSet.has(stud.id)) {
        const nextRate = Math.min(100, (stud.attendanceRate ?? 98) + 1);
        const nextAbsences = stud.absencesCount || 0;
        if (nextRate !== stud.attendanceRate) {
          const item = { id: stud.id, nextRate, nextAbsences };
          updates.push(item);
          updateMap.set(stud.id, item);
        }
      }
    });

    if (updateMap.size > 0) {
      setStudents((prev) =>
        prev.map((s) => {
          const upd = updateMap.get(s.id);
          return upd
            ? { ...s, attendanceRate: upd.nextRate, absencesCount: upd.nextAbsences }
            : s;
        })
      );
      setSelectedStudent((prev) => {
        if (!prev) return prev;
        const upd = updateMap.get(prev.id);
        return upd
          ? { ...prev, attendanceRate: upd.nextRate, absencesCount: upd.nextAbsences }
          : prev;
      });
    }

    if (!OPEN_ACCESS_MODE) {
      for (const u of updates) {
        await updateStudentAttendanceInDb(u.id, u.nextRate, u.nextAbsences, schoolProfile.id);
      }
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'attendance',
      title: t.modalAttendanceTitle,
      message: `${selectedClass === 'Tous' ? t.all : selectedClass}: ${presentIds.length} ${t.present.toLowerCase()} • ${absentIds.length} ${t.absent.toLowerCase()}`,
      timeAgo: getNowLabel(),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveNotificationToDb(notif, schoolProfile.id, user.uid);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!schoolProfile) return;
    const unread = notifications.filter((n) => !n.read);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (!OPEN_ACCESS_MODE) {
      for (const nf of unread) {
        await markNotificationReadInDb(nf.id, schoolProfile.id);
      }
    }
  };

  const handleCreateExam = async (exam: Exam) => {
    if (!schoolProfile || !user) return;
    setExams((prev) => [exam, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveExamToDb(exam, schoolProfile.id, user.uid);
    }
  };

  const handleSaveExamGrades = async (
    examId: string,
    nextAverage: number,
    savedGrades: Grade[]
  ) => {
    if (!schoolProfile || !user) return;
    setExams((prev) =>
      prev.map((ex) => (ex.id === examId ? { ...ex, averageGrade: nextAverage } : ex))
    );
    if (!OPEN_ACCESS_MODE) {
      await updateExamAverageInDb(examId, nextAverage, schoolProfile.id);
    }

    setGrades((prev) => {
      const remaining = prev.filter((g) => g.examId !== examId);
      return [...remaining, ...savedGrades];
    });
    if (!OPEN_ACCESS_MODE) {
      for (const gr of savedGrades) {
        await upsertGradeToDb(gr, schoolProfile.id, user.uid);
      }
    }
  };

  const handleOpenExcelImport = (target: RubricCategory = 'students') => {
    setExcelImportTarget(target);
    setIsExcelImportOpen(true);
  };

  const handleImportStudents = async (
    newStudents: Student[],
    associatedReceipts?: FinancialReceipt[]
  ) => {
    if (!schoolProfile || !user) return;
    setStudents((prev) => [...newStudents, ...prev]);
    if (associatedReceipts && associatedReceipts.length > 0) {
      setReceipts((prev) => [...associatedReceipts, ...prev]);
    }
    if (!OPEN_ACCESS_MODE) {
      await saveStudentsBatchToDb(newStudents, associatedReceipts, schoolProfile.id, user.uid);
    }

    const paymentCount = associatedReceipts ? associatedReceipts.length : 0;
    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'registration',
      title:
        currentLang === 'it'
          ? 'Importazione Studenti & Pagamenti Riuscita'
          : currentLang === 'ar'
          ? 'تم استيراد الطلاب والمدفوعات بنجاح'
          : currentLang === 'en'
          ? 'Students & Payments Import Successful'
          : 'Importation Élèves & Paiements Réussie',
      message:
        currentLang === 'it'
          ? `${newStudents.length} studenti importati (${paymentCount} pagamenti registrati).`
          : currentLang === 'ar'
          ? `تم استيراد ${newStudents.length} طلاب (${paymentCount} مدفوعات).`
          : currentLang === 'en'
          ? `${newStudents.length} students imported (${paymentCount} payments recorded).`
          : `${newStudents.length} élèves importés (${paymentCount} paiements enregistrés).`,
      timeAgo: getNowLabel(),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveNotificationToDb(notif, schoolProfile.id, user.uid);
    }
  };

  const handleImportFinance = async (importedReceipts: FinancialReceipt[]) => {
    if (!schoolProfile || !user) return;
    setReceipts((prev) => [...importedReceipts, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveReceiptsBatchToDb(importedReceipts, schoolProfile.id, user.uid);
    }

    const updatedStudentTxs = new Map<string, PaymentTransaction[]>();

    for (const stud of students) {
      const matchingReceipts = importedReceipts.filter(
        (r) =>
          r.matricule === stud.matricule ||
          r.studentName.toLowerCase() === stud.fullName.toLowerCase()
      );
      if (matchingReceipts.length > 0) {
        const newTxs: PaymentTransaction[] = matchingReceipts.map((r, i) => ({
          id: `tx-imp-fin-${Date.now()}-${i}`,
          date: r.date,
          description: t.tuitionFees,
          amount: r.amount,
          currency: r.currency,
          paymentMethod: t.bankTransfer,
          status: r.status === 'CONFIRMED' ? 'PAID' : r.status === 'PARTIAL' ? 'PARTIAL' : 'UNPAID',
          type: 'REVENUE',
          category: 'Tuition',
        }));
        const nextTxs = [...newTxs, ...stud.transactions];
        updatedStudentTxs.set(stud.id, nextTxs);
        if (!OPEN_ACCESS_MODE) {
          await updateStudentTransactionsInDb(stud.id, nextTxs, schoolProfile.id);
        }
      }
    }

    if (updatedStudentTxs.size > 0) {
      setStudents((prev) =>
        prev.map((s) => {
          const nextTxs = updatedStudentTxs.get(s.id);
          return nextTxs ? { ...s, transactions: nextTxs } : s;
        })
      );
      setSelectedStudent((prev) => {
        if (!prev) return prev;
        const nextTxs = updatedStudentTxs.get(prev.id);
        return nextTxs ? { ...prev, transactions: nextTxs } : prev;
      });
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'finance',
      title:
        currentLang === 'it'
          ? 'Importazione Finanze Riuscita'
          : currentLang === 'ar'
          ? 'تم استيراد المدفوعات بنجاح'
          : currentLang === 'en'
          ? 'Finance Import Successful'
          : 'Importation Finances Réussie',
      message:
        currentLang === 'it'
          ? `${importedReceipts.length} transazioni importate.`
          : currentLang === 'ar'
          ? `تم استيراد ${importedReceipts.length} معاملة مالية.`
          : currentLang === 'en'
          ? `${importedReceipts.length} transactions imported.`
          : `${importedReceipts.length} transactions importées.`,
      timeAgo: getNowLabel(),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveNotificationToDb(notif, schoolProfile.id, user.uid);
    }
  };

  const handleImportExams = async (examRows: ParsedExamRow[]) => {
    if (!schoolProfile || !user) return;

    const updatedGradesMap = new Map<
      string,
      { gradeAverage: number; subjectGrades: Record<string, number> }
    >();

    for (const stud of students) {
      const matchingExams = examRows.filter(
        (e) =>
          (e.matricule && e.matricule === stud.matricule) ||
          e.studentName.toLowerCase() === stud.fullName.toLowerCase()
      );
      if (matchingExams.length === 0) continue;

      const updatedSubjectGrades = { ...(stud.subjectGrades || {}) };
      matchingExams.forEach((me) => {
        updatedSubjectGrades[me.subject] = me.score;
      });
      const allScores = Object.values(updatedSubjectGrades) as number[];
      const sumScores = allScores.reduce((sum, v) => sum + v, 0);
      const newAverage =
        allScores.length > 0 ? Number((sumScores / allScores.length).toFixed(2)) : stud.gradeAverage;

      updatedGradesMap.set(stud.id, {
        gradeAverage: newAverage,
        subjectGrades: updatedSubjectGrades,
      });

      if (!OPEN_ACCESS_MODE) {
        await updateStudentGradesInDb(
          stud.id,
          newAverage,
          updatedSubjectGrades,
          schoolProfile.id
        );
      }
    }

    if (updatedGradesMap.size > 0) {
      setStudents((prev) =>
        prev.map((s) => {
          const upd = updatedGradesMap.get(s.id);
          return upd ? { ...s, ...upd } : s;
        })
      );
      setSelectedStudent((prev) => {
        if (!prev) return prev;
        const upd = updatedGradesMap.get(prev.id);
        return upd ? { ...prev, ...upd } : prev;
      });
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'attendance',
      title:
        currentLang === 'it'
          ? 'Importazione Voti Riuscita'
          : currentLang === 'ar'
          ? 'تم استيراد درجات الامتحانات بنجاح'
          : currentLang === 'en'
          ? 'Grades Import Successful'
          : 'Importation Notes Réussie',
      message:
        currentLang === 'it'
          ? `${examRows.length} voti aggiornati.`
          : currentLang === 'ar'
          ? `تم تحديث ${examRows.length} درجة.`
          : currentLang === 'en'
          ? `${examRows.length} grades updated.`
          : `${examRows.length} notes mises à jour.`,
      timeAgo: getNowLabel(),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveNotificationToDb(notif, schoolProfile.id, user.uid);
    }
  };

  const handleImportTeachers = async (newTeachers: Teacher[]) => {
    if (!schoolProfile || !user) return;
    setTeachers((prev) => [...newTeachers, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveTeachersBatchToDb(newTeachers, schoolProfile.id, user.uid);
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'registration',
      title:
        currentLang === 'it'
          ? 'Importazione Docenti Riuscita'
          : currentLang === 'ar'
          ? 'تم استيراد الأساتذة بنجاح'
          : currentLang === 'en'
          ? 'Teachers Import Successful'
          : 'Importation Professeurs Réussie',
      message:
        currentLang === 'it'
          ? `${newTeachers.length} docenti aggiunti.`
          : currentLang === 'ar'
          ? `تمت إضافة ${newTeachers.length} أستاذاً.`
          : currentLang === 'en'
          ? `${newTeachers.length} teachers added.`
          : `${newTeachers.length} enseignants ajoutés.`,
      timeAgo: getNowLabel(),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveNotificationToDb(notif, schoolProfile.id, user.uid);
    }
  };

  const handleAddTeacher = async (newTeacher: Teacher) => {
    if (!schoolProfile || !user) return;
    setTeachers((prev) => [newTeacher, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveTeacherToDb(newTeacher, schoolProfile.id, user.uid);
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'registration',
      title: t.addTeacher,
      message: `${newTeacher.fullName} (${newTeacher.subject})`,
      timeAgo: getNowLabel(),
      read: false,
    };
    setNotifications((prev) => [notif, ...prev]);
    if (!OPEN_ACCESS_MODE) {
      await saveNotificationToDb(notif, schoolProfile.id, user.uid);
    }
  };

  const handleToggleTeacherStatus = async (teacherId: string) => {
    if (!schoolProfile) return;
    const target = teachers.find((tc) => tc.id === teacherId);
    if (!target) return;
    const nextStatus = target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setTeachers((prev) =>
      prev.map((tc) => (tc.id === teacherId ? { ...tc, status: nextStatus } : tc))
    );
    if (!OPEN_ACCESS_MODE) {
      await toggleTeacherStatusInDb(teacherId, nextStatus, schoolProfile.id);
    }
  };

  const handleUpdateStudentSubmit = async (updatedStudent: Student) => {
    if (!schoolProfile) return;
    setStudents((prev) => prev.map((s) => (s.id === updatedStudent.id ? updatedStudent : s)));
    setSelectedStudent((prev) => (prev?.id === updatedStudent.id ? updatedStudent : prev));
    if (!OPEN_ACCESS_MODE) {
      await updateStudentInDb(updatedStudent, schoolProfile.id);
    }
  };

  const handleUpdateTeacherSubmit = async (updatedTeacher: Teacher) => {
    if (!schoolProfile) return;
    setTeachers((prev) => prev.map((tc) => (tc.id === updatedTeacher.id ? updatedTeacher : tc)));
    if (!OPEN_ACCESS_MODE) {
      await updateTeacherInDb(updatedTeacher, schoolProfile.id);
    }
  };

  const handleConfirmDelete = async () => {
    if (!schoolProfile || !deletingTarget) return;
    if (deletingTarget.type === 'student') {
      if (!OPEN_ACCESS_MODE) {
        await deleteStudentFromDb(deletingTarget.id, schoolProfile.id);
      }
      setStudents((prev) => prev.filter((s) => s.id !== deletingTarget.id));
      if (selectedStudent?.id === deletingTarget.id) {
        setSelectedStudent(null);
        if (currentTab === 'student-detail') {
          setCurrentTab('students');
        }
      }
    } else if (deletingTarget.type === 'teacher') {
      if (!OPEN_ACCESS_MODE) {
        await deleteTeacherFromDb(deletingTarget.id, schoolProfile.id);
      }
      setTeachers((prev) => prev.filter((tc) => tc.id !== deletingTarget.id));
    } else if (deletingTarget.type === 'payment') {
      if (deletingTarget.studentId) {
        const targetStud = students.find((s) => s.id === deletingTarget.studentId);
        if (targetStud) {
          const nextTxs = targetStud.transactions.filter((tx) => tx.id !== deletingTarget.id);
          setStudents((prev) =>
            prev.map((s) => (s.id === targetStud.id ? { ...s, transactions: nextTxs } : s))
          );
          setSelectedStudent((prev) =>
            prev?.id === targetStud.id ? { ...prev, transactions: nextTxs } : prev
          );
          if (!OPEN_ACCESS_MODE) {
            await updateStudentTransactionsInDb(targetStud.id, nextTxs, schoolProfile.id);
          }
        }
      } else {
        for (const stud of students) {
          if (stud.transactions.some((tx) => tx.id === deletingTarget.id)) {
            const nextTxs = stud.transactions.filter((tx) => tx.id !== deletingTarget.id);
            setStudents((prev) =>
              prev.map((s) => (s.id === stud.id ? { ...s, transactions: nextTxs } : s))
            );
            setSelectedStudent((prev) =>
              prev?.id === stud.id ? { ...prev, transactions: nextTxs } : prev
            );
            if (!OPEN_ACCESS_MODE) {
              await updateStudentTransactionsInDb(stud.id, nextTxs, schoolProfile.id);
            }
          }
        }
      }

      if (receipts.some((r) => r.id === deletingTarget.id)) {
        if (!OPEN_ACCESS_MODE) {
          await deleteReceiptFromDb(deletingTarget.id, schoolProfile.id);
        }
        setReceipts((prev) => prev.filter((r) => r.id !== deletingTarget.id));
      }
    } else if (deletingTarget.type === 'expense') {
      if (!OPEN_ACCESS_MODE) {
        await deleteExpenseFromDb(deletingTarget.id, schoolProfile.id);
      }
      setExpenses((prev) => prev.filter((e) => e.id !== deletingTarget.id));
    } else if (deletingTarget.type === 'exam') {
      if (!OPEN_ACCESS_MODE) {
        await deleteExamFromDb(deletingTarget.id, schoolProfile.id);
        const orphanGrades = grades.filter((g) => g.examId === deletingTarget.id && g.id);
        for (const og of orphanGrades) {
          if (og.id) {
            await deleteGradeFromDb(og.id, schoolProfile.id);
          }
        }
      }
      setExams((prev) => prev.filter((ex) => ex.id !== deletingTarget.id));
      setGrades((prev) => prev.filter((g) => g.examId !== deletingTarget.id));
    }
    setDeletingTarget(null);
  };

  // 1. Auth loading gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f8f9ff] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#00288e]/20 border-t-[#00288e] rounded-full animate-spin" />
      </div>
    );
  }

  // 2. Auth Gate (Sign In / Sign Up / Google / Email Verification)
  if (!user || !user.emailVerified) {
    return (
      <AuthScreen
        t={t}
        currentLang={currentLang}
        onLanguageChange={setCurrentLang}
        unverifiedUser={user && !user.emailVerified ? user : null}
        onVerifiedRefresh={handleVerifiedRefresh}
      />
    );
  }

  // 3. School Loading Gate
  if (schoolLoading) {
    return (
      <div className="min-h-screen bg-[#f8f9ff] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#00288e]/20 border-t-[#00288e] rounded-full animate-spin" />
      </div>
    );
  }

  // 3b. Supabase Schema Initialization Gate (if supabase/schema.sql hasn't been executed yet)
  if (schemaMissing || dbError) {
    return (
      <div
        dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
        className="min-h-screen bg-[#f8f9ff] flex items-center justify-center p-4"
      >
        <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <span className="material-symbols-outlined text-2xl">database</span>
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-slate-900">
              {schemaMissing
                ? currentLang === 'fr'
                  ? 'Initialisation de la base Supabase requise'
                  : currentLang === 'it'
                  ? 'Inizializzazione del database Supabase richiesta'
                  : currentLang === 'ar'
                  ? 'مطلوب تهيئة جداول قاعدة بيانات Supabase'
                  : 'Supabase Database Initialization Required'
                : currentLang === 'fr'
                ? 'Erreur de connexion à Supabase'
                : currentLang === 'it'
                ? 'Errore di connessione a Supabase'
                : currentLang === 'ar'
                ? 'خطأ في الاتصال بقاعدة بيانات Supabase'
                : 'Supabase Connection Error'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {schemaMissing
                ? currentLang === 'fr'
                  ? "Votre compte est connecté, mais les tables de l'application n'existent pas encore dans votre projet Supabase. Ouvrez Supabase → SQL Editor, exécutez le fichier supabase/schema.sql, puis cliquez sur Réessayer."
                  : currentLang === 'it'
                  ? 'Il tuo account è connesso, ma le tabelle dell’app non esistono ancora su Supabase. Apri Supabase → SQL Editor, esegui il file supabase/schema.sql, poi clicca su Riprova.'
                  : currentLang === 'ar'
                  ? 'تم تسجيل دخولك بنجاح، لكن جداول التطبيق غير موجودة بعد في Supabase. افتح Supabase → SQL Editor، قم بتشغيل ملف supabase/schema.sql ثم اضغط على إعادة المحاولة.'
                  : 'Your account is signed in, but the app tables do not exist in your Supabase project yet. Open Supabase → SQL Editor, run supabase/schema.sql, then click Retry.'
                : dbError}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => void loadSchoolProfile()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#00288e] text-white text-sm font-bold hover:bg-[#001d66] transition-colors flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-lg">refresh</span>
              {currentLang === 'fr'
                ? 'Réessayer'
                : currentLang === 'it'
                ? 'Riprova'
                : currentLang === 'ar'
                ? 'إعادة المحاولة'
                : 'Retry'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              {t.logout}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. First-Time School Onboarding Gate
  if (!schoolProfile) {
    const pendingName = localStorage.getItem(`pending_school_${user.uid}`) || '';
    return (
      <SchoolOnboardingModal
        t={t}
        currentLang={currentLang}
        userEmail={user.email || ''}
        userName={user.displayName || ''}
        initialSchoolName={pendingName}
        onComplete={handleCompleteOnboarding}
        onSignOut={handleLogout}
      />
    );
  }

  const selectedStudentMainTeacher = selectedStudent
    ? teachers.find((tc) =>
        (tc.classGroups || []).some(
          (cg) => cg.toLowerCase() === (selectedStudent.classGroup || '').toLowerCase()
        )
      )?.fullName
    : undefined;

  // 5. Authenticated Multi-Tenant SaaS Workspace
  return (
    <div
      dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#f8f9ff] text-[#0b1c30] font-sans antialiased"
    >
      {/* Top Header with Tenant School Logo */}
      <Header
        t={t}
        currentLang={currentLang}
        schoolProfile={schoolProfile}
        user={user}
        onLanguageChange={handleLanguageChange}
        onSearchClick={() => setCurrentTab('students')}
        onNotificationsClick={() => setIsNotificationsOpen(true)}
        onOpenExcelImport={() => handleOpenExcelImport('students')}
        unreadCount={notifications.filter((n) => !n.read).length}
        onAdminProfileClick={() => setCurrentTab('more')}
      />

      {/* Navigation Layout */}
      <Navigation
        t={t}
        currentTab={currentTab}
        onTabChange={(tab) => setCurrentTab(tab)}
        onLogout={OPEN_ACCESS_MODE ? undefined : handleLogout}
      />

      {/* Main Content Area */}
      <main className="pt-20 pb-24 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto transition-all ltr:md:pl-28 rtl:md:pr-28">
        {currentTab === 'dashboard' && (
          <DashboardView
            t={t}
            currentLang={currentLang}
            students={students}
            receipts={receipts}
            onQuickAction={handleQuickAction}
            onNavigateToStudents={() => setCurrentTab('students')}
            onNavigateToFinance={() => setCurrentTab('finance')}
            onNavigateToTeachers={() => setCurrentTab('teachers')}
            onOpenExcelImport={() => handleOpenExcelImport('students')}
            notifications={notifications}
            onOpenNotifications={() => setIsNotificationsOpen(true)}
            studentsCount={students.length}
            teachersCount={teachers.length}
          />
        )}

        {currentTab === 'students' && (
          <StudentsView
            t={t}
            currentLang={currentLang}
            students={students}
            onSelectStudent={handleSelectStudent}
            onAddStudent={() => setIsAddStudentOpen(true)}
            onEditStudent={(st) => setEditingStudent(st)}
            onDeleteStudent={(st) =>
              setDeletingTarget({ type: 'student', id: st.id, name: st.fullName })
            }
            onOpenExcelImport={() => handleOpenExcelImport('students')}
          />
        )}

        {currentTab === 'student-detail' && selectedStudent && (
          <StudentProfileView
            t={t}
            currentLang={currentLang}
            student={selectedStudent}
            academicYear={schoolProfile.academicYear}
            mainTeacherName={selectedStudentMainTeacher}
            onBack={() => setCurrentTab('students')}
            onEditStudent={(st) => setEditingStudent(st)}
            onDeleteStudent={(st) =>
              setDeletingTarget({ type: 'student', id: st.id, name: st.fullName })
            }
            onGenerateReportCard={() => setIsReportCardOpen(true)}
            onAddTransaction={() => setIsAddPaymentOpen(true)}
            onEditTransaction={(stud, tx) => setEditingStudentTx({ student: stud, tx })}
            onPrintTransaction={(stud, tx) => {
              const matchedReceipt = receipts.find((r) => r.id === tx.id);
              if (matchedReceipt) {
                handleOpenReceiptPrint(matchedReceipt);
              } else {
                const initials =
                  stud.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 4) || 'ST';
                handleOpenReceiptPrint({
                  id: tx.id,
                  studentName: stud.fullName,
                  studentInitials: initials,
                  matricule: stud.matricule,
                  amount: tx.amount,
                  currency: tx.currency || '€',
                  date: tx.date,
                  status:
                    tx.status === 'PAID'
                      ? 'CONFIRMED'
                      : tx.status === 'PARTIAL'
                      ? 'PARTIAL'
                      : 'PENDING',
                });
              }
            }}
            onDeleteTransaction={(stud, tx) =>
              setDeletingTarget({
                type: 'payment',
                id: tx.id,
                name: `${stud.fullName} — ${tx.amount.toLocaleString()} ${tx.currency || '€'}`,
                studentId: stud.id,
              })
            }
          />
        )}

        {currentTab === 'teachers' && (
          <TeachersView
            t={t}
            currentLang={currentLang}
            teachers={teachers}
            onAddTeacher={handleAddTeacher}
            onEditTeacher={(tc) => setEditingTeacher(tc)}
            onDeleteTeacher={(tc) =>
              setDeletingTarget({ type: 'teacher', id: tc.id, name: tc.fullName })
            }
            onToggleStatus={handleToggleTeacherStatus}
            onOpenExcelImport={() => handleOpenExcelImport('teachers')}
          />
        )}

        {currentTab === 'exams' && (
          <ExamsView
            t={t}
            currentLang={currentLang}
            students={students}
            exams={exams}
            grades={grades}
            onCreateExam={handleCreateExam}
            onDeleteExam={(ex) =>
              setDeletingTarget({ type: 'exam', id: ex.id, name: ex.title })
            }
            onSaveExamGrades={handleSaveExamGrades}
            onUpdateStudentAverage={handleUpdateStudentAverage}
            onOpenExcelImport={() => handleOpenExcelImport('exams')}
          />
        )}

        {currentTab === 'reports' && (
          <ReportsView
            t={t}
            currentLang={currentLang}
            schoolProfile={schoolProfile}
            students={students}
            receipts={receipts}
            expenses={expenses}
          />
        )}

        {currentTab === 'finance' && (
          <FinanceView
            t={t}
            currentLang={currentLang}
            receipts={receipts}
            expenses={expenses}
            onGeneratePdfReceipt={handleOpenReceiptPrint}
            onAddPayment={() => setIsAddPaymentOpen(true)}
            onEditReceipt={(rc) => setEditingReceipt(rc)}
            onDeleteReceipt={(rc) =>
              setDeletingTarget({
                type: 'payment',
                id: rc.id,
                name: `${rc.studentName} — ${rc.amount.toLocaleString()} ${rc.currency || '€'}`,
              })
            }
            onAddExpense={handleAddExpense}
            onEditExpense={(exp) => setEditingExpense(exp)}
            onDeleteExpense={(exp) =>
              setDeletingTarget({
                type: 'expense',
                id: exp.id,
                name: `${exp.description} — ${exp.amount.toLocaleString()} ${exp.currency || '€'}`,
              })
            }
            onOpenExcelImport={() => handleOpenExcelImport('finance')}
          />
        )}

        {currentTab === 'more' && (
          <div className="space-y-6 max-w-3xl mx-auto bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <span className="material-symbols-outlined text-2xl text-[#00288e]">settings</span>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{t.settingsTitle}</h2>
                <p className="text-xs text-slate-500">{t.settingsSub}</p>
              </div>
            </div>

            {/* Language Switcher Card (4 Languages: IT, FR, EN, AR) */}
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00288e]">translate</span>
                  Lingua / Français / English / اللغة
                </span>
                <span className="text-xs font-bold text-[#00288e] uppercase">
                  {currentLang === 'it'
                    ? '🇮🇹 Italiano'
                    : currentLang === 'fr'
                    ? '🇫🇷 Français'
                    : currentLang === 'en'
                    ? '🇬🇧 English'
                    : '🇸🇦 العربية'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <button
                  onClick={() => handleLanguageChange('it')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                    currentLang === 'it'
                      ? 'bg-[#00288e] text-white border-[#00288e]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  🇮🇹 Italiano
                </button>
                <button
                  onClick={() => handleLanguageChange('fr')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                    currentLang === 'fr'
                      ? 'bg-[#00288e] text-white border-[#00288e]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  🇫🇷 Français
                </button>
                <button
                  onClick={() => handleLanguageChange('en')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                    currentLang === 'en'
                      ? 'bg-[#00288e] text-white border-[#00288e]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  🇬🇧 English
                </button>
                <button
                  onClick={() => handleLanguageChange('ar')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                    currentLang === 'ar'
                      ? 'bg-[#00288e] text-white border-[#00288e]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  🇸🇦 العربية
                </button>
              </div>
            </div>

            {/* SaaS School Branding & Account Security */}
            <SchoolSettingsPanel
              t={t}
              schoolProfile={schoolProfile}
              user={user}
              onSaveProfile={handleSaveSchoolProfile}
              onLogout={handleLogout}
            />

            {/* Quick Navigation Modules (Mobile & Desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setCurrentTab('teachers')}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-[#00288e]/30 flex items-center gap-3 transition-colors text-left rtl:text-right"
              >
                <span className="material-symbols-outlined text-[#00288e]">co_present</span>
                <span className="text-xs font-bold text-slate-900">{t.teachersTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentTab('exams')}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-[#00288e]/30 flex items-center gap-3 transition-colors text-left rtl:text-right"
              >
                <span className="material-symbols-outlined text-[#00288e]">menu_book</span>
                <span className="text-xs font-bold text-slate-900">{t.examsTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentTab('reports')}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-[#00288e]/30 flex items-center gap-3 transition-colors text-left rtl:text-right"
              >
                <span className="material-symbols-outlined text-[#00288e]">bar_chart</span>
                <span className="text-xs font-bold text-slate-900">{t.reportsTitle}</span>
              </button>
            </div>

            {/* Quick Administrative Actions */}
            <div className="space-y-3 pt-2">
              <button
                onClick={() => setIsAddStudentOpen(true)}
                className="w-full p-4 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition-colors text-left rtl:text-right"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[#00288e]">person_add</span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{t.enroll}</p>
                    <p className="text-xs text-slate-500">{t.modalAddStudentSub}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-400 rtl:rotate-180">chevron_right</span>
              </button>

              <button
                onClick={() => setIsAttendanceOpen(true)}
                className="w-full p-4 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition-colors text-left rtl:text-right"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[#00288e]">how_to_reg</span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{t.markAttendance}</p>
                    <p className="text-xs text-slate-500">{t.modalAttendanceTitle}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-400 rtl:rotate-180">chevron_right</span>
              </button>

              <button
                onClick={() => setIsAddPaymentOpen(true)}
                className="w-full p-4 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition-colors text-left rtl:text-right"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[#00288e]">
                    account_balance_wallet
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{t.addPayment}</p>
                    <p className="text-xs text-slate-500">{t.generatePdfReceipt}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-400 rtl:rotate-180">chevron_right</span>
              </button>

              <button
                onClick={() => handleOpenExcelImport('students')}
                className="w-full p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 flex items-center justify-between hover:bg-emerald-100/70 transition-colors text-left rtl:text-right group"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-emerald-700">table_view</span>
                  <div>
                    <p className="text-sm font-bold text-emerald-900">{t.importExcel}</p>
                    <p className="text-xs text-emerald-700">{t.importExcelSub}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-emerald-700 rtl:rotate-180">chevron_right</span>
              </button>

              <button
                onClick={() => setIsPlanningOpen(true)}
                className="w-full p-4 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition-colors text-left rtl:text-right"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[#00288e]">calendar_month</span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{t.schedule}</p>
                    <p className="text-xs text-slate-500">{t.planningTitle}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-slate-400 rtl:rotate-180">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Global Modals */}
      <AddStudentModal
        t={t}
        isOpen={isAddStudentOpen}
        onClose={() => setIsAddStudentOpen(false)}
        onSubmit={handleAddStudentSubmit}
      />

      <EditStudentModal
        t={t}
        isOpen={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        student={editingStudent}
        onSubmit={handleUpdateStudentSubmit}
        onRequestDelete={(st) =>
          setDeletingTarget({ type: 'student', id: st.id, name: st.fullName })
        }
      />

      <EditTeacherModal
        t={t}
        currentLang={currentLang}
        isOpen={Boolean(editingTeacher)}
        onClose={() => setEditingTeacher(null)}
        teacher={editingTeacher}
        onSubmit={handleUpdateTeacherSubmit}
        onRequestDelete={(tc) =>
          setDeletingTarget({ type: 'teacher', id: tc.id, name: tc.fullName })
        }
      />

      <EditPaymentModal
        t={t}
        isOpen={Boolean(editingReceipt)}
        onClose={() => setEditingReceipt(null)}
        receipt={editingReceipt}
        students={students}
        onSubmit={handleUpdateReceiptSubmit}
        onRequestDelete={(rc) =>
          setDeletingTarget({
            type: 'payment',
            id: rc.id,
            name: `${rc.studentName} — ${rc.amount.toLocaleString()} ${rc.currency || '€'}`,
          })
        }
      />

      <EditStudentTransactionModal
        t={t}
        isOpen={Boolean(editingStudentTx)}
        onClose={() => setEditingStudentTx(null)}
        transaction={editingStudentTx?.tx || null}
        onSubmit={handleUpdateStudentTransactionSubmit}
        onRequestDelete={(tx) => {
          if (!editingStudentTx) return;
          setDeletingTarget({
            type: 'payment',
            id: tx.id,
            name: `${editingStudentTx.student.fullName} — ${tx.amount.toLocaleString()} ${tx.currency || '€'}`,
            studentId: editingStudentTx.student.id,
          });
        }}
      />

      <EditExpenseModal
        t={t}
        isOpen={Boolean(editingExpense)}
        onClose={() => setEditingExpense(null)}
        expense={editingExpense}
        onSubmit={handleUpdateExpenseSubmit}
        onRequestDelete={(exp) =>
          setDeletingTarget({
            type: 'expense',
            id: exp.id,
            name: `${exp.description} — ${exp.amount.toLocaleString()} ${exp.currency || '€'}`,
          })
        }
      />

      <ConfirmDeleteModal
        t={t}
        isOpen={Boolean(deletingTarget)}
        onClose={() => setDeletingTarget(null)}
        onConfirm={handleConfirmDelete}
        itemType={deletingTarget?.type || 'student'}
        itemName={deletingTarget?.name || ''}
      />

      <AttendanceModal
        t={t}
        isOpen={isAttendanceOpen}
        onClose={() => setIsAttendanceOpen(false)}
        students={students}
        onSaveAttendance={handleSaveAttendance}
      />

      <AddPaymentModal
        t={t}
        isOpen={isAddPaymentOpen}
        onClose={() => setIsAddPaymentOpen(false)}
        students={students}
        initialStudentId={currentTab === 'student-detail' ? selectedStudent?.id : undefined}
        onPaymentAdded={handleAddPaymentAdded}
      />

      <PrintableReceiptModal
        t={t}
        currentLang={currentLang}
        schoolProfile={schoolProfile}
        isOpen={isPrintableReceiptOpen}
        onClose={() => setIsPrintableReceiptOpen(false)}
        receipt={selectedReceiptForPrint}
        student={selectedStudent || undefined}
      />

      <PlanningModal
        t={t}
        isOpen={isPlanningOpen}
        onClose={() => setIsPlanningOpen(false)}
      />

      <NotificationsModal
        t={t}
        currentLang={currentLang}
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkAllNotificationsRead}
      />

      <PrintableReportCardModal
        t={t}
        currentLang={currentLang}
        schoolProfile={schoolProfile}
        isOpen={isReportCardOpen}
        onClose={() => setIsReportCardOpen(false)}
        student={selectedStudent}
        mainTeacherName={selectedStudentMainTeacher}
      />

      <ExcelImportModal
        t={t}
        currentLang={currentLang}
        isOpen={isExcelImportOpen}
        onClose={() => setIsExcelImportOpen(false)}
        onImportStudents={handleImportStudents}
        onImportTeachers={handleImportTeachers}
        onImportFinance={handleImportFinance}
        onImportExams={handleImportExams}
        defaultTarget={excelImportTarget}
      />

      {isPasswordRecovery && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {currentLang === 'fr'
                  ? 'Définir un nouveau mot de passe'
                  : currentLang === 'it'
                  ? 'Imposta una nuova password'
                  : currentLang === 'ar'
                  ? 'تعيين كلمة مرور جديدة'
                  : 'Set a New Password'}
              </h3>
              <button
                type="button"
                onClick={() => setIsPasswordRecovery(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <form onSubmit={handleUpdateRecoveredPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {currentLang === 'fr'
                    ? 'Nouveau mot de passe'
                    : currentLang === 'it'
                    ? 'Nuova password'
                    : currentLang === 'ar'
                    ? 'كلمة المرور الجديدة'
                    : 'New password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                />
              </div>
              {recoveryFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium border ${
                    recoveryFeedback.type === 'error'
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  {recoveryFeedback.text}
                </div>
              )}
              <button
                type="submit"
                disabled={recoverySaving}
                className="w-full py-2.5 rounded-xl bg-[#00288e] text-white text-sm font-bold hover:bg-[#001d66] disabled:opacity-60 transition-colors"
              >
                {recoverySaving
                  ? '...'
                  : currentLang === 'fr'
                  ? 'Enregistrer le mot de passe'
                  : currentLang === 'it'
                  ? 'Salva password'
                  : currentLang === 'ar'
                  ? 'حفظ كلمة المرور'
                  : 'Save Password'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
