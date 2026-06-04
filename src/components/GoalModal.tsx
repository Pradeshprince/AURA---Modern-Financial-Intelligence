import React, { useState } from 'react';
import { X, Shield, Car, Plane, Home, Laptop, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
}

const ICONS = [
  { name: 'Shield', icon: Shield },
  { name: 'Car', icon: Car },
  { name: 'Plane', icon: Plane },
  { name: 'Home', icon: Home },
  { name: 'Laptop', icon: Laptop },
  { name: 'Heart', icon: Heart },
];

export default function GoalModal({ isOpen, onClose, onSubmit }: Props) {
  const [formData, setFormData] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '0',
    icon: 'Shield',
    reminderEnabled: false,
    reminderFrequency: 'weekly' as 'daily' | 'weekly'
  });

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white dark:bg-dark-card w-full max-w-md rounded-[32px] overflow-hidden shadow-2xl border border-slate-100 dark:border-white/10"
        >
          <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
            <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">New Financial Goal</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>

          <form className="p-6 space-y-4" onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ 
              ...formData, 
              targetAmount: parseFloat(formData.targetAmount),
              currentAmount: parseFloat(formData.currentAmount)
            });
            onClose();
          }}>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Goal Name</label>
              <input 
                required
                type="text" 
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-xl outline-none focus:ring-2 focus:ring-brand-500 text-slate-900 dark:text-white"
                placeholder="e.g. Dream Vacation"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Target Amount</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                  <input 
                    required
                    type="number" 
                    value={formData.targetAmount}
                    onChange={e => setFormData({...formData, targetAmount: e.target.value})}
                    className="w-full pl-8 pr-4 py-2 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-xl outline-none focus:ring-2 focus:ring-brand-500 text-slate-900 dark:text-white"
                    placeholder="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Initial Savings</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                  <input 
                    type="number" 
                    value={formData.currentAmount}
                    onChange={e => setFormData({...formData, currentAmount: e.target.value})}
                    className="w-full pl-8 pr-4 py-2 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 rounded-xl outline-none focus:ring-2 focus:ring-brand-500 text-slate-900 dark:text-white"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Icon</label>
              <div className="grid grid-cols-6 gap-2">
                {ICONS.map(({ name, icon: Icon }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setFormData({...formData, icon: name})}
                    className={`p-3 rounded-xl flex items-center justify-center transition-all ${
                      formData.icon === name 
                        ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/20' 
                        : 'bg-slate-50 dark:bg-white/5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon size={20} />
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-white/5 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Contribution Reminders</span>
                  <span className="text-[10px] text-slate-400">Get prompted to save regularly</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, reminderEnabled: !formData.reminderEnabled })}
                  className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-250 ease-in-out focus:outline-none"
                  style={{
                    backgroundColor: formData.reminderEnabled ? '#4f46e5' : '#cbd5e1'
                  }}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formData.reminderEnabled ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {formData.reminderEnabled && (
                <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200/50 dark:border-white/5">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, reminderFrequency: 'daily' })}
                    className={`flex-1 py-1 px-2 text-center rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                      formData.reminderFrequency === 'daily'
                        ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200/30"
                        : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                    }`}
                  >
                    Daily
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, reminderFrequency: 'weekly' })}
                    className={`flex-1 py-1 px-2 text-center rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                      formData.reminderFrequency === 'weekly'
                        ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200/30"
                        : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                    }`}
                  >
                    Weekly
                  </button>
                </div>
              )}
            </div>

            <button 
              type="submit"
              className="w-full bg-brand-600 text-white py-3 rounded-xl font-bold hover:bg-brand-700 transition-all shadow-lg shadow-brand-500/20 mt-4"
            >
              Create Goal
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
