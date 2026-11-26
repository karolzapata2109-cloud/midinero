/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Minus,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { Transaction, TransactionType } from './types';
import { TransactionModal } from './components/TransactionModal';

const STORAGE_KEY = 'mi_dinero_transactions_v1';

function getLocalISODate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    type: 'income',
    amount: 1850.0,
    description: 'Salario mensual',
    category: 'Salario',
    date: getLocalISODate(0),
    createdAt: 3,
  },
  {
    id: 'tx-2',
    type: 'expense',
    amount: 245.5,
    description: 'Compras del supermercado',
    category: 'Alimentación',
    date: getLocalISODate(0),
    createdAt: 2,
  },
  {
    id: 'tx-3',
    type: 'expense',
    amount: 154.5,
    description: 'Electricidad e internet',
    category: 'Servicios',
    date: getLocalISODate(-1),
    createdAt: 1,
  },
];

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatCurrency(value: number): string {
  const rounded = roundCurrency(value);
  const absolute = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absolute);
  return rounded < 0 ? `-$${formatted}` : `$${formatted}`;
}

function resolveSortableISODate(rawDate: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) return rawDate;
  const normalized = rawDate.trim().toLowerCase();
  if (normalized.startsWith('hoy')) return getLocalISODate(0);
  if (normalized.startsWith('ayer')) return getLocalISODate(-1);
  return '0000-00-00';
}

function getCreatedTimestamp(item: Transaction): number {
  if (typeof item.createdAt === 'number') return item.createdAt;
  const match = item.id.match(/(\d+)$/);
  return match ? Number(match[1]) : 0;
}

function formatTransactionDate(rawDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return rawDate;
  }
  if (rawDate === getLocalISODate(0)) return 'Hoy';
  if (rawDate === getLocalISODate(-1)) return 'Ayer';

  const [year, month, day] = rawDate.split('-').map(Number);
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fall back to default starter entries
    }
    return INITIAL_TRANSACTIONS;
  });

  const [hideBalances, setHideBalances] = useState(false);
  const [filter, setFilter] = useState<'all' | TransactionType>('all');
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: TransactionType;
  }>({
    isOpen: false,
    type: 'income',
  });
  const [feedback, setFeedback] = useState<{
    id: number;
    title: string;
    detail: string;
    tone: 'income' | 'expense' | 'neutral';
  } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // Ignore storage quota errors
    }
  }, [transactions]);

  const { totalIncome, totalExpense, balance, expenseRatio } = useMemo(() => {
    const income = roundCurrency(
      transactions
        .filter((t) => t.type === 'income')
        .reduce((acc, item) => acc + item.amount, 0)
    );
    const expense = roundCurrency(
      transactions
        .filter((t) => t.type === 'expense')
        .reduce((acc, item) => acc + item.amount, 0)
    );
    const currentBalance = roundCurrency(income - expense);
    const ratio =
      income > 0 ? Math.min(100, Math.round((expense / income) * 100)) : expense > 0 ? 100 : 0;

    return {
      totalIncome: income,
      totalExpense: expense,
      balance: currentBalance,
      expenseRatio: ratio,
    };
  }, [transactions]);

  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a, b) => {
      const dateCompare = resolveSortableISODate(b.date).localeCompare(
        resolveSortableISODate(a.date)
      );
      if (dateCompare !== 0) return dateCompare;
      return getCreatedTimestamp(b) - getCreatedTimestamp(a);
    });
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (filter === 'all') return sortedTransactions;
    return sortedTransactions.filter((item) => item.type === filter);
  }, [sortedTransactions, filter]);

  const displayAmount = (value: number, prefix = '') => {
    if (hideBalances) return '••••••';
    if (prefix && value > 0) return `${prefix}${formatCurrency(value)}`;
    return formatCurrency(value);
  };

  const handleOpenModal = (type: TransactionType) => {
    setModalState({ isOpen: true, type });
  };

  const handleSaveTransaction = (data: {
    type: TransactionType;
    amount: number;
    description: string;
    category: string;
    date: string;
  }) => {
    const timestamp = Date.now();
    const newTransaction: Transaction = {
      id: `tx-${timestamp}`,
      type: data.type,
      amount: roundCurrency(data.amount),
      description: data.description,
      category: data.category,
      date: data.date,
      createdAt: timestamp,
    };

    setTransactions((prev) => [newTransaction, ...prev]);
    setFeedback({
      id: timestamp,
      tone: data.type,
      title:
        data.type === 'income'
          ? 'Ingreso registrado correctamente'
          : 'Gasto registrado correctamente',
      detail: `${data.description} · ${data.type === 'income' ? '+' : '-'}${formatCurrency(data.amount)}`,
    });
  };

  const handleDeleteTransaction = (transaction: Transaction) => {
    setTransactions((prev) => prev.filter((item) => item.id !== transaction.id));
    setFeedback({
      id: Date.now(),
      tone: 'neutral',
      title: 'Movimiento eliminado',
      detail: `${transaction.description} · Totales actualizados`,
    });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col">
      {/* Compact Sticky App Header */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#F6F7F9]/90 backdrop-blur-md border-b border-[#E5E8EE]/80">
        <div className="max-w-5xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-xl bg-[#0F3D3E] text-white flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Wallet className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0">
              Mi Dinero
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setHideBalances((prev) => !prev)}
            aria-pressed={hideBalances}
            aria-label={hideBalances ? 'Mostrar montos' : 'Ocultar montos'}
            className="min-h-[44px] px-3 rounded-xl text-sm font-medium text-[#4B5563] hover:text-[#111827] hover:bg-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D3E]"
          >
            {hideBalances ? (
              <>
                <Eye className="w-4 h-4" />
                <span>Mostrar</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Ocultar</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Primary Column: Available Balance Card & Quick Actions */}
          <div className="lg:col-span-5 space-y-5">
            {/* Available Balance Hero Card */}
            <section
              aria-label="Saldo disponible"
              className={`rounded-3xl text-white p-6 sm:p-7 transition-colors duration-200 ${
                balance < 0
                  ? 'bg-[#6B1D28] shadow-[0_12px_32px_-12px_rgba(107,29,40,0.4)]'
                  : 'bg-[#0F3D3E] shadow-[0_12px_32px_-12px_rgba(15,61,62,0.35)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-white/85">Saldo disponible</p>
                <span className="text-xs font-medium text-white/75 whitespace-nowrap">
                  {balance < 0 ? 'Saldo negativo' : 'Resumen actual'}
                </span>
              </div>

              <p className="mt-3 font-display text-4xl sm:text-[2.65rem] font-bold tracking-tight tabular-nums leading-none">
                {displayAmount(balance)}
              </p>

              {/* Subtle Expense Ratio Bar */}
              <div className="mt-6 pt-5 border-t border-white/15">
                <div className="flex items-center justify-between text-xs text-white/80 mb-2">
                  <span>
                    {balance < 0
                      ? 'Los gastos superan tus ingresos'
                      : 'Gastos sobre ingresos'}
                  </span>
                  <span className="tabular-nums font-medium text-white">
                    {hideBalances ? '••%' : `${expenseRatio}%`}
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={expenseRatio}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Porcentaje de ingresos gastados"
                >
                  <div
                    className={`h-full rounded-full transition-transform duration-300 origin-left ${
                      balance < 0 ? 'bg-[#FDA4AF]' : 'bg-[#6EE7B7]'
                    }`}
                    style={{
                      transform: `scaleX(${expenseRatio / 100})`,
                    }}
                  />
                </div>
              </div>
            </section>

            {/* Primary Action Buttons */}
            <section aria-label="Acciones rápidas" className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleOpenModal('income')}
                className="min-h-[54px] px-3 sm:px-4 py-3.5 rounded-2xl bg-[#0E7C5B] hover:bg-[#0B664B] active:scale-[0.98] text-white font-semibold text-[13px] sm:text-[15px] inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7C5B]"
              >
                <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                <span>Registrar ingreso</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenModal('expense')}
                className="min-h-[54px] px-3 sm:px-4 py-3.5 rounded-2xl bg-white hover:bg-[#FDF0F1] active:scale-[0.98] text-[#C83E4D] border border-[#E5E8EE] hover:border-[#F2CDD1] font-semibold text-[13px] sm:text-[15px] inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
              >
                <Minus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                <span>Registrar gasto</span>
              </button>
            </section>
          </div>

          {/* Secondary Column: 3 Key Indicators + Recent Activity */}
          <div className="lg:col-span-7 space-y-6">
            {/* Three Indicators: Ingresos, Gastos, Saldo */}
            <section aria-labelledby="indicators-heading">
              <div className="flex items-baseline justify-between mb-3">
                <h2
                  id="indicators-heading"
                  className="font-display text-base font-bold text-[#111827]"
                >
                  Indicadores
                </h2>
                <span className="text-xs text-[#6B7280]">
                  {transactions.length}{' '}
                  {transactions.length === 1 ? 'movimiento' : 'movimientos'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Indicator 1: Ingresos */}
                <article className="rounded-2xl bg-white border border-[#E5E8EE] p-4 flex sm:flex-col items-center sm:items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl bg-[#EAF6F1] text-[#0E7C5B] flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <ArrowDownLeft className="w-4 h-4" strokeWidth={2.3} />
                    </div>
                    <span className="text-sm font-medium text-[#4B5563]">
                      Ingresos
                    </span>
                  </div>
                  <p className="font-display text-lg sm:text-xl font-bold tabular-nums text-[#0E7C5B]">
                    {displayAmount(totalIncome, '+')}
                  </p>
                </article>

                {/* Indicator 2: Gastos */}
                <article className="rounded-2xl bg-white border border-[#E5E8EE] p-4 flex sm:flex-col items-center sm:items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl bg-[#FDF0F1] text-[#C83E4D] flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <ArrowUpRight className="w-4 h-4" strokeWidth={2.3} />
                    </div>
                    <span className="text-sm font-medium text-[#4B5563]">
                      Gastos
                    </span>
                  </div>
                  <p className="font-display text-lg sm:text-xl font-bold tabular-nums text-[#C83E4D]">
                    {displayAmount(totalExpense, '-')}
                  </p>
                </article>

                {/* Indicator 3: Saldo */}
                <article className="rounded-2xl bg-white border border-[#E5E8EE] p-4 flex sm:flex-col items-center sm:items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl bg-[#EBF2F2] text-[#0F3D3E] flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <Wallet className="w-4 h-4" strokeWidth={2.2} />
                    </div>
                    <span className="text-sm font-medium text-[#4B5563]">
                      Saldo
                    </span>
                  </div>
                  <p
                    className={`font-display text-lg sm:text-xl font-bold tabular-nums ${
                      balance < 0 ? 'text-[#C83E4D]' : 'text-[#111827]'
                    }`}
                  >
                    {displayAmount(balance)}
                  </p>
                </article>
              </div>
            </section>

            {/* Transaction History Module */}
            <section aria-labelledby="activity-heading">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <h2
                  id="activity-heading"
                  className="font-display text-base font-bold text-[#111827]"
                >
                  Historial de movimientos
                </h2>

                <div
                  className="inline-flex items-center p-1 rounded-xl bg-[#ECEFF3]"
                  role="tablist"
                  aria-label="Filtrar movimientos"
                >
                  {(
                    [
                      { key: 'all', label: 'Todos' },
                      { key: 'income', label: 'Ingresos' },
                      { key: 'expense', label: 'Gastos' },
                    ] as const
                  ).map((tab) => {
                    const active = filter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFilter(tab.key)}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D3E] ${
                          active
                            ? 'bg-white text-[#111827] shadow-xs'
                            : 'text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#E5E8EE] overflow-hidden">
                {filteredTransactions.length === 0 ? (
                  <div className="px-6 py-10 text-center">
                    <p className="text-sm font-medium text-[#374151]">
                      No hay movimientos registrados
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280]">
                      Usa los botones de arriba para agregar tu primer ingreso o gasto.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F0F2F5]">
                    {filteredTransactions.map((item) => {
                      const isIncome = item.type === 'income';
                      return (
                        <li
                          key={item.id}
                          className="px-4 py-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-[#FAFBFD] transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                isIncome
                                  ? 'bg-[#EAF6F1] text-[#0E7C5B]'
                                  : 'bg-[#FDF0F1] text-[#C83E4D]'
                              }`}
                              aria-hidden="true"
                            >
                              {isIncome ? (
                                <ArrowDownLeft className="w-4 h-4" strokeWidth={2.2} />
                              ) : (
                                <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="text-sm sm:text-[15px] font-medium text-[#111827] truncate">
                                {item.description}
                              </p>
                              <div className="flex items-center gap-1.5 text-xs text-[#6B7280] mt-0.5">
                                <span
                                  className={`font-medium ${
                                    isIncome ? 'text-[#0E7C5B]' : 'text-[#C83E4D]'
                                  }`}
                                >
                                  {isIncome ? 'Ingreso' : 'Gasto'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{item.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="whitespace-nowrap">
                                  {formatTransactionDate(item.date)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`font-display text-sm sm:text-[15px] font-bold tabular-nums whitespace-nowrap ${
                                isIncome ? 'text-[#0E7C5B]' : 'text-[#C83E4D]'
                              }`}
                            >
                              {displayAmount(item.amount, isIncome ? '+' : '-')}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleDeleteTransaction(item)}
                              aria-label={`Eliminar ${item.description}`}
                              className="min-w-[40px] min-h-[40px] -mr-1.5 flex items-center justify-center rounded-xl text-[#9CA3AF] hover:text-[#C83E4D] hover:bg-[#FDF0F1] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      {feedback && (
        <div
          key={feedback.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-sm z-40 rounded-2xl bg-white border border-[#E5E8EE] shadow-lg px-4 py-3.5 flex items-center justify-between gap-3 animate-sheet-enter"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                feedback.tone === 'income'
                  ? 'bg-[#EAF6F1] text-[#0E7C5B]'
                  : feedback.tone === 'expense'
                    ? 'bg-[#FDF0F1] text-[#C83E4D]'
                    : 'bg-[#EBF2F2] text-[#0F3D3E]'
              }`}
              aria-hidden="true"
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827] leading-snug">
                {feedback.title}
              </p>
              <p className="text-xs text-[#6B7280] truncate mt-0.5 tabular-nums">
                {feedback.detail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Cerrar mensaje"
            className="min-w-[36px] min-h-[36px] -mr-1 flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D3E]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <TransactionModal
        isOpen={modalState.isOpen}
        type={modalState.type}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        onSave={handleSaveTransaction}
      />
    </div>
  );
}
