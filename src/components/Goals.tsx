import React from 'react';
import { Target, Shield, Car, Plane, Plus, ChevronRight, Home, Laptop, Heart, IndianRupee, Bell, BellOff } from 'lucide-react';
import { Goal } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';
import { useFirebase } from '../contexts/FirebaseContext';
import { toast } from 'sonner';

interface Props {
  goals: Goal[];
  onAdd: () => void;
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

export default function Goals({ goals, onAdd }: Props) {
  const { updateGoal } = useFirebase();

  const handleContribute = async (goal: Goal) => {
    const amount = window.prompt(`How much would you like to contribute to "${goal.name}"?`);
    if (amount) {
      const parsed = parseFloat(amount);
      if (!isNaN(parsed) && parsed > 0) {
        await updateGoal(goal.id, {
          currentAmount: goal.currentAmount + parsed
        });
      }
    }
  };

  const handleToggleReminder = async (goal: Goal) => {
    try {
      const nextEnabled = !goal.reminderEnabled;
      const nextFrequency = goal.reminderFrequency || 'weekly';
      await updateGoal(goal.id, {
        reminderEnabled: nextEnabled,
        reminderFrequency: nextFrequency
      });
      if (nextEnabled) {
        toast.success(`Reminders enabled (${nextFrequency}) for "${goal.name}"`);
      } else {
        toast.info(`Reminders disabled for "${goal.name}"`);
      }
    } catch (error) {
      toast.error('Failed to update reminder settings');
    }
  };

  const handleSetReminderFrequency = async (goal: Goal, frequency: 'daily' | 'weekly') => {
    try {
      await updateGoal(goal.id, {
        reminderFrequency: frequency
      });
      toast.success(`Reminder frequency set to ${frequency} for "${goal.name}"`);
    } catch (error) {
      toast.error('Failed to update frequency');
    }
  };
  return (
    <div className="space-y-8">
      <div className="glass rounded-[24px] sm:rounded-[40px] p-5 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative overflow-hidden shadow-2xl border border-white/40 dark:border-white/10">
        <div className="relative z-10">
          <h2 className="text-xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white mb-1 tracking-tight">Savings Goals</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-md">Track your progress towards big milestones and financial freedom.</p>
        </div>
        <button 
          onClick={onAdd}
          className="bg-brand-600 text-white p-3 sm:p-5 rounded-xl sm:rounded-3xl hover:bg-brand-700 transition-all shadow-xl shadow-brand-500/30 active:scale-95 relative z-10 self-start sm:self-auto shrink-0"
        >
          <Plus size={20} className="sm:w-8 sm:h-8" />
        </button>
        <Target className="absolute -right-12 -bottom-12 text-brand-600/10 w-80 h-80 rotate-12 pointer-events-none" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {goals.map((goal, index) => {
          const Icon = ICON_MAP[goal.icon] || Target;
          const percentage = (goal.currentAmount / goal.targetAmount) * 100;

          return (
            <motion.div 
              key={goal.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card-aura p-5 sm:p-8 card-hover flex flex-col"
            >
              <div className="flex items-start justify-between mb-4 sm:mb-8">
                <div className="p-3 sm:p-4 bg-brand-600 text-white rounded-xl sm:rounded-2xl shadow-xl shadow-brand-500/30">
                  <Icon size={20} className="sm:w-7 sm:h-7" />
                </div>
                <button className="text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-all p-1.5 sm:p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5">
                  <ChevronRight size={18} className="sm:w-6 sm:h-6" />
                </button>
              </div>

              <h4 className="text-lg sm:text-2xl font-display font-bold text-slate-900 dark:text-white mb-1">{goal.name}</h4>
              <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4 sm:mb-8">Target: {formatCurrency(goal.targetAmount)}</p>

              <div className="mt-auto space-y-4 sm:space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Total Saved</p>
                    <p className="text-xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">{formatCurrency(goal.currentAmount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-accent-500 font-display font-bold text-lg sm:text-2xl">{Math.round(percentage)}%</p>
                    <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest">Complete</p>
                  </div>
                </div>

                <div className="h-3 sm:h-4 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden relative">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 2, ease: "backOut" }}
                    className="h-full bg-accent-500 rounded-full relative"
                  >
                    <motion.div 
                      animate={{ x: ['-100%', '100%'] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                    />
                  </motion.div>
                </div>
                
                <div className="bg-slate-50 dark:bg-white/5 p-3 sm:p-4 rounded-xl sm:rounded-2xl text-center border border-slate-100 dark:border-white/5">
                  <p className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400">
                    Only <span className="text-brand-600 dark:text-brand-400">{formatCurrency(goal.targetAmount - goal.currentAmount)}</span> to go!
                  </p>
                </div>

                <div className="border-t border-slate-100 dark:border-white/5 pt-3 sm:pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell size={14} className={cn("transition-all duration-300 sm:w-4 sm:h-4", goal.reminderEnabled ? "text-brand-600 dark:text-brand-400 animate-pulse" : "text-slate-400")} />
                      <div className="text-left">
                        <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">Set Reminders</span>
                        <span className="block text-[9px] sm:text-[10px] text-slate-400 font-medium">Auto-prompt for savings</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggleReminder(goal)}
                      className="relative inline-flex h-4 w-8 sm:h-5 sm:w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
                      style={{
                        backgroundColor: goal.reminderEnabled ? '#4f46e5' : '#cbd5e1'
                      }}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block h-3 w-3 sm:h-4 sm:w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                          goal.reminderEnabled ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {goal.reminderEnabled && (
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200/50 dark:border-white/5">
                      <button
                        onClick={() => handleSetReminderFrequency(goal, 'daily')}
                        className={cn(
                          "flex-1 py-1 text-center rounded-lg text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all",
                          (goal.reminderFrequency || 'weekly') === 'daily'
                            ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200/20"
                            : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 font-semibold"
                        )}
                      >
                        Daily
                      </button>
                      <button
                        onClick={() => handleSetReminderFrequency(goal, 'weekly')}
                        className={cn(
                          "flex-1 py-1 text-center rounded-lg text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all",
                          (goal.reminderFrequency || 'weekly') === 'weekly'
                            ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200/20"
                            : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 font-semibold"
                        )}
                      >
                        Weekly
                      </button>
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => handleContribute(goal)}
                  className="w-full py-2.5 sm:py-3 bg-brand-600 text-white rounded-xl font-bold text-xs sm:text-sm shadow-lg shadow-brand-500/20 hover:bg-brand-700 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <Plus size={14} className="sm:w-4 sm:h-4" />
                  Contribute
                </button>
              </div>
            </motion.div>
          );
        })}
        
        <motion.button 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          onClick={onAdd}
          className="border-2 border-dashed border-slate-200 dark:border-white/10 rounded-[24px] sm:rounded-[32px] p-6 sm:p-8 flex flex-col items-center justify-center gap-4 text-slate-400 hover:border-brand-300 hover:text-brand-600 hover:bg-brand-50/30 dark:hover:bg-brand-500/5 transition-all group min-h-[300px]"
        >
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-white/5 flex items-center justify-center group-hover:bg-brand-600 group-hover:text-white transition-all duration-500 shadow-sm group-hover:shadow-xl group-hover:shadow-brand-500/30 group-hover:rotate-90">
            <Plus size={24} className="sm:w-8 sm:h-8" />
          </div>
          <span className="font-display font-bold text-base sm:text-lg">Create New Goal</span>
        </motion.button>
      </div>
    </div>
  );
}
