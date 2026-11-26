import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Calendar, X } from 'lucide-react';
import { TransactionType } from '../types';

interface TransactionModalProps {
  isOpen: boolean;
  type: TransactionType;
  onClose: () => void;
  onSave: (data: {
    type: TransactionType;
    amount: number;
    description: string;
    category: string;
    date: string;
  }) => void;
}

const CATEGORIES: Record<TransactionType, string[]> = {
  income: ['Salario', 'Freelance', 'Ventas', 'Otros'],
  expense: ['Alimentación', 'Hogar', 'Transporte', 'Servicios', 'Otros'],
};

function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function TransactionModal({
  isOpen,
  type,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO);
  const [category, setCategory] = useState(CATEGORIES[type][0]);
  const [errors, setErrors] = useState<{
    description?: string;
    amount?: string;
    date?: string;
  }>({});
  const descriptionInputRef = useRef<HTMLInputElement>(null);
  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setDescription('');
      setAmount('');
      setDate(getTodayISO());
      setCategory(CATEGORIES[type][0]);
      setErrors({});
      const timer = window.setTimeout(() => {
        descriptionInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, type]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isIncome = type === 'income';
  const title = isIncome ? 'Registrar ingreso' : 'Registrar gasto';
  const buttonLabel = isIncome ? 'Guardar ingreso' : 'Guardar gasto';

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: { description?: string; amount?: string; date?: string } = {};

    const cleanDescription = description.trim();
    if (!cleanDescription) {
      nextErrors.description = isIncome
        ? 'Ingresa el concepto del ingreso.'
        : 'Ingresa el concepto del gasto.';
    }

    const normalized = amount.replace(',', '.').trim();
    const parsedAmount = Number.parseFloat(normalized);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'El monto debe ser mayor que cero.';
    }

    if (!date) {
      nextErrors.date = 'Selecciona una fecha válida.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.description) {
        descriptionInputRef.current?.focus();
      } else if (nextErrors.amount) {
        amountInputRef.current?.focus();
      }
      return;
    }

    onSave({
      type,
      amount: Math.round(parsedAmount * 100) / 100,
      description: cleanDescription,
      category,
      date,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/45 backdrop-blur-[2px] p-0 sm:p-4 transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E8EE] shadow-xl overflow-hidden animate-sheet-enter">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" aria-hidden="true" />
        </div>

        <div className="px-6 pt-4 sm:pt-6 pb-4 flex items-center justify-between border-b border-[#F0F2F5]">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isIncome
                  ? 'bg-[#EAF6F1] text-[#0E7C5B]'
                  : 'bg-[#FDF0F1] text-[#C83E4D]'
              }`}
              aria-hidden="true"
            >
              {isIncome ? (
                <ArrowDownLeft className="w-5 h-5" strokeWidth={2.2} />
              ) : (
                <ArrowUpRight className="w-5 h-5" strokeWidth={2.2} />
              )}
            </div>
            <h2
              id="modal-title"
              className="font-display text-lg font-bold text-[#111827] tracking-tight"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D3E]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {/* Concepto */}
          <div>
            <label
              htmlFor="transaction-description"
              className="block text-sm font-medium text-[#374151] mb-1.5"
            >
              {isIncome ? 'Concepto del ingreso' : 'Concepto del gasto'}
            </label>
            <input
              ref={descriptionInputRef}
              id="transaction-description"
              type="text"
              maxLength={60}
              required
              placeholder={isIncome ? 'Ej. Pago de nómina' : 'Ej. Compras del supermercado'}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }
              }}
              aria-invalid={Boolean(errors.description)}
              className={`w-full h-12 px-4 rounded-xl bg-[#F6F7F9] border text-[15px] text-[#111827] placeholder:text-[#9CA3AF] focus:bg-white focus:outline-none transition-colors ${
                errors.description
                  ? 'border-[#C83E4D] focus:border-[#C83E4D]'
                  : 'border-[#E5E8EE] focus:border-[#0F3D3E]'
              }`}
            />
            {errors.description && (
              <p className="mt-1.5 text-xs text-[#C83E4D] font-medium" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          {/* Monto y Fecha */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="transaction-amount"
                className="block text-sm font-medium text-[#374151] mb-1.5"
              >
                {isIncome ? 'Monto recibido' : 'Monto'}
              </label>
              <div className="relative flex items-center">
                <span
                  className="absolute left-3.5 font-display text-lg font-bold text-[#6B7280] select-none"
                  aria-hidden="true"
                >
                  $
                </span>
                <input
                  ref={amountInputRef}
                  id="transaction-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (errors.amount) {
                      setErrors((prev) => ({ ...prev, amount: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.amount)}
                  className={`w-full h-12 pl-9 pr-3.5 rounded-xl bg-[#F6F7F9] border font-display text-lg font-bold tabular-nums text-[#111827] placeholder:text-[#9CA3AF] focus:bg-white focus:outline-none transition-colors ${
                    errors.amount
                      ? 'border-[#C83E4D] focus:border-[#C83E4D]'
                      : 'border-[#E5E8EE] focus:border-[#0F3D3E]'
                  }`}
                />
              </div>
              {errors.amount && (
                <p className="mt-1.5 text-xs text-[#C83E4D] font-medium" role="alert">
                  {errors.amount}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="transaction-date"
                className="block text-sm font-medium text-[#374151] mb-1.5"
              >
                Fecha
              </label>
              <div className="relative flex items-center">
                <Calendar
                  className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="transaction-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (errors.date) {
                      setErrors((prev) => ({ ...prev, date: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.date)}
                  className={`w-full h-12 pl-10 pr-3 rounded-xl bg-[#F6F7F9] border text-sm font-medium text-[#111827] focus:bg-white focus:outline-none transition-colors ${
                    errors.date
                      ? 'border-[#C83E4D] focus:border-[#C83E4D]'
                      : 'border-[#E5E8EE] focus:border-[#0F3D3E]'
                  }`}
                />
              </div>
              {errors.date && (
                <p className="mt-1.5 text-xs text-[#C83E4D] font-medium" role="alert">
                  {errors.date}
                </p>
              )}
            </div>
          </div>

          {/* Categoría */}
          <div>
            <span className="block text-sm font-medium text-[#374151] mb-1.5">
              Categoría
            </span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Categoría">
              {CATEGORIES[type].map((item) => {
                const selected = category === item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setCategory(item)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D3E] ${
                      selected
                        ? 'bg-[#0F3D3E] text-white'
                        : 'bg-[#F6F7F9] text-[#4B5563] hover:bg-[#EBEEF2] hover:text-[#111827]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-4 py-3 rounded-xl border border-[#E5E8EE] bg-white text-sm font-semibold text-[#374151] hover:bg-[#F6F7F9] active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D3E]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`flex-1 min-h-[48px] px-4 py-3 rounded-xl text-sm font-semibold text-white active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D3E] ${
                isIncome
                  ? 'bg-[#0E7C5B] hover:bg-[#0B664B]'
                  : 'bg-[#C83E4D] hover:bg-[#AE3240]'
              }`}
            >
              {buttonLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
