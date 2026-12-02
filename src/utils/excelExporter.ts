import * as XLSX from 'xlsx';
import { Student, Teacher, FinancialReceipt } from '../types';
import { Language } from '../i18n/translations';
import { localizeSubject } from '../i18n/localizeData';
import { triggerBlobDownload } from './pdfExporter';

function downloadWorkbook(workbook: XLSX.WorkBook, filename: string): void {
  const wbArray = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbArray], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, filename);
}

/**
 * Utility functions for exporting data to professional Excel (.xlsx) workbooks
 */

const EXCEL_LABELS: Record<
  Language,
  {
    studentsSheet: string;
    studentsFilePrefix: string;
    teachersSheet: string;
    teachersFilePrefix: string;
    financeSheet: string;
    financeFilePrefix: string;
    active: string;
    inactive: string;
    none: string;
    confirmed: string;
    partial: string;
    pending: string;
    matricule: string;
    fullName: string;
    firstName: string;
    lastName: string;
    classGroup: string;
    status: string;
    gradeAvg: string;
    attendanceRate: string;
    absences: string;
    tardiness: string;
    birthDate: string;
    bloodGroup: string;
    nationality: string;
    address: string;
    guardianName: string;
    guardianPhone: string;
    guardianEmail: string;
    totalPaid: string;
    lastPayment: string;
    teacherId: string;
    subject: string;
    assignedClasses: string;
    email: string;
    phone: string;
    receiptNo: string;
    paymentDate: string;
    studentMatricule: string;
    studentName: string;
    amount: string;
    currency: string;
  }
> = {
  fr: {
    studentsSheet: 'Élèves',
    studentsFilePrefix: 'Registre_Eleves',
    teachersSheet: 'Enseignants',
    teachersFilePrefix: 'Liste_Enseignants',
    financeSheet: 'Registre_Financier',
    financeFilePrefix: 'Registre_Financier',
    active: 'Actif',
    inactive: 'Inactif',
    none: 'Aucun',
    confirmed: 'Confirmé',
    partial: 'Partiel',
    pending: 'En attente',
    matricule: 'Matricule',
    fullName: 'Nom Complet',
    firstName: 'Prénom',
    lastName: 'Nom',
    classGroup: 'Classe',
    status: 'Statut',
    gradeAvg: 'Moyenne Générale (/20)',
    attendanceRate: 'Taux Présence (%)',
    absences: 'Absences',
    tardiness: 'Retards',
    birthDate: 'Date de Naissance',
    bloodGroup: 'Groupe Sanguin',
    nationality: 'Nationalité',
    address: 'Adresse',
    guardianName: 'Nom Tuteur',
    guardianPhone: 'Téléphone Tuteur',
    guardianEmail: 'Email Tuteur',
    totalPaid: 'Total Payé (€)',
    lastPayment: 'Dernier Paiement',
    teacherId: 'Identifiant',
    subject: 'Matière Enseignée',
    assignedClasses: 'Classes Assignées',
    email: 'Email',
    phone: 'Téléphone',
    receiptNo: 'N° Reçu',
    paymentDate: 'Date de Règlement',
    studentMatricule: 'Matricule Élève',
    studentName: 'Nom Élève',
    amount: 'Montant',
    currency: 'Devise',
  },
  it: {
    studentsSheet: 'Studenti',
    studentsFilePrefix: 'Registro_Studenti',
    teachersSheet: 'Insegnanti',
    teachersFilePrefix: 'Elenco_Insegnanti',
    financeSheet: 'Registro_Finanziario',
    financeFilePrefix: 'Registro_Finanziario',
    active: 'Attivo',
    inactive: 'Inattivo',
    none: 'Nessuno',
    confirmed: 'Confermato',
    partial: 'Parziale',
    pending: 'In attesa',
    matricule: 'Matricola',
    fullName: 'Nome Completo',
    firstName: 'Nome',
    lastName: 'Cognome',
    classGroup: 'Classe',
    status: 'Stato',
    gradeAvg: 'Media Generale (/20)',
    attendanceRate: 'Tasso Presenza (%)',
    absences: 'Assenze',
    tardiness: 'Ritardi',
    birthDate: 'Data di Nascita',
    bloodGroup: 'Gruppo Sanguigno',
    nationality: 'Nazionalità',
    address: 'Indirizzo',
    guardianName: 'Nome Tutore',
    guardianPhone: 'Telefono Tutore',
    guardianEmail: 'Email Tutore',
    totalPaid: 'Totale Pagato (€)',
    lastPayment: 'Ultimo Pagamento',
    teacherId: 'ID',
    subject: 'Materia Insegnata',
    assignedClasses: 'Classi Assegnate',
    email: 'Email',
    phone: 'Telefono',
    receiptNo: 'N° Ricevuta',
    paymentDate: 'Data Pagamento',
    studentMatricule: 'Matricola Studente',
    studentName: 'Nome Studente',
    amount: 'Importo',
    currency: 'Valuta',
  },
  ar: {
    studentsSheet: 'الطلاب',
    studentsFilePrefix: 'سجل_الطلاب',
    teachersSheet: 'المدرسون',
    teachersFilePrefix: 'قائمة_المدرسين',
    financeSheet: 'السجل_المالي',
    financeFilePrefix: 'السجل_المالي',
    active: 'نشط',
    inactive: 'غير نشط',
    none: 'لا يوجد',
    confirmed: 'مؤكد',
    partial: 'جزئي',
    pending: 'قيد الانتظار',
    matricule: 'رقم القيد',
    fullName: 'الاسم الكامل',
    firstName: 'الاسم الأول',
    lastName: 'اسم العائلة',
    classGroup: 'الصف',
    status: 'الحالة',
    gradeAvg: 'المعدل العام (/20)',
    attendanceRate: 'نسبة الحضور (%)',
    absences: 'الغياب',
    tardiness: 'التأخير',
    birthDate: 'تاريخ الميلاد',
    bloodGroup: 'فصيلة الدم',
    nationality: 'الجنسية',
    address: 'العنوان',
    guardianName: 'اسم ولي الأمر',
    guardianPhone: 'هاتف ولي الأمر',
    guardianEmail: 'بريد ولي الأمر',
    totalPaid: 'إجمالي المدفوع (€)',
    lastPayment: 'آخر دفعة',
    teacherId: 'المعرف',
    subject: 'المادة الدراسية',
    assignedClasses: 'الفصول المسندة',
    email: 'البريد الإلكتروني',
    phone: 'الهاتف',
    receiptNo: 'رقم الإيصال',
    paymentDate: 'تاريخ الدفع',
    studentMatricule: 'رقم قيد الطالب',
    studentName: 'اسم الطالب',
    amount: 'المبلغ',
    currency: 'العملة',
  },
  en: {
    studentsSheet: 'Students',
    studentsFilePrefix: 'Students_Register',
    teachersSheet: 'Teachers',
    teachersFilePrefix: 'Teachers_List',
    financeSheet: 'Financial_Register',
    financeFilePrefix: 'Financial_Register',
    active: 'Active',
    inactive: 'Inactive',
    none: 'None',
    confirmed: 'Confirmed',
    partial: 'Partial',
    pending: 'Pending',
    matricule: 'Student ID',
    fullName: 'Full Name',
    firstName: 'First Name',
    lastName: 'Last Name',
    classGroup: 'Class',
    status: 'Status',
    gradeAvg: 'General Average (/20)',
    attendanceRate: 'Attendance Rate (%)',
    absences: 'Absences',
    tardiness: 'Tardiness',
    birthDate: 'Date of Birth',
    bloodGroup: 'Blood Group',
    nationality: 'Nationality',
    address: 'Address',
    guardianName: 'Guardian Name',
    guardianPhone: 'Guardian Phone',
    guardianEmail: 'Guardian Email',
    totalPaid: 'Total Paid (€)',
    lastPayment: 'Last Payment',
    teacherId: 'ID',
    subject: 'Subject Taught',
    assignedClasses: 'Assigned Classes',
    email: 'Email',
    phone: 'Phone',
    receiptNo: 'Receipt No.',
    paymentDate: 'Payment Date',
    studentMatricule: 'Student ID',
    studentName: 'Student Name',
    amount: 'Amount',
    currency: 'Currency',
  },
};

export function exportStudentsToExcel(
  students: Student[],
  filename?: string,
  lang: Language = 'fr'
): void {
  const L = EXCEL_LABELS[lang] || EXCEL_LABELS.fr;

  const rows = students.map((s) => {
    const primaryParent = s.parents?.find((p) => p.isPrimary) || s.parents?.[0];
    const totalPaid = s.transactions
      ? s.transactions
          .filter((t) => t.type === 'REVENUE' && t.status === 'PAID')
          .reduce((sum, t) => sum + t.amount, 0)
      : 0;
    const lastPayment = s.transactions?.[0]?.date || L.none;

    return {
      [L.matricule]: s.matricule || s.id,
      [L.fullName]: s.fullName,
      [L.firstName]: s.firstName,
      [L.lastName]: s.lastName,
      [L.classGroup]: s.classGroup,
      [L.status]: s.status === 'ACTIVE' ? L.active : L.inactive,
      [L.gradeAvg]: s.gradeAverage ?? 15,
      [L.attendanceRate]: s.attendanceRate ? `${s.attendanceRate}%` : '95%',
      [L.absences]: s.absencesCount ?? 0,
      [L.tardiness]: s.tardinessCount ?? 0,
      [L.birthDate]: s.birthDate || '',
      [L.bloodGroup]: s.bloodGroup || '',
      [L.nationality]: s.nationality || '',
      [L.address]: s.address || '',
      [L.guardianName]: primaryParent?.fullName || '',
      [L.guardianPhone]: primaryParent?.phone || '',
      [L.guardianEmail]: primaryParent?.email || '',
      [L.totalPaid]: totalPaid,
      [L.lastPayment]: lastPayment,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  const colWidths = [
    { wch: 14 },
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 12 },
    { wch: 10 },
    { wch: 22 },
    { wch: 18 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 24 },
    { wch: 22 },
    { wch: 18 },
    { wch: 24 },
    { wch: 14 },
    { wch: 16 },
  ];
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, L.studentsSheet);

  const finalName = filename || `${L.studentsFilePrefix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  downloadWorkbook(workbook, finalName);
}

export function exportTeachersToExcel(
  teachers: Teacher[],
  filename?: string,
  lang: Language = 'fr'
): void {
  const L = EXCEL_LABELS[lang] || EXCEL_LABELS.fr;

  const rows = teachers.map((t) => ({
    [L.teacherId]: t.id,
    [L.fullName]: t.fullName,
    [L.subject]: localizeSubject(t.subject, lang),
    [L.assignedClasses]: Array.isArray(t.classGroups) ? t.classGroups.join(', ') : t.classGroups,
    [L.email]: t.email || '',
    [L.phone]: t.phone || '',
    [L.status]: t.status === 'ACTIVE' ? L.active : L.inactive,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 14 },
    { wch: 26 },
    { wch: 22 },
    { wch: 24 },
    { wch: 28 },
    { wch: 18 },
    { wch: 12 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, L.teachersSheet);

  const finalName = filename || `${L.teachersFilePrefix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  downloadWorkbook(workbook, finalName);
}

export function exportFinanceToExcel(
  receipts: FinancialReceipt[],
  filename?: string,
  lang: Language = 'fr'
): void {
  const L = EXCEL_LABELS[lang] || EXCEL_LABELS.fr;

  const rows = receipts.map((r) => ({
    [L.receiptNo]: r.id,
    [L.paymentDate]: r.date,
    [L.studentMatricule]: r.matricule,
    [L.studentName]: r.studentName,
    [L.amount]: r.amount,
    [L.currency]: r.currency || 'EUR',
    [L.status]:
      r.status === 'CONFIRMED'
        ? L.confirmed
        : r.status === 'PARTIAL'
        ? L.partial
        : L.pending,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 26 },
    { wch: 14 },
    { wch: 10 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, L.financeSheet);

  const finalName = filename || `${L.financeFilePrefix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  downloadWorkbook(workbook, finalName);
}

