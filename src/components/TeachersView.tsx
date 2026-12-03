import React, { useState } from 'react';
import { Teacher, OFFICIAL_SUBJECTS } from '../types';
import { Language, Translations } from '../i18n/translations';
import { localizeSubject, normalizeSubjectName } from '../i18n/localizeData';
import { exportTeachersToExcel } from '../utils/excelExporter';

interface TeachersViewProps {
  t: Translations;
  currentLang?: Language;
  teachers: Teacher[];
  onAddTeacher: (teacher: Teacher) => void;
  onEditTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (teacher: Teacher) => void;
  onToggleStatus: (teacherId: string) => void;
  onOpenExcelImport: () => void;
}

export const TeachersView: React.FC<TeachersViewProps> = ({
  t,
  currentLang = 'fr',
  teachers,
  onAddTeacher,
  onEditTeacher,
  onDeleteTeacher,
  onToggleStatus,
  onOpenExcelImport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [isAddingTeacher, setIsAddingTeacher] = useState(false);

  // New Teacher Form States
  const [newFullName, setNewFullName] = useState('');
  const [newSubject, setNewSubject] = useState<string>(OFFICIAL_SUBJECTS[0]);
  const [newClasses, setNewClasses] = useState('6ème A');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const subjects = ['all', ...OFFICIAL_SUBJECTS];

  const handleAddTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim()) return;

    const parsedClasses = newClasses
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const newTeacher: Teacher = {
      id: `prof-${Date.now()}`,
      fullName: newFullName.trim(),
      subject: newSubject,
      classGroups: parsedClasses.length > 0 ? parsedClasses : ['6ème A'],
      email: newEmail || `${newFullName.toLowerCase().replace(/\s+/g, '.')}@madrasa.com`,
      phone: newPhone || '+212 600 00 00 00',
      status: 'ACTIVE',
      avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB0kzmMKjFclYLzsEKEXZK7LaTmRLGCpTd_xaNEosCFQ9rI2XoBPzYcKXlLVt8Kb8Bx0I4UW6U_VPdXmUydIi7ES2Ye4Sv4VitHn9VB9EtI1XByFFH71wL3egvW1P5JUSyZ09QcPLWG528xTkHio8NNBQ6qZjmAdbG1VMTdY391rg2nZpExjbAT-puCIYYXTAeLvq_5Pxx2MkKzY2KHt99VWWLHnC0KSDEeP8-GqibWokU79gJT7EhkbtjMzxEgLm5maejcyTJm7g4'
    };

    onAddTeacher(newTeacher);
    setIsAddingTeacher(false);

    // Reset Form
    setNewFullName('');
    setNewEmail('');
    setNewPhone('');
    setNewClasses('6ème A');
  };

  const filteredTeachers = teachers.filter((teacher) => {
    const matchesSearch = teacher.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          teacher.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject =
      selectedSubject === 'all' || normalizeSubjectName(teacher.subject) === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  const activeTeachersCount = teachers.filter((tc) => tc.status === 'ACTIVE').length;
  const distinctClassesCount = new Set(teachers.flatMap((tc) => tc.classGroups || [])).size || 6;

  return (
    <div className="space-y-6">
      {/* Header and Quick Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.manageTeachers}</h1>
          <p className="text-xs text-slate-500">{t.teachersSub}</p>
        </div>

        <div className="flex items-center gap-2 self-start flex-wrap">
          <button
            onClick={() => exportTeachersToExcel(filteredTeachers, undefined, currentLang)}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
            title={t.exportTeachersTooltip}
          >
            <span className="material-symbols-outlined text-sm text-emerald-700">file_download</span>
            {t.exportExcel}
          </button>

          <button
            onClick={onOpenExcelImport}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs active:scale-95"
            title={t.importTeachersTooltip}
          >
            <span className="material-symbols-outlined text-sm text-emerald-700">upload_file</span>
            {t.importExcel}
          </button>

          <button
            onClick={() => setIsAddingTeacher(!isAddingTeacher)}
            className="px-4 py-2 bg-[#00288e] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-xs active:scale-95"
          >
            <span className="material-symbols-outlined text-sm">person_add</span>
            {t.addTeacher}
          </button>
        </div>
      </div>

      {/* Stats Board */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-[#00288e]">
            <span className="material-symbols-outlined text-2xl">supervisor_account</span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">{t.teachersTab}</p>
            <p className="text-xl font-extrabold text-slate-900">{teachers.length}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <span className="material-symbols-outlined text-2xl">check_circle</span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">{t.active}</p>
            <p className="text-xl font-extrabold text-emerald-600">{activeTeachersCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <span className="material-symbols-outlined text-2xl">school</span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">{t.classes}</p>
            <p className="text-xl font-extrabold text-purple-600">{distinctClassesCount} {t.classesCountLabel}</p>
          </div>
        </div>
      </div>

      {/* Add Teacher Form */}
      {isAddingTeacher && (
        <form
          onSubmit={handleAddTeacherSubmit}
          className="bg-white p-5 rounded-2xl border-2 border-[#00288e]/20 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00288e]">person_add</span>
              {t.addTeacher}
            </span>
            <button
              type="button"
              onClick={() => setIsAddingTeacher(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.fullNameRequired}
              </label>
              <input
                type="text"
                required
                placeholder="Prof. Yassine Mansouri"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#00288e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.subject}
              </label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#00288e]"
              >
                {subjects.slice(1).map((sub) => (
                  <option key={sub} value={sub}>
                    {localizeSubject(sub, currentLang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.emailLabel}
              </label>
              <input
                type="email"
                placeholder="teacher@school.org"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#00288e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.phoneLabel}
              </label>
              <input
                type="text"
                placeholder="+212 600 00 00 00"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#00288e]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.assignedClassesInput}
              </label>
              <input
                type="text"
                placeholder="6ème A, 6ème B, CM2"
                value={newClasses}
                onChange={(e) => setNewClasses(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#00288e]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setIsAddingTeacher(false)}
              className="px-4 py-2 border border-slate-200 text-xs font-bold text-slate-700 rounded-xl hover:bg-slate-50"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#00288e] text-xs font-bold text-white rounded-xl hover:bg-blue-800"
            >
              {t.addTeacher}
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="relative flex-1">
          <span className="absolute left-3 rtl:left-auto rtl:right-3 top-2.5 material-symbols-outlined text-slate-400 text-lg">
            search
          </span>
          <input
            type="text"
            placeholder={t.searchTeacherPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full ltr:pl-9 ltr:pr-8 rtl:pr-9 rtl:pl-8 py-2 text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-[#00288e]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 rtl:right-auto rtl:left-3"
              aria-label={t.close}
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          )}
        </div>

        {/* Subject Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {subjects.map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSubject(sub)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                selectedSubject === sub
                  ? 'bg-blue-50 border-[#00288e] text-[#00288e] font-semibold'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {sub === 'all' ? t.all : localizeSubject(sub, currentLang)}
            </button>
          ))}
        </div>
      </div>

      {/* Teachers Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTeachers.map((teacher) => (
          <div
            key={teacher.id}
            className={`bg-white p-5 rounded-2xl border transition-all ${
              teacher.status === 'ACTIVE' ? 'border-slate-200' : 'border-dashed border-slate-300 opacity-70'
            }`}
          >
            <div className="flex items-start gap-4">
              <img
                src={teacher.avatarUrl}
                alt={teacher.fullName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover border border-slate-100"
              />
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-sm leading-none truncate">
                    {teacher.fullName}
                  </h3>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditTeacher(teacher)}
                      title={t.edit}
                      className="p-1.5 text-slate-500 hover:text-[#00288e] hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTeacher(teacher)}
                      title={t.deletePermanent}
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">delete_forever</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(teacher.id)}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                        teacher.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {teacher.status === 'ACTIVE' ? t.active : t.inactive}
                    </button>
                  </div>
                </div>
                <p className="text-xs font-bold text-[#00288e]">
                  {localizeSubject(teacher.subject, currentLang)}
                </p>

                {/* Assigned Classes */}
                <div className="flex flex-wrap gap-1 pt-1.5">
                  {teacher.classGroups.map((cl) => (
                    <span
                      key={cl}
                      className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-600 rounded-md"
                    >
                      {cl}
                    </span>
                  ))}
                </div>

                {/* Contact Coordinates */}
                <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-slate-400 text-sm">mail</span>
                    <span>{teacher.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-slate-400 text-sm">phone</span>
                    <span>{teacher.phone}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        {filteredTeachers.length === 0 && (
          <div className="md:col-span-2 bg-white text-center p-8 rounded-2xl border border-dashed border-slate-300">
            <span className="material-symbols-outlined text-slate-300 text-4xl mb-2">
              person_off
            </span>
            <p className="text-sm text-slate-500 font-medium">{t.noTeachersFound}</p>
          </div>
        )}
      </div>
    </div>
  );
};
