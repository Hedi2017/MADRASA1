import React from 'react';
import { NavigationTab } from '../types';
import { Translations } from '../i18n/translations';

interface NavigationProps {
  t: Translations;
  currentTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
  onLogout?: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  t,
  currentTab,
  onTabChange,
  onLogout,
}) => {
  return (
    <>
      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-40 flex justify-around items-center h-16 px-2 pb-safe bg-white border-t border-slate-200 shadow-lg rounded-t-xl">
        <button
          onClick={() => onTabChange('dashboard')}
          className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition-all duration-150 active:scale-95 ${
            currentTab === 'dashboard'
              ? 'bg-[#1e40af] text-white font-medium'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span
            className={`material-symbols-outlined text-xl ${
              currentTab === 'dashboard' ? 'fill-1' : ''
            }`}
          >
            dashboard
          </span>
          <span className="text-[10px] font-medium tracking-tight mt-0.5">{t.dashboard}</span>
        </button>

        <button
          onClick={() => onTabChange('students')}
          className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition-all duration-150 active:scale-95 ${
            currentTab === 'students' || currentTab === 'student-detail'
              ? 'bg-[#1e40af] text-white font-medium'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span
            className={`material-symbols-outlined text-xl ${
              currentTab === 'students' || currentTab === 'student-detail' ? 'fill-1' : ''
            }`}
          >
            group
          </span>
          <span className="text-[10px] font-medium tracking-tight mt-0.5">{t.students}</span>
        </button>

        <button
          onClick={() => onTabChange('finance')}
          className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition-all duration-150 active:scale-95 ${
            currentTab === 'finance'
              ? 'bg-[#1e40af] text-white font-medium'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span
            className={`material-symbols-outlined text-xl ${
              currentTab === 'finance' ? 'fill-1' : ''
            }`}
          >
            payments
          </span>
          <span className="text-[10px] font-medium tracking-tight mt-0.5">{t.finance}</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('more')}
          className={`flex flex-col items-center justify-center px-3 py-1.5 rounded-xl transition-all duration-150 active:scale-95 ${
            currentTab === 'more' || currentTab === 'teachers' || currentTab === 'exams' || currentTab === 'reports'
              ? 'bg-[#1e40af] text-white font-medium'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span className="material-symbols-outlined text-xl">menu</span>
          <span className="text-[10px] font-medium tracking-tight mt-0.5">{t.more}</span>
        </button>
      </nav>

      {/* Desktop Navigation Sidebar Rail */}
      <aside className="hidden md:flex fixed top-16 h-[calc(100vh-64px)] w-20 flex-col items-center py-6 bg-[#eff4ff] border-r border-slate-200 z-30 ltr:left-0 rtl:right-0">
        <div className="flex flex-col gap-6">
          <button
            onClick={() => onTabChange('dashboard')}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all ${
              currentTab === 'dashboard'
                ? 'bg-[#00288e] text-white shadow-md shadow-blue-900/20'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
            title={t.dashboard}
          >
            <span
              className={`material-symbols-outlined text-2xl ${
                currentTab === 'dashboard' ? 'fill-1' : ''
              }`}
            >
              dashboard
            </span>
          </button>

          <button
            onClick={() => onTabChange('students')}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all ${
              currentTab === 'students' || currentTab === 'student-detail'
                ? 'bg-[#00288e] text-white shadow-md shadow-blue-900/20'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
            title={t.manageStudents}
          >
            <span
              className={`material-symbols-outlined text-2xl ${
                currentTab === 'students' || currentTab === 'student-detail' ? 'fill-1' : ''
              }`}
            >
              group
            </span>
          </button>

          <button
            onClick={() => onTabChange('teachers')}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all ${
              currentTab === 'teachers'
                ? 'bg-[#00288e] text-white shadow-md shadow-blue-900/20'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
            title={t.teachersTab}
          >
            <span
              className={`material-symbols-outlined text-2xl ${
                currentTab === 'teachers' ? 'fill-1' : ''
              }`}
            >
              co_present
            </span>
          </button>

          <button
            onClick={() => onTabChange('exams')}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all ${
              currentTab === 'exams'
                ? 'bg-[#00288e] text-white shadow-md shadow-blue-900/20'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
            title={t.examsTab}
          >
            <span
              className={`material-symbols-outlined text-2xl ${
                currentTab === 'exams' ? 'fill-1' : ''
              }`}
            >
              menu_book
            </span>
          </button>

          <button
            onClick={() => onTabChange('finance')}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all ${
              currentTab === 'finance'
                ? 'bg-[#00288e] text-white shadow-md shadow-blue-900/20'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
            title={t.financeOverview}
          >
            <span
              className={`material-symbols-outlined text-2xl ${
                currentTab === 'finance' ? 'fill-1' : ''
              }`}
            >
              payments
            </span>
          </button>

          <button
            onClick={() => onTabChange('reports')}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all ${
              currentTab === 'reports'
                ? 'bg-[#00288e] text-white shadow-md shadow-blue-900/20'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
            title={t.reportsTitle}
          >
            <span
              className={`material-symbols-outlined text-2xl ${
                currentTab === 'reports' ? 'fill-1' : ''
              }`}
            >
              bar_chart
            </span>
          </button>

          <button
            onClick={() => onTabChange('more')}
            className={`w-12 h-12 flex flex-col items-center justify-center rounded-xl transition-all ${
              currentTab === 'more'
                ? 'bg-[#00288e] text-white shadow-md shadow-blue-900/20'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
            title={t.settingsTitle}
          >
            <span className="material-symbols-outlined text-2xl">settings</span>
          </button>
        </div>

        <div className="mt-auto">
          <button
            onClick={() => {
              if (onLogout) onLogout();
            }}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-red-100 text-red-700 hover:bg-red-600 hover:text-white transition-all active:scale-95"
            title={t.logout}
          >
            <span className="material-symbols-outlined text-lg">logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};
