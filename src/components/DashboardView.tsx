import React, { useState, useMemo } from 'react';
import { NotificationItem, Student, FinancialReceipt } from '../types';
import { Language, Translations } from '../i18n/translations';
import { localizeNotification } from '../i18n/localizeData';
import { ClassGradesEvolutionChart } from './ClassGradesEvolutionChart';
import { AttendancePieChart } from './AttendancePieChart';

interface DashboardViewProps {
  t: Translations;
  currentLang?: string;
  students?: Student[];
  receipts?: FinancialReceipt[];
  onQuickAction: (action: 'inscrire' | 'pointer' | 'paiement' | 'planning') => void;
  onNavigateToStudents: () => void;
  onNavigateToFinance: () => void;
  onNavigateToTeachers: () => void;
  onOpenExcelImport: () => void;
  notifications: NotificationItem[];
  onOpenNotifications: () => void;
  studentsCount?: number;
  teachersCount?: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  t,
  currentLang = 'fr',
  students = [],
  receipts = [],
  onQuickAction,
  onNavigateToStudents,
  onNavigateToFinance,
  onNavigateToTeachers,
  onOpenExcelImport,
  notifications,
  onOpenNotifications,
  studentsCount = 4,
  teachersCount = 4,
}) => {
  // Greeting based on time
  const hour = new Date().getHours();
  const greeting = hour >= 18 ? t.greetingEvening : t.greetingMorning;

  const avgAttendance = students.length > 0
    ? Math.round(students.reduce((acc, s) => acc + (s.attendanceRate || 0), 0) / students.length)
    : 0;
  const totalCollectedRevenue = receipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const mainCurrency = receipts[0]?.currency || '€';

  // State for chart month selection
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(4);

  const monthlyRevenueData = useMemo(() => {
    const monthsByLang: Record<Language, string[]> = {
      it: ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'],
      fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
      en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    };
    const langKey = (['it', 'fr', 'en', 'ar'].includes(currentLang) ? currentLang : 'fr') as Language;
    const allMonthNames = monthsByLang[langKey];

    const nowMonth = new Date().getMonth();
    const monthIndices = Array.from({ length: 6 }, (_, i) => (nowMonth - 5 + i + 12) % 12);

    const monthAliasMap: Record<string, number> = {
      jan: 0, gen: 0, janvier: 0, gennaio: 0, january: 0, يناير: 0,
      feb: 1, fév: 1, fev: 1, février: 1, fevrier: 1, febbraio: 1, february: 1, فبراير: 1,
      mar: 2, mars: 2, marzo: 2, march: 2, مارس: 2,
      apr: 3, avr: 3, avril: 3, aprile: 3, april: 3, أبريل: 3,
      may: 4, mai: 4, mag: 4, maggio: 4, مايو: 4,
      jun: 5, juin: 5, giu: 5, giugno: 5, june: 5, يونيو: 5,
      jul: 6, juil: 6, juillet: 6, lug: 6, luglio: 6, july: 6, يوليو: 6,
      aug: 7, aoû: 7, aou: 7, août: 7, aout: 7, ago: 7, agosto: 7, august: 7, أغسطس: 7,
      sep: 8, sept: 8, set: 8, septembre: 8, settembre: 8, september: 8, سبتمبر: 8,
      oct: 9, ott: 9, octobre: 9, ottobre: 9, october: 9, أكتوبر: 9,
      nov: 10, novembre: 10, november: 10, نوفمبر: 10,
      dec: 11, déc: 11, dic: 11, décembre: 11, decembre: 11, dicembre: 11, december: 11, ديسمبر: 11,
    };

    const totalsByMonth = new Array(12).fill(0);
    receipts.forEach((rc) => {
      const amt = Number(rc.amount) || 0;
      const dStr = (rc.date || '').trim();
      const isoMatch = dStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoMatch) {
        const m = parseInt(isoMatch[2], 10) - 1;
        if (m >= 0 && m < 12) {
          totalsByMonth[m] += amt;
          return;
        }
      }
      const lower = dStr.toLowerCase();
      const foundAlias = Object.keys(monthAliasMap).find((k) => lower.includes(k));
      if (foundAlias) {
        totalsByMonth[monthAliasMap[foundAlias]] += amt;
      } else {
        totalsByMonth[nowMonth] += amt;
      }
    });

    const values = monthIndices.map((mIdx) => totalsByMonth[mIdx]);
    const maxVal = Math.max(...values, 1);

    return monthIndices.map((mIdx, idx) => {
      const val = values[idx];
      const pct = val > 0 ? Math.max(18, Math.round((val / maxVal) * 95)) : 12;
      return {
        month: allMonthNames[mIdx],
        amount: `${val.toLocaleString()} ${mainCurrency}`,
        height: `${pct}%`,
      };
    });
  }, [currentLang, receipts, mainCurrency]);

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <section className="space-y-1">
        <h2 className="text-2xl md:text-3xl font-bold text-[#0b1c30] tracking-tight">{greeting}</h2>
        <p className="text-slate-500 text-sm md:text-base">{t.dashboardSub}</p>
      </section>

      {/* Stats Horizontal Scroll / Bento Cards */}
      <section className="hide-scrollbar overflow-x-auto flex gap-4 -mx-4 px-4 pb-2 md:mx-0 md:px-0">
        {/* Élèves */}
        <div
          onClick={onNavigateToStudents}
          className="min-w-[160px] flex-1 bg-white p-5 rounded-xl shadow-xs border border-slate-200/80 cursor-pointer hover:shadow-md hover:border-[#00288e]/40 transition-all group"
        >
          <div className="h-10 w-10 rounded-lg bg-blue-100/70 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[#00288e]">group</span>
          </div>
          <div className="text-2xl md:text-3xl font-bold text-[#00288e]">{studentsCount}</div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">{t.totalStudents}</div>
        </div>

        {/* Enseignants */}
        <div
          onClick={onNavigateToTeachers}
          className="min-w-[160px] flex-1 bg-white p-5 rounded-xl shadow-xs border border-slate-200/80 cursor-pointer hover:shadow-md hover:border-[#006a61]/40 transition-all group"
        >
          <div className="h-10 w-10 rounded-lg bg-teal-100/70 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[#006a61]">school</span>
          </div>
          <div className="text-2xl md:text-3xl font-bold text-[#006a61]">{teachersCount}</div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">{t.teachers}</div>
        </div>

        {/* Présence */}
        <div
          onClick={() => onQuickAction('pointer')}
          className="min-w-[160px] flex-1 bg-white p-5 rounded-xl shadow-xs border border-slate-200/80 cursor-pointer hover:shadow-md hover:border-emerald-500/40 transition-all group"
        >
          <div className="h-10 w-10 rounded-lg bg-emerald-100/80 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-emerald-700">how_to_reg</span>
          </div>
          <div className="text-2xl md:text-3xl font-bold text-emerald-700">{avgAttendance}%</div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">{t.attendanceRate}</div>
        </div>

        {/* Finance */}
        <div
          onClick={onNavigateToFinance}
          className="min-w-[160px] flex-1 bg-white p-5 rounded-xl shadow-xs border border-slate-200/80 cursor-pointer hover:shadow-md hover:border-[#170cae]/40 transition-all group"
        >
          <div className="h-10 w-10 rounded-lg bg-indigo-100/80 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[#170cae]">payments</span>
          </div>
          <div className="text-2xl md:text-3xl font-bold text-[#170cae]">
            {totalCollectedRevenue.toLocaleString()} {mainCurrency}
          </div>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">{t.revenue}</div>
        </div>
      </section>

      {/* Bento Grid: Quick Actions & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quick Actions Grid */}
        <section className="lg:col-span-5 space-y-3">
          <h3 className="text-lg font-bold text-[#0b1c30]">{t.quickActions}</h3>
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <button
              onClick={() => onQuickAction('inscrire')}
              className="flex flex-col items-center justify-center p-5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-[#00288e]/40 transition-all active:scale-95 group shadow-xs"
            >
              <span className="material-symbols-outlined text-[#00288e] text-3xl mb-2 group-hover:scale-110 transition-transform">
                person_add
              </span>
              <span className="text-sm font-semibold text-slate-800">{t.enroll}</span>
            </button>

            <button
              onClick={() => onQuickAction('pointer')}
              className="flex flex-col items-center justify-center p-5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-[#00288e]/40 transition-all active:scale-95 group shadow-xs"
            >
              <span className="material-symbols-outlined text-[#00288e] text-3xl mb-2 group-hover:scale-110 transition-transform">
                check_circle
              </span>
              <span className="text-sm font-semibold text-slate-800">{t.markAttendance}</span>
            </button>

            <button
              onClick={() => onQuickAction('paiement')}
              className="flex flex-col items-center justify-center p-5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-[#00288e]/40 transition-all active:scale-95 group shadow-xs"
            >
              <span className="material-symbols-outlined text-[#00288e] text-3xl mb-2 group-hover:scale-110 transition-transform">
                account_balance_wallet
              </span>
              <span className="text-sm font-semibold text-slate-800">{t.addPayment}</span>
            </button>

            <button
              onClick={() => onQuickAction('planning')}
              className="flex flex-col items-center justify-center p-5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-[#00288e]/40 transition-all active:scale-95 group shadow-xs"
            >
              <span className="material-symbols-outlined text-[#00288e] text-3xl mb-2 group-hover:scale-110 transition-transform">
                calendar_month
              </span>
              <span className="text-sm font-semibold text-slate-800">{t.schedule}</span>
            </button>
          </div>

          {/* Quick Excel Import Card */}
          <button
            onClick={onOpenExcelImport}
            className="w-full p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-xl hover:border-emerald-400 hover:shadow-xs transition-all active:scale-[0.99] flex items-center justify-between text-emerald-900 group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-xl">table_view</span>
              </div>
              <div className="text-left rtl:text-right">
                <p className="text-xs font-bold leading-tight">{t.importExcel}</p>
                <p className="text-[11px] text-emerald-700/80">{t.importExcelSub}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-emerald-700 text-base rtl:rotate-180">chevron_right</span>
          </button>
        </section>

        {/* Monthly Revenue Chart */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#0b1c30]">{t.monthlyRevenueTitle}</h3>
            <button
              onClick={onNavigateToFinance}
              className="text-[#00288e] font-semibold text-xs flex items-center gap-1 hover:underline"
            >
              {t.details} <span className="material-symbols-outlined text-sm rtl:rotate-180">arrow_forward</span>
            </button>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs h-64 relative overflow-hidden flex flex-col justify-end">
            <div className="absolute top-4 left-5 rtl:left-auto rtl:right-5">
              <span className="text-xs text-slate-400 font-medium">{t.selectedRevenue}</span>
              <div className="text-lg font-bold text-[#00288e]">
                {monthlyRevenueData[selectedMonthIndex]?.amount || `0 ${mainCurrency}`}
              </div>
            </div>

            {/* Bars Visual */}
            <div className="flex items-end justify-between h-36 gap-2 px-2 mt-auto">
              {monthlyRevenueData.map((item, idx) => {
                const isSelected = idx === selectedMonthIndex;
                return (
                  <div
                    key={item.month}
                    onClick={() => setSelectedMonthIndex(idx)}
                    className="flex-1 flex flex-col items-center cursor-pointer group"
                  >
                    <div
                      style={{ height: item.height }}
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        isSelected
                          ? 'bg-[#00288e] shadow-md'
                          : 'bg-blue-100 group-hover:bg-blue-200'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between mt-3 text-xs text-slate-500 font-semibold px-2">
              {monthlyRevenueData.map((item, idx) => (
                <span
                  key={item.month}
                  onClick={() => setSelectedMonthIndex(idx)}
                  className={`cursor-pointer px-1 py-0.5 rounded ${
                    idx === selectedMonthIndex ? 'text-[#00288e] font-bold underline' : ''
                  }`}
                >
                  {item.month}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Attendance Distribution Pie Chart (Recharts: Présents vs Absents aujourd'hui) */}
      <section>
        <AttendancePieChart
          students={students}
          t={t}
          currentLang={currentLang}
          onMarkAttendance={() => onQuickAction('pointer')}
        />
      </section>

      {/* Class Grades Evolution Over Last 3 Months (Recharts) */}
      <section>
        <ClassGradesEvolutionChart
          students={students}
          t={t}
          currentLang={currentLang}
        />
      </section>

      {/* Recent Notifications */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0b1c30]">{t.recentNotifications}</h3>
          <span className="text-xs bg-blue-100 text-[#00288e] px-2.5 py-0.5 rounded-full font-semibold">
            {notifications.length}
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {notifications.slice(0, 3).map((rawNotif) => {
            const notif = localizeNotification(rawNotif, (currentLang as Language) || 'fr');
            let iconName = 'notifications';
            let iconBg = 'bg-slate-100 text-slate-600';

            if (notif.type === 'warning') {
              iconName = 'warning';
              iconBg = 'bg-amber-100 text-amber-700';
            } else if (notif.type === 'registration') {
              iconName = 'person_add';
              iconBg = 'bg-blue-100 text-[#00288e]';
            } else if (notif.type === 'attendance') {
              iconName = 'task_alt';
              iconBg = 'bg-emerald-100 text-emerald-700';
            } else if (notif.type === 'finance') {
              iconName = 'payments';
              iconBg = 'bg-indigo-100 text-[#170cae]';
            }

            return (
              <div
                key={notif.id}
                onClick={onOpenNotifications}
                className="p-4 flex gap-3.5 items-start hover:bg-slate-50/80 transition-colors cursor-pointer"
              >
                <div
                  className={`h-10 w-10 rounded-full ${iconBg} flex items-center justify-center flex-shrink-0`}
                >
                  <span className="material-symbols-outlined">{iconName}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="text-sm font-semibold text-slate-900">{notif.title}</span>
                    <span className="text-xs text-slate-400 font-medium whitespace-nowrap">
                      {notif.timeAgo}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-slate-600 line-clamp-2">{notif.message}</p>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={onOpenNotifications}
          className="w-full py-3 text-[#00288e] font-semibold text-sm hover:bg-blue-50 transition-colors rounded-lg border border-transparent hover:border-blue-200 active:scale-98"
        >
          {t.viewAllNotifications}
        </button>
      </section>
    </div>
  );
};
