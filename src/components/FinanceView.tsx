import React, { useState, useMemo } from 'react';
import { FinancialReceipt, PaymentTransaction } from '../types';
import { Language, Translations } from '../i18n/translations';
import {
  localizeCategory,
  localizeDateLabel,
  localizeExpenseDescription,
  localizePaymentMethod,
} from '../i18n/localizeData';
import { INITIAL_LEDGER } from '../data/mockData';
import { exportFinanceToExcel } from '../utils/excelExporter';

interface FinanceViewProps {
  t: Translations;
  currentLang?: Language;
  receipts: FinancialReceipt[];
  onGeneratePdfReceipt: (receipt?: FinancialReceipt) => void;
  onAddPayment: () => void;
  onOpenExcelImport?: () => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  t,
  currentLang = 'fr',
  receipts,
  onGeneratePdfReceipt,
  onAddPayment,
  onOpenExcelImport,
}) => {
  const [searchMatricule, setSearchMatricule] = useState<string>('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('');
  const [subTab, setSubTab] = useState<'revenues' | 'expenses'>('revenues');

  // Ledger state
  const [expenses, setExpenses] = useState<PaymentTransaction[]>(INITIAL_LEDGER);
  const [showExpenseForm, setShowExpenseForm] = useState(false);

  // Expense Form States
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('Salaires');
  const [expenseMethod, setExpenseMethod] = useState('Virement');

  // Calculations
  const totalRevenues = receipts.reduce((sum, r) => sum + r.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const balance = totalRevenues - totalExpenses;

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseDesc.trim() || !expenseAmount) return;

    const newExpense: PaymentTransaction = {
      id: `led-new-${Date.now()}`,
      date: t.todayLabel,
      description: expenseDesc,
      amount: parseFloat(expenseAmount),
      currency: '€',
      paymentMethod: expenseMethod,
      status: 'PAID',
      type: 'EXPENSE',
      category: expenseCategory,
    };

    setExpenses((prev) => [newExpense, ...prev]);
    setShowExpenseForm(false);
    setExpenseDesc('');
    setExpenseAmount('');
  };

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      const matchesSearch =
        r.matricule.toLowerCase().includes(searchMatricule.toLowerCase()) ||
        r.studentName.toLowerCase().includes(searchMatricule.toLowerCase()) ||
        r.id.toLowerCase().includes(searchMatricule.toLowerCase());

      const matchesStatus =
        selectedStatusFilter === 'all' || r.status === selectedStatusFilter;

      const matchesDate =
        !selectedDateFilter || r.date.startsWith(selectedDateFilter);

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [receipts, searchMatricule, selectedStatusFilter, selectedDateFilter]);

  const hasActiveFilters = searchMatricule !== '' || selectedStatusFilter !== 'all' || selectedDateFilter !== '';

  const handleResetFilters = () => {
    setSearchMatricule('');
    setSelectedStatusFilter('all');
    setSelectedDateFilter('');
  };

  const renderReceiptStatus = (status: FinancialReceipt['status']) => {
    if (status === 'PARTIAL') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200">
          {t.partial}
        </span>
      );
    }
    if (status === 'PENDING') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
          {t.pending}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-200">
        {t.confirmed}
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Search & Global Actions */}
      <section className="bg-white p-5 rounded-2xl border border-slate-200">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-1/2 lg:w-5/12">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 rtl:left-auto rtl:right-3">
              badge
            </span>
            <input
              type="text"
              value={searchMatricule}
              onChange={(e) => setSearchMatricule(e.target.value)}
              placeholder={t.searchMatriculePlaceholder}
              className="w-full pl-10 pr-4 rtl:pr-10 rtl:pl-4 py-2.5 rounded-lg border border-slate-200 focus:outline-hidden focus:border-[#00288e] text-sm"
            />
            {searchMatricule && (
              <button
                onClick={() => setSearchMatricule('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 rtl:right-auto rtl:left-3"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            )}
          </div>

          <div className="flex gap-2.5 w-full md:w-auto flex-wrap">
            {subTab === 'revenues' ? (
              <>
                <button
                  onClick={() => exportFinanceToExcel(filteredReceipts, undefined, currentLang)}
                  className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg font-bold text-xs active:scale-95 transition-all shadow-2xs"
                  title={t.exportFinanceTooltip}
                >
                  <span className="material-symbols-outlined text-lg text-emerald-700">file_download</span>
                  <span>{t.exportExcel}</span>
                </button>

                {onOpenExcelImport && (
                  <button
                    onClick={onOpenExcelImport}
                    className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg font-bold text-xs active:scale-95 transition-all hover:bg-emerald-100 shadow-2xs"
                    title={t.importFinanceTooltip}
                  >
                    <span className="material-symbols-outlined text-lg text-emerald-700">upload_file</span>
                    <span>{t.importExcel}</span>
                  </button>
                )}

                <button
                  onClick={() => onGeneratePdfReceipt()}
                  className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-[#00288e] text-white rounded-lg font-bold text-xs active:scale-95 transition-all hover:bg-blue-800 shadow-xs"
                >
                  <span className="material-symbols-outlined text-lg">picture_as_pdf</span>
                  {t.generatePdfReceipt}
                </button>

                <button
                  onClick={onAddPayment}
                  className="p-2.5 bg-emerald-50 text-emerald-800 rounded-lg border border-emerald-200 hover:bg-emerald-100 transition-colors active:scale-95 flex items-center justify-center"
                  title={t.addPayment}
                >
                  <span className="material-symbols-outlined text-xl">add_circle</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowExpenseForm(!showExpenseForm)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-xs active:scale-95 transition-all shadow-xs"
              >
                <span className="material-symbols-outlined text-lg">receipt_long</span>
                {t.addExpense}
              </button>
            )}
          </div>
        </div>

        {/* Filter controls: Status, Date, Reset */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
            <span className="material-symbols-outlined text-base text-[#00288e]">filter_alt</span>
            <span>{t.filterByStatus} & {t.filterByDate}:</span>
          </div>

          <div className="flex items-center gap-1">
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 focus:outline-none focus:border-[#00288e]"
            >
              <option value="all">{t.filterByStatus}: {t.all}</option>
              <option value="CONFIRMED">{t.confirmed}</option>
              <option value="PARTIAL">{t.partial}</option>
              <option value="PENDING">{t.pending}</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <label className="text-slate-500 font-medium">{t.filterByDate}:</label>
            <input
              type="date"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50 focus:outline-none focus:border-[#00288e]"
            />
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 font-semibold transition-colors flex items-center gap-1 ml-auto rtl:ml-0 rtl:mr-auto"
              title={t.resetFilters}
            >
              <span className="material-symbols-outlined text-sm">filter_alt_off</span>
              <span>{t.resetFilters}</span>
            </button>
          )}
        </div>
      </section>

      {/* Accounting Ledgers Bento Stats */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Revenues */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 relative overflow-hidden group">
          <div className="absolute top-2 right-2 p-3 opacity-10 group-hover:scale-110 transition-transform text-[#00288e] rtl:right-auto rtl:left-2">
            <span className="material-symbols-outlined text-5xl">account_balance_wallet</span>
          </div>
          <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
            {t.ledgerRevenues} (A)
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600">+{totalRevenues.toLocaleString()}</span>
            <span className="text-sm font-bold text-emerald-600/70">€</span>
          </div>
          <div className="mt-3 flex items-center text-teal-700 gap-1 text-xs font-semibold">
            <span className="material-symbols-outlined text-base">trending_up</span>
            <span>{t.vsLastMonth}</span>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 relative overflow-hidden group">
          <div className="absolute top-2 right-2 p-3 opacity-10 group-hover:scale-110 transition-transform text-red-600 rtl:right-auto rtl:left-2">
            <span className="material-symbols-outlined text-5xl">payments</span>
          </div>
          <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
            {t.ledgerExpenses} (B)
          </h3>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-red-600">-{totalExpenses.toLocaleString()}</span>
            <span className="text-sm font-bold text-red-600/70">€</span>
          </div>
          <div className="mt-3 flex items-center text-slate-500 gap-1 text-xs font-medium">
            <span className="material-symbols-outlined text-base">receipt_long</span>
            <span>{t.salariesSuppliesMgmt}</span>
          </div>
        </div>

        {/* Net Cashflow Margin */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 relative overflow-hidden group">
          <div className="absolute top-2 right-2 p-3 opacity-10 group-hover:scale-110 transition-transform text-indigo-700 rtl:right-auto rtl:left-2">
            <span className="material-symbols-outlined text-5xl">balance</span>
          </div>
          <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">
            {t.netCashMarginLabel}
          </h3>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold ${balance >= 0 ? 'text-[#00288e]' : 'text-rose-600'}`}>
              {balance >= 0 ? '+' : ''}{balance.toLocaleString()}
            </span>
            <span className="text-sm font-bold text-slate-500">€</span>
          </div>
          <div className={`mt-3 flex items-center gap-1 text-xs font-semibold ${balance >= 0 ? 'text-indigo-700' : 'text-rose-600'}`}>
            <span className="material-symbols-outlined text-base">{balance >= 0 ? 'check_circle' : 'warning'}</span>
            <span>{balance >= 0 ? t.positiveCashMargin : t.negativeCashMargin}</span>
          </div>
        </div>
      </section>

      {/* Subtab Toggle */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => { setSubTab('revenues'); setShowExpenseForm(false); }}
          className={`pb-3 font-bold text-sm transition-all relative ${
            subTab === 'revenues'
              ? 'text-[#00288e] border-b-2 border-[#00288e]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          {t.ledgerRevenues} ({receipts.length})
        </button>
        <button
          onClick={() => { setSubTab('expenses'); }}
          className={`pb-3 font-bold text-sm transition-all relative ${
            subTab === 'expenses'
              ? 'text-[#00288e] border-b-2 border-[#00288e]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          {t.ledgerExpenses} ({expenses.length})
        </button>
      </div>

      {/* Expense Addition Card */}
      {showExpenseForm && (
        <form
          onSubmit={handleAddExpense}
          className="bg-white p-5 rounded-2xl border-2 border-red-200 shadow-xs space-y-4 max-w-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="material-symbols-outlined text-red-600">add_card</span>
              {t.addExpense}
            </span>
            <button
              type="button"
              onClick={() => setShowExpenseForm(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.expenseDescLabel}</label>
              <input
                type="text"
                required
                placeholder={t.expenseDescPlaceholder}
                value={expenseDesc}
                onChange={(e) => setExpenseDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.amountInEuro} *</label>
              <input
                type="number"
                required
                min="1"
                placeholder="250"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.expenseCategory}</label>
              <select
                value={expenseCategory}
                onChange={(e) => setExpenseCategory(e.target.value)}
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200"
              >
                <option value="Salaires">{t.catSalaries}</option>
                <option value="Fournitures">{t.catSupplies}</option>
                <option value="Services">{t.catUtilities}</option>
                <option value="Maintenance">{t.catMaintenance}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.paymentMethod}</label>
              <select
                value={expenseMethod}
                onChange={(e) => setExpenseMethod(e.target.value)}
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200"
              >
                <option value="Virement">{t.bankTransfer}</option>
                <option value="Espèces">{t.cash}</option>
                <option value="Check">{t.check}</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowExpenseForm(false)}
              className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-700"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg"
            >
              {t.addExpense}
            </button>
          </div>
        </form>
      )}

      {/* Dynamic Content Lists */}
      {subTab === 'revenues' ? (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="font-bold text-slate-900 text-base">{t.todaysReceipts}</h2>
            <p className="text-xs text-slate-500">{t.todaysReceiptsSub}</p>
          </div>

          <div className="overflow-x-auto">
            {filteredReceipts.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                {t.noStudentsFound}
              </div>
            ) : (
              <table className="w-full text-left rtl:text-right">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase border-b border-slate-200">
                    <th className="px-5 py-3">{t.tableDescription}</th>
                    <th className="px-5 py-3">{t.matricule}</th>
                    <th className="px-5 py-3">{t.tableAmount}</th>
                    <th className="px-5 py-3">{t.tableDate}</th>
                    <th className="px-5 py-3">{t.tableStatus}</th>
                    <th className="px-5 py-3 text-right rtl:text-left">{t.tableAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredReceipts.map((rc) => (
                    <tr key={rc.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-[#00288e] flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {rc.studentInitials}
                          </div>
                          <span className="font-bold text-slate-900">{rc.studentName}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{rc.matricule}</td>
                      <td className="px-5 py-3.5 font-bold text-emerald-600">+{rc.amount} €</td>
                      <td className="px-5 py-3.5 text-slate-500 text-xs">{localizeDateLabel(rc.date, currentLang)}</td>
                      <td className="px-5 py-3.5">
                        {renderReceiptStatus(rc.status)}
                      </td>
                      <td className="px-5 py-3.5 text-right rtl:text-left">
                        <button
                          onClick={() => onGeneratePdfReceipt(rc)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#00288e] hover:bg-blue-50 transition-colors"
                          title={t.generatePdfReceipt}
                        >
                          <span className="material-symbols-outlined text-lg">print</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="font-bold text-slate-900 text-base">{t.ledgerExpenses}</h2>
            <p className="text-xs text-slate-500">{t.expensesHistorySub}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase border-b border-slate-200">
                  <th className="px-5 py-3">{t.tableDescription}</th>
                  <th className="px-5 py-3">{t.expenseCategory}</th>
                  <th className="px-5 py-3">{t.tableAmount}</th>
                  <th className="px-5 py-3">{t.tableDate}</th>
                  <th className="px-5 py-3">{t.tableMethod}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {localizeExpenseDescription(exp.description, currentLang)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
                        {localizeCategory(exp.category, currentLang, t.expenseDefaultTag)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-red-600">-{exp.amount} €</td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">{localizeDateLabel(exp.date, currentLang)}</td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs font-medium">
                      {localizePaymentMethod(exp.paymentMethod, currentLang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
