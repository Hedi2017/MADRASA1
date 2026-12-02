import { Student, NotificationItem, FinancialReceipt, Teacher, Exam, Grade, PaymentTransaction } from '../types';
import { COMPREHENSIVE_STUDENTS } from './studentsData';

export const SCHOOL_LOGO = "https://lh3.googleusercontent.com/aida-public/AB6AXuAt26AJhQtqexRpbyDxT9SHO7J8KoOtFf2OCXCizrJfWGIYLSm4wAZy7IpGgobK3eLkX2iU4LhzSkSkJxqaWhnEMmdaeqqP-Eldrlig7UqJmXCm-zcrRbMwVse7Te2WVz3I2mN854qvvQJI0PDCscCNlf7AqvYV_6QJtrhPiaeCjh1wPP8tg3956jcutfuWfwq39KR4ZzEyb6yyDN4uKTc_OIvMrQy--uKny4whejA-rVFms3JDtyLJgsyCz1aCDNWxJFQDSab5wdA";

export const ADMIN_AVATAR = "https://lh3.googleusercontent.com/aida-public/AB6AXuCswm1Ku2C1ybCvyTL6ayx1PDZ6Yfh73vihK3zIqmyMJmZ9e689X-kKYUpCRFl0jhK19i54GneBb2oW-OmbT5zHEI8gIcQDMwgAus54Ece8lquYYK8lmlP5dG0F71J539TdeIhP-N-lgY3N2u8HRgJsC7hw3IO2Vj5HRVIdPuPFId_W0q8PEcCMYyWGEO1NpAHL15_lakqWWYsxzwoMx-zrQjMm640fO4SpiAEqoAExcbL01SZmj4uyKHhWsKUlX4L7gP8pBxrfC3o";

export const SCHOOL_EMBLEM = "https://lh3.googleusercontent.com/aida-public/AB6AXuCFP-Rt4yoi4j_k-XwGO_-HhK6pFHxVUW0c55QxLEgkL__bfJwspX0QdaM_2QudU3XAxmXFEWvNAlIaffCoDh0AT5USlMTar14_yCpAu31tsyFyOyEeZPeQLV8m77nAIuLT32XxcX_ShPrWFVJYWOWpyyn3rA3IHWXBI0JtsCopo9cjl4wfcmPrkh132PR27Zj4UBLpjDKE8kJM17Loq5O_elODzP57CNA-PefXFdMFBVWa1Kfh3CRH_p2yTfL3fz0WDQi4hkgzMJs";

export const INITIAL_STUDENTS: Student[] = COMPREHENSIVE_STUDENTS;

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    type: 'warning',
    title: 'Paiement en retard',
    message: "Le parent de l'élève Omar Sy n'a pas encore réglé les frais du mois d'Avril.",
    timeAgo: 'Il y a 5 min',
    read: false,
  },
  {
    id: 'notif-2',
    type: 'registration',
    title: 'Nouvelle Inscription',
    message: 'Fatima Zahra a été ajoutée à la classe de CM1-B.',
    timeAgo: 'Il y a 2h',
    read: false,
  },
  {
    id: 'notif-3',
    type: 'attendance',
    title: 'Pointage terminé',
    message: 'La liste de présence pour toutes les classes a été validée avec succès.',
    timeAgo: 'Ce matin',
    read: true,
  },
  {
    id: 'notif-4',
    type: 'finance',
    title: 'Reçu généré',
    message: 'Reçu PDF #REC-2024-889 généré pour Mamadou Konaté (150 €).',
    timeAgo: 'Hier',
    read: true,
  }
];

export const INITIAL_RECEIPTS: FinancialReceipt[] = [
  {
    id: 'rec-1',
    studentName: 'Amadou Diallo',
    studentInitials: 'AD',
    matricule: 'STD-6EMA-001',
    amount: 150,
    currency: '€',
    date: '2024-05-18',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-2',
    studentName: 'Zainab Kone',
    studentInitials: 'ZK',
    matricule: 'STD-6EMA-002',
    amount: 150,
    currency: '€',
    date: '2024-05-18',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-3',
    studentName: 'Rayan Chaoui',
    studentInitials: 'RC',
    matricule: 'STD-6EMA-005',
    amount: 75,
    currency: '€',
    date: '2024-05-17',
    status: 'PARTIAL',
  },
  {
    id: 'rec-4',
    studentName: 'Fatoumata Sidibé',
    studentInitials: 'FS',
    matricule: 'STD-6EMB-023',
    amount: 150,
    currency: '€',
    date: '2024-05-16',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-5',
    studentName: 'Karim Benjelloun',
    studentInitials: 'KB',
    matricule: 'STD-6EMB-028',
    amount: 75,
    currency: '€',
    date: '2024-05-15',
    status: 'PARTIAL',
  },
  {
    id: 'rec-6',
    studentName: 'Oumar Traoré',
    studentInitials: 'OT',
    matricule: 'STD-CM2-045',
    amount: 150,
    currency: '€',
    date: '2024-05-15',
    status: 'PENDING',
  },
  {
    id: 'rec-7',
    studentName: 'Yasmina Benchekroun',
    studentInitials: 'YB',
    matricule: 'STD-CM2-047',
    amount: 150,
    currency: '€',
    date: '2024-05-14',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-8',
    studentName: 'Ahmed Al-Farsi',
    studentInitials: 'AA',
    matricule: 'STD-4EMEANNEE-067',
    amount: 150,
    currency: '€',
    date: '2024-05-12',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-9',
    studentName: 'Yasmine Choukri',
    studentInitials: 'YC',
    matricule: 'STD-4EMEANNEE-068',
    amount: 150,
    currency: '€',
    date: '2024-05-11',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-10',
    studentName: 'Reda Lemseffer',
    studentInitials: 'RL',
    matricule: 'STD-4EMEANNEE-071',
    amount: 75,
    currency: '€',
    date: '2024-05-10',
    status: 'PARTIAL',
  },
  {
    id: 'rec-11',
    studentName: 'Sofia Belkacem',
    studentInitials: 'SB',
    matricule: 'STD-6EMA-004',
    amount: 150,
    currency: '€',
    date: '2024-05-09',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-12',
    studentName: 'Hiba Zniber',
    studentInitials: 'HZ',
    matricule: 'STD-6EMB-027',
    amount: 150,
    currency: '€',
    date: '2024-05-08',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-13',
    studentName: 'Ibrahima Sarr',
    studentInitials: 'IS',
    matricule: 'STD-CM2-046',
    amount: 150,
    currency: '€',
    date: '2024-05-07',
    status: 'CONFIRMED',
  },
  {
    id: 'rec-14',
    studentName: 'Taha El Mokri',
    studentInitials: 'TE',
    matricule: 'STD-4EMEANNEE-069',
    amount: 150,
    currency: '€',
    date: '2024-05-06',
    status: 'CONFIRMED',
  },
];

export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: 'prof-1',
    fullName: 'Prof. Yassine Mansouri',
    subject: 'Coran et Tajwid',
    classGroups: ['4ème Année - Groupe B', '6ème A', '6ème B'],
    email: 'yassine.mansouri@madrasa.com',
    phone: '+212 661 99 88 77',
    status: 'ACTIVE',
    avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCswm1Ku2C1ybCvyTL6ayx1PDZ6Yfh73vihK3zIqmyMJmZ9e689X-kKYUpCRFl0jhK19i54GneBb2oW-OmbT5zHEI8gIcQDMwgAus54Ece8lquYYK8lmlP5dG0F71J539TdeIhP-N-lgY3N2u8HRgJsC7hw3IO2Vj5HRVIdPuPFId_W0q8PEcCMYyWGEO1NpAHL15_lakqWWYsxzwoMx-zrQjMm640fO4SpiAEqoAExcbL01SZmj4uyKHhWsKUlX4L7gP8pBxrfC3o'
  },
  {
    id: 'prof-2',
    fullName: 'Prof. Amina El Amrani',
    subject: 'Langue arabe',
    classGroups: ['6ème A', '6ème B', 'CM2'],
    email: 'amina.elamrani@madrasa.com',
    phone: '+212 663 55 44 33',
    status: 'ACTIVE',
    avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAtW1mUvTAhnBxpYFhPajmjYwtyXlECQfQYrMVjFjkZh_uidfAkSpz4ygztYbR3YNFaj4s0gKy-QVpFE-r9GDy4KvhEi9K4HnFMMjfg9KiCkaQ2PtOuak4u_AYp6Ce7--6a1sRRR1E8QtJAlRVmpFYlfuj_x1fjQ76uBjYXl9MzBFW3PEqaMD3yK5gB1z6Hq-JCU3X4MTURk-OxAIgThmQjUdAaJdwXNXGpWEOjVhVW6Pj3B4K_hTo0_TEn4UNtAnKflQ7RHCbYKbw'
  },
  {
    id: 'prof-3',
    fullName: 'Prof. Rachid Bennani',
    subject: 'Éducation islamique',
    classGroups: ['4ème Année - Groupe B', 'CM2'],
    email: 'rachid.bennani@madrasa.com',
    phone: '+212 664 11 22 33',
    status: 'ACTIVE',
    avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB0kzmMKjFclYLzsEKEXZK7LaTmRLGCpTd_xaNEosCFQ9rI2XoBPzYcKXlLVt8Kb8Bx0I4UW6U_VPdXmUydIi7ES2Ye4Sv4VitHn9VB9EtI1XByFFH71wL3egvW1P5JUSyZ09QcPLWG528xTkHio8NNBQ6qZjmAdbG1VMTdY391rg2nZpExjbAT-puCIYYXTAeLvq_5Pxx2MkKzY2KHt99VWWLHnC0KSDEeP8-GqibWokU79gJT7EhkbtjMzxEgLm5maejcyTJm7g4'
  },
  {
    id: 'prof-4',
    fullName: 'Prof. Khadija Al-Hassani',
    subject: 'Coran et Tajwid',
    classGroups: ['6ème A', '6ème B'],
    email: 'khadija.alhassani@madrasa.com',
    phone: '+212 665 77 88 99',
    status: 'ACTIVE',
    avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCgw6ZYlJkZyOcuHLYp_zZWdkk5ytjXny9jpy1H6thk1T6nSTgg2sOGdi5iwjtLVo9XyW03OvouOk7LtXWi08VHUqMc_GXHm4hxTfoQmy-xLo3ltnATfMK9XWHKYHX2URwq-iRnMxsmcfH3aGNghkpl4Sqs5kpMh7mu-3hU_x0x6hydXQGOPWOTIoMrZS54U2GIu0OiGAzhntFaJh450gUgX8EH6MT8mYyzgMlUzvEfRoL5pxMx0O3wf98iqnl_U0O-wCmcnojhZ2Q'
  }
];

export const INITIAL_EXAMS: Exam[] = [
  {
    id: 'exam-1',
    title: 'Évaluation de Récitation du Coran (Trimestre 1)',
    subject: 'Coran et Tajwid',
    classGroup: '6ème A',
    date: '12 Mai 2024',
    totalPoints: 20,
    averageGrade: 15.5
  },
  {
    id: 'exam-2',
    title: 'Examen Écrit d\'Arabe - Grammaire & Dictée',
    subject: 'Langue arabe',
    classGroup: '6ème A',
    date: '15 Mai 2024',
    totalPoints: 20,
    averageGrade: 16.0
  },
  {
    id: 'exam-3',
    title: 'Test Mensuel d\'Éducation Islamique',
    subject: 'Éducation islamique',
    classGroup: '4ème Année - Groupe B',
    date: '08 Mai 2024',
    totalPoints: 20,
    averageGrade: 17.5
  },
  {
    id: 'exam-4',
    title: 'Évaluation de Récitation du Coran (Trimestre 1)',
    subject: 'Coran et Tajwid',
    classGroup: '6ème B',
    date: '10 Mai 2024',
    totalPoints: 20,
    averageGrade: 16.2
  }
];

export const INITIAL_GRADES: Grade[] = [
  // Exam 1 grades (6ème A - Ahmed/Amadou/Zainab)
  {
    studentId: 'std-1',
    studentName: 'Amadou Diallo',
    examId: 'exam-1',
    score: 15.0,
    remarks: 'Très bonne récitation, des efforts constants en Tajwid.'
  },
  {
    studentId: 'std-4',
    studentName: 'Zainab Kone',
    examId: 'exam-1',
    score: 16.0,
    remarks: 'Bonne prononciation et respect du rythme.'
  },
  // Exam 2 grades
  {
    studentId: 'std-1',
    studentName: 'Amadou Diallo',
    examId: 'exam-2',
    score: 16.5,
    remarks: 'Excellente grammaire.'
  },
  {
    studentId: 'std-4',
    studentName: 'Zainab Kone',
    examId: 'exam-2',
    score: 15.0,
    remarks: 'Très bien, continuez ainsi.'
  }
];

export const INITIAL_LEDGER: PaymentTransaction[] = [
  {
    id: 'led-1',
    date: '10 Mai 2024',
    description: 'Achat de manuels de Tajwid',
    amount: 140,
    currency: '€',
    paymentMethod: 'Espèces',
    status: 'PAID',
    type: 'EXPENSE',
    category: 'Fournitures'
  },
  {
    id: 'led-2',
    date: '05 Mai 2024',
    description: 'Salaire Enseignants vacataires',
    amount: 1200,
    currency: '€',
    paymentMethod: 'Virement',
    status: 'PAID',
    type: 'EXPENSE',
    category: 'Salaires'
  },
  {
    id: 'led-3',
    date: '02 Mai 2024',
    description: 'Paiement facture d\'électricité & Eau',
    amount: 85,
    currency: '€',
    paymentMethod: 'Virement',
    status: 'PAID',
    type: 'EXPENSE',
    category: 'Services'
  }
];
