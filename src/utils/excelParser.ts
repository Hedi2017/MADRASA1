import * as XLSX from 'xlsx';
import { triggerBlobDownload } from './pdfExporter';

function downloadSampleWorkbook(wb: XLSX.WorkBook, filename: string): void {
  const wbArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbArray], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, filename);
}

export type RubricCategory = 'students' | 'teachers' | 'finance' | 'exams';

export interface ParsedPaymentDetails {
  hasPayment: boolean;
  amount: number;
  currency: string;
  paymentStatus: 'PAID' | 'PARTIAL' | 'UNPAID';
  paymentMethod: string;
  paymentDate: string;
  category: string;
  description: string;
}

export interface ParsedStudentRow {
  firstName: string;
  lastName: string;
  fullName: string;
  classGroup: string;
  matricule?: string;
  birthDate?: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  gradeAverage?: number;
  paymentDetails?: ParsedPaymentDetails;
  raw: Record<string, any>;
}

export interface ParsedTeacherRow {
  fullName: string;
  subject: string;
  classGroups: string[];
  email?: string;
  phone?: string;
  raw: Record<string, any>;
}

export interface ParsedFinanceRow {
  studentName: string;
  matricule: string;
  amount: number;
  currency: string;
  date: string;
  status: 'CONFIRMED' | 'PARTIAL' | 'PENDING';
  paymentMethod: string;
  category: string;
  description: string;
  raw: Record<string, any>;
}

export interface ParsedExamRow {
  studentName: string;
  matricule?: string;
  classGroup: string;
  subject: string;
  score: number;
  totalPoints: number;
  date: string;
  remarks?: string;
  raw: Record<string, any>;
}

export interface ExcelParseResult {
  sheetNames: string[];
  activeSheet: string;
  detectedType: RubricCategory;
  students: ParsedStudentRow[];
  teachers: ParsedTeacherRow[];
  finance: ParsedFinanceRow[];
  exams: ParsedExamRow[];
  headers: string[];
  rawRows: Record<string, any>[];
  totalRows: number;
  isAiEnhanced?: boolean;
  aiSummary?: string;
  confidenceScore?: number;
  detectedFields?: string[];
}

// Clean and normalize column names: "Prénom / First Name" -> "prenom"
export function normalizeKey(key: string): string {
  return String(key || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

export function detectRowType(headers: string[]): RubricCategory {
  const normalized = headers.map(normalizeKey);
  const teacherKeywords = ['matiere', 'subject', 'disciplina', 'enseignant', 'professeur', 'docente', 'teacher'];
  const financeKeywords = ['paiement', 'payment', 'montant', 'amount', 'recu', 'receipt', 'versement', 'reglement', 'tarif', 'frais', 'solde'];
  const examKeywords = ['note', 'score', 'examen', 'bulletin', 'coefficient', 'appreciation', 'moyenne_examen'];
  const studentKeywords = ['eleve', 'student', 'studente', 'matricule', 'matricola', 'parent', 'tuteur', 'naissance', 'classe'];

  let teacherScore = 0;
  let financeScore = 0;
  let examScore = 0;
  let studentScore = 0;

  normalized.forEach((h) => {
    if (teacherKeywords.some((k) => h.includes(k))) teacherScore += 2;
    if (financeKeywords.some((k) => h.includes(k))) financeScore += 2;
    if (examKeywords.some((k) => h.includes(k))) examScore += 2;
    if (studentKeywords.some((k) => h.includes(k))) studentScore += 2;
  });

  const scores = [
    { type: 'teachers' as RubricCategory, score: teacherScore },
    { type: 'finance' as RubricCategory, score: financeScore },
    { type: 'exams' as RubricCategory, score: examScore },
    { type: 'students' as RubricCategory, score: studentScore },
  ];

  scores.sort((a, b) => b.score - a.score);
  return scores[0].score > 0 ? scores[0].type : 'students';
}

/**
 * Call Gemini AI Backend to parse and normalize Excel rows with natural language intelligence
 */
export async function parseWithGeminiAi(
  targetRubric: RubricCategory | 'auto',
  headers: string[],
  rows: Record<string, any>[],
  language: string = 'fr'
): Promise<{
  success: boolean;
  data?: {
    detectedRubric: string;
    aiSummary: string;
    confidenceScore: number;
    detectedFields: string[];
    items: any[];
  };
  error?: string;
}> {
  try {
    const res = await fetch('/api/ai/parse-excel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        targetRubric,
        headers,
        rows,
        language,
      }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      return {
        success: false,
        error: errJson.error || `Erreur serveur HTTP ${res.status}`,
      };
    }

    const json = await res.json();
    if (json.success && json.data) {
      return {
        success: true,
        data: json.data,
      };
    }

    return {
      success: false,
      error: json.error || 'Réponse IA vide',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Impossible de contacter le service IA',
    };
  }
}

/**
 * Extract numerical amount from string like "150 €", "1500 MAD", "150.00", "200"
 */
function extractAmount(val: any): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.,]/g, '').replace(',', '.');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Extract currency symbol or code
 */
function extractCurrency(val: any): string {
  if (!val) return '€';
  const str = String(val);
  if (str.includes('MAD') || str.includes('DH')) return 'MAD';
  if (str.includes('DZD')) return 'DZD';
  if (str.includes('TND')) return 'TND';
  if (str.includes('$')) return '$';
  if (str.includes('£')) return '£';
  return '€';
}

/**
 * Enhanced local heuristic parser handling all rubrics and composite student details + payments
 */
export function parseExcelBuffer(
  data: ArrayBuffer,
  chosenSheetName?: string,
  forcedRubric?: RubricCategory
): ExcelParseResult {
  const workbook = XLSX.read(data, { type: 'array' });
  const sheetNames = workbook.SheetNames;

  if (sheetNames.length === 0) {
    throw new Error('Le fichier Excel est vide ou non lisible.');
  }

  const activeSheet =
    chosenSheetName && sheetNames.includes(chosenSheetName)
      ? chosenSheetName
      : sheetNames[0];

  const worksheet = workbook.Sheets[activeSheet];
  const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet, {
    defval: '',
    raw: false,
  });

  if (rawRows.length === 0) {
    return {
      sheetNames,
      activeSheet,
      detectedType: forcedRubric || 'students',
      students: [],
      teachers: [],
      finance: [],
      exams: [],
      headers: [],
      rawRows: [],
      totalRows: 0,
    };
  }

  const headers = Object.keys(rawRows[0]);
  const detectedType = forcedRubric || detectRowType(headers);

  // 1. Map students with all details + payments
  const students: ParsedStudentRow[] = rawRows.map((row, index) => {
    const normMap: Record<string, any> = {};
    Object.entries(row).forEach(([k, v]) => {
      normMap[normalizeKey(k)] = typeof v === 'string' ? v.trim() : v;
    });

    // Extract first and last name
    let firstName =
      normMap['prenom'] ||
      normMap['first_name'] ||
      normMap['firstname'] ||
      normMap['nome'] ||
      normMap['prenom_eleve'] ||
      '';
    let lastName =
      normMap['nom'] ||
      normMap['last_name'] ||
      normMap['lastname'] ||
      normMap['cognome'] ||
      normMap['nom_famille'] ||
      '';
    let fullName =
      normMap['nom_complet'] ||
      normMap['fullname'] ||
      normMap['full_name'] ||
      normMap['nome_completo'] ||
      normMap['eleve'] ||
      normMap['student'] ||
      '';

    if (!fullName && (firstName || lastName)) {
      fullName = `${firstName} ${lastName}`.trim();
    } else if (fullName && (!firstName || !lastName)) {
      const parts = String(fullName).trim().split(/\s+/);
      if (parts.length >= 2) {
        firstName = parts[0];
        lastName = parts.slice(1).join(' ');
      } else {
        firstName = fullName;
        lastName = 'Inscrit';
      }
    }

    if (!fullName) {
      fullName = `Élève ${index + 1}`;
      firstName = 'Élève';
      lastName = `${index + 1}`;
    }

    const classGroup =
      normMap['classe'] ||
      normMap['class'] ||
      normMap['classgroup'] ||
      normMap['groupe'] ||
      normMap['niveau'] ||
      '6ème A';

    const matricule =
      normMap['matricule'] ||
      normMap['matricola'] ||
      normMap['id'] ||
      normMap['code'] ||
      normMap['numero_etudiant'] ||
      `STD-2024-${Math.floor(100 + Math.random() * 900)}`;

    const birthDate =
      normMap['date_naissance'] ||
      normMap['birthdate'] ||
      normMap['date_de_naissance'] ||
      normMap['data_nascita'] ||
      '15 Mars 2012';

    const parentName =
      normMap['parent'] ||
      normMap['tuteur'] ||
      normMap['nom_parent'] ||
      normMap['nom_tuteur'] ||
      normMap['genitore'] ||
      `Parent de ${firstName}`;

    const parentPhone =
      normMap['telephone'] ||
      normMap['phone'] ||
      normMap['tel'] ||
      normMap['tel_parent'] ||
      normMap['tel_tuteur'] ||
      normMap['cellulare'] ||
      '+212 600 00 00 00';

    const parentEmail =
      normMap['email'] ||
      normMap['mail'] ||
      normMap['courriel'] ||
      normMap['email_parent'] ||
      '';

    let gradeAverage = 15;
    const rawGrade =
      normMap['moyenne'] ||
      normMap['note'] ||
      normMap['media'] ||
      normMap['grade'] ||
      normMap['average'];
    if (rawGrade) {
      const parsed = parseFloat(String(rawGrade).replace(',', '.'));
      if (!isNaN(parsed)) gradeAverage = parsed;
    }

    // Payment details in student row
    const rawAmount =
      normMap['montant'] ||
      normMap['montant_paye'] ||
      normMap['paiement'] ||
      normMap['frais'] ||
      normMap['tarif'] ||
      normMap['scolarite'] ||
      normMap['versement'] ||
      normMap['amount'] ||
      normMap['frais_scolarite'];

    let paymentDetails: ParsedPaymentDetails | undefined = undefined;
    if (rawAmount !== undefined && rawAmount !== '') {
      const amountVal = extractAmount(rawAmount);
      const currency = extractCurrency(
        normMap['devise'] || normMap['currency'] || rawAmount
      );
      const rawStatus = String(
        normMap['statut_paiement'] ||
          normMap['statut'] ||
          normMap['status'] ||
          normMap['etat_paiement'] ||
          'PAID'
      ).toUpperCase();

      let paymentStatus: 'PAID' | 'PARTIAL' | 'UNPAID' = 'PAID';
      if (
        rawStatus.includes('PARTIEL') ||
        rawStatus.includes('PARTIAL') ||
        rawStatus.includes('ACOMPTE')
      ) {
        paymentStatus = 'PARTIAL';
      } else if (
        rawStatus.includes('NON') ||
        rawStatus.includes('IMPAYE') ||
        rawStatus.includes('UNPAID') ||
        rawStatus.includes('ATTENTE') ||
        rawStatus.includes('PENDING')
      ) {
        paymentStatus = 'UNPAID';
      }

      const paymentMethod =
        normMap['mode_reglement'] ||
        normMap['mode_paiement'] ||
        normMap['methode'] ||
        normMap['method'] ||
        'Virement';

      const paymentDate =
        normMap['date_paiement'] ||
        normMap['date_reglement'] ||
        normMap['date'] ||
        "Aujourd'hui";

      const category =
        normMap['rubrique_frais'] ||
        normMap['type_frais'] ||
        normMap['categorie'] ||
        'Frais de scolarité';

      const description =
        normMap['description'] ||
        normMap['motif'] ||
        `Scolarité - ${classGroup}`;

      paymentDetails = {
        hasPayment: true,
        amount: amountVal,
        currency,
        paymentStatus,
        paymentMethod,
        paymentDate,
        category,
        description,
      };
    }

    return {
      firstName: String(firstName),
      lastName: String(lastName),
      fullName: String(fullName),
      classGroup: String(classGroup),
      matricule: String(matricule),
      birthDate: String(birthDate),
      parentName: String(parentName),
      parentPhone: String(parentPhone),
      parentEmail: String(parentEmail),
      gradeAverage,
      paymentDetails,
      raw: row,
    };
  });

  // 2. Map teachers
  const teachers: ParsedTeacherRow[] = rawRows.map((row, index) => {
    const normMap: Record<string, any> = {};
    Object.entries(row).forEach(([k, v]) => {
      normMap[normalizeKey(k)] = typeof v === 'string' ? v.trim() : v;
    });

    let fullName =
      normMap['nom_complet'] ||
      normMap['fullname'] ||
      normMap['nom'] ||
      normMap['professeur'] ||
      normMap['enseignant'] ||
      normMap['docente'] ||
      normMap['insegnante'] ||
      normMap['name'] ||
      '';

    if (!fullName) {
      const prenom = normMap['prenom'] || normMap['first_name'] || '';
      const nom = normMap['last_name'] || normMap['cognome'] || '';
      fullName = `${prenom} ${nom}`.trim() || `Professeur ${index + 1}`;
    }

    const subject =
      normMap['matiere'] ||
      normMap['subject'] ||
      normMap['disciplina'] ||
      normMap['cours'] ||
      'Coran et Tajwid';

    const rawClasses =
      normMap['classes'] ||
      normMap['classe'] ||
      normMap['groupes'] ||
      normMap['classi'] ||
      '6ème A, 6ème B';
    const classGroups = String(rawClasses)
      .split(/[,;/]/)
      .map((c) => c.trim())
      .filter(Boolean);

    const email =
      normMap['email'] ||
      normMap['mail'] ||
      normMap['courriel'] ||
      `${String(fullName).toLowerCase().replace(/[^a-z0-9]/g, '.')}@madrasa.com`;
    const phone =
      normMap['telephone'] ||
      normMap['phone'] ||
      normMap['tel'] ||
      normMap['cellulare'] ||
      '+212 600 00 00 00';

    return {
      fullName: String(fullName),
      subject: String(subject),
      classGroups: classGroups.length > 0 ? classGroups : ['6ème A'],
      email: String(email),
      phone: String(phone),
      raw: row,
    };
  });

  // 3. Map finance / payments
  const finance: ParsedFinanceRow[] = rawRows.map((row, index) => {
    const normMap: Record<string, any> = {};
    Object.entries(row).forEach(([k, v]) => {
      normMap[normalizeKey(k)] = typeof v === 'string' ? v.trim() : v;
    });

    const studentName =
      normMap['eleve'] ||
      normMap['nom_eleve'] ||
      normMap['student'] ||
      normMap['nom_complet'] ||
      normMap['beneficiaire'] ||
      normMap['nom'] ||
      `Élève ${index + 1}`;

    const matricule =
      normMap['matricule'] ||
      normMap['id'] ||
      normMap['code'] ||
      `STD-2024-${Math.floor(100 + Math.random() * 900)}`;

    const rawAmount =
      normMap['montant'] ||
      normMap['amount'] ||
      normMap['total'] ||
      normMap['versement'] ||
      normMap['paye'] ||
      150;
    const amount = extractAmount(rawAmount) || 150;
    const currency = extractCurrency(
      normMap['devise'] || normMap['currency'] || rawAmount
    );

    const date =
      normMap['date'] ||
      normMap['date_paiement'] ||
      normMap['data'] ||
      "Aujourd'hui";

    const rawStatus = String(
      normMap['statut'] ||
        normMap['status'] ||
        normMap['etat'] ||
        'CONFIRMED'
    ).toUpperCase();

    let status: 'CONFIRMED' | 'PARTIAL' | 'PENDING' = 'CONFIRMED';
    if (rawStatus.includes('PARTIEL') || rawStatus.includes('PARTIAL')) {
      status = 'PARTIAL';
    } else if (
      rawStatus.includes('ATTENTE') ||
      rawStatus.includes('PENDING') ||
      rawStatus.includes('EN COURS')
    ) {
      status = 'PENDING';
    }

    const paymentMethod =
      normMap['mode'] ||
      normMap['mode_reglement'] ||
      normMap['methode'] ||
      normMap['payment_method'] ||
      'Virement';

    const category =
      normMap['rubrique'] ||
      normMap['categorie'] ||
      normMap['type'] ||
      'Frais de scolarité';

    const description =
      normMap['description'] ||
      normMap['libelle'] ||
      normMap['motif'] ||
      `Règlement ${category}`;

    return {
      studentName: String(studentName),
      matricule: String(matricule),
      amount,
      currency,
      date: String(date),
      status,
      paymentMethod: String(paymentMethod),
      category: String(category),
      description: String(description),
      raw: row,
    };
  });

  // 4. Map exams / notes
  const exams: ParsedExamRow[] = rawRows.map((row, index) => {
    const normMap: Record<string, any> = {};
    Object.entries(row).forEach(([k, v]) => {
      normMap[normalizeKey(k)] = typeof v === 'string' ? v.trim() : v;
    });

    const studentName =
      normMap['eleve'] ||
      normMap['nom_eleve'] ||
      normMap['student'] ||
      normMap['nom_complet'] ||
      normMap['nom'] ||
      `Élève ${index + 1}`;

    const matricule = normMap['matricule'] || normMap['id'] || '';
    const classGroup =
      normMap['classe'] || normMap['class'] || normMap['groupe'] || '6ème A';
    const subject =
      normMap['matiere'] ||
      normMap['subject'] ||
      normMap['disciplina'] ||
      'Coran et Tajwid';

    const rawScore =
      normMap['note'] ||
      normMap['score'] ||
      normMap['points'] ||
      normMap['moyenne'] ||
      16;
    const score = parseFloat(String(rawScore).replace(',', '.')) || 16;

    const totalPoints =
      parseFloat(String(normMap['sur'] || normMap['total'] || 20)) || 20;
    const date = normMap['date'] || '20 Mai 2024';
    const remarks =
      normMap['appreciation'] ||
      normMap['remarque'] ||
      normMap['avis'] ||
      normMap['comment'] ||
      'Très bon travail et assiduité remarquable.';

    return {
      studentName: String(studentName),
      matricule: String(matricule),
      classGroup: String(classGroup),
      subject: String(subject),
      score,
      totalPoints,
      date: String(date),
      remarks: String(remarks),
      raw: row,
    };
  });

  return {
    sheetNames,
    activeSheet,
    detectedType,
    students,
    teachers,
    finance,
    exams,
    headers,
    rawRows,
    totalRows: rawRows.length,
  };
}

/**
 * Helper to generate official pre-formatted Excel template for EACH specific rubric
 */
export function generateSampleExcel(rubric: RubricCategory) {
  const wb = XLSX.utils.book_new();

  if (rubric === 'students') {
    // Model including first name, last name, class, parents, AND payments details!
    const sampleStudents = [
      {
        Nom: 'Benali',
        Prénom: 'Youssef',
        Classe: '6ème A',
        Matricule: 'STD-2024-501',
        Date_Naissance: '12/04/2012',
        Nom_Tuteur: 'Karim Benali',
        Téléphone_Tuteur: '+212 612 34 56 78',
        Email_Tuteur: 'karim.benali@gmail.com',
        Moyenne_Actuelle: 17.5,
        Montant_Paiement: '150 €',
        Statut_Paiement: 'Payé',
        Mode_Règlement: 'Virement',
        Date_Paiement: '01/09/2024',
        Rubrique_Frais: 'Frais de scolarité',
      },
      {
        Nom: 'El Mansouri',
        Prénom: 'Khadija',
        Classe: '6ème B',
        Matricule: 'STD-2024-502',
        Date_Naissance: '25/08/2013',
        Nom_Tuteur: 'Hassan El Mansouri',
        Téléphone_Tuteur: '+212 623 45 67 89',
        Email_Tuteur: 'hassan.mansouri@outlook.com',
        Moyenne_Actuelle: 16.0,
        Montant_Paiement: '150 €',
        Statut_Paiement: 'Payé',
        Mode_Règlement: 'Espèces',
        Date_Paiement: '03/09/2024',
        Rubrique_Frais: 'Frais de scolarité',
      },
      {
        Nom: 'Traoré',
        Prénom: 'Mamadou',
        Classe: 'CM2',
        Matricule: 'STD-2024-503',
        Date_Naissance: '03/11/2014',
        Nom_Tuteur: 'Fatou Traoré',
        Téléphone_Tuteur: '+212 634 56 78 90',
        Email_Tuteur: 'fatou.traore@yahoo.fr',
        Moyenne_Actuelle: 15.0,
        Montant_Paiement: '120 €',
        Statut_Paiement: 'En attente',
        Mode_Règlement: 'Chèque',
        Date_Paiement: '05/09/2024',
        Rubrique_Frais: 'Frais de scolarité',
      },
      {
        Nom: 'Alaoui',
        Prénom: 'Nour',
        Classe: '4ème Année',
        Matricule: 'STD-2024-504',
        Date_Naissance: '19/02/2015',
        Nom_Tuteur: 'Driss Alaoui',
        Téléphone_Tuteur: '+212 645 67 89 01',
        Email_Tuteur: 'driss.alaoui@gmail.com',
        Moyenne_Actuelle: 18.0,
        Montant_Paiement: '150 €',
        Statut_Paiement: 'Payé',
        Mode_Règlement: 'Virement',
        Date_Paiement: '02/09/2024',
        Rubrique_Frais: 'Frais de scolarité',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleStudents);
    XLSX.utils.book_append_sheet(wb, ws, 'Élèves & Paiements');
    downloadSampleWorkbook(wb, 'modele_madrasa_eleves_avec_paiements.xlsx');
    return;
  }

  if (rubric === 'teachers') {
    const sampleTeachers = [
      {
        Nom_Complet: 'Prof. Yassine Berrada',
        Matière: 'Coran et Tajwid',
        Classes: '6ème A, 6ème B, CM2',
        Email: 'yassine.berrada@madrasa.com',
        Téléphone: '+212 661 11 22 33',
        Statut: 'Actif',
      },
      {
        Nom_Complet: 'Prof. Layla Kabbaj',
        Matière: 'Langue arabe',
        Classes: '6ème A, 4ème Année',
        Email: 'layla.kabbaj@madrasa.com',
        Téléphone: '+212 662 22 33 44',
        Statut: 'Actif',
      },
      {
        Nom_Complet: 'Prof. Tariq Alami',
        Matière: 'Éducation islamique',
        Classes: '6ème B, CM2',
        Email: 'tariq.alami@madrasa.com',
        Téléphone: '+212 663 33 44 55',
        Statut: 'Actif',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleTeachers);
    XLSX.utils.book_append_sheet(wb, ws, 'Enseignants');
    downloadSampleWorkbook(wb, 'modele_madrasa_enseignants.xlsx');
    return;
  }

  if (rubric === 'finance') {
    const sampleFinance = [
      {
        Élève: 'Youssef Benali',
        Matricule: 'STD-2024-501',
        Montant: 150,
        Devise: '€',
        Date: '15/09/2024',
        Statut: 'Confirmé',
        Mode_Règlement: 'Virement',
        Catégorie: 'Frais de scolarité',
        Description: 'Mensualité Septembre 2024',
      },
      {
        Élève: 'Khadija El Mansouri',
        Matricule: 'STD-2024-502',
        Montant: 150,
        Devise: '€',
        Date: '16/09/2024',
        Statut: 'Confirmé',
        Mode_Règlement: 'Espèces',
        Catégorie: 'Frais de scolarité',
        Description: 'Mensualité Septembre 2024',
      },
      {
        Élève: 'Mamadou Traoré',
        Matricule: 'STD-2024-503',
        Montant: 80,
        Devise: '€',
        Date: '18/09/2024',
        Statut: 'Partiel',
        Mode_Règlement: 'Espèces',
        Catégorie: 'Cantine & Transport',
        Description: 'Acompte Cantine Trimestre 1',
      },
      {
        Élève: 'Nour Alaoui',
        Matricule: 'STD-2024-504',
        Montant: 200,
        Devise: '€',
        Date: '19/09/2024',
        Statut: 'Confirmé',
        Mode_Règlement: 'Chèque',
        Catégorie: 'Inscription & Dossier',
        Description: 'Frais dossier et kit pédagogique',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleFinance);
    XLSX.utils.book_append_sheet(wb, ws, 'Paiements & Finances');
    downloadSampleWorkbook(wb, 'modele_madrasa_finances_paiements.xlsx');
    return;
  }

  if (rubric === 'exams') {
    const sampleExams = [
      {
        Élève: 'Youssef Benali',
        Matricule: 'STD-2024-501',
        Classe: '6ème A',
        Matière: 'Coran et Tajwid',
        Note: 18.5,
        Sur: 20,
        Date: '20/05/2024',
        Appréciation: 'Excellente récitation et maîtrise parfaite des règles.',
      },
      {
        Élève: 'Khadija El Mansouri',
        Matricule: 'STD-2024-502',
        Classe: '6ème B',
        Matière: 'Langue arabe',
        Note: 16.5,
        Sur: 20,
        Date: '20/05/2024',
        Appréciation: 'Très bonne compréhension écrite et belle calligraphie.',
      },
      {
        Élève: 'Mamadou Traoré',
        Matricule: 'STD-2024-503',
        Classe: 'CM2',
        Matière: 'Éducation islamique',
        Note: 15.0,
        Sur: 20,
        Date: '22/05/2024',
        Appréciation: 'Bonne participation et assiduité en classe.',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleExams);
    XLSX.utils.book_append_sheet(wb, ws, 'Notes & Examens');
    downloadSampleWorkbook(wb, 'modele_madrasa_notes_examens.xlsx');
    return;
  }
}
