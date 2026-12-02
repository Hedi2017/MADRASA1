import React, { useState, useMemo, useEffect } from 'react';
import { Student, Teacher, FinancialReceipt, NotificationItem, SchoolProfile, OFFICIAL_SUBJECTS } from '../types';
import { Language, Translations } from '../i18n/translations';
import { localizeNotification, localizeSubject, normalizeSubjectName } from '../i18n/localizeData';
import { SchoolLogoAvatar } from '../utils/schoolLogoHelper';

// Add Student Modal
interface AddStudentModalProps {
  t: Translations;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newStudentData: Partial<Student>) => void;
}

export const AddStudentModal: React.FC<AddStudentModalProps> = ({ t, isOpen, onClose, onSubmit }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [classGroup, setClassGroup] = useState('6ème A');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName) return;

    onSubmit({
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      classGroup,
      parents: [
        {
          relation: 'Tuteur / Parent',
          fullName: parentName || `${firstName} (${t.primaryParent})`,
          phone: parentPhone || '+39 340 000 0000',
          email: 'contact@family.org',
          isPrimary: true,
        },
      ],
    });

    setFirstName('');
    setLastName('');
    setParentName('');
    setParentPhone('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-[#00288e] flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">person_add</span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.modalAddStudentTitle}</h3>
              <p className="text-xs text-slate-500">{t.modalAddStudentSub}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.firstName}</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Omar"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.lastName}</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Diallo"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.destinationClass}</label>
            <select
              value={classGroup}
              onChange={(e) => setClassGroup(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
            >
              <option value="6ème A">6ème A</option>
              <option value="6ème B">6ème B</option>
              <option value="CM2">CM2</option>
              <option value="4ème Année">4ème Année</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.parentName}</label>
              <input
                type="text"
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="Ahmed Diallo"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.parentPhone}</label>
              <input
                type="tel"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="+39 340 123 4567"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 text-xs font-bold text-white bg-[#00288e] rounded-xl hover:bg-[#1e40af] transition-colors shadow-xs"
            >
              {t.confirmEnrollment}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Attendance Modal ("Pointer")
interface AttendanceModalProps {
  t: Translations;
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const AttendanceModal: React.FC<AttendanceModalProps> = ({ t, isOpen, onClose, students }) => {
  const [selectedClass, setSelectedClass] = useState<string>('6ème A');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.classGroup) set.add(s.classGroup);
    });
    return Array.from(set).sort();
  }, [students]);

  useEffect(() => {
    if (availableClasses.length > 0 && !availableClasses.includes(selectedClass) && selectedClass !== 'Tous') {
      setSelectedClass(availableClasses[0]);
    }
  }, [availableClasses, selectedClass]);

  if (!isOpen) return null;

  const filtered = students.filter(
    (s) => selectedClass === 'Tous' || s.classGroup.toLowerCase() === selectedClass.toLowerCase()
  );

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: prev[id] === undefined ? false : !prev[id] }));
  };

  const handleSaveAttendance = () => {
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  const presentCount = filtered.filter((s) => checkedIds[s.id] !== false).length;
  const absentCount = filtered.length - presentCount;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00288e] text-2xl">check_circle</span>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.modalAttendanceTitle}</h3>
              <p className="text-xs text-slate-500">{presentCount} {t.present.toLowerCase()} • {absentCount} {t.absent.toLowerCase()}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="mb-4">
          <label className="text-xs font-bold text-slate-600 block mb-1">{t.selectClass}</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
          >
            <option value="Tous">{t.all} ({students.length})</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls} ({students.filter((s) => s.classGroup.toLowerCase() === cls.toLowerCase()).length})
              </option>
            ))}
          </select>
        </div>

        <div className="max-h-64 overflow-y-auto space-y-2 mb-5 pr-1">
          {filtered.map((student) => {
            const isPresent = checkedIds[student.id] !== false;
            return (
              <div
                key={student.id}
                onClick={() => toggleCheck(student.id)}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                  isPresent
                    ? 'bg-teal-50/60 border-teal-200 text-teal-900'
                    : 'bg-red-50/60 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img src={student.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                  <div>
                    <p className="text-xs font-bold">{student.fullName}</p>
                    <p className="text-[10px] text-slate-500">{student.matricule}</p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    isPresent ? 'bg-teal-700 text-white' : 'bg-red-600 text-white'
                  }`}
                >
                  {isPresent ? t.present : t.absent}
                </span>
              </div>
            );
          })}
        </div>

        {savedSuccess ? (
          <div className="w-full py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-sm">check</span>
            <span>{t.savedSuccessfully}</span>
          </div>
        ) : (
          <button
            onClick={handleSaveAttendance}
            className="w-full py-2.5 bg-[#00288e] text-white font-bold text-xs rounded-xl hover:bg-[#1e40af] transition-colors"
          >
            {t.validateAttendance}
          </button>
        )}
      </div>
    </div>
  );
};

// Quick Payment / Receipt Modal
interface AddPaymentModalProps {
  t: Translations;
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  onPaymentAdded: (receipt: FinancialReceipt) => void;
}

export const AddPaymentModal: React.FC<AddPaymentModalProps> = ({
  t,
  isOpen,
  onClose,
  students,
  onPaymentAdded,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [amount, setAmount] = useState('150');
  const [method, setMethod] = useState(t.cash);

  useEffect(() => {
    setMethod(t.cash);
  }, [t.cash]);

  useEffect(() => {
    if (students.length > 0 && !students.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === selectedStudentId) || students[0];
    if (!student) return;

    const initials = student.fullName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 4);

    const newReceipt: FinancialReceipt = {
      id: `rec-${Date.now()}`,
      studentName: student.fullName,
      studentInitials: initials,
      matricule: student.matricule,
      amount: parseFloat(amount) || 150,
      currency: '€',
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'CONFIRMED',
    };

    onPaymentAdded(newReceipt);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00288e] text-2xl">
              account_balance_wallet
            </span>
            <h3 className="text-lg font-bold text-slate-900">{t.modalPaymentTitle}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.studentConcerned}</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.matricule} - {s.classGroup})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.amountInEuro}</label>
            <input
              type="number"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.paymentMethod}</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value={t.cash}>{t.cash}</option>
              <option value={t.bankTransfer}>{t.bankTransfer}</option>
              <option value={t.mobileMoney}>{t.mobileMoney}</option>
              <option value={t.check}>{t.check}</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={students.length === 0}
            className="w-full py-2.5 bg-[#00288e] text-white font-bold text-xs rounded-xl hover:bg-[#1e40af] transition-colors mt-2 disabled:opacity-50"
          >
            {t.saveAndGenerateReceipt}
          </button>
        </form>
      </div>
    </div>
  );
};

// PDF Printable Receipt / Bulletin Modal
interface PrintableReceiptModalProps {
  t: Translations;
  currentLang: Language;
  schoolProfile: SchoolProfile;
  isOpen: boolean;
  onClose: () => void;
  receipt?: FinancialReceipt;
  student?: Student;
}

export const PrintableReceiptModal: React.FC<PrintableReceiptModalProps> = ({
  t,
  currentLang,
  schoolProfile,
  isOpen,
  onClose,
  receipt,
  student,
}) => {
  if (!isOpen) return null;

  const studentName = receipt?.studentName || student?.fullName || 'Student';
  const matricule = receipt?.matricule || student?.matricule || 'STD-001';
  const amount = receipt?.amount || 150;
  const currency = receipt?.currency || '€';
  const receiptNum = receipt?.id || `REC-${Math.floor(100000 + Math.random() * 900000)}`;
  const locale =
    currentLang === 'ar' ? 'ar-EG' : currentLang === 'fr' ? 'fr-FR' : currentLang === 'en' ? 'en-GB' : 'it-IT';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-8 shadow-2xl border border-slate-200 relative animate-in zoom-in-95 my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rtl:right-auto rtl:left-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100"
        >
          <span className="material-symbols-outlined">close</span>
        </button>

        {/* Official School Header (SaaS Multi-Tenant Branding) */}
        <div className="border-b-2 border-[#00288e] pb-6 mb-6 flex justify-between items-start gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <SchoolLogoAvatar
              logoUrl={schoolProfile.schoolLogoUrl}
              schoolName={schoolProfile.schoolName}
              size="md"
            />
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#00288e] tracking-tight uppercase truncate">
                {schoolProfile.schoolName}
              </h1>
              <p className="text-xs text-slate-600 font-medium">
                {schoolProfile.schoolSubtitle || t.appSubtitle}
              </p>
              <p className="text-[10px] text-slate-400">
                {[schoolProfile.schoolAddress, schoolProfile.schoolPhone].filter(Boolean).join(' • ') ||
                  schoolProfile.schoolEmail ||
                  'Administration'}
              </p>
            </div>
          </div>
          <div className="text-right rtl:text-left shrink-0">
            <span className="px-3 py-1 bg-blue-100 text-[#00288e] text-xs font-bold rounded-full">
              {t.officialReceipt}
            </span>
            <p className="text-xs text-slate-400 font-mono mt-1">{t.receiptNo} {receiptNum}</p>
          </div>
        </div>

        {/* Receipt details */}
        <div className="space-y-4 mb-8">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">{t.receiptFor}</span>
              <span className="font-bold text-slate-900">{studentName}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">{t.matricule}:</span>
              <span className="font-mono font-bold text-slate-700">{matricule}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">{t.issueDate}</span>
              <span className="font-medium text-slate-700">
                {receipt?.date || new Date().toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>

          <table className="w-full text-xs text-left rtl:text-right border border-slate-200 rounded-lg overflow-hidden">
            <thead className="bg-[#00288e] text-white">
              <tr>
                <th className="p-3">{t.designation}</th>
                <th className="p-3 text-right rtl:text-left">{t.tableAmount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="p-3 text-slate-800 font-medium">
                  {t.tuitionFees}
                </td>
                <td className="p-3 text-right rtl:text-left font-bold text-slate-900">
                  {amount.toLocaleString()} {currency}
                </td>
              </tr>
              <tr className="bg-slate-50/80 font-bold">
                <td className="p-3 text-slate-900">{t.totalPaid}</td>
                <td className="p-3 text-right rtl:text-left text-[#00288e] text-sm">
                  {amount.toLocaleString()} {currency}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="flex justify-between items-center text-[11px] text-slate-500 pt-2">
            <span>
              {t.signature}
              {schoolProfile.principalName ? ` • ${schoolProfile.principalName}` : ''}
            </span>
            <span className="italic">{t.autoGeneratedDoc}</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 pt-4 border-t border-slate-100">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
          >
            {t.close}
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 py-2.5 text-xs font-bold text-white bg-[#00288e] rounded-xl hover:bg-[#1e40af] flex items-center justify-center gap-2 shadow-xs"
          >
            <span className="material-symbols-outlined text-base">print</span>
            {t.printOrDownloadPdf}
          </button>
        </div>
      </div>
    </div>
  );
};

// Planning / Schedule Modal
export const PlanningModal: React.FC<{ t: Translations; isOpen: boolean; onClose: () => void }> = ({
  t,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00288e] text-2xl">calendar_month</span>
            <h3 className="text-lg font-bold text-slate-900">{t.planningTitle}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-3">
          <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-bold text-[#00288e]">08:30 - 10:00</span>
              <span className="text-[10px] bg-blue-200 text-[#00288e] px-2 py-0.5 rounded font-bold">6ème A</span>
            </div>
            <p className="text-xs font-bold text-slate-900">{t.planSubject1}</p>
            <p className="text-[11px] text-slate-500">{t.roomLabel} 102 • Prof. Zahiri</p>
          </div>

          <div className="p-3 bg-teal-50 rounded-xl border border-teal-100">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-bold text-teal-800">10:15 - 11:45</span>
              <span className="text-[10px] bg-teal-200 text-teal-900 px-2 py-0.5 rounded font-bold">6ème B</span>
            </div>
            <p className="text-xs font-bold text-slate-900">{t.planSubject2}</p>
            <p className="text-[11px] text-slate-500">{t.roomLabel} 104 • Prof. Al-Mansoor</p>
          </div>

          <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-bold text-indigo-800">14:00 - 16:00</span>
              <span className="text-[10px] bg-indigo-200 text-indigo-900 px-2 py-0.5 rounded font-bold">CM2</span>
            </div>
            <p className="text-xs font-bold text-slate-900">{t.planSubject3}</p>
            <p className="text-[11px] text-slate-500">{t.roomLabel} 201 • Prof. Kane</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-[#00288e] text-white font-bold text-xs rounded-xl hover:bg-[#1e40af] transition-colors mt-5"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
};

// Notifications Drawer / Modal
export const NotificationsModal: React.FC<{
  t: Translations;
  currentLang?: Language;
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
}> = ({ t, currentLang = 'fr', isOpen, onClose, notifications }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00288e] text-2xl">notifications</span>
            <h3 className="text-lg font-bold text-slate-900">{t.allNotificationsTitle}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {notifications.map((rawNotif) => {
            const notif = localizeNotification(rawNotif, currentLang);
            return (
              <div key={notif.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-bold text-slate-900">{notif.title}</span>
                  <span className="text-[10px] text-slate-400 font-medium">{notif.timeAgo}</span>
                </div>
                <p className="text-xs text-slate-600">{notif.message}</p>
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-[#00288e] text-white font-bold text-xs rounded-xl hover:bg-[#1e40af] transition-colors mt-4"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
};

// Edit Student Modal
interface EditStudentModalProps {
  t: Translations;
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  onSubmit: (updatedStudent: Student) => Promise<void> | void;
  onRequestDelete?: (student: Student) => void;
}

const PRESET_CLASSES = ['6ème A', '6ème B', 'CM2', '4ème Année'];

export const EditStudentModal: React.FC<EditStudentModalProps> = ({
  t,
  isOpen,
  onClose,
  student,
  onSubmit,
  onRequestDelete,
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [matricule, setMatricule] = useState('');
  const [classGroup, setClassGroup] = useState('6ème A');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [birthDate, setBirthDate] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [nationality, setNationality] = useState('');
  const [address, setAddress] = useState('');
  const [attendanceRate, setAttendanceRate] = useState('98');
  const [absencesCount, setAbsencesCount] = useState('0');
  const [tardinessCount, setTardinessCount] = useState('0');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (student && isOpen) {
      setFirstName(student.firstName || '');
      setLastName(student.lastName || '');
      setMatricule(student.matricule || '');
      setClassGroup(student.classGroup || '6ème A');
      setStatus(student.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE');
      setBirthDate(student.birthDate || '');
      setBloodGroup(student.bloodGroup || 'O+');
      setNationality(student.nationality || '');
      setAddress(student.address || '');
      setAttendanceRate(String(student.attendanceRate ?? 98));
      setAbsencesCount(String(student.absencesCount ?? 0));
      setTardinessCount(String(student.tardinessCount ?? 0));
      const primaryParent = student.parents?.[0];
      setParentName(primaryParent?.fullName || '');
      setParentPhone(primaryParent?.phone || '');
      setParentEmail(primaryParent?.email || '');
    }
  }, [student, isOpen]);

  if (!isOpen || !student) return null;

  const classOptions = PRESET_CLASSES.includes(classGroup)
    ? PRESET_CLASSES
    : [classGroup, ...PRESET_CLASSES];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || isSaving) return;

    setIsSaving(true);
    try {
      const existingParents = Array.isArray(student.parents) ? [...student.parents] : [];
      if (existingParents.length > 0) {
        existingParents[0] = {
          ...existingParents[0],
          fullName: parentName.trim() || existingParents[0].fullName,
          phone: parentPhone.trim() || existingParents[0].phone,
          email: parentEmail.trim() || existingParents[0].email,
        };
      } else if (parentName.trim() || parentPhone.trim() || parentEmail.trim()) {
        existingParents.push({
          relation: 'Tuteur / Parent',
          fullName: parentName.trim() || `${firstName.trim()} (${t.primaryParent})`,
          phone: parentPhone.trim() || '+39 340 000 0000',
          email: parentEmail.trim() || 'contact@family.org',
          isPrimary: true,
        });
      }

      const updatedStudent: Student = {
        ...student,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        matricule: matricule.trim() || student.matricule,
        classGroup: classGroup.trim() || '6ème A',
        status,
        birthDate: birthDate.trim(),
        bloodGroup: bloodGroup.trim() || 'O+',
        nationality: nationality.trim(),
        address: address.trim(),
        attendanceRate: Math.min(100, Math.max(0, Number(attendanceRate) || 0)),
        absencesCount: Math.max(0, Math.floor(Number(absencesCount) || 0)),
        tardinessCount: Math.max(0, Math.floor(Number(tardinessCount) || 0)),
        parents: existingParents,
      };

      await onSubmit(updatedStudent);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200 my-8">
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-[#00288e] flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">edit</span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.editStudentTitle}</h3>
              <p className="text-xs text-slate-500">{t.editStudentSub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.firstName}</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.lastName}</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.matricule}</label>
              <input
                type="text"
                required
                value={matricule}
                onChange={(e) => setMatricule(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.destinationClass}</label>
              <select
                value={classGroup}
                onChange={(e) => setClassGroup(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              >
                {classOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.statusLabel}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              >
                <option value="ACTIVE">{t.active}</option>
                <option value="INACTIVE">{t.inactive}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.birthDate}</label>
              <input
                type="text"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.bloodGroup}</label>
              <input
                type="text"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.nationality}</label>
              <input
                type="text"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.address}</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.attendanceRate} (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={attendanceRate}
                onChange={(e) => setAttendanceRate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.absences}</label>
              <input
                type="number"
                min={0}
                value={absencesCount}
                onChange={(e) => setAbsencesCount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.tardiness}</label>
              <input
                type="number"
                min={0}
                value={tardinessCount}
                onChange={(e) => setTardinessCount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase mb-2">{t.primaryParent}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">{t.parentName}</label>
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">{t.parentPhone}</label>
                <input
                  type="tel"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">{t.emailLabel}</label>
                <input
                  type="email"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-4 border-t border-slate-100">
            {onRequestDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestDelete(student);
                }}
                className="px-3.5 py-2.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">delete_forever</span>
                <span>{t.deletePermanent}</span>
              </button>
            )}
            <div className="flex-1 flex gap-2.5 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 text-xs font-bold text-white bg-[#00288e] rounded-xl hover:bg-[#1e40af] transition-colors shadow-xs disabled:opacity-50"
              >
                {t.saveChanges}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit Teacher Modal
interface EditTeacherModalProps {
  t: Translations;
  currentLang: Language;
  isOpen: boolean;
  onClose: () => void;
  teacher: Teacher | null;
  onSubmit: (updatedTeacher: Teacher) => Promise<void> | void;
  onRequestDelete?: (teacher: Teacher) => void;
}

export const EditTeacherModal: React.FC<EditTeacherModalProps> = ({
  t,
  currentLang,
  isOpen,
  onClose,
  teacher,
  onSubmit,
  onRequestDelete,
}) => {
  const [fullName, setFullName] = useState('');
  const [subject, setSubject] = useState<string>(OFFICIAL_SUBJECTS[0]);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [classesInput, setClassesInput] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (teacher && isOpen) {
      setFullName(teacher.fullName || '');
      const normalized = normalizeSubjectName(teacher.subject);
      const isOfficial = (OFFICIAL_SUBJECTS as readonly string[]).includes(normalized);
      setSubject(isOfficial ? normalized : OFFICIAL_SUBJECTS[0]);
      setEmail(teacher.email || '');
      setPhone(teacher.phone || '');
      setClassesInput((teacher.classGroups || []).join(', '));
      setStatus(teacher.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE');
    }
  }, [teacher, isOpen]);

  if (!isOpen || !teacher) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || isSaving) return;

    setIsSaving(true);
    try {
      const parsedClasses = classesInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      const updatedTeacher: Teacher = {
        ...teacher,
        fullName: fullName.trim(),
        subject,
        email: email.trim(),
        phone: phone.trim(),
        classGroups: parsedClasses.length > 0 ? parsedClasses : ['6ème A'],
        status,
      };

      await onSubmit(updatedTeacher);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-[#00288e] flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">edit</span>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t.editTeacherTitle}</h3>
              <p className="text-xs text-slate-500">{t.editTeacherSub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.fullNameRequired}</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.subject}</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              >
                {OFFICIAL_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {localizeSubject(sub, currentLang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.statusLabel}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              >
                <option value="ACTIVE">{t.active}</option>
                <option value="INACTIVE">{t.inactive}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.emailLabel}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">{t.phoneLabel}</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.assignedClassesInput}</label>
            <input
              type="text"
              value={classesInput}
              onChange={(e) => setClassesInput(e.target.value)}
              placeholder="6ème A, 6ème B, CM2"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-4 border-t border-slate-100">
            {onRequestDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestDelete(teacher);
                }}
                className="px-3.5 py-2.5 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">delete_forever</span>
                <span>{t.deletePermanent}</span>
              </button>
            )}
            <div className="flex-1 flex gap-2.5 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 text-xs font-bold text-white bg-[#00288e] rounded-xl hover:bg-[#1e40af] transition-colors shadow-xs disabled:opacity-50"
              >
                {t.saveChanges}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// Confirm Permanent Delete Modal
interface ConfirmDeleteModalProps {
  t: Translations;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  itemType: 'student' | 'teacher';
  itemName: string;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  t,
  isOpen,
  onClose,
  onConfirm,
  itemType,
  itemName,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">delete_forever</span>
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900">{t.confirmDeleteTitle}</h3>
            <p className="text-xs text-slate-600 mt-1">
              {itemType === 'student' ? t.confirmDeleteStudentMsg : t.confirmDeleteTeacherMsg}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 mb-5">
          <p className="text-sm font-bold text-slate-900 truncate">{itemName}</p>
          <p className="text-xs text-rose-700 mt-1">{t.confirmDeleteIrreversible}</p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="flex-1 py-2.5 text-xs font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition-colors flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-base">delete_forever</span>
            <span>{t.deletePermanent}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
