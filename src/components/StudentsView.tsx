import React, { useState, useMemo } from 'react';
import { Student } from '../types';
import { Language, Translations } from '../i18n/translations';
import { exportStudentsToExcel } from '../utils/excelExporter';

interface StudentsViewProps {
  t: Translations;
  currentLang?: Language;
  students: Student[];
  onSelectStudent: (student: Student) => void;
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (student: Student) => void;
  onOpenExcelImport: () => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  t,
  currentLang = 'fr',
  students,
  onSelectStudent,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onOpenExcelImport,
}) => {
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extract unique classes dynamically from students list
  const availableClasses = useMemo(() => {
    const classSet = new Set<string>();
    students.forEach((s) => {
      if (s.classGroup) classSet.add(s.classGroup);
    });
    return Array.from(classSet).sort();
  }, [students]);

  // Filter students based on class, status and search query
  const filteredStudents = useMemo(() => {
    return students.filter((st) => {
      const matchesClass =
        selectedClassFilter === 'all' ||
        st.classGroup.toLowerCase() === selectedClassFilter.toLowerCase();

      const matchesStatus =
        selectedStatusFilter === 'all' ||
        st.status === selectedStatusFilter;

      const matchesSearch =
        st.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (st.matricule && st.matricule.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (st.classGroup && st.classGroup.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (st.parents?.[0]?.fullName && st.parents[0].fullName.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesClass && matchesStatus && matchesSearch;
    });
  }, [students, selectedClassFilter, selectedStatusFilter, searchQuery]);

  const avgAttendance = useMemo(() => {
    if (students.length === 0) return '0.0';
    const total = students.reduce((acc, s) => acc + (s.attendanceRate || 0), 0);
    return (total / students.length).toFixed(1);
  }, [students]);

  const activeStudentsCount = useMemo(
    () => students.filter((s) => s.status === 'ACTIVE').length,
    [students]
  );

  const hasActiveFilters = selectedClassFilter !== 'all' || selectedStatusFilter !== 'all' || searchQuery !== '';

  const handleResetFilters = () => {
    setSelectedClassFilter('all');
    setSelectedStatusFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Title, Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-[#00288e] tracking-tight">
              {t.manageStudents}
            </h2>
            <p className="text-xs md:text-sm text-slate-500">
              {t.studentsSub}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 rtl:left-auto rtl:right-3">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchStudentPlaceholder}
              className="w-full pl-10 pr-4 rtl:pr-10 rtl:pl-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 rtl:right-auto rtl:left-3"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mr-1">
            <span className="material-symbols-outlined text-base text-[#00288e]">filter_list</span>
            <span>{t.filterByClass}:</span>
          </div>

          {/* Class Chips */}
          <div className="flex gap-1.5 overflow-x-auto hide-scrollbar flex-1 py-1">
            <button
              onClick={() => setSelectedClassFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                selectedClassFilter === 'all'
                  ? 'bg-[#00288e] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.all} ({students.length})
            </button>
            {availableClasses.map((cls) => {
              const isActive = selectedClassFilter.toLowerCase() === cls.toLowerCase();
              const countInClass = students.filter(
                (s) => s.classGroup.toLowerCase() === cls.toLowerCase()
              ).length;
              return (
                <button
                  key={cls}
                  onClick={() => setSelectedClassFilter(cls)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#00288e] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{cls}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {countInClass}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 focus:outline-none focus:border-[#00288e]"
            >
              <option value="all">{t.filterByStatus}: {t.all}</option>
              <option value="ACTIVE">{t.active}</option>
              <option value="INACTIVE">{t.inactive}</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 font-semibold transition-colors flex items-center gap-1"
                title={t.resetFilters}
              >
                <span className="material-symbols-outlined text-sm">filter_alt_off</span>
                <span>{t.resetFilters}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 bg-white rounded-xl p-5 shadow-xs border border-slate-200 flex flex-col justify-center">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">
                {t.totalStudents}
              </p>
              <h3 className="text-[#00288e] text-3xl md:text-4xl font-bold">{students.length}</h3>
            </div>
            <div className="text-right rtl:text-left">
              <p className="text-teal-700 text-xs font-bold bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
                {activeStudentsCount} {t.active}
              </p>
            </div>
          </div>
          <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="w-3/4 h-full bg-[#00288e]"></div>
          </div>
        </div>

        <div className="md:col-span-4 bg-[#1e40af] rounded-xl p-5 shadow-md text-white flex items-center justify-between">
          <div>
            <p className="text-xs opacity-80 mb-1 font-medium">{t.presenceRateGlobal}</p>
            <h3 className="text-3xl font-bold">{avgAttendance}%</h3>
          </div>
          <span className="material-symbols-outlined text-4xl opacity-60">trending_up</span>
        </div>
      </div>

      {/* Student List */}
      <section className="space-y-3">
        <div className="flex justify-between items-center gap-2 flex-wrap">
          <h3 className="text-lg font-bold text-[#0b1c30]">
            {t.studentDirectory} ({filteredStudents.length})
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportStudentsToExcel(filteredStudents, undefined, currentLang)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
              title={t.exportStudentsTooltip}
            >
              <span className="material-symbols-outlined text-sm text-emerald-700">file_download</span>
              <span>{t.exportExcel}</span>
            </button>
            <button
              onClick={onOpenExcelImport}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
              title={t.importStudentsTooltip}
            >
              <span className="material-symbols-outlined text-sm text-emerald-700">upload_file</span>
              <span>{t.importExcel}</span>
            </button>
            <button
              onClick={onAddStudent}
              className="px-3 py-1.5 bg-[#00288e] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
            >
              <span className="material-symbols-outlined text-sm">person_add</span>
              <span>{t.newStudent}</span>
            </button>
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center border border-slate-200 text-slate-500">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              search_off
            </span>
            <p className="text-sm">{t.noStudentsFound}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredStudents.map((student) => {
              const isActive = student.status === 'ACTIVE';
              return (
                <div
                  key={student.id}
                  onClick={() => onSelectStudent(student)}
                  className="bg-white rounded-xl p-4 shadow-xs border border-slate-200/80 flex items-center gap-4 hover:shadow-md hover:border-[#00288e]/30 transition-all cursor-pointer group"
                >
                  <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 border border-slate-200">
                    <img
                      src={student.avatarUrl}
                      alt={student.fullName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>

                  <div className="flex-grow min-w-0">
                    <h4 className="font-bold text-slate-900 text-base truncate group-hover:text-[#00288e] transition-colors">
                      {student.fullName}
                    </h4>
                    <p className="text-slate-500 text-xs font-medium truncate">
                      {student.matricule} • {student.classGroup}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0 rtl:items-start">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tight ${
                        isActive
                          ? 'bg-teal-100 text-teal-800 border border-teal-200'
                          : 'bg-red-100 text-red-700 border border-red-200'
                      }`}
                    >
                      {isActive ? t.active : t.inactive}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditStudent(student);
                        }}
                        title={t.edit}
                        className="text-slate-400 hover:text-[#00288e] p-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteStudent(student);
                        }}
                        title={t.deletePermanent}
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">delete_forever</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectStudent(student);
                        }}
                        className="text-slate-400 hover:text-[#00288e] p-1 rounded-full hover:bg-slate-100 transition-colors"
                      >
                        <span className="material-symbols-outlined text-lg rtl:rotate-180">chevron_right</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Floating Action Button (FAB) */}
      <button
        onClick={onAddStudent}
        className="fixed bottom-20 right-5 md:bottom-8 md:right-8 w-14 h-14 bg-[#00288e] text-white rounded-2xl shadow-xl flex items-center justify-center hover:bg-[#1e40af] active:scale-95 transition-all z-30 group ltr:right-5 ltr:md:right-8 rtl:left-5 rtl:md:left-8 rtl:right-auto"
        title={t.newStudent}
      >
        <span className="material-symbols-outlined text-3xl group-hover:scale-110 transition-transform">
          add
        </span>
      </button>
    </div>
  );
};
