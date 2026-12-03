import React, { useRef, useState } from 'react';
import { Student, SchoolProfile, OFFICIAL_SUBJECTS } from '../types';
import { Language, Translations } from '../i18n/translations';
import { localizeSubject, normalizeSubjectName } from '../i18n/localizeData';
import { SchoolLogoAvatar } from '../utils/schoolLogoHelper';
import { downloadElementAsPdf } from '../utils/pdfExporter';
import { printView } from '../utils/printView';

interface PrintableReportCardModalProps {
  t: Translations;
  currentLang: Language;
  schoolProfile: SchoolProfile;
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  mainTeacherName?: string;
}

export const PrintableReportCardModal: React.FC<PrintableReportCardModalProps> = ({
  t,
  currentLang,
  schoolProfile,
  isOpen,
  onClose,
  student,
  mainTeacherName,
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  if (!isOpen || !student) return null;

  const normalizedGrades: Record<string, number> = {};
  if (student.subjectGrades) {
    Object.entries(student.subjectGrades).forEach(([rawKey, val]) => {
      const canonical = normalizeSubjectName(rawKey);
      if ((OFFICIAL_SUBJECTS as readonly string[]).includes(canonical)) {
        normalizedGrades[canonical] = Number(val);
      }
    });
  }

  const fallbackAvg = Number.isFinite(student.gradeAverage) ? student.gradeAverage : 15.0;
  const gradesDict: Record<string, number> = {
    'Coran et Tajwid': normalizedGrades['Coran et Tajwid'] ?? Math.min(20, Number((fallbackAvg + 0.3).toFixed(1))),
    'Langue arabe': normalizedGrades['Langue arabe'] ?? Math.min(20, Number(fallbackAvg.toFixed(1))),
    'Éducation islamique': normalizedGrades['Éducation islamique'] ?? Math.min(20, Number((fallbackAvg + 0.5).toFixed(1))),
  };

  const subjectCoefficients: Record<string, number> = {
    'Coran et Tajwid': 3,
    'Langue arabe': 3,
    'Éducation islamique': 2,
  };

  const defaultRemark =
    currentLang === 'en'
      ? 'Strong class participation and steady progress.'
      : currentLang === 'it'
      ? 'Ottima partecipazione in classe e impegno costante.'
      : currentLang === 'ar'
      ? 'مشاركة متميزة في الفصل واجتهاد مستمر.'
      : 'Bonne participation en classe et progrès constants.';

  let totalPoints = 0;
  let totalCoefficients = 0;

  const subjectsList = OFFICIAL_SUBJECTS.map((subject) => {
    const score = gradesDict[subject];
    const coeff = subjectCoefficients[subject] || 2;
    const weighted = Number((score * coeff).toFixed(1));
    totalPoints += weighted;
    totalCoefficients += coeff;

    return {
      name: subject,
      score,
      coeff,
      weighted,
      remarks: defaultRemark,
    };
  });

  const overallAverage = totalCoefficients > 0 ? (totalPoints / totalCoefficients).toFixed(2) : '15.00';

  const handleDownloadPdf = async () => {
    if (!printAreaRef.current || isDownloadingPdf || isPrinting) return;
    setPdfError(null);
    setPrintNotice(null);
    setIsDownloadingPdf(true);
    try {
      const safeName = (student.fullName || 'Bulletin').replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]+/g, '_');
      await downloadElementAsPdf(printAreaRef.current, `Bulletin_${safeName}.pdf`);
    } catch {
      setPdfError(t.pdfErrorMsg);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrint = async () => {
    if (!printAreaRef.current || isPrinting || isDownloadingPdf) return;
    setPdfError(null);
    setPrintNotice(null);
    setIsPrinting(true);
    try {
      const safeName = (student.fullName || 'Bulletin').replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]+/g, '_');
      const mode = await printView(printAreaRef.current, {
        fallbackFilename: `Bulletin_${safeName}_Print.pdf`,
        title: `${t.academicBulletin} - ${student.fullName}`,
      });
      if (mode === 'pdf-fallback') {
        setPrintNotice(t.printFallbackMsg);
      }
    } catch {
      setPdfError(t.pdfErrorMsg);
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Controls Bar */}
        <div className="no-print px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00288e]">school</span>
            {t.academicBulletin} - {student.fullName}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={isPrinting || isDownloadingPdf}
              className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-sm">
                {isPrinting ? 'hourglass_top' : 'print'}
              </span>
              <span>{isPrinting ? t.printingLabel : t.printBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf || isPrinting}
              className="px-4 py-1.5 bg-[#00288e] hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all disabled:opacity-60 shadow-xs"
            >
              <span className="material-symbols-outlined text-sm">
                {isDownloadingPdf ? 'hourglass_top' : 'picture_as_pdf'}
              </span>
              <span>{isDownloadingPdf ? t.generatingPdf : t.downloadPdfBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg transition-colors"
              aria-label={t.close}
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        </div>

        {printNotice && (
          <div className="mx-6 mt-3 p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-[#00288e] font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-base shrink-0">info</span>
            <span>{printNotice}</span>
          </div>
        )}

        {pdfError && (
          <div className="mx-6 mt-3 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">
            {pdfError}
          </div>
        )}

        {/* Printable Transcript container */}
        <div className="p-8 overflow-y-auto flex-1 bg-white">
          <div ref={printAreaRef} className="bg-white p-2">
          <div className="border-4 border-[#00288e]/30 p-6 rounded-2xl space-y-6">
            {/* Header: Tenant School details */}
            <div className="flex items-center justify-between border-b-2 border-slate-200 pb-4 gap-4">
              <div className="space-y-1">
                <h1 className="text-xl font-extrabold tracking-tight text-[#00288e] uppercase">
                  {schoolProfile.schoolName}
                </h1>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                  {schoolProfile.schoolSubtitle || t.appSubtitle}
                </p>
                <p className="text-[10px] text-slate-500">
                  {[schoolProfile.schoolAddress, schoolProfile.schoolPhone].filter(Boolean).join(' • ') ||
                    schoolProfile.schoolEmail}
                </p>
              </div>
              <SchoolLogoAvatar
                logoUrl={schoolProfile.schoolLogoUrl}
                schoolName={schoolProfile.schoolName}
                size="lg"
              />
            </div>

            {/* Document Title */}
            <div className="text-center space-y-1">
              <h2 className="text-lg font-black text-slate-900 uppercase tracking-wider">
                {t.academicBulletin}
              </h2>
              <p className="text-xs font-bold text-slate-500">
                {t.academicYearLabel}: {schoolProfile.academicYear || '2025 - 2026'}
              </p>
            </div>

            {/* Student & Class dossier details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs">
              <div className="space-y-1.5">
                <p>
                  <span className="font-bold text-slate-400 uppercase mr-1">{t.matricule}:</span>{' '}
                  <span className="font-mono font-bold text-slate-800">{student.matricule}</span>
                </p>
                <p>
                  <span className="font-bold text-slate-400 uppercase mr-1">{t.receiptFor}</span>{' '}
                  <span className="font-bold text-slate-900">{student.fullName}</span>
                </p>
                <p>
                  <span className="font-bold text-slate-400 uppercase mr-1">{t.classes}:</span>{' '}
                  <span className="font-semibold text-slate-700">{student.classGroup}</span>
                </p>
              </div>
              <div className="space-y-1.5 md:text-right md:rtl:text-left">
                <p>
                  <span className="font-bold text-slate-400 uppercase mr-1">{t.birthDate}:</span>{' '}
                  <span className="font-semibold text-slate-700">{student.birthDate}</span>
                </p>
                <p>
                  <span className="font-bold text-slate-400 uppercase mr-1">{t.attendanceRate}:</span>{' '}
                  <span className="font-bold text-emerald-600">{student.attendanceRate}%</span>
                </p>
                <p>
                  <span className="font-bold text-slate-400 uppercase mr-1">
                    {t.absences} / {t.tardiness}:
                  </span>{' '}
                  <span className="font-semibold text-slate-700">
                    {student.absencesCount} / {student.tardinessCount}
                  </span>
                </p>
              </div>
            </div>

            {/* Grades Evaluation Table */}
            <table className="w-full text-xs text-left rtl:text-right">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
                  <th className="p-2.5">{t.subjectName}</th>
                  <th className="p-2.5 text-center">{t.coefficient}</th>
                  <th className="p-2.5 text-center">{t.grade}</th>
                  <th className="p-2.5 text-center">{t.totalLabel}</th>
                  <th className="p-2.5">{t.appreciation}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {subjectsList.map((sub, idx) => (
                  <tr key={idx}>
                    <td className="p-2.5 font-bold text-slate-900">{localizeSubject(sub.name, currentLang)}</td>
                    <td className="p-2.5 text-center text-slate-600 font-medium">{sub.coeff}</td>
                    <td className="p-2.5 text-center font-bold text-[#00288e]">{sub.score}</td>
                    <td className="p-2.5 text-center font-bold text-slate-700">{sub.weighted}</td>
                    <td className="p-2.5 text-slate-500 italic text-[11px] leading-snug">{sub.remarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Summary statistics block */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>{t.coefficient}:</span>
                  <span>{totalCoefficients}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-700">
                  <span>{t.pointsLabel}</span>
                  <span>
                    {totalPoints} / {totalCoefficients * 20}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-slate-700 pt-1.5 border-t border-dashed border-slate-200">
                  <span className="text-sm font-black text-slate-800 uppercase">{t.generalAverage}:</span>
                  <span className="text-base font-black text-[#00288e]">{overallAverage} / 20</span>
                </div>
              </div>

              <div className="p-4 bg-[#00288e]/5 border border-[#00288e]/10 rounded-xl text-xs space-y-1.5">
                <span className="font-bold text-[#00288e] uppercase text-[10px] block tracking-wide">
                  {t.classCouncil}
                </span>
                <p className="text-slate-600 italic leading-snug">
                  {student.firstName} — {defaultRemark}
                </p>
              </div>
            </div>

            {/* Official Stamps / Signature Block */}
            <div className="pt-10 flex justify-between gap-10 text-xs">
              <div className="text-center space-y-12 flex-1">
                <p className="font-bold text-slate-500 uppercase tracking-wide">{t.mainTeacher}</p>
                <p className="text-slate-700 font-bold">{mainTeacherName || '—'}</p>
              </div>

              <div className="text-center space-y-12 flex-1 border-l border-slate-100">
                <p className="font-bold text-slate-500 uppercase tracking-wide">{t.schoolPrincipal}</p>
                <div className="relative inline-block">
                  <p className="text-slate-900 font-extrabold z-10 relative">
                    {schoolProfile.principalName || schoolProfile.schoolName}
                  </p>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-blue-600/10 rounded-full border-4 border-dashed border-blue-600/20 rotate-12 flex items-center justify-center">
                    <span className="text-[7px] font-black uppercase text-blue-800 select-none tracking-widest leading-none text-center px-1">
                      {schoolProfile.schoolName.slice(0, 16)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};
