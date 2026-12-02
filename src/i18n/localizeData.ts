import { Language } from './translations';
import { NotificationItem } from '../types';

const SUBJECT_MAP: Record<string, Record<Language, string>> = {
  'coran & tajwid': {
    it: 'Corano & Tajwid',
    ar: 'القرآن والتجويد',
    fr: 'Coran & Tajwid',
    en: 'Quran & Tajwid',
  },
  'langue arabe': {
    it: 'Lingua Araba',
    ar: 'اللغة العربية',
    fr: 'Langue Arabe',
    en: 'Arabic Language',
  },
  'éducation islamique': {
    it: 'Educazione Islamica',
    ar: 'التربية الإسلامية',
    fr: 'Éducation Islamique',
    en: 'Islamic Studies',
  },
  'education islamique': {
    it: 'Educazione Islamica',
    ar: 'التربية الإسلامية',
    fr: 'Éducation Islamique',
    en: 'Islamic Studies',
  },
  'français': {
    it: 'Francese',
    ar: 'اللغة الفرنسية',
    fr: 'Français',
    en: 'French',
  },
  'francais': {
    it: 'Francese',
    ar: 'اللغة الفرنسية',
    fr: 'Français',
    en: 'French',
  },
  'mathématiques': {
    it: 'Matematica',
    ar: 'الرياضيات',
    fr: 'Mathématiques',
    en: 'Mathematics',
  },
  'mathematiques': {
    it: 'Matematica',
    ar: 'الرياضيات',
    fr: 'Mathématiques',
    en: 'Mathematics',
  },
  'histoire & géo': {
    it: 'Storia & Geografia',
    ar: 'التاريخ والجغرافيا',
    fr: 'Histoire & Géo',
    en: 'History & Geography',
  },
  'histoire & geo': {
    it: 'Storia & Geografia',
    ar: 'التاريخ والجغرافيا',
    fr: 'Histoire & Géo',
    en: 'History & Geography',
  },
};

export function localizeSubject(subject: string, lang: Language): string {
  const key = (subject || '').trim().toLowerCase();
  return SUBJECT_MAP[key]?.[lang] || subject;
}

const CATEGORY_MAP: Record<string, Record<Language, string>> = {
  salaires: {
    it: 'Salari',
    ar: 'الرواتب',
    fr: 'Salaires',
    en: 'Salaries',
  },
  fournitures: {
    it: 'Forniture',
    ar: 'المستلزمات',
    fr: 'Fournitures',
    en: 'Supplies',
  },
  services: {
    it: 'Servizi',
    ar: 'الخدمات',
    fr: 'Services',
    en: 'Utilities',
  },
  maintenance: {
    it: 'Manutenzione',
    ar: 'الصيانة',
    fr: 'Maintenance',
    en: 'Maintenance',
  },
  scolarité: {
    it: 'Rette scolastiche',
    ar: 'الرسوم الدراسية',
    fr: 'Scolarité',
    en: 'Tuition',
  },
  tuition: {
    it: 'Rette scolastiche',
    ar: 'الرسوم الدراسية',
    fr: 'Scolarité',
    en: 'Tuition',
  },
};

export function localizeCategory(category: string | undefined, lang: Language, fallback: string): string {
  if (!category) return fallback;
  const key = category.trim().toLowerCase();
  return CATEGORY_MAP[key]?.[lang] || category;
}

const METHOD_MAP: Record<string, Record<Language, string>> = {
  espèces: { it: 'Contanti', ar: 'نقداً', fr: 'Espèces', en: 'Cash' },
  especes: { it: 'Contanti', ar: 'نقداً', fr: 'Espèces', en: 'Cash' },
  cash: { it: 'Contanti', ar: 'نقداً', fr: 'Espèces', en: 'Cash' },
  contanti: { it: 'Contanti', ar: 'نقداً', fr: 'Espèces', en: 'Cash' },
  virement: { it: 'Bonifico Bancario', ar: 'تحويل بنكي', fr: 'Virement', en: 'Bank Transfer' },
  'virement bancaire': { it: 'Bonifico Bancario', ar: 'تحويل بنكي', fr: 'Virement bancaire', en: 'Bank Transfer' },
  'bank transfer': { it: 'Bonifico Bancario', ar: 'تحويل بنكي', fr: 'Virement bancaire', en: 'Bank Transfer' },
  'bonifico bancario': { it: 'Bonifico Bancario', ar: 'تحويل بنكي', fr: 'Virement bancaire', en: 'Bank Transfer' },
  check: { it: 'Assegno', ar: 'شيك', fr: 'Chèque', en: 'Check' },
  chèque: { it: 'Assegno', ar: 'شيك', fr: 'Chèque', en: 'Check' },
  cheque: { it: 'Assegno', ar: 'شيك', fr: 'Chèque', en: 'Check' },
  assegno: { it: 'Assegno', ar: 'شيك', fr: 'Chèque', en: 'Check' },
};

export function localizePaymentMethod(method: string, lang: Language): string {
  const key = (method || '').trim().toLowerCase();
  return METHOD_MAP[key]?.[lang] || method;
}

const RELATION_MAP: Record<string, Record<Language, string>> = {
  père: { it: 'Padre', ar: 'الأب', fr: 'Père', en: 'Father' },
  pere: { it: 'Padre', ar: 'الأب', fr: 'Père', en: 'Father' },
  mère: { it: 'Madre', ar: 'الأم', fr: 'Mère', en: 'Mother' },
  mere: { it: 'Madre', ar: 'الأم', fr: 'Mère', en: 'Mother' },
  'tuteur / parent': { it: 'Genitore / Tutore', ar: 'ولي الأمر', fr: 'Tuteur / Parent', en: 'Parent / Guardian' },
  'parent / tutor': { it: 'Genitore / Tutore', ar: 'ولي الأمر', fr: 'Tuteur / Parent', en: 'Parent / Guardian' },
  'parent / guardian': { it: 'Genitore / Tutore', ar: 'ولي الأمر', fr: 'Tuteur / Parent', en: 'Parent / Guardian' },
};

export function localizeRelation(relation: string, lang: Language): string {
  const key = (relation || '').trim().toLowerCase();
  return RELATION_MAP[key]?.[lang] || relation;
}

const DATE_LABEL_MAP: Record<string, Record<Language, string>> = {
  "aujourd'hui": { it: 'Oggi', ar: 'اليوم', fr: "Aujourd'hui", en: 'Today' },
  hier: { it: 'Ieri', ar: 'أمس', fr: 'Hier', en: 'Yesterday' },
  'ce matin': { it: 'Stamattina', ar: 'هذا الصباح', fr: 'Ce matin', en: 'This morning' },
  'il y a 5 min': { it: '5 min fa', ar: 'منذ 5 دقائق', fr: 'Il y a 5 min', en: '5 min ago' },
  'il y a 2h': { it: '2 ore fa', ar: 'منذ ساعتين', fr: 'Il y a 2h', en: '2h ago' },
  "à l'instant": { it: 'Adesso', ar: 'الآن', fr: "À l'instant", en: 'Just now' },
};

export function localizeDateLabel(label: string, lang: Language): string {
  const key = (label || '').trim().toLowerCase();
  return DATE_LABEL_MAP[key]?.[lang] || label;
}

const SEEDED_NOTIFS: Record<string, Record<Language, { title: string; message: string; timeAgo: string }>> = {
  'notif-1': {
    it: {
      title: 'Pagamento in ritardo',
      message: "Il genitore dello studente Omar Sy non ha ancora saldato la retta di aprile.",
      timeAgo: '5 min fa',
    },
    ar: {
      title: 'دفعة متأخرة',
      message: 'لم يقم ولي أمر الطالب عمر سي بسداد رسوم شهر أبريل بعد.',
      timeAgo: 'منذ 5 دقائق',
    },
    fr: {
      title: 'Paiement en retard',
      message: "Le parent de l'élève Omar Sy n'a pas encore réglé les frais du mois d'Avril.",
      timeAgo: 'Il y a 5 min',
    },
    en: {
      title: 'Overdue Payment',
      message: "Omar Sy's parent has not yet settled April's tuition fees.",
      timeAgo: '5 min ago',
    },
  },
  'notif-2': {
    it: {
      title: 'Nuova Iscrizione',
      message: 'Fatima Zahra è stata aggiunta alla classe CM1-B.',
      timeAgo: '2 ore fa',
    },
    ar: {
      title: 'تسجيل جديد',
      message: 'تمت إضافة فاطمة الزهراء إلى فصل CM1-B.',
      timeAgo: 'منذ ساعتين',
    },
    fr: {
      title: 'Nouvelle Inscription',
      message: 'Fatima Zahra a été ajoutée à la classe de CM1-B.',
      timeAgo: 'Il y a 2h',
    },
    en: {
      title: 'New Enrollment',
      message: 'Fatima Zahra has been added to class CM1-B.',
      timeAgo: '2h ago',
    },
  },
  'notif-3': {
    it: {
      title: 'Appello completato',
      message: 'Il registro delle presenze per tutte le classi è stato convalidato con successo.',
      timeAgo: 'Stamattina',
    },
    ar: {
      title: 'اكتمل تسجيل الحضور',
      message: 'تم اعتماد قائمة الحضور لجميع الفصول بنجاح.',
      timeAgo: 'هذا الصباح',
    },
    fr: {
      title: 'Pointage terminé',
      message: 'La liste de présence pour toutes les classes a été validée avec succès.',
      timeAgo: 'Ce matin',
    },
    en: {
      title: 'Attendance Completed',
      message: 'The attendance register for all classes has been validated.',
      timeAgo: 'This morning',
    },
  },
  'notif-4': {
    it: {
      title: 'Ricevuta generata',
      message: 'Ricevuta PDF #REC-2024-889 generata per Mamadou Konaté (150 €).',
      timeAgo: 'Ieri',
    },
    ar: {
      title: 'تم إصدار الإيصال',
      message: 'تم إصدار إيصال PDF رقم #REC-2024-889 للطالب مامادو كوناتي (150 €).',
      timeAgo: 'أمس',
    },
    fr: {
      title: 'Reçu généré',
      message: 'Reçu PDF #REC-2024-889 généré pour Mamadou Konaté (150 €).',
      timeAgo: 'Hier',
    },
    en: {
      title: 'Receipt Generated',
      message: 'PDF receipt #REC-2024-889 generated for Mamadou Konaté (150 €).',
      timeAgo: 'Yesterday',
    },
  },
};

export function localizeNotification(notif: NotificationItem, lang: Language): NotificationItem {
  const mapped = SEEDED_NOTIFS[notif.id]?.[lang];
  if (mapped) {
    return { ...notif, title: mapped.title, message: mapped.message, timeAgo: mapped.timeAgo };
  }
  return {
    ...notif,
    timeAgo: localizeDateLabel(notif.timeAgo, lang),
  };
}

const EXPENSE_DESC_MAP: Record<string, Record<Language, string>> = {
  'achat de manuels de tajwid': {
    it: 'Acquisto manuali di Tajwid',
    ar: 'شراء كتب ومناهج التجويد',
    fr: 'Achat de manuels de Tajwid',
    en: 'Purchase of Tajwid textbooks',
  },
  'salaire enseignants vacataires': {
    it: 'Stipendi docenti a contratto',
    ar: 'رواتب المدرسين المتعاقدين',
    fr: 'Salaire Enseignants vacataires',
    en: 'Part-time faculty salaries',
  },
  "paiement facture d'électricité & eau": {
    it: 'Pagamento bolletta luce e acqua',
    ar: 'سداد فاتورة الكهرباء والماء',
    fr: "Paiement facture d'électricité & Eau",
    en: 'Electricity & water utility bill',
  },
};

export function localizeExpenseDescription(desc: string, lang: Language): string {
  const key = (desc || '').trim().toLowerCase();
  return EXPENSE_DESC_MAP[key]?.[lang] || desc;
}

const EXAM_TITLE_MAP: Record<string, Record<Language, string>> = {
  'évaluation de récitation du coran (trimestre 1)': {
    it: 'Valutazione di Recitazione del Corano (Trimestre 1)',
    ar: 'تقييم تلاوة القرآن الكريم (الفصل الدراسي 1)',
    fr: 'Évaluation de Récitation du Coran (Trimestre 1)',
    en: 'Quran Recitation Assessment (Term 1)',
  },
  "examen écrit d'arabe - grammaire & dictée": {
    it: 'Esame Scritto di Arabo - Grammatica & Dettato',
    ar: 'امتحان اللغة العربية الكتابي - النحو والإملاء',
    fr: "Examen Écrit d'Arabe - Grammaire & Dictée",
    en: 'Written Arabic Exam - Grammar & Dictation',
  },
  "test mensuel d'éducation islamique": {
    it: 'Test Mensile di Educazione Islamica',
    ar: 'الاختبار الشهري للتربية الإسلامية',
    fr: "Test Mensuel d'Éducation Islamique",
    en: 'Monthly Islamic Studies Quiz',
  },
  'devoir de mathématiques - fractions & géométrie': {
    it: 'Compito di Matematica - Frazioni & Geometria',
    ar: 'فرض الرياضيات - الكسور والهندسة',
    fr: 'Devoir de Mathématiques - Fractions & Géométrie',
    en: 'Mathematics Test - Fractions & Geometry',
  },
};

export function localizeExamTitle(title: string, lang: Language): string {
  const key = (title || '').trim().toLowerCase();
  return EXAM_TITLE_MAP[key]?.[lang] || title;
}

const TX_DESC_MAP: Record<string, Record<Language, string>> = {
  'frais de scolarité - mensuel': {
    it: 'Retta scolastica - Mensile',
    ar: 'الرسوم الدراسية - الشهرية',
    fr: 'Frais de scolarité - Mensuel',
    en: 'Tuition Fees - Monthly',
  },
  'frais de scolarité': {
    it: 'Retta scolastica',
    ar: 'الرسوم الدراسية',
    fr: 'Frais de scolarité',
    en: 'Tuition Fees',
  },
};

export function localizeTxDescription(desc: string, lang: Language): string {
  const key = (desc || '').trim().toLowerCase();
  return TX_DESC_MAP[key]?.[lang] || desc;
}
