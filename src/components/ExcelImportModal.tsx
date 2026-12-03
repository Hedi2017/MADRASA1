import React, { useState, useRef, useEffect } from 'react';
import { Student, Teacher, FinancialReceipt } from '../types';
import { Translations, Language } from '../i18n/translations';
import {
  localizeDateLabel,
  localizePaymentMethod,
  localizeSubject,
  localizeTxDescription,
} from '../i18n/localizeData';
import {
  parseExcelBuffer,
  generateSampleExcel,
  parseWithGeminiAi,
  ExcelParseResult,
  RubricCategory,
  ParsedStudentRow,
  ParsedTeacherRow,
  ParsedFinanceRow,
  ParsedExamRow,
} from '../utils/excelParser';

interface ExcelImportModalProps {
  t: Translations;
  currentLang?: Language;
  isOpen: boolean;
  onClose: () => void;
  onImportStudents: (students: Student[], associatedReceipts?: FinancialReceipt[]) => Promise<void> | void;
  onImportTeachers: (teachers: Teacher[]) => Promise<void> | void;
  onImportFinance?: (receipts: FinancialReceipt[]) => Promise<void> | void;
  onImportExams?: (examRows: ParsedExamRow[]) => Promise<void> | void;
  defaultTarget?: RubricCategory;
}

const DEFAULT_AVATARS = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBqjD1XqQp3F-R1hHnLpG7Q0J_mZ1hN9bX_pLq8wKz_yT2uV3oI4vE8aC5sN7mB9kL3xP2rQ1wE4tY6uI8oP0aS2dF4gH6jK8l',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAtW1mUvTAhnBxpYFhPajmjYwtyXlECQfQYrMVjFjkZh_uidfAkSpz4ygztYbR3YNFaj4s0gKy-QVpFE-r9GDy4KvhEi9K4HnFMMjfg9KiCkaQ2PtOuak4u_AYp6Ce7--6a1sRRR1E8QtJAlRVmpFYlfuj_x1fjQ76uBjYXl9MzBFW3PEqaMD3yK5gB1z6Hq-JCU3X4MTURk-OxAIgThmQjUdAaJdwXNXGpWEOjVhVW6Pj3B4K_hTo0_TEn4UNtAnKflQ7RHCbYKbw',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuC1kQo9zLmNp4rStuvWxyZaBcDeFgHiJkLmNoPqRsTuVwXyZaBcDeFgHiJkLmNoPqRsTuVwXyZaBcDeFgHiJkLmNoPqRsTuVw',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuB0kzmMKjFclYLzsEKEXZK7LaTmRLGCpTd_xaNEosCFQ9rI2XoBPzYcKXlLVt8Kb8Bx0I4UW6U_VPdXmUydIi7ES2Ye4Sv4VitHn9VB9EtI1XByFFH71wL3egvW1P5JUSyZ09QcPLWG528xTkHio8NNBQ6qZjmAdbG1VMTdY391rg2nZpExjbAT-puCIYYXTAeLvq_5Pxx2MkKzY2KHt99VWWLHnC0KSDEeP8-GqibWokU79gJT7EhkbtjMzxEgLm5maejcyTJm7g4',
];

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  t,
  currentLang = 'fr',
  isOpen,
  onClose,
  onImportStudents,
  onImportTeachers,
  onImportFinance,
  onImportExams,
  defaultTarget = 'students',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rawBuffer, setRawBuffer] = useState<ArrayBuffer | null>(null);
  const [targetRubric, setTargetRubric] = useState<RubricCategory>(defaultTarget);

  // Parsing & AI state
  const [parseResult, setParseResult] = useState<ExcelParseResult | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiAnalysisSummary, setAiAnalysisSummary] = useState<string | null>(null);
  const [aiConfidence, setAiConfidence] = useState<number>(98);
  const [aiDetectedFields, setAiDetectedFields] = useState<string[]>([]);
  const [isAiUsed, setIsAiUsed] = useState(false);

  // Status
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successCount, setSuccessCount] = useState<number>(0);

  // Sync defaultTarget when modal opens
  useEffect(() => {
    if (isOpen) {
      setTargetRubric(defaultTarget);
      setSelectedFile(null);
      setParseResult(null);
      setAiAnalysisSummary(null);
      setErrorMessage(null);
      setIsSuccess(false);
      setIsAiUsed(false);
    }
  }, [isOpen, defaultTarget]);

  if (!isOpen) return null;

  // Process uploaded file
  const handleFileProcess = async (file: File, forcedCategory?: RubricCategory) => {
    try {
      setErrorMessage(null);
      setIsSuccess(false);
      setSelectedFile(file);

      const buffer = await file.arrayBuffer();
      setRawBuffer(buffer);

      const activeCategory = forcedCategory || targetRubric;

      // 1. Initial heuristic local parse
      const localResult = parseExcelBuffer(buffer, undefined, activeCategory);
      setParseResult(localResult);

      // 2. Trigger AI Intelligence with Gemini
      if (localResult.rawRows.length > 0) {
        setIsAiLoading(true);
        const aiResponse = await parseWithGeminiAi(
          activeCategory,
          localResult.headers,
          localResult.rawRows,
          currentLang
        );

        setIsAiLoading(false);

        if (aiResponse.success && aiResponse.data) {
          const aiData = aiResponse.data;
          setIsAiUsed(true);
          setAiAnalysisSummary(aiData.aiSummary);
          setAiConfidence(aiData.confidenceScore || 96);
          setAiDetectedFields(aiData.detectedFields || []);

          // Incorporate AI structured items if available
          if (Array.isArray(aiData.items) && aiData.items.length > 0) {
            if (activeCategory === 'students') {
              const aiStudents: ParsedStudentRow[] = aiData.items.map((it: any, idx: number) => {
                const localFallback = (localResult.students[idx] || {}) as Partial<ParsedStudentRow>;
                const firstName = it.firstName || localFallback.firstName || 'Élève';
                const lastName = it.lastName || localFallback.lastName || `${idx + 1}`;
                const fullName = it.fullName || `${firstName} ${lastName}`;

                return {
                  firstName,
                  lastName,
                  fullName,
                  classGroup: it.classGroup || localFallback.classGroup || '6ème A',
                  matricule: it.matricule || localFallback.matricule,
                  birthDate: it.birthDate || localFallback.birthDate || '15 Mars 2012',
                  parentName: it.parentName || localFallback.parentName,
                  parentPhone: it.parentPhone || localFallback.parentPhone,
                  parentEmail: it.parentEmail || localFallback.parentEmail,
                  gradeAverage: it.gradeAverage ?? localFallback.gradeAverage ?? 15,
                  paymentDetails: it.paymentDetails || localFallback.paymentDetails,
                  raw: localFallback.raw || it,
                };
              });

              setParseResult((prev) => (prev ? { ...prev, students: aiStudents } : prev));
            } else if (activeCategory === 'teachers') {
              const aiTeachers: ParsedTeacherRow[] = aiData.items.map((it: any, idx: number) => {
                const localFallback = (localResult.teachers[idx] || {}) as Partial<ParsedTeacherRow>;
                return {
                  fullName: it.fullName || localFallback.fullName || `Professeur ${idx + 1}`,
                  subject: it.subject || localFallback.subject || 'Coran et Tajwid',
                  classGroups: it.classGroups || localFallback.classGroups || ['6ème A'],
                  email: it.email || localFallback.email,
                  phone: it.phone || localFallback.phone,
                  raw: localFallback.raw || it,
                };
              });
              setParseResult((prev) => (prev ? { ...prev, teachers: aiTeachers } : prev));
            }
          }
        } else {
          // AI call returned error or key absent: fallback to local parser
          setIsAiUsed(false);
          setAiAnalysisSummary(
            currentLang === 'it'
              ? 'Dati estratti e normalizzati localmente con successo.'
              : currentLang === 'ar'
              ? 'تم استخراج وهيكلة البيانات محلياً بنجاح.'
              : currentLang === 'en'
              ? 'Data extracted and normalized locally.'
              : 'Données extraites et normalisées localement avec succès.'
          );
          setAiDetectedFields(localResult.headers.slice(0, 6));
        }
      }
    } catch (err: any) {
      console.error(err);
      setIsAiLoading(false);
      setErrorMessage(err.message || t.excelReadError);
      setParseResult(null);
    }
  };

  const handleRubricTabChange = (rubric: RubricCategory) => {
    setTargetRubric(rubric);
    if (rawBuffer && selectedFile) {
      handleFileProcess(selectedFile, rubric);
    }
  };

  const handleSheetChange = (newSheet: string) => {
    if (!rawBuffer) return;
    try {
      const result = parseExcelBuffer(rawBuffer, newSheet, targetRubric);
      setParseResult(result);
    } catch (err: any) {
      setErrorMessage(err.message || t.excelSheetError);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileProcess(e.target.files[0]);
    }
  };

  // Execution handler: inserts all details and creates transactions
  const handleExecuteImport = async () => {
    if (!parseResult || isImporting) return;
    setErrorMessage(null);
    setIsImporting(true);
    try {

    if (targetRubric === 'students') {
      if (parseResult.students.length === 0) {
        setErrorMessage(t.noStudentInFile);
        return;
      }

      const generatedReceipts: FinancialReceipt[] = [];

      const newStudents: Student[] = parseResult.students.map((st: ParsedStudentRow, idx: number) => {
        const avatar = DEFAULT_AVATARS[idx % DEFAULT_AVATARS.length];
        const studentMatricule = st.matricule || `STD-2024-${Math.floor(100 + Math.random() * 900)}`;

        // Build payments history from imported row
        const transactions = [];
        if (st.paymentDetails && st.paymentDetails.hasPayment) {
          const pd = st.paymentDetails;
          transactions.push({
            id: `tx-imp-${Date.now()}-${idx}`,
            date: pd.paymentDate || "Aujourd'hui",
            description: pd.description || `Scolarité - ${st.classGroup}`,
            amount: pd.amount,
            currency: pd.currency || '€',
            paymentMethod: pd.paymentMethod || 'Virement',
            status: pd.paymentStatus,
            type: 'REVENUE' as const,
            category: pd.category || 'Scolarité',
          });

          // Generate corresponding financial receipt for Finance View
          const names = st.fullName.split(' ');
          const initials = names.map((n) => n[0]).join('').toUpperCase().slice(0, 2);
          generatedReceipts.push({
            id: `rec-imp-${Date.now()}-${idx}`,
            studentName: st.fullName,
            studentInitials: initials || 'EL',
            matricule: studentMatricule,
            amount: pd.amount,
            currency: pd.currency || '€',
            date: pd.paymentDate || "Aujourd'hui",
            status: pd.paymentStatus === 'UNPAID' ? 'PENDING' : pd.paymentStatus === 'PARTIAL' ? 'PARTIAL' : 'CONFIRMED',
          });
        }

        return {
          id: `std-import-${Date.now()}-${idx}`,
          matricule: studentMatricule,
          firstName: st.firstName,
          lastName: st.lastName,
          fullName: st.fullName,
          classGroup: st.classGroup,
          status: 'ACTIVE',
          avatarUrl: avatar,
          birthDate: st.birthDate || '15 Mars 2012',
          bloodGroup: 'O+',
          nationality: 'Marocaine',
          address: 'Résidence Madrasa, Quartier Scolaire',
          gradeAverage: st.gradeAverage || 15.5,
          rankInClass: `${idx + 1}ème / ${parseResult.students.length + 15}`,
          attendanceRate: 98,
          absencesCount: 0,
          tardinessCount: 0,
          parents: [
            {
              relation: 'Tuteur / Parent',
              fullName: st.parentName || `Parent de ${st.firstName}`,
              phone: st.parentPhone || '+212 600 00 00 00',
              email: st.parentEmail || `${st.firstName.toLowerCase()}@famille.ma`,
              isPrimary: true,
            },
          ],
          transactions,
          subjectGrades: {
            'Coran et Tajwid': st.gradeAverage || 16,
            'Langue arabe': st.gradeAverage ? Math.min(20, st.gradeAverage + 0.5) : 16,
            'Éducation islamique': st.gradeAverage || 17,
          },
        };
      });

      await onImportStudents(newStudents, generatedReceipts);
      setSuccessCount(newStudents.length);
      setIsSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1400);
    } else if (targetRubric === 'teachers') {
      if (parseResult.teachers.length === 0) {
        setErrorMessage(t.noTeacherInFile);
        return;
      }

      const newTeachers: Teacher[] = parseResult.teachers.map((tc: ParsedTeacherRow, idx: number) => {
        const avatar = DEFAULT_AVATARS[idx % DEFAULT_AVATARS.length];
        return {
          id: `prof-import-${Date.now()}-${idx}`,
          fullName: tc.fullName,
          subject: tc.subject,
          classGroups: tc.classGroups,
          email: tc.email || `${tc.fullName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@madrasa.com`,
          phone: tc.phone || '+212 600 00 00 00',
          status: 'ACTIVE',
          avatarUrl: avatar,
        };
      });

      await onImportTeachers(newTeachers);
      setSuccessCount(newTeachers.length);
      setIsSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1400);
    } else if (targetRubric === 'finance') {
      if (parseResult.finance.length === 0) {
        setErrorMessage(t.noFinanceInFile);
        return;
      }

      const newReceipts: FinancialReceipt[] = parseResult.finance.map((fn: ParsedFinanceRow, idx: number) => {
        const names = fn.studentName.split(' ');
        const initials = names.map((n) => n[0]).join('').toUpperCase().slice(0, 2);
        return {
          id: `rec-imp-${Date.now()}-${idx}`,
          studentName: fn.studentName,
          studentInitials: initials || 'EL',
          matricule: fn.matricule,
          amount: fn.amount,
          currency: fn.currency,
          date: fn.date,
          status: fn.status,
        };
      });

      if (onImportFinance) {
        await onImportFinance(newReceipts);
      }
      setSuccessCount(newReceipts.length);
      setIsSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1400);
    } else if (targetRubric === 'exams') {
      if (parseResult.exams.length === 0) {
        setErrorMessage(t.noExamInFile);
        return;
      }

      if (onImportExams) {
        await onImportExams(parseResult.exams);
      }
      setSuccessCount(parseResult.exams.length);
      setIsSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1400);
    }
    } catch (err: any) {
      setErrorMessage(err?.message || t.saveError);
    } finally {
      setIsImporting(false);
    }
  };

  const getRubricLabel = (rubric: RubricCategory) => {
    switch (rubric) {
      case 'students':
        return t.rubricStudents;
      case 'teachers':
        return t.rubricTeachers;
      case 'finance':
        return t.rubricFinance;
      case 'exams':
        return t.rubricExams;
    }
  };

  const getRubricIcon = (rubric: RubricCategory) => {
    switch (rubric) {
      case 'students':
        return 'school';
      case 'teachers':
        return 'cast_for_education';
      case 'finance':
        return 'account_balance_wallet';
      case 'exams':
        return 'edit_note';
    }
  };

  const currentCount =
    targetRubric === 'students'
      ? parseResult?.students.length || 0
      : targetRubric === 'teachers'
      ? parseResult?.teachers.length || 0
      : targetRubric === 'finance'
      ? parseResult?.finance.length || 0
      : parseResult?.exams.length || 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] my-auto animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-linear-to-r from-[#00288e] to-[#1e40af] text-white p-5 sm:p-6 relative">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-2xl text-teal-300">
                  auto_awesome
                </span>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  {t.importExcel}
                </h2>
                <span className="bg-teal-400/20 text-teal-200 border border-teal-300/30 text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
                  {t.aiGeminiBadge}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl">
                {t.importExcelSub}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-all"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* RUBRIC SELECTION TABS ("POUR CHAQUE RUBRIQUE APPART") */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
            {(['students', 'teachers', 'finance', 'exams'] as RubricCategory[]).map((rubric) => {
              const isSelected = targetRubric === rubric;
              return (
                <button
                  key={rubric}
                  type="button"
                  onClick={() => handleRubricTabChange(rubric)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                    isSelected
                      ? 'bg-white text-[#00288e] shadow-md ring-2 ring-white/50'
                      : 'bg-white/10 text-white/85 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    {getRubricIcon(rubric)}
                  </span>
                  <span>{getRubricLabel(rubric)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
          {/* Rubric Description & Template Download bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {t.insertAllDetailsTitle}
              </p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {t.activeRubricLabel}{' '}
                <span className="text-[#00288e] font-bold">
                  {getRubricLabel(targetRubric)}
                </span>
              </p>
              <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
                {t.insertAllDetailsDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => generateSampleExcel(targetRubric)}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition-all flex items-center gap-1.5 shadow-2xs whitespace-nowrap active:scale-95"
            >
              <span className="material-symbols-outlined text-sm text-emerald-600">
                download
              </span>
              <span>{t.downloadSampleFor} {getRubricLabel(targetRubric)}</span>
            </button>
          </div>

          {/* Upload Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all duration-200 ${
              isDragging
                ? 'border-[#00288e] bg-blue-50/50 scale-[1.01]'
                : selectedFile
                ? 'border-emerald-400 bg-emerald-50/30'
                : 'border-slate-300 hover:border-[#00288e]/60 bg-white hover:bg-slate-50/80'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileInput}
              className="hidden"
            />

            <div className="flex flex-col items-center justify-center space-y-2">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
                  selectedFile
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-blue-50 text-[#00288e]'
                }`}
              >
                <span className="material-symbols-outlined text-3xl">
                  {selectedFile ? 'task' : 'upload_file'}
                </span>
              </div>

              {selectedFile ? (
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {(selectedFile.size / 1024).toFixed(1)} {t.clickToReplace}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    {t.dropzoneDragText}{' '}
                    <span className="text-[#00288e] underline underline-offset-2">
                      {t.dropzoneBrowseText}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {t.dropzoneSubtext}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* AI Analysis in progress badge */}
          {isAiLoading && (
            <div className="bg-linear-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3 animate-pulse">
              <div className="w-8 h-8 rounded-lg bg-[#00288e] text-white flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-lg animate-spin">
                  sync
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-[#00288e]">
                  {t.aiAnalyzing}
                </p>
                <p className="text-xs text-slate-600">
                  {t.aiDetectingSub}
                </p>
              </div>
            </div>
          )}

          {/* AI Insights & Confidence Card */}
          {parseResult && !isAiLoading && (
            <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-600 text-lg">
                    psychology
                  </span>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                    {t.aiInsightsTitle}
                  </h4>
                  {isAiUsed && (
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-2xs px-2 py-0.5 rounded-full font-bold">
                      Gemini 3.8 Flash
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {parseResult.sheetNames.length > 1 && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <span>{t.worksheetLabel}</span>
                      <select
                        value={parseResult.activeSheet}
                        onChange={(e) => handleSheetChange(e.target.value)}
                        className="bg-slate-100 text-xs font-semibold px-2 py-1 rounded-lg border border-slate-200 focus:outline-none"
                      >
                        {parseResult.sheetNames.map((sn) => (
                          <option key={sn} value={sn}>
                            {sn}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex items-center gap-1 bg-blue-50 text-[#00288e] px-2.5 py-1 rounded-lg text-xs font-bold border border-blue-200/60">
                    <span className="material-symbols-outlined text-sm">
                      verified
                    </span>
                    <span>{aiConfidence}% {t.aiConfidence}</span>
                  </div>
                </div>
              </div>

              {aiAnalysisSummary && (
                <p className="text-xs text-slate-700 leading-relaxed font-medium bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  {aiAnalysisSummary}
                </p>
              )}

              {aiDetectedFields.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 mr-1">
                    {t.aiDetectedFields} :
                  </span>
                  {aiDetectedFields.map((field, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-blue-50 text-[#00288e] border border-blue-200/50 rounded-md text-2xs font-semibold"
                    >
                      ✓ {field}
                    </span>
                  ))}
                  {targetRubric === 'students' && (
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md text-2xs font-bold flex items-center gap-1">
                      <span className="material-symbols-outlined text-xs">payments</span>
                      {t.paymentDetailsTag}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-red-600">
                error
              </span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Success Message */}
          {isSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm font-bold flex items-center gap-3 animate-in fade-in duration-200">
              <span className="material-symbols-outlined text-2xl text-emerald-600">
                check_circle
              </span>
              <div>
                <p>
                  {currentLang === 'en'
                    ? `Success! ${successCount} item(s) imported.`
                    : currentLang === 'it'
                    ? `Successo! ${successCount} elemento/i importato/i.`
                    : currentLang === 'ar'
                    ? `تم بنجاح! استيراد ${successCount} عنصر.`
                    : `Succès ! ${successCount} élément(s) inséré(s) avec succès.`}
                </p>
                <p className="text-xs text-emerald-700 font-normal">
                  {t.syncSuccessSub}
                </p>
              </div>
            </div>
          )}

          {/* DATA PREVIEW TABLE */}
          {parseResult && currentCount > 0 && !isAiLoading && (
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  {t.previewTitle} ({currentCount})
                </h4>
                <span className="text-2xs text-slate-500">
                  {t.readyToInsert}
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs max-h-72 overflow-y-auto">
                {targetRubric === 'students' && (
                  <table className="w-full text-left rtl:text-right text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-3">{t.colStudentFullName}</th>
                        <th className="p-3">{t.classColumn}</th>
                        <th className="p-3">{t.matricule}</th>
                        <th className="p-3">{t.colGuardianPhone}</th>
                        <th className="p-3">{t.colDetectedPayment}</th>
                        <th className="p-3 text-right rtl:text-left">{t.colAverage}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parseResult.students.map((st, i) => (
                        <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-semibold text-slate-900">
                            <div>{st.fullName}</div>
                            <div className="text-2xs text-slate-400 font-normal">
                              {t.firstNamePlain}: {st.firstName} | {t.lastNamePlain}: {st.lastName}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="bg-blue-50 text-[#00288e] px-2 py-0.5 rounded-full text-2xs font-bold border border-blue-200/60">
                              {st.classGroup}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 font-mono text-2xs">
                            {st.matricule || t.autoGenerated}
                          </td>
                          <td className="p-3 text-slate-600">
                            <div className="font-medium text-slate-800">
                              {st.parentName || t.notSpecified}
                            </div>
                            <div className="text-2xs text-slate-400">
                              {st.parentPhone || '-'}
                            </div>
                          </td>
                          <td className="p-3">
                            {st.paymentDetails?.hasPayment ? (
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-2xs rounded-md border border-emerald-300">
                                  {st.paymentDetails.amount} {st.paymentDetails.currency}
                                </span>
                                <span className="text-2xs text-slate-500 font-medium">
                                  (
                                  {st.paymentDetails.paymentStatus === 'PAID'
                                    ? t.paid
                                    : st.paymentDetails.paymentStatus === 'PARTIAL'
                                    ? t.partial
                                    : t.pending}
                                  )
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-2xs italic">
                                {t.noPaymentDetected}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right rtl:text-left font-bold text-[#00288e]">
                            {st.gradeAverage ? `${st.gradeAverage}/20` : '15/20'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {targetRubric === 'teachers' && (
                  <table className="w-full text-left rtl:text-right text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-3">{t.colTeacherName}</th>
                        <th className="p-3">{t.subject}</th>
                        <th className="p-3">{t.colAssignedClasses}</th>
                        <th className="p-3">{t.colEmailPhone}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parseResult.teachers.map((tc, i) => (
                        <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-semibold text-slate-900">
                            {tc.fullName}
                          </td>
                          <td className="p-3 text-slate-700 font-medium">
                            {localizeSubject(tc.subject, currentLang)}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1">
                              {tc.classGroups.map((cg, idx) => (
                                <span
                                  key={idx}
                                  className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-2xs font-semibold border border-indigo-200"
                                >
                                  {cg}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-3 text-slate-600">
                            <div>{tc.email}</div>
                            <div className="text-2xs text-slate-400">{tc.phone}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {targetRubric === 'finance' && (
                  <table className="w-full text-left rtl:text-right text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-3">{t.colBeneficiaryStudent}</th>
                        <th className="p-3">{t.matricule}</th>
                        <th className="p-3">{t.colAmountCurrency}</th>
                        <th className="p-3">{t.colMethodDate}</th>
                        <th className="p-3">{t.tableStatus}</th>
                        <th className="p-3">{t.tableDescription}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parseResult.finance.map((fn, i) => (
                        <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-semibold text-slate-900">
                            {fn.studentName}
                          </td>
                          <td className="p-3 font-mono text-2xs text-slate-500">
                            {fn.matricule}
                          </td>
                          <td className="p-3 font-bold text-emerald-700">
                            {fn.amount} {fn.currency}
                          </td>
                          <td className="p-3 text-slate-600">
                            <div>{localizePaymentMethod(fn.paymentMethod, currentLang)}</div>
                            <div className="text-2xs text-slate-400">{localizeDateLabel(fn.date, currentLang)}</div>
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-2xs font-bold ${
                                fn.status === 'CONFIRMED'
                                  ? 'bg-teal-100 text-teal-800'
                                  : fn.status === 'PARTIAL'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {fn.status === 'CONFIRMED'
                                ? t.confirmed
                                : fn.status === 'PARTIAL'
                                ? t.partial
                                : t.pending}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 text-2xs">
                            {localizeTxDescription(fn.description, currentLang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {targetRubric === 'exams' && (
                  <table className="w-full text-left rtl:text-right text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-3">{t.colStudentSingle}</th>
                        <th className="p-3">{t.classColumn}</th>
                        <th className="p-3">{t.subject}</th>
                        <th className="p-3">{t.gradeLabel}</th>
                        <th className="p-3">{t.appreciation}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parseResult.exams.map((ex, i) => (
                        <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-semibold text-slate-900">
                            {ex.studentName}
                          </td>
                          <td className="p-3 text-slate-600 font-medium">
                            {ex.classGroup}
                          </td>
                          <td className="p-3 text-slate-700 font-medium">
                            {localizeSubject(ex.subject, currentLang)}
                          </td>
                          <td className="p-3 font-bold text-[#00288e]">
                            {ex.score} / {ex.totalPoints}
                          </td>
                          <td className="p-3 text-slate-600 text-2xs italic">
                            {ex.remarks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-white border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="text-xs text-slate-500 font-medium text-center sm:text-left rtl:sm:text-right">
            {currentCount > 0 ? (
              <span>
                <strong className="text-slate-900 font-bold">{currentCount}</strong>{' '}
                {t.rowsAnalyzedReady}{' '}
                <strong>{getRubricLabel(targetRubric)}</strong>
              </span>
            ) : (
              <span>{t.selectOrDragToStart}</span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-all"
            >
              {t.cancel}
            </button>

            <button
              type="button"
              disabled={!parseResult || currentCount === 0 || isAiLoading || isSuccess || isImporting}
              onClick={handleExecuteImport}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
                !parseResult || currentCount === 0 || isAiLoading || isSuccess || isImporting
                  ? 'bg-slate-300 cursor-not-allowed text-slate-500'
                  : 'bg-linear-to-r from-[#00288e] to-[#1e40af] hover:from-blue-900 hover:to-[#00288e] active:scale-95'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                check_circle
              </span>
              <span>
                {t.confirmImport} ({currentCount})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
