import React, { useState } from 'react';
import { X, Delete, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NumericKeypadModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  initialValue?: number;
  onConfirm: (amount: number) => void;
}

export const NumericKeypadModal: React.FC<NumericKeypadModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  initialValue = 0,
  onConfirm,
}) => {
  const [valueStr, setValueStr] = useState<string>(
    initialValue > 0 ? initialValue.toString() : '0'
  );

  const handleDigit = (digit: string) => {
    if (valueStr === '0' && digit !== '.') {
      setValueStr(digit);
      return;
    }
    if (digit === '.' && valueStr.includes('.')) {
      return;
    }
    // Limit to 2 decimal places
    if (valueStr.includes('.')) {
      const parts = valueStr.split('.');
      if (parts[1].length >= 2) return;
    }
    // Limit to max 7 digits before decimal
    if (!valueStr.includes('.') && valueStr.length >= 7) return;

    setValueStr((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (valueStr.length <= 1) {
      setValueStr('0');
    } else {
      setValueStr((prev) => prev.slice(0, -1));
    }
  };

  const handleAddQuick = (amount: number) => {
    const cur = parseFloat(valueStr) || 0;
    setValueStr((cur + amount).toFixed(2));
  };

  const handleClear = () => {
    setValueStr('0');
  };

  const currentAmount = parseFloat(valueStr) || 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#17171A] border border-white/10 p-5 shadow-2xl flex flex-col space-y-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">{title}</h3>
                {subtitle && <p className="text-[11px] text-neutral-400">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full bg-white/5 text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Display Screen */}
            <div className="rounded-2xl bg-[#0B0B0D] border border-white/[0.08] p-4 text-center">
              <span className="text-[11px] text-neutral-400 uppercase tracking-wider font-semibold">
                Amount
              </span>
              <div className="flex items-center justify-center space-x-1 mt-1 text-white">
                <span className="text-2xl font-light text-neutral-400">$</span>
                <span className="text-3xl font-extrabold tracking-tight tabular-nums font-mono">
                  {valueStr}
                </span>
              </div>
            </div>

            {/* Quick Add Pills */}
            <div className="grid grid-cols-4 gap-2">
              {[50, 100, 250, 500].map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => handleAddQuick(inc)}
                  className="py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-xs font-semibold text-neutral-300 hover:text-white transition-all active:scale-95"
                >
                  +${inc}
                </button>
              ))}
            </div>

            {/* Numeric Keypad Grid */}
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-12 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] active:bg-white/[0.15] active:scale-95 border border-white/[0.05] text-lg font-bold text-white transition-all flex items-center justify-center tabular-nums"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleBackspace}
                className="h-12 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] active:bg-white/[0.15] active:scale-95 border border-white/[0.05] text-neutral-300 hover:text-white transition-all flex items-center justify-center"
                aria-label="Backspace"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            {/* Confirm & Cancel Actions */}
            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={handleClear}
                className="w-1/3 py-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] text-neutral-300 font-semibold text-xs transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={currentAmount <= 0}
                onClick={() => {
                  onConfirm(currentAmount);
                  onClose();
                }}
                className={`w-2/3 py-3 rounded-2xl font-bold text-xs transition-all flex items-center justify-center space-x-1.5 shadow-lg ${
                  currentAmount > 0
                    ? 'bg-gradient-to-r from-accent to-[#FF7A2F] text-white hover:brightness-110 shadow-orange-500/25 active:scale-95'
                    : 'bg-white/10 text-neutral-400 cursor-not-allowed'
                }`}
              >
                <span>Confirm Amount</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
