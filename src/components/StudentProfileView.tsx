import React, { useState } from 'react';
import { Student, PaymentTransaction } from '../types';
import { Language, Translations } from '../i18n/translations';
import {
  localizeDateLabel,
  localizePaymentMethod,
  localizeRelation,
  localizeTxDescription,
} from '../i18n/localizeData';

interface StudentProfileViewProps {
  t: Translations;
  currentLang?: Language;
  student: Student;
  academicYear?: string;
  mainTeacherName?: string;
  onBack: () => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (student: Student) => void;
  onGenerateReportCard: (student: Student) => void;
  onAddTransaction: (student: Student) => void;
  onPrintTransaction?: (student: Student, tx: PaymentTransaction) => void;
  onEditTransaction: (student: Student, tx: PaymentTransaction) => void;
  onDeleteTransaction: (student: Student, tx: PaymentTransaction) => void;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  t,
  currentLang = 'fr',
  student,
  academicYear,
  mainTeacherName,
  onBack,
  onEditStudent,
  onDeleteStudent,
  onGenerateReportCard,
  onAddTransaction,
  onPrintTransaction,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [activeTab, setActiveTab] = useState<'infos' | 'parents' | 'scolarite' | 'paiements'>('infos');
  const [contactNotice, setContactNotice] = useState<{ idx: number; text: string } | null>(null);

  const studentTotalPaid = student.transactions.reduce(
    (sum, tx) => (tx.status !== 'UNPAID' ? sum + (Number(tx.amount) || 0) : sum),
    0
  );
  const primaryCurrency = student.transactions[0]?.currency || '€';

  return (
    <div className="space-y-6 pb-20">
      {/* Top Header Navigation */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-[#00288e] transition-all active:scale-95 flex items-center justify-center"
          title={t.backLabel}
        >
          <span className="material-symbols-outlined rtl:rotate-180">arrow_back</span>
        </button>
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-[#00288e]">{t.studentProfile}</h2>
          <p className="text-xs text-slate-500">{t.profileSub}</p>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="relative">
            <div className="w-28 h-28 md:w-32 md:h-32 rounded-2xl border-4 border-slate-100 overflow-hidden shadow-xs">
              <img
                src={student.avatarUrl}
                alt={student.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <span
              className={`absolute -bottom-2 -right-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border-2 border-white uppercase ${
                student.status === 'ACTIVE'
                  ? 'bg-teal-700 text-white'
                  : 'bg-red-600 text-white'
              }`}
            >
              {student.status === 'ACTIVE' ? t.active : t.inactive}
            </span>
          </div>

          <div className="flex-1 text-center md:text-left rtl:md:text-right min-w-0">
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-1">
              {student.fullName}
            </h2>
            <p className="text-slate-600 font-semibold text-sm md:text-base mb-4">
              {student.classGroup}
            </p>

            <div className="flex flex-wrap justify-center md:justify-start rtl:md:justify-end gap-2.5">
              <button
                onClick={() => onEditStudent(student)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#00288e] text-white rounded-lg font-semibold text-xs transition-all hover:bg-[#1e40af] active:scale-95"
              >
                <span className="material-symbols-outlined text-base">edit</span>
                {t.edit}
              </button>

              <button
                onClick={() => setActiveTab('scolarite')}
                className="flex items-center gap-1.5 px-3.5 py-2 border border-[#00288e] text-[#00288e] rounded-lg font-semibold text-xs hover:bg-blue-50 transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-base">history</span>
                {t.history}
              </button>

              <button
                onClick={() => onGenerateReportCard(student)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-teal-100 text-teal-900 hover:bg-teal-200 rounded-lg font-semibold text-xs transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-base">description</span>
                {t.generateReportCard}
              </button>

              <button
                onClick={() => onDeleteStudent(student)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 rounded-lg font-semibold text-xs transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-base">delete_forever</span>
                {t.deletePermanent}
              </button>
            </div>
          </div>

          {/* Performance Summary Pill */}
          <div className="hidden lg:flex flex-col items-end rtl:items-start gap-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="text-right rtl:text-left">
              <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                {t.generalAverage}
              </span>
              <p className="text-2xl font-black text-[#00288e]">
                {student.gradeAverage.toFixed(2)}
                <span className="text-sm font-normal text-slate-500">/20</span>
              </p>
            </div>
            <div className="px-3 py-1 bg-blue-100 rounded-md">
              <span className="text-xs text-[#00288e] font-bold">
                {t.rank}: {student.rankInClass}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 bg-white rounded-t-xl px-2 overflow-x-auto hide-scrollbar">
        <button
          onClick={() => setActiveTab('infos')}
          className={`px-5 py-3 font-semibold text-xs md:text-sm uppercase tracking-wider whitespace-nowrap border-b-2 transition-all ${
            activeTab === 'infos'
              ? 'border-[#00288e] text-[#00288e]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          {t.tabInfos}
        </button>
        <button
          onClick={() => setActiveTab('parents')}
          className={`px-5 py-3 font-semibold text-xs md:text-sm uppercase tracking-wider whitespace-nowrap border-b-2 transition-all ${
            activeTab === 'parents'
              ? 'border-[#00288e] text-[#00288e]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          {t.tabParents}
        </button>
        <button
          onClick={() => setActiveTab('scolarite')}
          className={`px-5 py-3 font-semibold text-xs md:text-sm uppercase tracking-wider whitespace-nowrap border-b-2 transition-all ${
            activeTab === 'scolarite'
              ? 'border-[#00288e] text-[#00288e]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          {t.tabAcademics}
        </button>
        <button
          onClick={() => setActiveTab('paiements')}
          className={`px-5 py-3 font-semibold text-xs md:text-sm uppercase tracking-wider whitespace-nowrap border-b-2 transition-all ${
            activeTab === 'paiements'
              ? 'border-[#00288e] text-[#00288e]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          {t.tabPayments}
        </button>
      </div>

      {/* Tab 1: INFOS */}
      {activeTab === 'infos' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Main Info Card */}
          <div className="md:col-span-8 bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50/80 flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00288e]">person</span>
              <h3 className="font-bold text-slate-900 text-base">{t.personalDetails}</h3>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">{t.matricule}</label>
                <p className="font-semibold text-sm text-slate-800 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  {student.matricule}
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  {t.birthDate}
                </label>
                <p className="font-semibold text-sm text-slate-800 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  {student.birthDate}
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  {t.bloodGroup}
                </label>
                <p className="font-semibold text-sm text-slate-800 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  {student.bloodGroup}
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  {t.nationality}
                </label>
                <p className="font-semibold text-sm text-slate-800 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  {student.nationality}
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-500 block mb-1">
                  {t.address}
                </label>
                <p className="font-semibold text-sm text-slate-800 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  {student.address}
                </p>
              </div>
            </div>
          </div>

          {/* Side Stats & School Docs */}
          <div className="md:col-span-4 space-y-6">
            <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 text-base mb-4">{t.attendanceStats}</h3>
              <div className="flex items-end justify-between mb-2">
                <span className="text-xs text-slate-500 font-medium">{t.attendanceRate}</span>
                <span className="text-lg font-bold text-teal-700">{student.attendanceRate}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full"
                  style={{ width: `${student.attendanceRate}%` }}
                ></div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg text-center border border-slate-200">
                  <span className="text-xs block text-slate-500 font-medium">{t.absences}</span>
                  <span className="text-lg font-bold text-red-600">{student.absencesCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg text-center border border-slate-200">
                  <span className="text-xs block text-slate-500 font-medium">{t.tardiness}</span>
                  <span className="text-lg font-bold text-[#00288e]">{student.tardinessCount}</span>
                </div>
              </div>
            </div>

            <div className="bg-[#00288e] text-white rounded-xl p-5 shadow-md relative overflow-hidden group">
              <div className="absolute -right-4 -bottom-4 opacity-10 transition-transform group-hover:scale-110">
                <span className="material-symbols-outlined text-[100px]">school</span>
              </div>
              <h3 className="font-bold text-base mb-1">{t.schoolDocs}</h3>
              <p className="text-xs text-blue-100 mb-4">
                {t.accessDocsSub}
              </p>
              <button
                onClick={() => onGenerateReportCard(student)}
                className="w-full py-2 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-lg text-xs font-bold transition-all active:scale-95"
              >
                {t.viewDocs}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: PARENTS */}
      {activeTab === 'parents' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {student.parents.map((parent, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden"
            >
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00288e]">
                    {parent.relation.toLowerCase().includes('père') ||
                    parent.relation.toLowerCase().includes('pere') ||
                    parent.relation.toLowerCase().includes('padre') ||
                    parent.relation.toLowerCase().includes('father')
                      ? 'man'
                      : 'woman'}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">
                    {localizeRelation(parent.relation, currentLang)}
                  </h3>
                </div>
                {parent.isPrimary && (
                  <span className="px-2 py-0.5 bg-blue-100 text-[#00288e] text-[10px] font-bold rounded uppercase">
                    {t.primaryParent}
                  </span>
                )}
              </div>

              <div className="p-5 space-y-3">
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-[#00288e]">
                    <span className="material-symbols-outlined text-lg">person</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">{t.parentName}</span>
                    <p className="font-bold text-sm text-slate-900">{parent.fullName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-[#00288e]">
                    <span className="material-symbols-outlined text-lg">call</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">{t.parentPhone}</span>
                    <p className="font-bold text-sm text-slate-900">{parent.phone}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-[#00288e]">
                    <span className="material-symbols-outlined text-lg">mail</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">{t.emailLabel}</span>
                    <p className="font-bold text-sm text-slate-900">{parent.email}</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setContactNotice({ idx, text: `${t.callParentMsg} ${parent.fullName}: ${parent.phone}` });
                    setTimeout(() => setContactNotice(null), 4000);
                  }}
                  className="w-full py-2.5 text-[#00288e] font-bold text-xs border-2 border-[#00288e]/20 rounded-xl hover:bg-blue-50 transition-colors active:scale-98"
                >
                  {t.contactParent}
                </button>
                {contactNotice && contactNotice.idx === idx && (
                  <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-center">
                    {contactNotice.text}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: SCOLARITÉ */}
      {activeTab === 'scolarite' && (
        <div className="bg-white rounded-xl p-8 shadow-xs border border-slate-200 text-center">
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-[#00288e]">
            <span className="material-symbols-outlined text-4xl">auto_stories</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">{t.academicPath}</h3>
          <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
            {t.academicSub}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left rtl:text-right max-w-3xl mx-auto">
            <div className="p-4 bg-slate-50 rounded-xl border-t-4 border-[#00288e] border-slate-200">
              <span className="text-xs font-bold text-[#00288e] block uppercase mb-1">
                {t.currentYear}
              </span>
              <p className="text-base font-bold text-slate-800">{academicYear || '2025 - 2026'}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border-t-4 border-teal-600 border-slate-200">
              <span className="text-xs font-bold text-teal-700 block uppercase mb-1">
                {t.mainTeacher}
              </span>
              <p className="text-base font-bold text-slate-800">{mainTeacherName || '—'}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border-t-4 border-indigo-600 border-slate-200">
              <span className="text-xs font-bold text-indigo-700 block uppercase mb-1">
                {t.conduct}
              </span>
              <p className="text-base font-bold text-slate-800">{t.conductExemplary}</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: PAIEMENTS */}
      {activeTab === 'paiements' && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-base">{t.transactionHistory}</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onAddTransaction(student)}
                className="px-3 py-1 bg-[#00288e] text-white text-xs font-bold rounded-lg hover:bg-[#1e40af] transition-all"
              >
                {t.newPayment}
              </button>
              <span className="px-3 py-1 bg-teal-100 text-teal-800 text-xs font-bold rounded-full">
                {t.totalPaidLabel}: {studentTotalPaid.toLocaleString()} {primaryCurrency}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            {student.transactions.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                {t.noPaymentsYet}
              </div>
            ) : (
              <table className="w-full text-left rtl:text-right">
                <thead className="bg-slate-100 text-slate-600 text-xs font-bold uppercase">
                  <tr>
                    <th className="p-4">{t.tableDate}</th>
                    <th className="p-4">{t.tableDescription}</th>
                    <th className="p-4">{t.tableAmount}</th>
                    <th className="p-4">{t.tableMethod}</th>
                    <th className="p-4">{t.tableStatus}</th>
                    <th className="p-4 text-right rtl:text-left">{t.tableAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {student.transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 text-slate-600">{localizeDateLabel(tx.date, currentLang)}</td>
                      <td className="p-4 font-bold text-slate-900">{localizeTxDescription(tx.description, currentLang)}</td>
                      <td className="p-4 font-bold text-slate-800">
                        {tx.amount.toLocaleString()} {tx.currency || '€'}
                      </td>
                      <td className="p-4 text-slate-600">{localizePaymentMethod(tx.paymentMethod, currentLang)}</td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-full border ${
                            tx.status === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : tx.status === 'PARTIAL'
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-rose-100 text-rose-800 border-rose-200'
                          }`}
                        >
                          {tx.status === 'PAID' ? t.paid : tx.status === 'PARTIAL' ? t.partial : t.pending}
                        </span>
                      </td>
                      <td className="p-4 text-right rtl:text-left">
                        <div className="inline-flex items-center gap-1">
                          {onPrintTransaction && (
                            <button
                              type="button"
                              onClick={() => onPrintTransaction(student, tx)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#00288e] hover:bg-blue-50 transition-colors"
                              title={t.generatePdfReceipt}
                            >
                              <span className="material-symbols-outlined text-lg">print</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditTransaction(student, tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#00288e] hover:bg-blue-50 transition-colors"
                            title={t.edit}
                          >
                            <span className="material-symbols-outlined text-lg">edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(student, tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title={t.deletePermanent}
                          >
                            <span className="material-symbols-outlined text-lg">delete_forever</span>
                          </button>
                        </div>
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
  );
};
