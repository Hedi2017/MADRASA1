import React, { useState, useRef, useEffect } from 'react';
import { AppUser, supabase, getAuthRedirectUrl } from '../supabase';
import { SchoolProfile } from '../types';
import { Translations } from '../i18n/translations';
import { compressSchoolLogoFile, SchoolLogoAvatar } from '../utils/schoolLogoHelper';

interface SchoolSettingsPanelProps {
  t: Translations;
  schoolProfile: SchoolProfile;
  user: AppUser;
  onSaveProfile: (updated: Partial<SchoolProfile>) => Promise<void>;
  onLogout: () => void;
}

export const SchoolSettingsPanel: React.FC<SchoolSettingsPanelProps> = ({
  t,
  schoolProfile,
  user,
  onSaveProfile,
  onLogout,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [schoolName, setSchoolName] = useState(schoolProfile.schoolName);
  const [schoolSubtitle, setSchoolSubtitle] = useState(schoolProfile.schoolSubtitle);
  const [schoolLogoUrl, setSchoolLogoUrl] = useState(schoolProfile.schoolLogoUrl);
  const [schoolAddress, setSchoolAddress] = useState(schoolProfile.schoolAddress);
  const [schoolPhone, setSchoolPhone] = useState(schoolProfile.schoolPhone);
  const [schoolEmail, setSchoolEmail] = useState(schoolProfile.schoolEmail);
  const [principalName, setPrincipalName] = useState(schoolProfile.principalName);
  const [academicYear, setAcademicYear] = useState(schoolProfile.academicYear);

  const [isSaving, setIsSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSchoolName(schoolProfile.schoolName);
    setSchoolSubtitle(schoolProfile.schoolSubtitle);
    setSchoolLogoUrl(schoolProfile.schoolLogoUrl);
    setSchoolAddress(schoolProfile.schoolAddress);
    setSchoolPhone(schoolProfile.schoolPhone);
    setSchoolEmail(schoolProfile.schoolEmail);
    setPrincipalName(schoolProfile.principalName);
    setAcademicYear(schoolProfile.academicYear);
  }, [schoolProfile]);

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressSchoolLogoFile(file);
      setSchoolLogoUrl(compressed);
    } catch (err) {
      setErrorMsg((err as Error).message || t.imageProcessError);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim()) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSavedBanner(false);
    try {
      await onSaveProfile({
        schoolName: schoolName.trim(),
        schoolSubtitle: schoolSubtitle.trim(),
        schoolLogoUrl,
        schoolAddress: schoolAddress.trim(),
        schoolPhone: schoolPhone.trim(),
        schoolEmail: schoolEmail.trim(),
        principalName: principalName.trim(),
        academicYear: academicYear.trim(),
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      setErrorMsg((err as Error).message || t.saveError);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user.email) return;
    setErrorMsg(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: getAuthRedirectUrl(),
      });
      if (error) throw error;
      setResetSent(true);
      setTimeout(() => setResetSent(false), 5000);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const isPasswordProvider = user.providerIds.includes('email');

  return (
    <div className="space-y-6">
      {/* School Branding Form */}
      <form
        onSubmit={handleSave}
        className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#00288e]/10 text-[#00288e] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined">domain</span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">{t.schoolBrandingTitle}</h3>
            <p className="text-xs text-slate-500">{t.schoolBrandingSub}</p>
          </div>
        </div>

        {/* Logo Uploader */}
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-white rounded-xl border border-slate-200">
          <SchoolLogoAvatar
            logoUrl={schoolLogoUrl}
            schoolName={schoolName || schoolProfile.schoolName}
            size="lg"
          />
          <div className="flex-1 text-center sm:text-left rtl:sm:text-right space-y-1">
            <p className="text-xs font-bold text-slate-900">{t.schoolLogoLabel}</p>
            <p className="text-[11px] text-slate-500">{t.schoolLogoHint}</p>
            <div className="flex flex-wrap justify-center sm:justify-start rtl:sm:justify-end gap-2 pt-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoFileChange}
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
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg hover:bg-slate-200 transition-colors"
                >
                  {t.schoolLogoRemove}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Receipt Header Preview */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {t.receiptPreviewLabel}
          </p>
          <div className="bg-white p-4 rounded-xl border-2 border-[#00288e]/20 flex justify-between items-start gap-3">
            <div className="flex items-center gap-3">
              <SchoolLogoAvatar
                logoUrl={schoolLogoUrl}
                schoolName={schoolName || t.schoolNameFallback}
                size="md"
              />
              <div>
                <h4 className="text-sm font-extrabold text-[#00288e] uppercase tracking-tight">
                  {schoolName || t.schoolNameFallback}
                </h4>
                <p className="text-[11px] text-slate-500 font-medium">{schoolSubtitle}</p>
                {schoolAddress && (
                  <p className="text-[10px] text-slate-400">{schoolAddress}</p>
                )}
              </div>
            </div>
            <span className="px-2.5 py-1 bg-blue-100 text-[#00288e] text-[10px] font-bold rounded-full shrink-0">
              {t.officialReceipt}
            </span>
          </div>
        </div>

        {/* School Details Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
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
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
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
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.schoolPhoneLabel}
            </label>
            <input
              type="text"
              maxLength={40}
              value={schoolPhone}
              onChange={(e) => setSchoolPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.schoolEmailLabel}
            </label>
            <input
              type="email"
              maxLength={160}
              value={schoolEmail}
              onChange={(e) => setSchoolEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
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
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t.academicYearLabel}
            </label>
            <input
              type="text"
              maxLength={40}
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#00288e]"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        {savedBanner && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-bold flex items-center gap-2">
            <span className="material-symbols-outlined text-base">check_circle</span>
            {t.schoolSettingsSaved}
          </div>
        )}

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-2.5 bg-[#00288e] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-sm">save</span>
          {t.saveSchoolSettings}
        </button>
      </form>

      {/* Account & Security Section */}
      {user.uid === 'demo-admin-local' ? (
        <div className="p-5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{t.accountSecurityTitle}</h3>
            <p className="text-xs text-slate-500">
              Accès libre activé pour les tests — données sauvegardées localement.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase shrink-0">
            Test Libre
          </span>
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t.accountSecurityTitle}</h3>
              <p className="text-xs text-slate-500">
                {t.signedInAs}{' '}
                <span className="font-bold text-slate-800">{user.email}</span>
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
              {isPasswordProvider ? t.emailLabel : 'Google'}
            </span>
          </div>

          {resetSent && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 font-medium">
              {t.authResetSent}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {isPasswordProvider && (
              <button
                type="button"
                onClick={handleSendPasswordReset}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
              >
                {t.sendPasswordReset}
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              {t.logout}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
