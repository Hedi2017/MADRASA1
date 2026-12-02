import React, { useState, useRef } from 'react';
import { SchoolProfile } from '../types';
import { Language, Translations } from '../i18n/translations';
import { compressSchoolLogoFile, SchoolLogoAvatar } from '../utils/schoolLogoHelper';

interface SchoolOnboardingModalProps {
  t: Translations;
  currentLang: Language;
  userEmail: string;
  userName: string;
  initialSchoolName?: string;
  onComplete: (profile: Omit<SchoolProfile, 'id' | 'ownerId'>, includeSampleData: boolean) => Promise<void>;
  onSignOut: () => void;
}

export const SchoolOnboardingModal: React.FC<SchoolOnboardingModalProps> = ({
  t,
  currentLang,
  userEmail,
  userName,
  initialSchoolName = '',
  onComplete,
  onSignOut,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [schoolName, setSchoolName] = useState(initialSchoolName || '');
  const [schoolSubtitle, setSchoolSubtitle] = useState(
    currentLang === 'fr'
      ? "Établissement d'Enseignement & Madrasa"
      : currentLang === 'it'
      ? 'Istituto Scolastico & Madrasa'
      : currentLang === 'ar'
      ? 'مؤسسة تعليمية ومدرسة'
      : 'Educational Institute & School'
  );
  const [schoolLogoUrl, setSchoolLogoUrl] = useState('');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  const [schoolEmail, setSchoolEmail] = useState(userEmail || '');
  const [principalName, setPrincipalName] = useState(userName || '');
  const [academicYear, setAcademicYear] = useState('2025 - 2026');
  const [includeSampleData, setIncludeSampleData] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressSchoolLogoFile(file);
      setSchoolLogoUrl(compressed);
    } catch (err) {
      setErrorMsg((err as Error).message || 'Could not process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim()) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onComplete(
        {
          schoolName: schoolName.trim(),
          schoolSubtitle: schoolSubtitle.trim(),
          schoolLogoUrl,
          schoolAddress: schoolAddress.trim(),
          schoolPhone: schoolPhone.trim(),
          schoolEmail: schoolEmail.trim(),
          principalName: principalName.trim(),
          academicYear: academicYear.trim() || '2025 - 2026',
          preferredLang: currentLang,
        },
        includeSampleData
      );
    } catch (err) {
      setErrorMsg((err as Error).message || 'Failed to save school profile.');
      setIsSaving(false);
    }
  };

  return (
    <div
      dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-gradient-to-br from-[#f8f9ff] via-[#eef2ff] to-[#e0e7ff] flex items-center justify-center p-4 md:p-8"
    >
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl border border-slate-200 p-6 md:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-extrabold text-[#00288e]">
              {t.onboardingTitle}
            </h1>
            <p className="text-xs text-slate-500">{t.onboardingSub}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs font-bold text-slate-500 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors shrink-0"
          >
            {t.logout}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Logo Upload & Preview */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <SchoolLogoAvatar
              logoUrl={schoolLogoUrl}
              schoolName={schoolName || 'MY SCHOOL'}
              size="lg"
            />
            <div className="flex-1 text-center sm:text-left rtl:sm:text-right space-y-1.5">
              <p className="text-xs font-bold text-slate-900">{t.schoolLogoLabel}</p>
              <p className="text-[11px] text-slate-500">{t.schoolLogoHint}</p>
              <div className="flex flex-wrap justify-center sm:justify-start rtl:sm:justify-end gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-[#00288e] text-white text-xs font-bold rounded-lg hover:bg-blue-800 transition-colors flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">upload</span>
                  {t.schoolLogoUpload}
                </button>
                {schoolLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setSchoolLogoUrl('')}
                    className="px-3 py-1.5 bg-white border border-slate-300 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-100"
                  >
                    {t.schoolLogoRemove}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.schoolNameLabel}
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Ex: École Al-Fajr"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.schoolSubtitleLabel}
              </label>
              <input
                type="text"
                maxLength={160}
                value={schoolSubtitle}
                onChange={(e) => setSchoolSubtitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.schoolAddressLabel}
              </label>
              <input
                type="text"
                maxLength={200}
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                placeholder="Ex: 12 Rue de la Paix, Paris"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.schoolPhoneLabel}
              </label>
              <input
                type="tel"
                maxLength={40}
                value={schoolPhone}
                onChange={(e) => setSchoolPhone(e.target.value)}
                placeholder="+33 1 23 45 67 89"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.principalNameLabel}
              </label>
              <input
                type="text"
                maxLength={100}
                value={principalName}
                onChange={(e) => setPrincipalName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t.academicYearLabel}
              </label>
              <input
                type="text"
                maxLength={40}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
              />
            </div>
          </div>

          {/* Seed sample data toggle */}
          <label className="flex items-start gap-3 p-4 rounded-2xl bg-blue-50/70 border border-blue-200 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSampleData}
              onChange={(e) => setIncludeSampleData(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#00288e] focus:ring-[#00288e]"
            />
            <div>
              <p className="text-xs font-bold text-slate-900">{t.onboardingSeedLabel}</p>
              <p className="text-[11px] text-slate-600">{t.onboardingSeedSub}</p>
            </div>
          </label>

          <button
            type="submit"
            disabled={isSaving || !schoolName.trim()}
            className="w-full py-3.5 bg-[#00288e] hover:bg-blue-800 text-white text-sm font-bold rounded-xl shadow-md transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isSaving && (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            <span>{t.onboardingLaunchBtn}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
