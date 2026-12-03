import React, { useEffect, useRef, useState } from 'react';
import { Student, FinancialReceipt, PaymentTransaction, SchoolProfile } from '../types';
import { Language, Translations } from '../i18n/translations';
import { localizeDateLabel, localizePaymentMethod } from '../i18n/localizeData';
import { SchoolLogoAvatar } from '../utils/schoolLogoHelper';
import { downloadElementAsPdf } from '../utils/pdfExporter';
import { printView } from '../utils/printView';

interface ReportsViewProps {
  t: Translations;
  currentLang: Language;
  schoolProfile: SchoolProfile;
  students: Student[];
  receipts?: FinancialReceipt[];
  expenses?: PaymentTransaction[];
}

type PdfReportKind = 'financial' | 'students';

export const ReportsView: React.FC<ReportsViewProps> = ({
  t,
  currentLang,
  schoolProfile,
  students,
  receipts = [],
  expenses = [],
}) => {
  const reportRootRef = useRef<HTMLDivElement>(null);
  const pdfTemplateRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');
  const [activePdfTemplate, setActivePdfTemplate] = useState<PdfReportKind | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    if (isExportMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExportMenuOpen]);

  // Compute Stats Dynamically from current state
  const totalStudents = students.length;
  const activeStudents = students.filter((s) => s.status === 'ACTIVE').length;

  // Grade threshold distribution
  let excellentCount = 0; // 16 - 20
  let goodCount = 0; // 12 - 15.9
  let averageCount = 0; // 10 - 11.9
  let failingCount = 0; // < 10

  students.forEach((s) => {
    if (s.gradeAverage >= 16) excellentCount++;
    else if (s.gradeAverage >= 12) goodCount++;
    else if (s.gradeAverage >= 10) averageCount++;
    else failingCount++;
  });

  const excellentPct = totalStudents > 0 ? Math.round((excellentCount / totalStudents) * 100) : 0;
  const goodPct = totalStudents > 0 ? Math.round((goodCount / totalStudents) * 100) : 0;
  const averagePct = totalStudents > 0 ? Math.round((averageCount / totalStudents) * 100) : 0;
  const failingPct = totalStudents > 0 ? Math.round((failingCount / totalStudents) * 100) : 0;

  // Average attendance rate
  const avgAttendance =
    students.length > 0
      ? Math.round(students.reduce((acc, s) => acc + s.attendanceRate, 0) / students.length)
      : 0;

  // Financial aggregates
  const mainCurrency = receipts[0]?.currency || expenses[0]?.currency || '€';

  // Build normalized receipt list (fallback to student PAID/PARTIAL transactions if receipts list is empty)
  const effectiveReceipts: FinancialReceipt[] =
    receipts.length > 0
      ? receipts
      : students.flatMap((s) =>
          s.transactions
            .filter((tx) => tx.status === 'PAID' || tx.status === 'PARTIAL')
            .map((tx) => ({
              id: tx.id,
              studentName: s.fullName,
              studentInitials: s.fullName
                .split(' ')
                .map((p) => p[0])
                .join('')
                .toUpperCase()
                .slice(0, 3),
              matricule: s.matricule,
              amount: tx.amount,
              currency: tx.currency || mainCurrency,
              date: tx.date,
              status: (tx.status === 'PAID' ? 'CONFIRMED' : 'PARTIAL') as FinancialReceipt['status'],
            }))
        );

  let totalRevenues = receipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  if (receipts.length === 0) {
    students.forEach((s) => {
      s.transactions.forEach((tx) => {
        if (tx.status === 'PAID') {
          totalRevenues += Number(tx.amount) || 0;
        }
      });
    });
  }

  // Live School Expenses
  const totalExpenses = expenses.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
  const netBalance = totalRevenues - totalExpenses;

  // Group by Class and calculate averages
  const classGroups = Array.from(new Set(students.map((s) => s.classGroup).filter(Boolean)));
  const classStats = classGroups.map((group) => {
    const classStuds = students.filter((s) => s.classGroup === group);
    const avgGrade = classStuds.reduce((sum, s) => sum + s.gradeAverage, 0) / classStuds.length;
    const avgAtt = classStuds.reduce((sum, s) => sum + s.attendanceRate, 0) / classStuds.length;
    return {
      name: group,
      studentCount: classStuds.length,
      averageGrade: Number(avgGrade.toFixed(2)),
      attendance: Math.round(avgAtt),
    };
  });

  const filteredStudentsForPdf =
    selectedClassFilter === 'ALL'
      ? students
      : students.filter((s) => s.classGroup === selectedClassFilter);

  const filteredActiveCount = filteredStudentsForPdf.filter((s) => s.status === 'ACTIVE').length;
  const filteredAvgAttendance =
    filteredStudentsForPdf.length > 0
      ? Math.round(
          filteredStudentsForPdf.reduce((sum, s) => sum + s.attendanceRate, 0) /
            filteredStudentsForPdf.length
        )
      : 0;
  const filteredAvgGrade =
    filteredStudentsForPdf.length > 0
      ? (
          filteredStudentsForPdf.reduce((sum, s) => sum + s.gradeAverage, 0) /
          filteredStudentsForPdf.length
        ).toFixed(2)
      : '0.00';

  const locale =
    currentLang === 'ar'
      ? 'ar-EG'
      : currentLang === 'fr'
      ? 'fr-FR'
      : currentLang === 'en'
      ? 'en-GB'
      : 'it-IT';
  const formattedToday = new Date().toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const dateSlug = new Date().toISOString().slice(0, 10);

  const handlePrintReport = async () => {
    if (!reportRootRef.current || isPrinting || isExporting) return;
    setStatusNotice(null);
    setIsPrinting(true);
    try {
      const mode = await printView(reportRootRef.current, {
        fallbackFilename: `Rapport_Ecole_${dateSlug}.pdf`,
        title: `${schoolProfile.schoolName} - ${t.reportsTitle}`,
      });
      if (mode === 'pdf-fallback') {
        setStatusNotice({ type: 'info', text: t.printFallbackMsg });
      }
    } catch {
      setStatusNotice({ type: 'error', text: t.pdfErrorMsg });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleExportPdf = async (kind: PdfReportKind | 'full') => {
    if (isExporting || isPrinting) return;
    setIsExportMenuOpen(false);
    setStatusNotice(null);
    setIsExporting(true);

    try {
      if (kind === 'full') {
        if (!reportRootRef.current) throw new Error('Missing report root');
        await downloadElementAsPdf(reportRootRef.current, `Rapport_Complet_${dateSlug}.pdf`);
      } else {
        setActivePdfTemplate(kind);
        // Allow React to mount the off-screen printable template cleanly before capturing
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 90)))
        );
        if (!pdfTemplateRef.current) throw new Error('Missing PDF template container');

        const classSuffix =
          kind === 'students' && selectedClassFilter !== 'ALL'
            ? `_${selectedClassFilter.replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]+/g, '_')}`
            : '';
        const filename =
          kind === 'financial'
            ? `Recapitulatif_Financier_${dateSlug}.pdf`
            : `Liste_Eleves${classSuffix}_${dateSlug}.pdf`;

        await downloadElementAsPdf(pdfTemplateRef.current, filename);
      }

      setStatusNotice({ type: 'success', text: t.exportSuccessMsg });
    } catch {
      setStatusNotice({ type: 'error', text: t.pdfErrorMsg });
    } finally {
      setActivePdfTemplate(null);
      setIsExporting(false);
    }
  };

  return (
    <div ref={reportRootRef} className="space-y-6">
      {/* Header + Export / Print Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.reportsTitle}</h1>
          <p className="text-xs text-slate-500">{t.reportsSub}</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          {/* Print View Button using global printView */}
          <button
            type="button"
            onClick={handlePrintReport}
            disabled={isPrinting || isExporting}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 shadow-2xs transition-all disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-base">
              {isPrinting ? 'hourglass_top' : 'print'}
            </span>
            <span>{isPrinting ? t.printingLabel : t.printBtn}</span>
          </button>

          {/* Export PDF Dropdown */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setIsExportMenuOpen((prev) => !prev)}
              disabled={isExporting || isPrinting}
              className="px-4 py-2.5 bg-[#00288e] hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-sm transition-all disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-base">
                {isExporting ? 'hourglass_top' : 'picture_as_pdf'}
              </span>
              <span>{isExporting ? t.generatingPdf : t.exportPdfBtn}</span>
              <span className="material-symbols-outlined text-sm">
                {isExportMenuOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {isExportMenuOpen && (
              <div className="absolute right-0 rtl:right-auto rtl:left-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-40 space-y-1.5">
                {/* Financial Summary PDF */}
                <button
                  type="button"
                  onClick={() => handleExportPdf('financial')}
                  className="w-full p-2.5 rounded-xl hover:bg-blue-50/70 text-left rtl:text-right flex items-start gap-3 transition-colors group"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:bg-emerald-100">
                    <span className="material-symbols-outlined text-lg">receipt_long</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">{t.exportFinancialSummaryPdf}</p>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {t.exportFinancialSummaryDesc}
                    </p>
                  </div>
                </button>

                {/* Student List PDF (with optional class filter) */}
                <div className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                      {t.classColumn}
                    </span>
                    <select
                      value={selectedClassFilter}
                      onChange={(e) => setSelectedClassFilter(e.target.value)}
                      className="text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-[#00288e]"
                    >
                      <option value="ALL">{t.all}</option>
                      {classGroups.map((grp) => (
                        <option key={grp} value={grp}>
                          {grp}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExportPdf('students')}
                    className="w-full p-2 rounded-xl bg-white hover:bg-blue-50/70 border border-slate-200/80 text-left rtl:text-right flex items-start gap-3 transition-colors group"
                  >
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#00288e] flex items-center justify-center shrink-0 group-hover:bg-blue-100">
                      <span className="material-symbols-outlined text-lg">groups</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">{t.exportStudentsListPdf}</p>
                      <p className="text-[11px] text-slate-500 leading-snug">
                        {t.exportStudentsListDesc} ({filteredStudentsForPdf.length})
                      </p>
                    </div>
                  </button>
                </div>

                {/* Full Analytics Report PDF */}
                <button
                  type="button"
                  onClick={() => handleExportPdf('full')}
                  className="w-full p-2.5 rounded-xl hover:bg-slate-50 text-left rtl:text-right flex items-start gap-3 transition-colors group"
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 group-hover:bg-indigo-100">
                    <span className="material-symbols-outlined text-lg">analytics</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">{t.exportFullReportPdf}</p>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      {t.exportFullReportDesc}
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Feedback Notice */}
      {statusNotice && (
        <div
          className={`no-print p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            statusNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : statusNotice.type === 'info'
              ? 'bg-blue-50 border-blue-200 text-[#00288e]'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-base shrink-0">
              {statusNotice.type === 'success'
                ? 'check_circle'
                : statusNotice.type === 'info'
                ? 'info'
                : 'error'}
            </span>
            <span>{statusNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="p-1 rounded-lg hover:bg-black/5"
            aria-label={t.close}
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
      )}

      {/* Grid of Key Aggregates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {t.totalStudents}
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">{totalStudents}</p>
            <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-xs">trending_up</span>
              {activeStudents} {t.active}
            </p>
          </div>
          <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-[#00288e]">
            <span className="material-symbols-outlined text-2xl">group</span>
          </div>
        </div>

        {/* Global Attendance Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {t.attendanceRate}
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">{avgAttendance}%</p>
            <p className="text-[11px] text-slate-500 mt-1">{t.monthlyAvgRateSub}</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <span className="material-symbols-outlined text-2xl">how_to_reg</span>
          </div>
        </div>

        {/* Ledger Revenues Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {t.ledgerRevenues}
            </p>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              +{totalRevenues.toLocaleString()} {mainCurrency}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">{t.collectedTuitionSub}</p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <span className="material-symbols-outlined text-2xl">add_chart</span>
          </div>
        </div>

        {/* School Ledger Expenses Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {t.ledgerExpenses}
            </p>
            <p className="text-2xl font-black text-red-600 mt-1">
              -{totalExpenses.toLocaleString()} {mainCurrency}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">{t.operatingExpensesSub}</p>
          </div>
          <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center text-red-600">
            <span className="material-symbols-outlined text-2xl">receipt_long</span>
          </div>
        </div>
      </div>

      {/* Main Charts & Ledger Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Academic Performance Distribution */}
        <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
            {t.academicDistTitle}
          </h3>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierExcellent}</span>
                <span>
                  {excellentCount} {t.studentsUnit} ({excellentPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                  style={{ width: `${excellentPct}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierGood}</span>
                <span>
                  {goodCount} {t.studentsUnit} ({goodPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${goodPct}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierAverage}</span>
                <span>
                  {averageCount} {t.studentsUnit} ({averagePct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${averagePct}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierInsufficient}</span>
                <span>
                  {failingCount} {t.studentsUnit} ({failingPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-500 rounded-full transition-all duration-300"
                  style={{ width: `${failingPct}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Class Performance Metrics Table */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
            {t.classPerfTitle}
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase">
                  <th className="pb-3">{t.classColumn}</th>
                  <th className="pb-3 text-center">{t.totalStudents}</th>
                  <th className="pb-3 text-center">{t.classAverage}</th>
                  <th className="pb-3 text-right rtl:text-left">{t.attendanceRate}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStats.map((cl, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="py-3 font-bold text-slate-900">{cl.name}</td>
                    <td className="py-3 text-center text-slate-700 font-medium">{cl.studentCount}</td>
                    <td className="py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          cl.averageGrade >= 15
                            ? 'bg-indigo-50 text-indigo-700'
                            : cl.averageGrade >= 12
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {cl.averageGrade} {t.outOf20}
                      </span>
                    </td>
                    <td className="py-3 text-right rtl:text-left">
                      <div className="flex items-center justify-end rtl:justify-start gap-2">
                        <span className="font-bold text-slate-700">{cl.attendance}%</span>
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              cl.attendance >= 95 ? 'bg-emerald-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${cl.attendance}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Financial Ledger & Net Cashflow Summary */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">{t.cashBalanceTitle}</h3>
            <p className="text-xs text-slate-400">{t.cashBalanceSub}</p>
          </div>
          <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl">
            <span className="text-xs text-slate-400 block font-medium">{t.netBalanceLabel}</span>
            <span
              className={`text-lg font-black ${
                netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {netBalance >= 0 ? '+' : ''}
              {netBalance.toLocaleString()} {mainCurrency}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Revenues Bar Graph breakdown */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t.expenseRevenueBreakdown}
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{t.tuitionCollectionLabel}</span>
                <span className="font-bold text-emerald-600">{t.pctOfRevenues}</span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: '100%' }}></div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{t.teacherSalariesLabel}</span>
                <span className="font-bold text-red-600">{t.pctOfExpenses84}</span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full" style={{ width: '84%' }}></div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{t.suppliesBooksLabel}</span>
                <span className="font-bold text-red-600">{t.pctOfExpenses10}</span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-red-400 rounded-full" style={{ width: '10%' }}></div>
              </div>
            </div>
          </div>

          {/* Business Insights */}
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 space-y-3 text-xs text-slate-600">
            <h4 className="font-bold text-blue-900 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">lightbulb</span>
              {t.adminObservations}
            </h4>
            <ul className="list-disc ltr:pl-4 rtl:pr-4 space-y-1.5 font-medium leading-relaxed">
              <li>
                {t.insightAttendance1}{' '}
                <span className="font-bold text-slate-900">{avgAttendance}%</span>{' '}
                {t.insightAttendance2}
              </li>
              <li>
                {t.insightSalaries1}{' '}
                <span className="font-bold text-slate-900">{t.insightSalaries2}</span>{' '}
                {t.insightSalaries3}
              </li>
              <li>
                {t.insightBalance1}{' '}
                <span
                  className={`font-bold ${netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}
                >
                  {netBalance >= 0 ? t.insightBalancePositive : t.insightBalanceDeficit}
                </span>{' '}
                ({netBalance.toLocaleString()} {mainCurrency}). {t.insightBalance2}
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Off-screen A4 PDF Export Document Templates (rendered on demand for html2canvas -> jsPDF) */}
      {activePdfTemplate && (
        <div
          aria-hidden="true"
          className="fixed left-[-10000px] top-0 w-[794px] bg-white pointer-events-none z-[-1]"
          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
        >
          <div ref={pdfTemplateRef} className="bg-white p-8 space-y-6 text-slate-900">
            {/* Official School Letterhead */}
            <div className="border-b-2 border-[#00288e] pb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <SchoolLogoAvatar
                  logoUrl={schoolProfile.schoolLogoUrl}
                  schoolName={schoolProfile.schoolName}
                  size="md"
                />
                <div>
                  <h1 className="text-xl font-black text-[#00288e] uppercase tracking-tight">
                    {schoolProfile.schoolName}
                  </h1>
                  <p className="text-xs font-semibold text-slate-500">
                    {schoolProfile.schoolSubtitle || t.appSubtitle}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {[schoolProfile.schoolAddress, schoolProfile.schoolPhone, schoolProfile.schoolEmail]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                </div>
              </div>
              <div className="text-right rtl:text-left text-xs shrink-0 space-y-0.5">
                <p className="font-bold text-slate-800">
                  {t.academicYearLabel}: {schoolProfile.academicYear || '2025 - 2026'}
                </p>
                <p className="text-slate-500">
                  {t.generatedOnLabel}: {formattedToday}
                </p>
              </div>
            </div>

            {/* Template 1: Financial Summary PDF */}
            {activePdfTemplate === 'financial' && (
              <div className="space-y-6">
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-wide text-center">
                  {t.financialReportHeading}
                </h2>

                {/* Financial KPIs */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">{t.ledgerRevenues}</p>
                    <p className="text-xl font-black text-emerald-700 mt-1">
                      +{totalRevenues.toLocaleString()} {mainCurrency}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-red-200 bg-red-50/50">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">{t.ledgerExpenses}</p>
                    <p className="text-xl font-black text-red-700 mt-1">
                      -{totalExpenses.toLocaleString()} {mainCurrency}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">{t.netBalanceLabel}</p>
                    <p
                      className={`text-xl font-black mt-1 ${
                        netBalance >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {netBalance >= 0 ? '+' : ''}
                      {netBalance.toLocaleString()} {mainCurrency}
                    </p>
                  </div>
                </div>

                {/* Receipts / Revenues Table */}
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold text-[#00288e] uppercase tracking-wider">
                    {t.todaysReceipts} ({effectiveReceipts.length})
                  </h3>
                  <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <th className="p-2 text-left rtl:text-right">{t.receiptNo}</th>
                        <th className="p-2 text-left rtl:text-right">{t.colStudentSingle}</th>
                        <th className="p-2 text-left rtl:text-right">{t.matricule}</th>
                        <th className="p-2 text-left rtl:text-right">{t.tableDate}</th>
                        <th className="p-2 text-center">{t.tableStatus}</th>
                        <th className="p-2 text-right rtl:text-left">{t.tableAmount}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {effectiveReceipts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-3 text-center text-slate-400">
                            {t.noRecordsLabel}
                          </td>
                        </tr>
                      ) : (
                        effectiveReceipts.map((rc) => (
                          <tr key={rc.id}>
                            <td className="p-2 font-mono text-[11px] text-slate-600">{rc.id}</td>
                            <td className="p-2 font-bold text-slate-900">{rc.studentName}</td>
                            <td className="p-2 font-mono text-[11px] text-slate-600">{rc.matricule}</td>
                            <td className="p-2 text-slate-600">
                              {localizeDateLabel(rc.date, currentLang)}
                            </td>
                            <td className="p-2 text-center font-bold">
                              {rc.status === 'CONFIRMED'
                                ? t.confirmed
                                : rc.status === 'PARTIAL'
                                ? t.partial
                                : t.pending}
                            </td>
                            <td className="p-2 text-right rtl:text-left font-bold text-emerald-700">
                              +{Number(rc.amount).toLocaleString()} {rc.currency || mainCurrency}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Expenses Table */}
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold text-red-700 uppercase tracking-wider">
                    {t.ledgerExpenses} ({expenses.length})
                  </h3>
                  <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <th className="p-2 text-left rtl:text-right">{t.tableDate}</th>
                        <th className="p-2 text-left rtl:text-right">{t.tableDescription}</th>
                        <th className="p-2 text-left rtl:text-right">{t.expenseCategory}</th>
                        <th className="p-2 text-left rtl:text-right">{t.tableMethod}</th>
                        <th className="p-2 text-right rtl:text-left">{t.tableAmount}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {expenses.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-3 text-center text-slate-400">
                            {t.noRecordsLabel}
                          </td>
                        </tr>
                      ) : (
                        expenses.map((exp) => (
                          <tr key={exp.id}>
                            <td className="p-2 text-slate-600">
                              {localizeDateLabel(exp.date, currentLang)}
                            </td>
                            <td className="p-2 font-bold text-slate-900">{exp.description}</td>
                            <td className="p-2 text-slate-600">{exp.category || '—'}</td>
                            <td className="p-2 text-slate-600">
                              {localizePaymentMethod(exp.paymentMethod, currentLang)}
                            </td>
                            <td className="p-2 text-right rtl:text-left font-bold text-red-700">
                              -{Number(exp.amount).toLocaleString()} {exp.currency || mainCurrency}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Template 2: Official Student List PDF */}
            {activePdfTemplate === 'students' && (
              <div className="space-y-5">
                <div className="text-center space-y-1">
                  <h2 className="text-lg font-black text-slate-900 uppercase tracking-wide">
                    {t.studentsReportHeading}
                  </h2>
                  <p className="text-xs font-bold text-[#00288e]">
                    {t.classColumn}: {selectedClassFilter === 'ALL' ? t.all : selectedClassFilter}
                  </p>
                </div>

                {/* Summary Strip */}
                <div className="grid grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{t.totalStudents}</p>
                    <p className="text-base font-black text-slate-900 mt-0.5">
                      {filteredStudentsForPdf.length}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{t.active}</p>
                    <p className="text-base font-black text-emerald-700 mt-0.5">{filteredActiveCount}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{t.generalAverage}</p>
                    <p className="text-base font-black text-[#00288e] mt-0.5">
                      {filteredAvgGrade} {t.outOf20}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{t.attendanceRate}</p>
                    <p className="text-base font-black text-slate-900 mt-0.5">
                      {filteredAvgAttendance}%
                    </p>
                  </div>
                </div>

                {/* Students Roster Table */}
                <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2 text-center">#</th>
                      <th className="p-2 text-left rtl:text-right">{t.matricule}</th>
                      <th className="p-2 text-left rtl:text-right">{t.colStudentSingle}</th>
                      <th className="p-2 text-left rtl:text-right">{t.classColumn}</th>
                      <th className="p-2 text-center">{t.tableStatus}</th>
                      <th className="p-2 text-center">{t.generalAverage}</th>
                      <th className="p-2 text-center">{t.attendanceRate}</th>
                      <th className="p-2 text-right rtl:text-left">{t.tuitionPaidRatioLabel}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredStudentsForPdf.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-4 text-center text-slate-400">
                          {t.noRecordsLabel}
                        </td>
                      </tr>
                    ) : (
                      filteredStudentsForPdf.map((stud, idx) => {
                        const studPaidFromTx = (stud.transactions || [])
                          .filter((tx) => tx.status === 'PAID' || tx.status === 'PARTIAL')
                          .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
                        const studPaidFromReceipts =
                          studPaidFromTx > 0
                            ? studPaidFromTx
                            : effectiveReceipts
                                .filter((rc) => rc.matricule === stud.matricule)
                                .reduce((sum, rc) => sum + (Number(rc.amount) || 0), 0);
                        const studCurrency = stud.transactions?.[0]?.currency || mainCurrency;
                        return (
                          <tr key={stud.id}>
                            <td className="p-2 text-center text-slate-500 font-medium">{idx + 1}</td>
                            <td className="p-2 font-mono text-[11px] text-slate-600">{stud.matricule}</td>
                            <td className="p-2 font-bold text-slate-900">{stud.fullName}</td>
                            <td className="p-2 text-slate-700">{stud.classGroup}</td>
                            <td className="p-2 text-center font-bold text-[10px]">
                              {stud.status === 'ACTIVE' ? t.active : t.inactive}
                            </td>
                            <td className="p-2 text-center font-bold text-[#00288e]">
                              {stud.gradeAverage} {t.outOf20}
                            </td>
                            <td className="p-2 text-center font-semibold text-slate-700">
                              {stud.attendanceRate}%
                            </td>
                            <td className="p-2 text-right rtl:text-left font-bold text-slate-800">
                              {studPaidFromReceipts.toLocaleString()} {studCurrency}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Official Footer Signature */}
            <div className="pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>{t.autoGeneratedDoc}</span>
              <span className="font-bold text-slate-800">
                {t.schoolPrincipal}: {schoolProfile.principalName || schoolProfile.schoolName}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
