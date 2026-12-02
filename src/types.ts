export type NavigationTab = 'dashboard' | 'students' | 'student-detail' | 'teachers' | 'exams' | 'finance' | 'reports' | 'more';

export const OFFICIAL_SUBJECTS = [
  'Coran et Tajwid',
  'Langue arabe',
  'Éducation islamique',
] as const;

export type StudentStatus = 'ACTIVE' | 'INACTIVE';

export interface SchoolProfile {
  id: string;
  ownerId: string;
  schoolName: string;
  schoolSubtitle: string;
  schoolLogoUrl: string;
  schoolAddress: string;
  schoolPhone: string;
  schoolEmail: string;
  principalName: string;
  academicYear: string;
  preferredLang: 'it' | 'ar' | 'fr' | 'en';
}

export interface ParentInfo {
  relation: string;
  fullName: string;
  phone: string;
  email: string;
  isPrimary: boolean;
}

export interface PaymentTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: 'PAID' | 'PARTIAL' | 'UNPAID';
  type: 'REVENUE' | 'EXPENSE';
  category?: string;
}

export interface Student {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  fullName: string;
  classGroup: string;
  status: StudentStatus;
  avatarUrl: string;
  birthDate: string;
  bloodGroup: string;
  nationality: string;
  address: string;
  gradeAverage: number;
  rankInClass: string;
  attendanceRate: number;
  absencesCount: number;
  tardinessCount: number;
  parents: ParentInfo[];
  transactions: PaymentTransaction[];
  subjectGrades?: Record<string, number>; // Dynamic grades per subject out of 20
}

export interface Teacher {
  id: string;
  fullName: string;
  subject: string;
  classGroups: string[];
  email: string;
  phone: string;
  status: 'ACTIVE' | 'INACTIVE';
  avatarUrl: string;
}

export interface Exam {
  id: string;
  title: string;
  subject: string;
  classGroup: string;
  date: string;
  totalPoints: number;
  averageGrade: number;
}

export interface Grade {
  id?: string;
  studentId: string;
  studentName: string;
  examId: string;
  score: number;
  remarks: string;
}

export interface NotificationItem {
  id: string;
  type: 'warning' | 'registration' | 'attendance' | 'finance';
  title: string;
  message: string;
  timeAgo: string;
  read?: boolean;
}

export interface FinancialReceipt {
  id: string;
  studentName: string;
  studentInitials: string;
  matricule: string;
  amount: number;
  currency: string;
  date: string;
  status: 'CONFIRMED' | 'PARTIAL' | 'PENDING';
}
