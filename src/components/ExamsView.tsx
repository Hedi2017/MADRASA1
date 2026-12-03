import React, { useState, useEffect, useMemo } from 'react';
import { Exam, Student, Grade, OFFICIAL_SUBJECTS } from '../types';
import { Language, Translations } from '../i18n/translations';
import { localizeDateLabel, localizeExamTitle, localizeGradeRemark, localizeSubject } from '../i18n/localizeData';

interface ExamsViewProps {
  t: Translations;
  currentLang?: Language;
  students: Student[];
  exams: Exam[];
  grades: Grade[];
  onCreateExam: (exam: Exam) => Promise<void> | void;
  onDeleteExam?: (exam: Exam) => void;
  onSaveExamGrades: (examId: string, nextAverage: number, savedGrades: Grade[]) => Promise<void> | void;
  onUpdateStudentAverage: (studentId: string, newAverage: number, subjectGrades: Record<string, number>) => void;
  onOpenExcelImport?: () => void;
}

const PRESET_EXAM_CLASSES = ['6ème A', '6ème B', '4ème Année', '4ème Année - Groupe B', 'CM2'];

export const ExamsView: React.FC<ExamsViewProps> = ({
  t,
  currentLang = 'fr',
  students,
  exams,
  grades,
  onCreateExam,
  onDeleteExam,
  onSaveExamGrades,
  onUpdateStudentAverage,
  onOpenExcelImport,
}) => {
  const [selectedExamId, setSelectedExamId] = useState<string | null>(exams[0]?.id || null);
  const [isAddingExam, setIsAddingExam] = useState(false);

  // New Exam Form States
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState<string>(OFFICIAL_SUBJECTS[0]);
  const [newClass, setNewClass] = useState('6ème A');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Active grading state (for the chosen exam)
  const [tempGrades, setTempGrades] = useState<Record<string, { score: number; remarks: string }>>({});
  const [isGrading, setIsGrading] = useState(false);
  const [isSavingGrades, setIsSavingGrades] = useState(false);

  useEffect(() => {
    if (exams.length === 0) {
      setSelectedExamId(null);
    } else if (!selectedExamId || !exams.some((ex) => ex.id === selectedExamId)) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((ex) => ex.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const subjects = [...OFFICIAL_SUBJECTS];
  const classes = useMemo(() => {
    const set = new Set<string>(PRESET_EXAM_CLASSES);
    students.forEach((s) => {
      if (s.classGroup) set.add(s.classGroup);
    });
    return Array.from(set);
  }, [students]);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newExam: Exam = {
      id: `exam-${Date.now()}`,
      title: newTitle.trim(),
      subject: newSubject,
      classGroup: newClass,
      date: newDate,
      totalPoints: 20,
      averageGrade: 0,
    };

    await onCreateExam(newExam);
    setSelectedExamId(newExam.id);
    setIsAddingExam(false);
    setNewTitle('');
  };

  const handleStartGrading = () => {
    if (!selectedExam) return;
    setIsGrading(true);

    // Initialize temporary grades with already entered ones or empty defaults
    const targetClass = selectedExam.classGroup.trim().toLowerCase();
    const currentClassStudents = students.filter(
      (s) => (s.classGroup || '').trim().toLowerCase() === targetClass
    );
    const initialTemp: Record<string, { score: number; remarks: string }> = {};

    currentClassStudents.forEach((stud) => {
      const existingGrade = grades.find((g) => g.examId === selectedExam.id && g.studentId === stud.id);
      const fallbackSubjectScore = stud.subjectGrades?.[selectedExam.subject];
      initialTemp[stud.id] = {
        score: existingGrade ? existingGrade.score : (Number.isFinite(fallbackSubjectScore) ? fallbackSubjectScore : 15),
        remarks: existingGrade ? existingGrade.remarks : t.defaultRemarkGood
      };
    });

    setTempGrades(initialTemp);
  };

  const handleTempGradeChange = (studentId: string, field: 'score' | 'remarks', value: string | number) => {
    setTempGrades((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
  };

  const handleSaveGrades = async () => {
    if (!selectedExam || isSavingGrades) return;
    setIsSavingGrades(true);

    try {
      const targetClass = selectedExam.classGroup.trim().toLowerCase();
      const classStudents = students.filter(
        (s) => (s.classGroup || '').trim().toLowerCase() === targetClass
      );

      let totalScore = 0;
      let count = 0;

      const addedGrades: Grade[] = classStudents.map((stud) => {
        const gEntry = tempGrades[stud.id] || { score: 15, remarks: t.defaultRemarkFair };
        const numericScore = Math.min(20, Math.max(0, Number(gEntry.score) || 0));
        totalScore += numericScore;
        count++;

        const updatedSubjectGrades = {
          ...(stud.subjectGrades || {}),
          [selectedExam.subject]: numericScore,
        };

        const allScores = Object.values(updatedSubjectGrades) as number[];
        const sumScores = allScores.reduce((sum: number, val: number) => sum + val, 0);
        const newAverage = Number((sumScores / Math.max(1, allScores.length)).toFixed(2));

        onUpdateStudentAverage(stud.id, newAverage, updatedSubjectGrades);

        const existingGrade = grades.find((g) => g.examId === selectedExam.id && g.studentId === stud.id);
        return {
          id: existingGrade?.id || `${selectedExam.id}_${stud.id}`,
          studentId: stud.id,
          studentName: stud.fullName,
          examId: selectedExam.id,
          score: numericScore,
          remarks: gEntry.remarks,
        };
      });

      const examAvg = count > 0 ? Number((totalScore / count).toFixed(1)) : 0;
      await onSaveExamGrades(selectedExam.id, examAvg, addedGrades);
      setIsGrading(false);
    } finally {
      setIsSavingGrades(false);
    }
  };

  const selectedClassStudents = selectedExam
    ? students.filter(
        (s) => (s.classGroup || '').trim().toLowerCase() === selectedExam.classGroup.trim().toLowerCase()
      )
    : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Exams Directory / Form Panel */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-bold text-slate-900 text-base">{t.examsTab}</h2>
              <p className="text-xs text-slate-400">{t.examsSub}</p>
            </div>
            <div className="flex items-center gap-2">
              {onOpenExcelImport && (
                <button
                  type="button"
                  onClick={onOpenExcelImport}
                  className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-xl transition-all flex items-center gap-1 shadow-2xs active:scale-95"
                  title={t.importGradesTooltip}
                >
                  <span className="material-symbols-outlined text-sm text-emerald-700">upload_file</span>
                  <span>{t.importExcel}</span>
                </button>
              )}
              <button
                onClick={() => setIsAddingExam(!isAddingExam)}
                className="p-2 bg-blue-50 hover:bg-blue-100 text-[#00288e] rounded-xl transition-colors"
                title={t.addExam}
              >
                <span className="material-symbols-outlined text-lg">add</span>
              </button>
            </div>
          </div>

          {isAddingExam ? (
            <form onSubmit={handleCreateExam} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  {t.examTitleLabel}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t.examTitlePlaceholder}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-[#00288e]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    {t.subject}
                  </label>
                  <select
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200"
                  >
                    {subjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {localizeSubject(sub, currentLang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    {t.destinationClass}
                  </label>
                  <select
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200"
                  >
                    {classes.map((cl) => (
                      <option key={cl} value={cl}>
                        {cl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  {t.examDate}
                </label>
                <input
                  type="text"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingExam(false)}
                  className="px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-700"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#00288e] text-white text-[11px] font-bold rounded-lg hover:bg-blue-800"
                >
                  {t.addExam}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {exams.map((exam) => (
                <button
                  key={exam.id}
                  onClick={() => {
                    setSelectedExamId(exam.id);
                    setIsGrading(false);
                  }}
                  className={`w-full p-3.5 rounded-xl border text-left rtl:text-right transition-all flex flex-col gap-1.5 ${
                    selectedExam?.id === exam.id
                      ? 'border-[#00288e] bg-blue-50/50 shadow-xs'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between w-full">
                    <span className="px-2 py-0.5 text-[9px] font-bold bg-[#00288e]/10 text-[#00288e] rounded-md uppercase">
                      {localizeSubject(exam.subject, currentLang)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">{localizeDateLabel(exam.date, currentLang)}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs line-clamp-1">
                    {localizeExamTitle(exam.title, currentLang)}
                  </h4>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100 w-full">
                    <span>{exam.classGroup}</span>
                    <span className="font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded-md">
                      {t.averageShort}: {exam.averageGrade > 0 ? `${exam.averageGrade}/20` : t.notAvailable}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Student Grading Area */}
      <div className="lg:col-span-2">
        {selectedExam ? (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="px-2.5 py-0.5 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 rounded-md uppercase">
                  {selectedExam.classGroup}
                </span>
                <h3 className="font-bold text-slate-900 text-sm mt-1.5">
                  {localizeExamTitle(selectedExam.title, currentLang)}
                </h3>
                <p className="text-xs text-slate-400">
                  {localizeSubject(selectedExam.subject, currentLang)} • {localizeDateLabel(selectedExam.date, currentLang)}
                </p>
              </div>

              {!isGrading ? (
                <div className="flex items-center gap-2 self-start sm:self-center">
                  {onDeleteExam && (
                    <button
                      type="button"
                      onClick={() => onDeleteExam(selectedExam)}
                      className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl transition-colors"
                      title={t.deleteExamTooltip}
                    >
                      <span className="material-symbols-outlined text-base">delete_forever</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleStartGrading}
                    className="px-4 py-2 bg-[#00288e] hover:bg-blue-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 active:scale-95 transition-all"
                  >
                    <span className="material-symbols-outlined text-sm">edit_note</span>
                    {t.gradeExam}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsGrading(false)}
                    disabled={isSavingGrades}
                    className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveGrades}
                    disabled={isSavingGrades}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-sm">save</span>
                    {t.saveGradesBtn}
                  </button>
                </div>
              )}
            </div>

            {/* List of Student Scores */}
            <div className="space-y-3">
              {selectedClassStudents.map((stud) => {
                const finalGrade = grades.find((g) => g.examId === selectedExam.id && g.studentId === stud.id);

                return (
                  <div
                    key={stud.id}
                    className="p-3 bg-slate-50/50 border border-slate-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={stud.avatarUrl}
                        alt={stud.fullName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-slate-200"
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-900">{stud.fullName}</p>
                        <p className="text-[10px] text-slate-400">{t.matricule}: {stud.matricule}</p>
                      </div>
                    </div>

                    {isGrading ? (
                      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center flex-1 sm:max-w-md">
                        <div className="flex items-center gap-1.5 w-full sm:w-24">
                          <input
                            type="number"
                            min="0"
                            max="20"
                            step="0.5"
                            value={tempGrades[stud.id]?.score ?? 15}
                            onChange={(e) => handleTempGradeChange(stud.id, 'score', parseFloat(e.target.value) || 0)}
                            className="w-16 px-2 py-1 text-center font-bold text-xs bg-white border border-slate-200 rounded-lg focus:border-[#00288e] focus:outline-hidden"
                          />
                          <span className="text-xs text-slate-400">/20</span>
                        </div>

                        <input
                          type="text"
                          placeholder={t.gradeNotesPlaceholder}
                          value={tempGrades[stud.id]?.remarks ?? ''}
                          onChange={(e) => handleTempGradeChange(stud.id, 'remarks', e.target.value)}
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:border-[#00288e] focus:outline-hidden"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        {finalGrade ? (
                          <div className="text-right rtl:text-left">
                            <span className="text-xs font-bold text-slate-900 block">
                              {t.gradeLabel}: <span className="text-[#00288e] text-sm font-black">{finalGrade.score}</span> / 20
                            </span>
                            <span className="text-[10px] text-slate-500 italic block">
                              &ldquo;{localizeGradeRemark(finalGrade.remarks, currentLang)}&rdquo;
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">{t.noGradesRecorded}</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {selectedClassStudents.length === 0 && (
                <div className="text-center p-6 text-slate-400 italic text-xs">
                  {t.noStudentsInClass} ({selectedExam.classGroup}).
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white p-8 rounded-2xl border border-dashed border-slate-300 text-center text-slate-400">
            {t.selectOrCreateExam}
          </div>
        )}
      </div>
    </div>
  );
};
