import React from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight, 
  Calendar as CalendarIcon, 
  ExternalLink, 
  IndianRupee, 
  AlertCircle, 
  Sparkles, 
  Repeat,
  Home,
  Car,
  Utensils,
  Lightbulb,
  Shield,
  Heart,
  PiggyBank,
  User,
  Film,
  HelpCircle
} from 'lucide-react';
import { FinancialState, Category } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import SmartTips from './SmartTips';

const COLORS = ['#8b5cf6', '#06b6d4', '#4f46e5', '#10b981', '#f43f5e', '#f59e0b'];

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

const categoryColors: Record<string, string> = {
  Housing: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20 dark:bg-indigo-500/20 dark:border-indigo-500/30',
  Transportation: 'bg-amber-500/10 text-amber-500 border-amber-500/20 dark:bg-amber-500/20 dark:border-amber-500/30',
  Food: 'bg-rose-500/10 text-rose-500 border-rose-500/20 dark:bg-rose-500/20 dark:border-rose-500/30',
  Utilities: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20 dark:bg-yellow-500/20 dark:border-yellow-500/30',
  Insurance: 'bg-blue-500/10 text-blue-500 border-blue-500/20 dark:bg-blue-500/20 dark:border-blue-500/30',
  Healthcare: 'bg-teal-500/10 text-teal-500 border-teal-500/20 dark:bg-teal-500/20 dark:border-teal-500/30',
  Savings: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 dark:bg-emerald-500/20 dark:border-emerald-500/30',
  Personal: 'bg-purple-500/10 text-purple-500 border-purple-500/20 dark:bg-purple-500/20 dark:border-purple-500/30',
  Entertainment: 'bg-pink-500/10 text-pink-500 border-pink-500/20 dark:bg-pink-500/20 dark:border-pink-500/30',
};

export default function Dashboard({ state, onAddTransaction }: { state: FinancialState, onAddTransaction: () => void }) {
  const last6Months = Array.from({ length: 6 }).map((_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - i));
    const monthName = format(date, 'MMM');
    const monthIndex = date.getMonth();
    const year = date.getFullYear();

    const monthlyTransactions = state.transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate.getMonth() === monthIndex && tDate.getFullYear() === year;
    });

    const income = monthlyTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const expense = monthlyTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const expenseTransactions = monthlyTransactions.filter(t => t.type === 'expense');
    const categoryTotals: Record<string, number> = {};
    expenseTransactions.forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    const topCategories = Object.entries(categoryTotals)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);

    return { name: monthName, income, expense, topCategories };
  });

  const chartData = last6Months;

  const totalIncome = state.transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalExpenses = state.transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const availableFunds = totalIncome - totalExpenses;

  const categoryData = state.budgets
    .filter(b => b.isActive !== false && b.spent > 0)
    .map(b => ({
      name: b.category,
      value: b.spent
    }));

  const recentTransactions = state.transactions.slice(0, 5);

  const budgetAlerts = state.budgets.filter(b => b.isActive !== false && (b.spent / b.limit) >= 0.85);

  const subscriptions = state.transactions.filter(t => t.isRecurring);
  const totalMonthlySubs = subscriptions.reduce((sum, t) => {
    if (t.frequency === 'monthly') return sum + t.amount;
    if (t.frequency === 'weekly') return sum + (t.amount * 4);
    if (t.frequency === 'daily') return sum + (t.amount * 30);
    if (t.frequency === 'yearly') return sum + (t.amount / 12);
    return sum;
  }, 0);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const parentData = payload[0]?.payload;
      const topCategories = parentData?.topCategories || [];
      const totalMonthExpense = parentData?.expense || 0;

      return (
        <motion.div 
          initial={{ opacity: 0, scale: 0.92, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="glass p-5 rounded-[28px] border border-white/40 dark:border-white/10 shadow-2xl backdrop-blur-3xl w-72"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3 mb-3">
            <span className="text-xs font-black text-slate-800 dark:text-slate-100 tracking-wider uppercase">{label} Overview</span>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-full">
              Cash Flow
            </span>
          </div>

          {/* Cash Flow Rows */}
          <div className="space-y-2.5 mb-4">
            {payload.map((entry: any, index: number) => {
              const isIncome = entry.name.toLowerCase() === 'income';
              return (
                <div key={index} className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-2.5 h-2.5 rounded-full shadow-sm" 
                      style={{ backgroundColor: entry.color }} 
                    />
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {entry.name}
                    </span>
                  </div>
                  <span className={cn(
                    "text-xs font-black font-display tracking-tight",
                    isIncome ? "text-violet-600 dark:text-violet-400" : "text-cyan-600 dark:text-cyan-400"
                  )}>
                    {formatCurrency(entry.value)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Category Breakdown */}
          <div className="border-t border-slate-100 dark:border-white/5 pt-3">
            <span className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3">
              Top Expenses Breakdown
            </span>
            {topCategories.length > 0 ? (
              <div className="space-y-3">
                {topCategories.map((item: any, idx: number) => {
                  const IconComponent = categoryIcons[item.category] || HelpCircle;
                  const colorsClass = categoryColors[item.category] || 'bg-slate-500/10 text-slate-500 border-slate-500/20';
                  const percent = totalMonthExpense > 0 ? (item.amount / totalMonthExpense) * 100 : 0;

                  return (
                    <motion.div 
                      key={item.category}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.08, duration: 0.2 }}
                      className="space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs px-0.5">
                        <div className="flex items-center gap-2">
                          <div className={cn("p-1 rounded-lg border flex items-center justify-center shrink-0", colorsClass)}>
                            <IconComponent size={12} />
                          </div>
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            {item.category}
                          </span>
                        </div>
                        <span className="font-extrabold text-slate-800 dark:text-white font-display">
                          {formatCurrency(item.amount)}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.6, ease: "easeOut", delay: idx * 0.08 }}
                          className={cn(
                            "h-full rounded-full",
                            item.category === 'Food' ? 'bg-rose-500' :
                            item.category === 'Housing' ? 'bg-indigo-500' :
                            item.category === 'Transportation' ? 'bg-amber-500' :
                            item.category === 'Utilities' ? 'bg-yellow-500' :
                            item.category === 'Insurance' ? 'bg-blue-500' :
                            item.category === 'Healthcare' ? 'bg-teal-500' :
                            item.category === 'Savings' ? 'bg-emerald-500' :
                            item.category === 'Personal' ? 'bg-purple-500' :
                            item.category === 'Entertainment' ? 'bg-pink-500' : 'bg-brand-500'
                          )}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[10px] text-slate-400 dark:text-slate-500 italic pb-1">No expenses recorded this month.</p>
            )}
          </div>
        </motion.div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {/* Budget Alerts Bar - Only shown if there are alerts */}
      {budgetAlerts.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="col-span-full bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 p-4 rounded-[32px] flex items-center gap-4 overflow-x-auto no-scrollbar"
        >
          <div className="p-2 bg-red-500 text-white rounded-xl shrink-0">
            <AlertCircle size={20} />
          </div>
          <div className="flex gap-4 items-center whitespace-nowrap">
            <p className="text-sm font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">Budget Alerts:</p>
            {budgetAlerts.map(alert => (
              <div key={alert.category} className="flex items-center gap-2 px-3 py-1 bg-white dark:bg-white/5 rounded-full border border-red-200 dark:border-red-500/20">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{alert.category}</span>
                <span className={cn(
                  "text-[10px] font-black px-1.5 py-0.5 rounded-md",
                  alert.spent > alert.limit ? "bg-red-500 text-white" : "bg-amber-500 text-white"
                )}>
                  {Math.round((alert.spent / alert.limit) * 100)}%
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Main Cash Flow Chart */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="lg:col-span-2 card-aura p-8"
      >
        <div className="flex items-center justify-between mb-10">
          <div>
            <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Cash Flow</h3>
            <p className="text-sm text-slate-500">Monthly income vs expenses overview</p>
          </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-brand-500 shadow-lg shadow-brand-500/20" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Incomes</span>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-accent-500 shadow-lg shadow-accent-500/20" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expenses</span>
              </div>
            </div>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="8 8" vertical={false} stroke="#94a3b8" opacity={0.05} />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} 
                dy={15}
              />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '4 4' }} />
              <Line 
                type="monotone" 
                dataKey="income" 
                name="Income"
                stroke="#8b5cf6" 
                strokeWidth={5} 
                dot={false}
                activeDot={{ r: 8, strokeWidth: 2, stroke: '#fff', fill: '#8b5cf6' }}
                animationDuration={2000}
              />
              <Line 
                type="monotone" 
                dataKey="expense" 
                name="Expense"
                stroke="#06b6d4" 
                strokeWidth={5} 
                dot={false}
                activeDot={{ r: 8, strokeWidth: 2, stroke: '#fff', fill: '#06b6d4' }}
                animationDuration={2000}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Smart Tips Section */}
      <SmartTips state={state} />

      {/* Subscriptions Widget */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="card-aura p-8 flex flex-col"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Subscriptions</h3>
            <p className="text-xs text-slate-500 mt-1">Monthly recurring expenses</p>
          </div>
          <div className="p-3 bg-accent-500 text-white rounded-2xl shadow-lg shadow-accent-500/30">
            <Repeat size={20} />
          </div>
        </div>
        
        <div className="flex-1 space-y-4">
          {subscriptions.length > 0 ? (
            <>
              <div className="space-y-3">
                {subscriptions.slice(0, 3).map(sub => (
                  <div key={sub.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white dark:bg-dark-bg flex items-center justify-center text-xs font-bold text-slate-400">
                        {sub.description[0]}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{sub.description}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-widest">{sub.frequency}</p>
                      </div>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{formatCurrency(sub.amount)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-white/5">
                <div className="flex justify-between items-end">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Monthly Total</p>
                  <p className="text-xl font-display font-bold text-brand-600">{formatCurrency(totalMonthlySubs)}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-8">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-300 mb-4">
                <Repeat size={24} />
              </div>
              <p className="text-xs font-medium text-slate-400">No recurring transactions found.</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Calendar Widget */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card-aura p-8"
      >
        <div className="flex items-center justify-between mb-8">
          <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white">{format(new Date(), 'MMMM')}</h3>
          <div className="p-3 bg-brand-600 text-white rounded-2xl shadow-lg shadow-brand-500/30">
            <CalendarIcon size={20} />
          </div>
        </div>
        <div className="grid grid-cols-7 gap-3 text-center text-[10px]">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <div key={`${d}-${i}`} className="font-bold text-slate-400 mb-3 uppercase tracking-[0.2em]">{d}</div>
          ))}
          {Array.from({ length: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() }).map((_, i) => (
            <motion.div 
              key={i} 
              whileHover={{ scale: 1.15 }}
              className={cn(
                "py-3 rounded-2xl font-bold text-xs transition-all cursor-default",
                i + 1 === new Date().getDate() 
                  ? "bg-brand-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]" 
                  : "text-slate-600 dark:text-slate-400 hover:bg-white/40 dark:hover:bg-white/5"
              )}
            >
              {i + 1}
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Transactions List */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="lg:col-span-2 glass p-4 sm:p-8 md:p-10 rounded-[24px] sm:rounded-[40px] border border-white/40 dark:border-white/10 shadow-2xl backdrop-blur-3xl"
      >
        <div className="flex items-center justify-between mb-6 sm:mb-10">
          <div>
            <h3 className="font-display font-bold text-xl sm:text-2xl md:text-3xl text-slate-900 dark:text-white tracking-tight">Recent Activity</h3>
            <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1">Your latest financial movements</p>
          </div>
          <button 
            onClick={onAddTransaction}
            className="p-2.5 sm:p-4 bg-brand-600 text-white rounded-xl sm:rounded-2xl hover:bg-brand-700 transition-all shadow-xl shadow-brand-500/30 active:scale-95 shrink-0"
          >
            <ArrowUpRight size={20} className="sm:w-6 sm:h-6" />
          </button>
        </div>
        <div className="space-y-4 sm:space-y-6">
          {recentTransactions.map((t, index) => (
            <motion.div 
              key={t.id} 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + (index * 0.05) }}
              className="flex items-center justify-between group p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl hover:bg-white/40 dark:hover:bg-white/5 transition-all cursor-default border border-transparent hover:border-white/40 dark:hover:border-white/10"
            >
              <div className="flex items-center gap-3 sm:gap-5 min-w-0">
                <div className={cn(
                  "w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center font-bold text-sm sm:text-xl shadow-sm transition-transform duration-300 group-hover:scale-110 border shrink-0",
                  t.type === 'income' ? "bg-accent-500/10 text-accent-500 border-accent-500/20" : "bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-white/10"
                )}>
                  {t.description[0]}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white text-sm sm:text-lg truncate pr-2">{t.description}</p>
                  <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 sm:mt-1">
                    {format(new Date(t.date), 'MMM dd, HH:mm a')}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className={cn(
                  "font-display font-bold text-sm sm:text-xl md:text-2xl tracking-tight",
                  t.type === 'income' ? "text-accent-500" : "text-slate-900 dark:text-white"
                )}>
                  {t.type === 'income' ? '+' : ''}{formatCurrency(t.amount)}
                </p>
                <p className="text-[8px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-0.5 sm:mt-1">{t.category}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Donut Chart & Balance */}
      <div className="space-y-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass p-5 sm:p-8 md:p-10 rounded-[24px] sm:rounded-[40px] border border-white/40 dark:border-white/10 shadow-2xl backdrop-blur-3xl"
        >
          <h3 className="font-display font-bold text-xl sm:text-2xl md:text-3xl text-slate-900 dark:text-white mb-6 md:mb-10 tracking-tight">Allocation</h3>
          <div className="h-[200px] w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={6}
                  dataKey="value"
                  stroke="none"
                  animationBegin={500}
                  animationDuration={1500}
                  cornerRadius={8}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-0.5">Spent</p>
              <p className="text-xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
                {formatCurrency(categoryData.reduce((acc, curr) => acc + curr.value, 0))}
              </p>
            </div>
          </div>
          <div className="mt-6 md:mt-8 grid grid-cols-2 gap-3.5">
            {categoryData.slice(0, 4).map((item, index) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">{item.name}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass p-5 sm:p-8 md:p-10 bg-brand-600/20 dark:bg-brand-600/10 text-slate-900 dark:text-white border-brand-600/20 dark:border-brand-600/20 shadow-2xl backdrop-blur-3xl rounded-[24px] sm:rounded-[40px] relative overflow-hidden"
        >
          <div className="relative z-10">
            <p className="text-[9px] sm:text-[10px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-[0.3em] mb-2 sm:mb-3">Available Funds</p>
            <h4 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold mb-3 sm:mb-4 tracking-tight">{formatCurrency(availableFunds)}</h4>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-accent-500/10 text-accent-500 px-2.5 py-1 sm:py-1.5 rounded-xl text-[9px] sm:text-[10px] font-bold border border-accent-500/20">
                <TrendingUp size={12} className="sm:w-3.5 sm:h-3.5" />
                +8.2%
              </div>
              <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest">vs last month</span>
            </div>
          </div>
          <IndianRupee className="absolute -right-8 -bottom-8 text-brand-600/10 w-36 h-36 sm:w-48 sm:h-48 rotate-12 pointer-events-none" />
        </motion.div>
      </div>
    </div>
  );
}
