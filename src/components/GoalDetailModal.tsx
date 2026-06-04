import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Target, TrendingUp, Calendar, ArrowRight, Shield, Car, Plane, Home, Laptop, Heart, ReceiptText } from 'lucide-react';
import { Goal, Transaction } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal | null;
  transactions: Transaction[];
}

const ICON_MAP: Record<string, any> = {
  Shield,
  Car,
  Plane,
  Target,
  Home,
  Laptop,
  Heart
};

export default function GoalDetailModal({ isOpen, onClose, goal, transactions }: Props) {
  if (!goal) return null;

  const linkedTransactions = transactions.filter(t => t.goalId === goal.id);
  const Icon = ICON_MAP[goal.icon] || Target;
  const percentage = (goal.currentAmount / goal.targetAmount) * 100;
  const remaining = goal.targetAmount - goal.currentAmount;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-lg bg-white dark:bg-dark-card rounded-[40px] shadow-2xl overflow-hidden border border-slate-100 dark:border-white/10"
          >
            {/* Header with Gradient */}
            <div className="h-32 bg-gradient-to-br from-brand-600 to-brand-800 relative">
              <button 
                onClick={onClose}
                className="absolute top-6 right-6 p-2 bg-white/20 hover:bg-white/30 text-white rounded-xl transition-colors backdrop-blur-md"
              >
                <X size={20} />
              </button>
              
              <div className="absolute -bottom-10 left-10">
                <div className="w-20 h-20 bg-white dark:bg-dark-card rounded-3xl shadow-xl flex items-center justify-center text-brand-600 border-4 border-white dark:border-dark-card">
                  <Icon size={40} />
                </div>
              </div>
            </div>

            <div className="pt-16 px-10 pb-10">
              <div className="mb-8">
                <h2 className="text-3xl font-display font-bold text-slate-900 dark:text-white mb-2">{goal.name}</h2>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-lg text-[10px] font-bold uppercase tracking-widest">
                    Active Goal
                  </span>
                  <span className="text-xs text-slate-400 font-medium">Started on {format(new Date(), 'MMM dd, yyyy')}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-10">
                <div className="bg-slate-50 dark:bg-white/5 p-6 rounded-3xl border border-slate-100 dark:border-white/5">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Target Amount</p>
                  <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">{formatCurrency(goal.targetAmount)}</p>
                </div>
                <div className="bg-slate-50 dark:bg-white/5 p-6 rounded-3xl border border-slate-100 dark:border-white/5">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Current Savings</p>
                  <p className="text-2xl font-display font-bold text-accent-500">{formatCurrency(goal.currentAmount)}</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Progress Overview</p>
                  <p className="text-accent-500 font-display font-bold text-2xl">{Math.round(percentage)}%</p>
                </div>
                
                <div className="h-4 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden relative">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 1.5, ease: "backOut" }}
                    className="h-full bg-accent-500 rounded-full relative"
                  >
                    <motion.div 
                      animate={{ x: ['-100%', '100%'] }}
                      transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                    />
                  </motion.div>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <span>₹0</span>
                  <span>{formatCurrency(goal.targetAmount)}</span>
                </div>
              </div>

              <div className="mt-10 p-6 bg-brand-50 dark:bg-brand-500/5 rounded-3xl border border-brand-100 dark:border-brand-500/10 flex items-center gap-4">
                <div className="w-12 h-12 bg-brand-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-brand-500/30">
                  <TrendingUp size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Keep it up!</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">You only need {formatCurrency(remaining)} more to reach your goal.</p>
                </div>
              </div>

              {linkedTransactions.length > 0 && (
                <div className="mt-10">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <ReceiptText size={18} className="text-brand-600" />
                    Linked Transactions
                  </h3>
                  <div className="space-y-3 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                    {linkedTransactions.map(t => (
                      <div key={t.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{t.description}</p>
                          <p className="text-[10px] text-slate-500">{format(new Date(t.date), 'MMM dd, yyyy')}</p>
                        </div>
                        <p className="text-xs font-bold text-emerald-600">+{formatCurrency(t.amount)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button 
                onClick={onClose}
                className="w-full mt-10 bg-slate-900 dark:bg-white text-white dark:text-slate-900 py-4 rounded-2xl font-bold hover:opacity-90 transition-all active:scale-[0.98] shadow-xl"
              >
                Close Details
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
