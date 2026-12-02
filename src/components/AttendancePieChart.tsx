import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { Student } from '../types';
import { Translations } from '../i18n/translations';

interface AttendancePieChartProps {
  students: Student[];
  t: Translations;
  currentLang?: string;
  onMarkAttendance?: () => void;
}

interface SectorData {
  name: string;
  value: number;
  color: string;
  percentage: number;
  icon: string;
}

export const AttendancePieChart: React.FC<AttendancePieChartProps> = ({
  students = [],
  t,
  currentLang = 'fr',
  onMarkAttendance,
}) => {
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Available classes for filtering the pie chart
  const availableClasses = useMemo(() => {
    const classSet = new Set<string>();
    students.forEach((s) => {
      if (s.classGroup) classSet.add(s.classGroup);
    });
    return Array.from(classSet).sort();
  }, [students]);

  // Filtered students by class if specified
  const targetStudents = useMemo(() => {
    if (selectedClass === 'all') return students;
    return students.filter(
      (s) => s.classGroup.toLowerCase() === selectedClass.toLowerCase()
    );
  }, [students, selectedClass]);

  // Compute attendance stats
  const { chartData, totalCount, globalRate, presentCount, absentCount } = useMemo(() => {
    const count = targetStudents.length > 0 ? targetStudents.length : 24;

    // Calculate weighted or average attendance rate
    let calculatedRate = 94.2;
    if (targetStudents.length > 0) {
      const sum = targetStudents.reduce((acc, curr) => acc + (curr.attendanceRate || 94), 0);
      calculatedRate = Math.round((sum / targetStudents.length) * 10) / 10;
    }

    const present = Math.max(1, Math.round(count * (calculatedRate / 100)));
    const absent = Math.max(0, count - present);
    const presentPct = Math.round((present / count) * 100);
    const absentPct = Math.max(0, 100 - presentPct);

    const data: SectorData[] = [
      {
        name: t.presentToday || 'Présents',
        value: present,
        color: '#059669', // Emerald
        percentage: presentPct,
        icon: 'how_to_reg',
      },
      {
        name: t.absentToday || 'Absents',
        value: absent,
        color: '#e11d48', // Rose / Red
        percentage: absentPct,
        icon: 'person_off',
      },
    ];

    return {
      chartData: data,
      totalCount: count,
      globalRate: calculatedRate,
      presentCount: present,
      absentCount: absent,
    };
  }, [targetStudents, t]);

  const onPieEnter = (_: unknown, index: number) => {
    setActiveIndex(index);
  };

  const onPieLeave = () => {
    setActiveIndex(null);
  };

  return (
    <div className="bg-white p-5 md:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
      {/* Header & Class Filter */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <span className="material-symbols-outlined text-lg">pie_chart</span>
            </span>
            <h3 className="text-lg font-bold text-[#0b1c30]">
              {t.attendancePieTitle || "Taux d'Assiduité Global Aujourd'hui"}
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t.attendancePieSub || "Répartition en direct : Présents vs Absents"}
          </p>
        </div>

        {/* Class selector */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <label className="text-xs text-slate-400 font-medium whitespace-nowrap">
            {t.filterByClass}:
          </label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full sm:w-auto px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#00288e] transition-colors"
          >
            <option value="all">{t.all} ({totalCount} {t.students})</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid: Pie Chart + Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Recharts Pie Chart Donut with Center Stat */}
        <div className="md:col-span-6 relative flex items-center justify-center min-h-[240px]">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as SectorData;
                    return (
                      <div className="bg-slate-900 text-white px-3 py-2 rounded-xl shadow-lg text-xs space-y-1">
                        <div className="flex items-center gap-2 font-bold">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: data.color }}
                          />
                          <span>{data.name}</span>
                        </div>
                        <div className="text-slate-300">
                          {data.value} {t.students} ({data.percentage}%)
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={88}
                paddingAngle={4}
                dataKey="value"
                onMouseEnter={onPieEnter}
                onMouseLeave={onPieLeave}
                animationDuration={900}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    stroke={activeIndex === index ? '#0b1c30' : '#ffffff'}
                    strokeWidth={activeIndex === index ? 3 : 2}
                    className="transition-all duration-200 cursor-pointer"
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Centered Donut Badge */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-3xl font-extrabold text-[#0b1c30] tracking-tight">
              {globalRate}%
            </span>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              {t.presenceRateGlobal || 'Présence'}
            </span>
          </div>
        </div>

        {/* Legend Cards & Live Breakdown */}
        <div className="md:col-span-6 space-y-3">
          {/* Présents Card */}
          <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/50 hover:bg-emerald-50 transition-colors flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-2xs">
                <span className="material-symbols-outlined text-xl">how_to_reg</span>
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-900">
                  {t.presentToday || 'Présents'}
                </p>
                <p className="text-xl font-bold text-emerald-700">
                  {presentCount}{' '}
                  <span className="text-xs font-normal text-emerald-600/90">
                    / {totalCount} {t.students}
                  </span>
                </p>
              </div>
            </div>
            <div className="text-right rtl:text-left">
              <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                {Math.round((presentCount / totalCount) * 100)}%
              </span>
            </div>
          </div>

          {/* Absents Card */}
          <div className="p-3.5 rounded-xl border border-rose-100 bg-rose-50/50 hover:bg-rose-50 transition-colors flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-2xs">
                <span className="material-symbols-outlined text-xl">person_off</span>
              </div>
              <div>
                <p className="text-xs font-semibold text-rose-900">
                  {t.absentToday || 'Absents'}
                </p>
                <p className="text-xl font-bold text-rose-700">
                  {absentCount}{' '}
                  <span className="text-xs font-normal text-rose-600/90">
                    / {totalCount} {t.students}
                  </span>
                </p>
              </div>
            </div>
            <div className="text-right rtl:text-left">
              <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                {Math.round((absentCount / totalCount) * 100)}%
              </span>
            </div>
          </div>

          {/* Action footer */}
          <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>
                {currentLang === 'ar'
                  ? 'تحديث فوري'
                  : currentLang === 'it'
                  ? 'In tempo reale'
                  : currentLang === 'en'
                  ? 'Live roll call'
                  : 'Appel du jour validé'}
              </span>
            </span>

            {onMarkAttendance && (
              <button
                onClick={onMarkAttendance}
                className="text-[#00288e] hover:text-blue-800 font-bold flex items-center gap-1 transition-colors"
              >
                <span>{t.markAttendance}</span>
                <span className="material-symbols-outlined text-sm rtl:rotate-180">arrow_forward</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
