import React from 'react';
import { AppUser } from '../supabase';
import { SchoolProfile } from '../types';
import { Language, Translations } from '../i18n/translations';
import { SchoolLogoAvatar, getSchoolInitials } from '../utils/schoolLogoHelper';

interface HeaderProps {
  t: Translations;
  currentLang: Language;
  schoolProfile: SchoolProfile;
  user: AppUser;
  onLanguageChange: (lang: Language) => void;
  onSearchClick?: () => void;
  onNotificationsClick?: () => void;
  onOpenExcelImport?: () => void;
  unreadCount?: number;
  onAdminProfileClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  currentLang,
  schoolProfile,
  user,
  onLanguageChange,
  onSearchClick,
  onNotificationsClick,
  onOpenExcelImport,
  unreadCount = 0,
  onAdminProfileClick,
}) => {
  const userInitials = getSchoolInitials(user.displayName || user.email || 'AD');

  return (
    <header className="fixed top-0 left-0 w-full z-40 flex items-center justify-between px-4 md:px-8 h-16 bg-white shadow-xs border-b border-slate-200">
      <div
        onClick={onAdminProfileClick}
        className="flex items-center gap-3 cursor-pointer group min-w-0"
        title={t.schoolBrandingTitle}
      >
        <SchoolLogoAvatar
          logoUrl={schoolProfile.schoolLogoUrl}
          schoolName={schoolProfile.schoolName}
          size="sm"
        />
        <div className="min-w-0">
          <h1 className="font-bold text-sm md:text-lg text-[#00288e] tracking-tight uppercase leading-none truncate group-hover:underline">
            {schoolProfile.schoolName}
          </h1>
          <span className="text-[10px] text-slate-500 font-medium hidden sm:inline-block truncate max-w-[260px]">
            {schoolProfile.schoolSubtitle || t.appSubtitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Language Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
          <button
            onClick={() => onLanguageChange('it')}
            className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 ${
              currentLang === 'it'
                ? 'bg-[#00288e] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Italiano"
          >
            🇮🇹 <span className="hidden sm:inline">IT</span>
          </button>
          <button
            onClick={() => onLanguageChange('fr')}
            className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 ${
              currentLang === 'fr'
                ? 'bg-[#00288e] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Français"
          >
            🇫🇷 <span className="hidden sm:inline">FR</span>
          </button>
          <button
            onClick={() => onLanguageChange('en')}
            className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 ${
              currentLang === 'en'
                ? 'bg-[#00288e] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="English"
          >
            🇬🇧 <span className="hidden sm:inline">EN</span>
          </button>
          <button
            onClick={() => onLanguageChange('ar')}
            className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-all flex items-center gap-1 ${
              currentLang === 'ar'
                ? 'bg-[#00288e] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="العربية"
          >
            🇸🇦 <span className="hidden sm:inline">AR</span>
          </button>
        </div>

        {onOpenExcelImport && (
          <button
            onClick={onOpenExcelImport}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 transition-all text-xs font-bold active:scale-95 shadow-2xs"
            title={t.importExcel}
          >
            <span className="material-symbols-outlined text-sm text-emerald-700">upload_file</span>
            <span className="hidden lg:inline">{t.importExcel}</span>
          </button>
        )}

        <button
          onClick={onSearchClick}
          className="p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-600 relative active:scale-95 hidden sm:flex"
          title={t.searchStudentPlaceholder}
        >
          <span className="material-symbols-outlined">search</span>
        </button>

        <button
          onClick={onNotificationsClick}
          className="p-2 rounded-full hover:bg-slate-100 transition-colors text-slate-600 relative active:scale-95"
          title={t.recentNotifications}
        >
          <span className="material-symbols-outlined">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-white"></span>
          )}
        </button>

        <div
          onClick={onAdminProfileClick}
          className="h-9 w-9 rounded-full bg-[#dde1ff] flex items-center justify-center text-[#00288e] text-xs font-bold overflow-hidden cursor-pointer ring-2 ring-slate-100 hover:ring-[#00288e] transition-all shrink-0"
          title={user.email || user.displayName || t.settingsTitle}
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Admin'}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{userInitials}</span>
          )}
        </div>
      </div>
    </header>
  );
};
