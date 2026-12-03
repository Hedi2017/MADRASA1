/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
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
  createSchoolAndUser,
  updateSchoolProfileDoc,
  saveStudentToFirestore,
  updateStudentInFirestore,
  deleteStudentFromFirestore,
  updateStudentGradesInFirestore,
  updateStudentTransactionsInFirestore,
  updateStudentAttendanceInFirestore,
  saveReceiptToFirestore,
  updateReceiptInFirestore,
  deleteReceiptFromFirestore,
  saveExpenseToFirestore,
  updateExpenseInFirestore,
  deleteExpenseFromFirestore,
  saveTeacherToFirestore,
  updateTeacherInFirestore,
  deleteTeacherFromFirestore,
  toggleTeacherStatusInFirestore,
  saveNotificationToFirestore,
  markNotificationReadInFirestore,
  saveExamToFirestore,
  updateExamAverageInFirestore,
  deleteExamFromFirestore,
  upsertGradeInFirestore,
  deleteGradeFromFirestore,
  saveStudentsBatchToFirestore,
  saveTeachersBatchToFirestore,
  saveReceiptsBatchToFirestore,
} from './utils/schoolFirestore';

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

export default function App() {
  const [currentLang, setCurrentLang] = useState<Language>('fr');
  const t = translations[currentLang];

  // Auth & Tenant state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [, setVerifyTick] = useState(0);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);
  const [schoolLoading, setSchoolLoading] = useState(true);

  // Domain state synced from Firestore
  const [currentTab, setCurrentTab] = useState<NavigationTab>('dashboard');
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [receipts, setReceipts] = useState<FinancialReceipt[]>([]);
  const [expenses, setExpenses] = useState<PaymentTransaction[]>([]);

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

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setSchoolProfile(null);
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
    return () => unsubscribe();
  }, []);

  // Listen to Tenant School Profile when verified user is signed in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setSchoolLoading(false);
      return;
    }

    setSchoolLoading(true);
    const schoolPath = `schools/${user.uid}`;
    const unsubSchool = onSnapshot(
      doc(db, 'schools', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as SchoolProfile;
          setSchoolProfile(data);
          if (data.preferredLang && ['it', 'ar', 'fr', 'en'].includes(data.preferredLang)) {
            setCurrentLang(data.preferredLang);
          }
        } else {
          setSchoolProfile(null);
        }
        setSchoolLoading(false);
      },
      (error) => {
        setSchoolLoading(false);
        handleFirestoreError(error, OperationType.GET, schoolPath);
      }
    );

    return () => unsubSchool();
  }, [authReady, user]);

  // Attach Firestore subcollection listeners once School Profile is active
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !schoolProfile) return;

    const schoolId = schoolProfile.id;
    const ownerConstraint = where('ownerId', '==', user.uid);

    const studentsPath = `schools/${schoolId}/students`;
    const unsubStudents = onSnapshot(
      query(collection(db, 'schools', schoolId, 'students'), ownerConstraint),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Student);
        setStudents(list);
        setSelectedStudent((prev) => {
          if (prev) {
            return list.find((s) => s.id === prev.id) || list[0] || null;
          }
          return list[0] || null;
        });
      },
      (error) => handleFirestoreError(error, OperationType.LIST, studentsPath)
    );

    const teachersPath = `schools/${schoolId}/teachers`;
    const unsubTeachers = onSnapshot(
      query(collection(db, 'schools', schoolId, 'teachers'), ownerConstraint),
      (snap) => {
        setTeachers(snap.docs.map((d) => d.data() as Teacher));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, teachersPath)
    );

    const receiptsPath = `schools/${schoolId}/receipts`;
    const unsubReceipts = onSnapshot(
      query(collection(db, 'schools', schoolId, 'receipts'), ownerConstraint),
      (snap) => {
        setReceipts(snap.docs.map((d) => d.data() as FinancialReceipt));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, receiptsPath)
    );

    const expensesPath = `schools/${schoolId}/expenses`;
    const unsubExpenses = onSnapshot(
      query(collection(db, 'schools', schoolId, 'expenses'), ownerConstraint),
      (snap) => {
        setExpenses(snap.docs.map((d) => d.data() as PaymentTransaction));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, expensesPath)
    );

    const notificationsPath = `schools/${schoolId}/notifications`;
    const unsubNotifs = onSnapshot(
      query(collection(db, 'schools', schoolId, 'notifications'), ownerConstraint),
      (snap) => {
        setNotifications(snap.docs.map((d) => d.data() as NotificationItem));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, notificationsPath)
    );

    const examsPath = `schools/${schoolId}/exams`;
    const unsubExams = onSnapshot(
      query(collection(db, 'schools', schoolId, 'exams'), ownerConstraint),
      (snap) => {
        setExams(snap.docs.map((d) => d.data() as Exam));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, examsPath)
    );

    const gradesPath = `schools/${schoolId}/grades`;
    const unsubGrades = onSnapshot(
      query(collection(db, 'schools', schoolId, 'grades'), ownerConstraint),
      (snap) => {
        setGrades(snap.docs.map((d) => d.data() as Grade));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, gradesPath)
    );

    return () => {
      unsubStudents();
      unsubTeachers();
      unsubReceipts();
      unsubExpenses();
      unsubNotifs();
      unsubExams();
      unsubGrades();
    };
  }, [authReady, user, schoolProfile]);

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
    if (schoolProfile) {
      await updateSchoolProfileDoc(schoolProfile.id, { preferredLang: lang });
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleCompleteOnboarding = async (
    profileInput: Omit<SchoolProfile, 'id' | 'ownerId'>,
    includeSampleData: boolean
  ) => {
    if (!user) return;
    localStorage.removeItem(`pending_school_${user.uid}`);
    const created = await createSchoolAndUser(user, profileInput, includeSampleData);
    setSchoolProfile(created);
  };

  const handleSaveSchoolProfile = async (updates: Partial<SchoolProfile>) => {
    if (!schoolProfile) return;
    await updateSchoolProfileDoc(schoolProfile.id, updates);
  };

  // Domain Handlers (persisted to Firestore)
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
    if (schoolProfile) {
      await updateStudentGradesInFirestore(studentId, newAverage, subjectGrades, schoolProfile.id);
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

    await saveStudentToFirestore(newStudent, schoolProfile.id, user.uid);
    await saveNotificationToFirestore(notif, schoolProfile.id, user.uid);

    setSelectedStudent(newStudent);
    setCurrentTab('student-detail');
  };

  const handleAddPaymentAdded = async (
    newReceipt: FinancialReceipt,
    meta?: { description: string; paymentMethod: string }
  ) => {
    if (!schoolProfile || !user) return;

    await saveReceiptToFirestore(newReceipt, schoolProfile.id, user.uid);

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
      await updateStudentTransactionsInFirestore(matched.id, updatedTxs, schoolProfile.id);
    }

    setSelectedReceiptForPrint(newReceipt);
    setIsPrintableReceiptOpen(true);
  };

  const handleUpdateReceiptSubmit = async (updatedReceipt: FinancialReceipt) => {
    if (!schoolProfile) return;
    setReceipts((prev) => prev.map((r) => (r.id === updatedReceipt.id ? updatedReceipt : r)));
    await updateReceiptInFirestore(updatedReceipt, schoolProfile.id);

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
        await updateStudentTransactionsInFirestore(stud.id, nextTxs, schoolProfile.id);
      }
    }
  };

  const handleAddExpense = async (newExpense: PaymentTransaction) => {
    if (!schoolProfile || !user) return;
    setExpenses((prev) => [newExpense, ...prev]);
    await saveExpenseToFirestore(newExpense, schoolProfile.id, user.uid);
  };

  const handleUpdateExpenseSubmit = async (updatedExpense: PaymentTransaction) => {
    if (!schoolProfile) return;
    setExpenses((prev) => prev.map((e) => (e.id === updatedExpense.id ? updatedExpense : e)));
    await updateExpenseInFirestore(updatedExpense, schoolProfile.id);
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
    await updateStudentTransactionsInFirestore(targetStudent.id, nextTxs, schoolProfile.id);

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
      await updateReceiptInFirestore(nextReceipt, schoolProfile.id);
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
    students.forEach((stud) => {
      if (absentSet.has(stud.id)) {
        const nextAbsences = (stud.absencesCount || 0) + 1;
        const nextRate = Math.max(0, Math.min(100, (stud.attendanceRate ?? 98) - 2));
        updates.push({ id: stud.id, nextRate, nextAbsences });
      } else if (presentSet.has(stud.id)) {
        const nextRate = Math.min(100, (stud.attendanceRate ?? 98) + 1);
        const nextAbsences = stud.absencesCount || 0;
        if (nextRate !== stud.attendanceRate) {
          updates.push({ id: stud.id, nextRate, nextAbsences });
        }
      }
    });

    for (const u of updates) {
      await updateStudentAttendanceInFirestore(u.id, u.nextRate, u.nextAbsences, schoolProfile.id);
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'attendance',
      title: t.modalAttendanceTitle,
      message: `${selectedClass === 'Tous' ? t.all : selectedClass}: ${presentIds.length} ${t.present.toLowerCase()} • ${absentIds.length} ${t.absent.toLowerCase()}`,
      timeAgo: getNowLabel(),
      read: false,
    };
    await saveNotificationToFirestore(notif, schoolProfile.id, user.uid);
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!schoolProfile) return;
    const unread = notifications.filter((n) => !n.read);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    for (const nf of unread) {
      await markNotificationReadInFirestore(nf.id, schoolProfile.id);
    }
  };

  const handleCreateExam = async (exam: Exam) => {
    if (!schoolProfile || !user) return;
    setExams((prev) => [exam, ...prev]);
    await saveExamToFirestore(exam, schoolProfile.id, user.uid);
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
    await updateExamAverageInFirestore(examId, nextAverage, schoolProfile.id);

    setGrades((prev) => {
      const remaining = prev.filter((g) => g.examId !== examId);
      return [...remaining, ...savedGrades];
    });
    for (const gr of savedGrades) {
      await upsertGradeInFirestore(gr, schoolProfile.id, user.uid);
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
    await saveStudentsBatchToFirestore(newStudents, associatedReceipts, schoolProfile.id, user.uid);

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
    await saveNotificationToFirestore(notif, schoolProfile.id, user.uid);
  };

  const handleImportFinance = async (importedReceipts: FinancialReceipt[]) => {
    if (!schoolProfile || !user) return;
    await saveReceiptsBatchToFirestore(importedReceipts, schoolProfile.id, user.uid);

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
        await updateStudentTransactionsInFirestore(
          stud.id,
          [...newTxs, ...stud.transactions],
          schoolProfile.id
        );
      }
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
    await saveNotificationToFirestore(notif, schoolProfile.id, user.uid);
  };

  const handleImportExams = async (examRows: ParsedExamRow[]) => {
    if (!schoolProfile || !user) return;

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

      await updateStudentGradesInFirestore(
        stud.id,
        newAverage,
        updatedSubjectGrades,
        schoolProfile.id
      );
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
    await saveNotificationToFirestore(notif, schoolProfile.id, user.uid);
  };

  const handleImportTeachers = async (newTeachers: Teacher[]) => {
    if (!schoolProfile || !user) return;
    await saveTeachersBatchToFirestore(newTeachers, schoolProfile.id, user.uid);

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
    await saveNotificationToFirestore(notif, schoolProfile.id, user.uid);
  };

  const handleAddTeacher = async (newTeacher: Teacher) => {
    if (!schoolProfile || !user) return;
    await saveTeacherToFirestore(newTeacher, schoolProfile.id, user.uid);

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      type: 'registration',
      title: t.addTeacher,
      message: `${newTeacher.fullName} (${newTeacher.subject})`,
      timeAgo: getNowLabel(),
      read: false,
    };
    await saveNotificationToFirestore(notif, schoolProfile.id, user.uid);
  };

  const handleToggleTeacherStatus = async (teacherId: string) => {
    if (!schoolProfile) return;
    const target = teachers.find((tc) => tc.id === teacherId);
    if (!target) return;
    const nextStatus = target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await toggleTeacherStatusInFirestore(teacherId, nextStatus, schoolProfile.id);
  };

  const handleUpdateStudentSubmit = async (updatedStudent: Student) => {
    if (!schoolProfile) return;
    setStudents((prev) => prev.map((s) => (s.id === updatedStudent.id ? updatedStudent : s)));
    setSelectedStudent((prev) => (prev?.id === updatedStudent.id ? updatedStudent : prev));
    await updateStudentInFirestore(updatedStudent, schoolProfile.id);
  };

  const handleUpdateTeacherSubmit = async (updatedTeacher: Teacher) => {
    if (!schoolProfile) return;
    setTeachers((prev) => prev.map((tc) => (tc.id === updatedTeacher.id ? updatedTeacher : tc)));
    await updateTeacherInFirestore(updatedTeacher, schoolProfile.id);
  };

  const handleConfirmDelete = async () => {
    if (!schoolProfile || !deletingTarget) return;
    if (deletingTarget.type === 'student') {
      await deleteStudentFromFirestore(deletingTarget.id, schoolProfile.id);
      setStudents((prev) => prev.filter((s) => s.id !== deletingTarget.id));
      if (selectedStudent?.id === deletingTarget.id) {
        setSelectedStudent(null);
        if (currentTab === 'student-detail') {
          setCurrentTab('students');
        }
      }
    } else if (deletingTarget.type === 'teacher') {
      await deleteTeacherFromFirestore(deletingTarget.id, schoolProfile.id);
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
          await updateStudentTransactionsInFirestore(targetStud.id, nextTxs, schoolProfile.id);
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
            await updateStudentTransactionsInFirestore(stud.id, nextTxs, schoolProfile.id);
          }
        }
      }

      if (receipts.some((r) => r.id === deletingTarget.id)) {
        await deleteReceiptFromFirestore(deletingTarget.id, schoolProfile.id);
        setReceipts((prev) => prev.filter((r) => r.id !== deletingTarget.id));
      }
    } else if (deletingTarget.type === 'expense') {
      await deleteExpenseFromFirestore(deletingTarget.id, schoolProfile.id);
      setExpenses((prev) => prev.filter((e) => e.id !== deletingTarget.id));
    } else if (deletingTarget.type === 'exam') {
      await deleteExamFromFirestore(deletingTarget.id, schoolProfile.id);
      const orphanGrades = grades.filter((g) => g.examId === deletingTarget.id && g.id);
      for (const og of orphanGrades) {
        if (og.id) {
          await deleteGradeFromFirestore(og.id, schoolProfile.id);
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
        onVerifiedRefresh={() => setVerifyTick((v) => v + 1)}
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
        onLogout={handleLogout}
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
    </div>
  );
}
