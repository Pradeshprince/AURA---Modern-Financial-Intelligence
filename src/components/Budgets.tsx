import React, { useState } from 'react';
import { 
  PiggyBank, 
  AlertCircle, 
  TrendingUp, 
  Plus, 
  X, 
  Bell, 
  BellOff, 
  RefreshCw, 
  Home, 
  Car, 
  Utensils, 
  Lightbulb, 
  Shield, 
  Heart, 
  User, 
  Film, 
  Sparkles,
  ToggleLeft,
  ToggleRight,
  PlusCircle,
  HelpCircle
} from 'lucide-react';
import { Budget, Category } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useFirebase } from '../contexts/FirebaseContext';
import { toast } from 'sonner';

interface Props {
  budgets: Budget[];
  onUpdate: (category: string, limit: number) => void;
}

const AVAILABLE_CATEGORIES: Category[] = [
  'Food',
  'Housing',
  'Transportation',
  'Utilities',
  'Insurance',
  'Healthcare',
  'Savings',
  'Personal',
  'Entertainment'
];

const categoryIcons: Record<string, React.ComponentType<any>> = {
  Housing: Home,
  Transportation: Car,
  Food: Utensils,
  Utilities: Lightbulb,
  Insurance: Shield,
  Healthcare: Heart,
  Savings: PiggyBank,
  Personal: User,
  Entertainment: Film,
};

export default function Budgets({ budgets }: Props) {
  const { updateBudget } = useFirebase();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);
  
  // Custom states for the Add / Edit Budget Modal
  const [modalCategory, setModalCategory] = useState<Category>('Food');
  const [modalLimit, setModalLimit] = useState<string>('');
  const [modalAlerts, setModalAlerts] = useState(true);
  const [modalRollOver, setModalRollOver] = useState(false);
  const [modalIsActive, setModalIsActive] = useState(true);
  
  // Filter active budgets for totals
  const activeBudgets = budgets.filter(b => b.isActive !== false);
  const totalBudgetLimit = activeBudgets.reduce((sum, b) => sum + b.limit, 0);
  const totalSpent = activeBudgets.reduce((sum, b) => sum + b.spent, 0);
  const overallPercentage = totalBudgetLimit > 0 ? Math.min((totalSpent / totalBudgetLimit) * 100, 100) : 0;
  const totalRemaining = Math.max(0, totalBudgetLimit - totalSpent);

  // Open modal for editing
  const openEditModal = (budget: Budget) => {
    setSelectedBudget(budget);
    setModalCategory(budget.category);
    setModalLimit(budget.limit.toString());
    setModalAlerts(budget.alertsEnabled !== false);
    setModalRollOver(!!budget.autoRollOver);
    setModalIsActive(budget.isActive !== false);
    setIsModalOpen(true);
  };

  // Open modal for creating new budget
  const openCreateModal = () => {
    setSelectedBudget(null);
    // Suggest first unallocated category
    const allocated = budgets.map(b => b.category);
    const unallocated = AVAILABLE_CATEGORIES.find(cat => !allocated.includes(cat));
    setModalCategory(unallocated || 'Food');
    setModalLimit('');
    setModalAlerts(true);
    setModalRollOver(false);
    setModalIsActive(true);
    setIsModalOpen(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLimit = parseFloat(modalLimit);
    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      toast.error('Please enter a valid budget limit amount.');
      return;
    }

    try {
      await updateBudget(modalCategory, parsedLimit, {
        alertsEnabled: modalAlerts,
        autoRollOver: modalRollOver,
        isActive: modalIsActive
      });
      
      toast.success(
        selectedBudget 
          ? `Budget for ${modalCategory} successfully updated!` 
          : `New budget configured for ${modalCategory}!`
      );
      setIsModalOpen(false);
    } catch (err) {
      toast.error('Could not save budget. Please try again.');
    }
  };

  const handleToggleActiveSetting = async (budget: Budget) => {
    const nextValue = budget.isActive === false; // toggle
    try {
      await updateBudget(budget.category, budget.limit, {
        alertsEnabled: budget.alertsEnabled !== false,
        autoRollOver: !!budget.autoRollOver,
        isActive: nextValue
      });
      toast.success(`${budget.category} budget ${nextValue ? 'activated' : 'paused'}`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleToggleAlertsSetting = async (budget: Budget) => {
    const nextValue = budget.alertsEnabled === false; // toggle
    try {
      await updateBudget(budget.category, budget.limit, {
        alertsEnabled: nextValue,
        autoRollOver: !!budget.autoRollOver,
        isActive: budget.isActive !== false
      });
      toast.success(`Spending alerts ${nextValue ? 'enabled' : 'muted'} for ${budget.category}`);
    } catch (err) {
      toast.error('Failed to update alert settings');
    }
  };

  const handleToggleRollOverSetting = async (budget: Budget) => {
    const nextValue = !budget.autoRollOver; // toggle
    try {
      await updateBudget(budget.category, budget.limit, {
        alertsEnabled: budget.alertsEnabled !== false,
        autoRollOver: nextValue,
        isActive: budget.isActive !== false
      });
      toast.success(`Auto roll-over ${nextValue ? 'enabled' : 'disabled'} for ${budget.category}`);
    } catch (err) {
      toast.error('Failed to update rollover settings');
    }
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Overview Block with Glass Card styling */}
      <div className="glass rounded-[24px] sm:rounded-[40px] p-5 sm:p-8 md:p-10 text-slate-900 dark:text-white relative overflow-hidden shadow-2xl border border-white/40 dark:border-white/10">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 sm:gap-8">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider">
              <Sparkles size={12} className="sm:w-3.5 sm:h-3.5" /> Active Smart Wealth tracking
            </div>
            <h2 className="text-xl sm:text-3xl md:text-4xl font-display font-bold tracking-tight">Budget Diagnostics</h2>
            
            <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed text-xs sm:text-sm md:text-base">
              {totalBudgetLimit === 0 ? (
                "You haven't defined any active budgets yet. Create custom limits to track category-wise outlays."
              ) : (
                `You have consumed ${Math.round(overallPercentage)}% of your active monthly budgets. You currently have ${formatCurrency(totalRemaining)} remaining buffer safety space.`
              )}
            </p>
            
            <div className="flex flex-wrap gap-4 pt-1 sm:pt-2">
              <button 
                onClick={openCreateModal}
                className="bg-brand-600 text-white px-5 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-bold hover:bg-brand-700 hover:shadow-xl hover:shadow-brand-500/20 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 active:scale-95 text-xs sm:text-sm"
              >
                <Plus size={16} className="sm:w-4.5 sm:h-4.5" /> New Category Limit
              </button>
            </div>
          </div>

          {/* Aggregated Dial / Info */}
          {totalBudgetLimit > 0 && (
            <div className="bg-white/30 dark:bg-white/5 backdrop-blur-md border border-white/40 dark:border-white/10 rounded-2xl sm:rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6 items-center flex-1 lg:max-w-md w-full">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
                {/* SVG Progress Circle */}
                <svg className="absolute w-full h-full -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r="46"
                    className="stroke-slate-200 dark:stroke-white/10 fill-none"
                    strokeWidth="8"
                  />
                  <motion.circle
                    cx="56"
                    cy="56"
                    r="46"
                    className="stroke-brand-600 dark:stroke-brand-400 fill-none"
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 46}
                    initial={{ strokeDashoffset: 2 * Math.PI * 46 }}
                    animate={{ strokeDashoffset: (2 * Math.PI * 46) * (1 - overallPercentage / 100) }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="text-center">
                  <span className="text-xl sm:text-2xl font-black">{Math.round(overallPercentage)}%</span>
                  <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">spent</p>
                </div>
              </div>
              
              <div className="space-y-2 text-center sm:text-left flex-1 w-full">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Total Limit</p>
                  <p className="text-lg sm:text-xl font-bold">{formatCurrency(totalBudgetLimit)}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/50 dark:border-white/5">
                  <div>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Spent</p>
                    <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">{formatCurrency(totalSpent)}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Free</p>
                    <p className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totalRemaining)}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <PiggyBank className="absolute -right-12 -bottom-12 text-brand-600/10 dark:text-brand-400/5 w-80 h-80 rotate-12 pointer-events-none" />
      </div>

      {/* Grid of Budgets with interactive sliders and toggles */}
      {budgets.length === 0 ? (
        <div className="text-center p-16 bg-slate-50 dark:bg-white/5 rounded-[30px] border border-dashed border-slate-200 dark:border-white/10">
          <PiggyBank className="mx-auto text-slate-400 w-12 h-12 mb-4" />
          <h3 className="text-xl font-bold mb-1">No Budget Configuration Found</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm mx-auto mb-6">Seed initial demo datasets or configure limits manually to monitor personal category expenses.</p>
          <button 
            onClick={openCreateModal}
            className="bg-brand-600 hover:bg-brand-700 px-6 py-2.5 rounded-xl font-bold text-white text-xs inline-flex items-center gap-2"
          >
            <Plus size={16} /> Configure First Budget
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {budgets.map((budget, index) => {
            const Icon = categoryIcons[budget.category] || HelpCircle;
            const isPaused = budget.isActive === false;
            
            const percentage = !isPaused ? Math.min((budget.spent / budget.limit) * 100, 100) : 0;
            const isOver = !isPaused && budget.spent > budget.limit;
            const isWarning = !isPaused && percentage > 85 && !isOver;
            
            const alertsOn = budget.alertsEnabled !== false;
            const autoRollOn = !!budget.autoRollOver;

            return (
              <motion.div 
                key={budget.category} 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  "card-aura p-6 sm:p-8 card-hover relative overflow-hidden transition-all duration-300",
                  isPaused && "opacity-60 bg-slate-50/50 dark:bg-white/[0.01]"
                )}
              >
                {/* Active/Paused indicator background aura line */}
                <div className={cn(
                  "absolute left-0 top-0 bottom-0 w-[4px]",
                  isPaused ? "bg-slate-300 dark:bg-slate-700" : isOver ? "bg-red-500" : isWarning ? "bg-amber-500" : "bg-brand-500"
                )} />

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                  {/* Category Title Header and Icon */}
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "p-3.5 rounded-2xl shadow-sm transition-colors duration-300",
                      isPaused 
                        ? "bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500" 
                        : isOver 
                          ? "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400" 
                          : isWarning 
                            ? "bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-500" 
                            : "bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400"
                    )}>
                      <Icon size={24} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-display font-black text-xl text-slate-900 dark:text-white leading-tight">
                          {budget.category}
                        </h4>
                        {isPaused && (
                          <span className="text-[8px] px-2 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-white/10 text-slate-500 uppercase tracking-widest">
                            Paused
                          </span>
                        )}
                        {isOver && (
                          <span className="text-[8px] px-2 py-0.5 rounded-full font-bold bg-red-100 dark:bg-red-500/25 text-red-600 dark:text-red-400 uppercase tracking-widest">
                            Exceeded
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Monthly Budget Limit</p>
                    </div>
                  </div>

                  {/* Power status switch button */}
                  <button
                    onClick={() => handleToggleActiveSetting(budget)}
                    title={isPaused ? "Activate Budget tracking" : "Pause Budget tracking"}
                    className={cn(
                      "sm:self-center transition-all bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 p-2 rounded-xl flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider",
                      isPaused 
                        ? "text-slate-400 hover:border-slate-400 dark:hover:border-white/20" 
                        : "text-brand-600 dark:text-brand-400 border-brand-500/20 bg-brand-500/5 hover:bg-brand-500/10"
                    )}
                  >
                    {isPaused ? "Paused" : "Active"}
                    {isPaused ? <ToggleLeft size={18} className="text-slate-400" /> : <ToggleRight size={18} className="text-brand-500 dark:text-brand-400" />}
                  </button>
                </div>

                {/* Values & Limits details */}
                <div className="flex justify-between items-end mb-3">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Spent Outlay</span>
                    <span className={cn(
                      "text-2xl font-display font-black tracking-tight transition-colors",
                      isPaused ? "text-slate-400 dark:text-slate-500" : isOver ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"
                    )}>
                      {formatCurrency(budget.spent)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">Configured Limit</span>
                    <span className="text-lg font-bold text-slate-600 dark:text-slate-300">
                      {formatCurrency(budget.limit)}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-3.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden mb-5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 1.2, ease: "circOut" }}
                    className={cn(
                      "h-full rounded-full relative",
                      isPaused 
                        ? "bg-slate-300 dark:bg-slate-700" 
                        : isOver 
                          ? "bg-red-500" 
                          : isWarning 
                            ? "bg-amber-500" 
                            : "bg-brand-500"
                    )}
                  >
                    <motion.div 
                      animate={{ opacity: isPaused ? 0 : [0.2, 0.5, 0.2] }}
                      transition={{ repeat: Infinity, duration: 3 }}
                      className="absolute inset-0 bg-white/25"
                    />
                  </motion.div>
                </div>
                
                {/* Secondary Diagnostics and active actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-white/5">
                  <div className="flex flex-col">
                    <p className={cn(
                      "text-xs font-bold",
                      isPaused 
                        ? "text-slate-400" 
                        : isOver 
                          ? "text-red-500" 
                          : "text-slate-600 dark:text-slate-300"
                    )}>
                      {isPaused 
                        ? "Limits evaluation is inactive" 
                        : isOver 
                          ? `${formatCurrency(budget.spent - budget.limit)} over configured limit` 
                          : `${formatCurrency(budget.limit - budget.spent)} remaining safety buffer`}
                    </p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                      {isPaused ? "0" : Math.round(percentage)}% Utilized
                    </p>
                  </div>
                  
                  {/* Option controls: Adjust limit, toggle custom alerts, rollover */}
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {/* Alerts toggle icon button */}
                    <button
                      onClick={() => handleToggleAlertsSetting(budget)}
                      disabled={isPaused}
                      title={alertsOn ? "Spending notifications are enabled" : "Spending notifications are muted"}
                      className={cn(
                        "p-2.5 rounded-xl border transition-all active:scale-95 disabled:pointer-events-none disabled:opacity-40",
                        alertsOn && !isPaused
                          ? "bg-brand-500/5 text-brand-600 dark:text-brand-400 border-brand-500/20 hover:bg-brand-500/10"
                          : "text-slate-400 dark:text-slate-500 border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-transparent"
                      )}
                    >
                      {alertsOn ? <Bell size={16} /> : <BellOff size={16} />}
                    </button>

                    {/* Auto-rollover toggle icon button */}
                    <button
                      onClick={() => handleToggleRollOverSetting(budget)}
                      disabled={isPaused}
                      title={autoRollOn ? "Roll-over remaining funds enabled" : "No rollover"}
                      className={cn(
                        "p-2.5 rounded-xl border transition-all active:scale-95 disabled:pointer-events-none disabled:opacity-40",
                        autoRollOn && !isPaused
                          ? "bg-accent-500/10 text-accent-400 border-accent-500/20 hover:bg-accent-500/20"
                          : "text-slate-400 dark:text-slate-500 border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-transparent"
                      )}
                    >
                      <RefreshCw size={16} className={cn(autoRollOn && "animate-spin-slow")} />
                    </button>

                    <button 
                      onClick={() => openEditModal(budget)}
                      className="text-[10px] font-bold text-brand-600 dark:text-brand-400 hover:text-white hover:bg-brand-600 hover:border-brand-600 dark:hover:bg-brand-500 dark:hover:border-brand-500 transition-all px-4 py-2 bg-slate-50 dark:bg-white/5 hover:scale-[1.03] active:scale-95 rounded-xl border border-slate-200 dark:border-white/10 uppercase tracking-widest"
                    >
                      Adjust Limit
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Modern custom input dialog modal instead of raw window.prompt */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop styling with premium dark blur */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-[#030014]/60 backdrop-blur-md"
            />
            
            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-white dark:bg-[#0b0c16] border border-slate-200 dark:border-white/10 shadow-2xl rounded-[32px] overflow-hidden w-full max-w-lg relative z-10"
            >
              <div className="px-6 py-5 border-b border-slate-200/60 dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-brand-500/10 p-2 rounded-xl text-brand-600 dark:text-brand-400">
                    <PiggyBank size={20} />
                  </div>
                  <h3 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                    {selectedBudget ? `Adjust limit for: ${selectedBudget.category}` : "Define New Budget Limit"}
                  </h3>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveBudget} className="p-6 space-y-6">
                {/* Category select (only editable when adding a new budget) */}
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 block">
                    Product/Service Category
                  </label>
                  {selectedBudget ? (
                    <div className="bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-700 dark:text-slate-300 font-bold flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400">
                        {React.createElement(categoryIcons[modalCategory] || HelpCircle, { size: 16 })}
                      </span>
                      {modalCategory}
                    </div>
                  ) : (
                    <div className="relative">
                      <select
                        value={modalCategory}
                        onChange={(e) => setModalCategory(e.target.value as Category)}
                        className="w-full bg-white dark:bg-[#07080f] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white rounded-xl px-4 py-3 font-semibold focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors cursor-pointer"
                      >
                        {AVAILABLE_CATEGORIES.map((category) => {
                          const isAllocated = budgets.some(b => b.category === category);
                          return (
                            <option key={category} value={category} disabled={isAllocated}>
                              {category} {isAllocated ? '(Already Configured)' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                </div>

                {/* Limit input */}
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 block">
                    Monthly Spending Limit (INR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      placeholder="e.g., 15000"
                      value={modalLimit}
                      onChange={(e) => setModalLimit(e.target.value)}
                      className="w-full bg-white dark:bg-[#07080f] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white rounded-xl pl-8 pr-4 py-3 font-semibold focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Interactive Toggles inside Form */}
                <div className="space-y-4 pt-2">
                  <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Policy & Alert Rules</h4>
                  
                  {/* Limit enforcement toggle */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/60 dark:border-white/5 bg-slate-50/50 dark:bg-[#07080f]">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">Enforce Budget tracking</p>
                      <p className="text-[10px] text-slate-400">Deactivating pauses standard diagnostic notifications and limits.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalIsActive(!modalIsActive)}
                      className="text-brand-500 hover:opacity-80 transition-opacity"
                    >
                      {modalIsActive ? <ToggleRight size={28} /> : <ToggleLeft size={28} className="text-slate-400" />}
                    </button>
                  </div>

                  {/* Spending alerts toggle */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/60 dark:border-white/5 bg-slate-50/50 dark:bg-[#07080f]">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">Smart Wealth Alerts</p>
                      <p className="text-[10px] text-slate-400">Notify immediately when utilization passes 85% limit of defined funds.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalAlerts(!modalAlerts)}
                      className="text-brand-500 hover:opacity-80 transition-opacity"
                    >
                      {modalAlerts ? <ToggleRight size={28} /> : <ToggleLeft size={28} className="text-slate-400" />}
                    </button>
                  </div>

                  {/* Anti roll-over toggle */}
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/60 dark:border-white/5 bg-slate-50/50 dark:bg-[#07080f]">
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold">Auto Roll-Over remaining balance</p>
                      <p className="text-[10px] text-slate-400">Add remaining unspent safety funds into next month's total limit.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalRollOver(!modalRollOver)}
                      className="text-brand-500 hover:opacity-80 transition-opacity"
                    >
                      {modalRollOver ? <ToggleRight size={28} /> : <ToggleLeft size={28} className="text-slate-400" />}
                    </button>
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="flex gap-4 pt-4 border-t border-slate-200/50 dark:border-white/5">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-3 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs uppercase tracking-wider transition-all"
                  >
                    Discard Changes
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-brand-500/20 hover:shadow-brand-500/35 transition-all"
                  >
                    Confirm Limits
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
