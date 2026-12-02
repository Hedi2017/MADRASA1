import React from 'react';
import { Student, FinancialReceipt, PaymentTransaction } from '../types';
import { Translations } from '../i18n/translations';

interface ReportsViewProps {
  t: Translations;
  students: Student[];
  receipts?: FinancialReceipt[];
  expenses?: PaymentTransaction[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  t,
  students,
  receipts = [],
  expenses = [],
}) => {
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
  const avgAttendance = students.length > 0
    ? Math.round(students.reduce((acc, s) => acc + s.attendanceRate, 0) / students.length)
    : 0;

  // Financial aggregates
  const mainCurrency = receipts[0]?.currency || expenses[0]?.currency || '€';

  // 1. Revenues from receipts (avoid double counting; fallback to student PAID transactions if receipts empty)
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

  // 2. Live School Expenses
  const totalExpenses = expenses.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

  const netBalance = totalRevenues - totalExpenses;

  // Group by Class and calculate averages
  const classGroups = Array.from(new Set(students.map((s) => s.classGroup)));
  const classStats = classGroups.map((group) => {
    const classStuds = students.filter((s) => s.classGroup === group);
    const avgGrade = classStuds.reduce((sum, s) => sum + s.gradeAverage, 0) / classStuds.length;
    const avgAtt = classStuds.reduce((sum, s) => sum + s.attendanceRate, 0) / classStuds.length;
    return {
      name: group,
      studentCount: classStuds.length,
      averageGrade: Number(avgGrade.toFixed(2)),
      attendance: Math.round(avgAtt)
    };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.reportsTitle}</h1>
        <p className="text-xs text-slate-500">{t.reportsSub}</p>
      </div>

      {/* Grid of Key Aggregates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t.totalStudents}</p>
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
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t.attendanceRate}</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{avgAttendance}%</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {t.monthlyAvgRateSub}
            </p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <span className="material-symbols-outlined text-2xl">how_to_reg</span>
          </div>
        </div>

        {/* Ledger Revenues Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t.ledgerRevenues}</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">+{totalRevenues.toLocaleString()} {mainCurrency}</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {t.collectedTuitionSub}
            </p>
          </div>
          <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
            <span className="material-symbols-outlined text-2xl">add_chart</span>
          </div>
        </div>

        {/* School Ledger Expenses Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{t.ledgerExpenses}</p>
            <p className="text-2xl font-black text-red-600 mt-1">-{totalExpenses.toLocaleString()} {mainCurrency}</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {t.operatingExpensesSub}
            </p>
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
            {/* Excellent */}
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierExcellent}</span>
                <span>{excellentCount} {t.studentsUnit} ({excellentPct}%)</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full transition-all duration-300" style={{ width: `${excellentPct}%` }}></div>
              </div>
            </div>

            {/* Good */}
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierGood}</span>
                <span>{goodCount} {t.studentsUnit} ({goodPct}%)</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-300" style={{ width: `${goodPct}%` }}></div>
              </div>
            </div>

            {/* Average */}
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierAverage}</span>
                <span>{averageCount} {t.studentsUnit} ({averagePct}%)</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 rounded-full transition-all duration-300" style={{ width: `${averagePct}%` }}></div>
              </div>
            </div>

            {/* Failing */}
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>{t.tierInsufficient}</span>
                <span>{failingCount} {t.studentsUnit} ({failingPct}%)</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full transition-all duration-300" style={{ width: `${failingPct}%` }}></div>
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
                      <span className={`px-2 py-0.5 rounded-md font-bold ${
                        cl.averageGrade >= 15 ? 'bg-indigo-50 text-indigo-700' :
                        cl.averageGrade >= 12 ? 'bg-emerald-50 text-emerald-700' :
                        'bg-amber-50 text-amber-700'
                      }`}>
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
            <h3 className="font-bold text-slate-900 text-sm">
              {t.cashBalanceTitle}
            </h3>
            <p className="text-xs text-slate-400">{t.cashBalanceSub}</p>
          </div>
          <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl">
            <span className="text-xs text-slate-400 block font-medium">{t.netBalanceLabel}</span>
            <span className={`text-lg font-black ${netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {netBalance >= 0 ? '+' : ''}{netBalance.toLocaleString()} {mainCurrency}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Revenues Bar Graph breakdown */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.expenseRevenueBreakdown}</h4>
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
                <span className={`font-bold ${netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {netBalance >= 0 ? t.insightBalancePositive : t.insightBalanceDeficit}
                </span>{' '}
                ({netBalance.toLocaleString()} {mainCurrency}). {t.insightBalance2}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
