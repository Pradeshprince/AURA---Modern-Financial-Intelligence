import React, { useState } from 'react';
import { X, Utensils, Car, Film, Zap, ShoppingBag, Heart, IndianRupee, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Category, Goal, Transaction } from '../types';
import { cn } from '../lib/utils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: any;
  goals?: Goal[];
}

const CATEGORIES: Category[] = [
  'Housing', 'Transportation', 'Food', 'Utilities', 'Insurance', 
  'Healthcare', 'Savings', 'Personal', 'Entertainment'
];

const QUICK_CATEGORIES = [
  { name: 'Food' as Category, icon: Utensils, color: 'bg-orange-500', glow: 'shadow-orange-500/40' },
  { name: 'Transportation' as Category, icon: Car, color: 'bg-blue-500', glow: 'shadow-blue-500/40' },
  { name: 'Entertainment' as Category, icon: Film, color: 'bg-purple-500', glow: 'shadow-purple-500/40' },
  { name: 'Utilities' as Category, icon: Zap, color: 'bg-yellow-500', glow: 'shadow-yellow-500/40' },
  { name: 'Personal' as Category, icon: ShoppingBag, color: 'bg-pink-500', glow: 'shadow-pink-500/40' },
  { name: 'Healthcare' as Category, icon: Heart, color: 'bg-red-500', glow: 'shadow-red-500/40' },
];

export default function TransactionModal({ isOpen, onClose, onSubmit, initialData, goals = [] }: Props) {
  const [formData, setFormData] = useState({
    description: initialData?.description || '',
    amount: initialData?.amount?.toString() || '',
    category: initialData?.category || 'Food' as Category,
    type: initialData?.type || 'expense' as 'income' | 'expense',
    date: initialData?.date || new Date().toISOString().split('T')[0],
    goalId: initialData?.goalId || '',
    isRecurring: initialData?.isRecurring || false,
    frequency: initialData?.frequency || 'monthly'
  });

  React.useEffect(() => {
    if (initialData) {
      setFormData({
        description: initialData.description,
        amount: initialData.amount.toString(),
        category: initialData.category,
        type: initialData.type,
        date: initialData.date,
        goalId: initialData.goalId || '',
        isRecurring: initialData.isRecurring || false,
        frequency: initialData.frequency || 'monthly'
      });
    } else {
      setFormData({
        description: '',
        amount: '',
        category: 'Food' as Category,
        type: 'expense' as 'income' | 'expense',
        date: new Date().toISOString().split('T')[0],
        goalId: '',
        isRecurring: false,
        frequency: 'monthly'
      });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 40 }}
          className="bg-white dark:bg-[#0f0f12] w-full max-w-md rounded-[40px] overflow-hidden shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] border border-white/10"
        >
          <div className="p-8 border-b border-white/5 flex items-center justify-between bg-gradient-to-b from-white/[0.02] to-transparent">
            <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
              {initialData ? 'Edit Transaction' : 'Add Transaction'}
            </h3>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-white/5 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">
              <X size={24} />
            </button>
          </div>

          <form className="p-8 space-y-6" onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ ...formData, amount: parseFloat(formData.amount) });
            onClose();
          }}>
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Description</label>
              <input 
                required
                type="text" 
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600"
                placeholder="e.g. Grocery Shopping"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Amount</label>
                <div className="relative group">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none transition-colors group-focus-within:text-brand-500">₹</span>
                  <input 
                    required
                    type="number" 
                    step="0.01"
                    inputMode="decimal"
                    value={formData.amount}
                    onChange={e => setFormData({...formData, amount: e.target.value})}
                    className="w-full pl-12 pr-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all font-display font-bold text-lg"
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Type</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value as any})}
                  className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
                >
                  <option value="expense" className="bg-[#0f0f12]">Expense</option>
                  <option value="income" className="bg-[#0f0f12]">Income</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Quick Select Category</label>
              <div className="grid grid-cols-3 gap-3">
                {QUICK_CATEGORIES.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: cat.name })}
                    className={cn(
                      "flex flex-col items-center gap-2 p-4 rounded-3xl border transition-all duration-300 active:scale-95 group",
                      formData.category === cat.name
                        ? `${cat.color} border-transparent text-white shadow-xl ${cat.glow}`
                        : "bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 hover:border-brand-500/30"
                    )}
                  >
                    <cat.icon size={20} className={cn(
                      "transition-transform duration-300 group-hover:scale-110",
                      formData.category === cat.name ? "text-white" : ""
                    )} />
                    <span className="text-[9px] font-bold uppercase tracking-[0.15em]">{cat.name}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">All Categories</label>
                <select 
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value as Category})}
                  className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat} className="bg-[#0f0f12]">{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Date</label>
              <input 
                type="date" 
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
                className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Link to Goal (Optional)</label>
              <select 
                value={formData.goalId}
                onChange={e => setFormData({...formData, goalId: e.target.value})}
                className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
              >
                <option value="" className="bg-[#0f0f12]">No Goal Linked</option>
                {goals.map(goal => (
                  <option key={goal.id} value={goal.id} className="bg-[#0f0f12]">{goal.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Recurring Transaction</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest">Automatic monthly prediction</p>
                </div>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, isRecurring: !formData.isRecurring})}
                  className={cn(
                    "w-12 h-6 rounded-full transition-all relative",
                    formData.isRecurring ? "bg-brand-600" : "bg-slate-300 dark:bg-white/10"
                  )}
                >
                  <motion.div 
                    animate={{ x: formData.isRecurring ? 24 : 4 }}
                    className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
                  />
                </button>
              </div>

              {formData.isRecurring && (
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Frequency</label>
                  <select 
                    value={formData.frequency}
                    onChange={e => setFormData({...formData, frequency: e.target.value as any})}
                    className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
                  >
                    <option value="daily" className="bg-[#0f0f12]">Daily</option>
                    <option value="weekly" className="bg-[#0f0f12]">Weekly</option>
                    <option value="monthly" className="bg-[#0f0f12]">Monthly</option>
                    <option value="yearly" className="bg-[#0f0f12]">Yearly</option>
                  </select>
                </div>
              )}
            </div>

            <button 
              type="submit"
              className="w-full bg-brand-600 text-white py-4 rounded-2xl font-bold hover:bg-brand-700 transition-all shadow-xl shadow-brand-600/30 mt-4 active:scale-[0.98] text-lg tracking-tight flex items-center justify-center gap-2"
            >
              {initialData ? 'Update Transaction' : 'Add Transaction'}
              <ArrowUpRight size={20} />
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
