import React, { useState } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, Plus, Trash2, PieChart, Wallet, Briefcase, IndianRupee } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { Investment } from '../types';
import { cn } from '../lib/utils';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

export default function Investments() {
  const { financialState, addInvestment, deleteInvestment } = useFirebase();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'Stock' as Investment['type'],
    amount: '',
    currentValue: ''
  });

  const investments = financialState.investments || [];
  const totalInvested = investments.reduce((sum, inv) => sum + inv.amount, 0);
  const totalCurrentValue = investments.reduce((sum, inv) => sum + inv.currentValue, 0);
  const totalProfit = totalCurrentValue - totalInvested;
  const profitPercentage = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

  const chartData = investments.reduce((acc: any[], inv) => {
    const existing = acc.find(item => item.name === inv.type);
    if (existing) {
      existing.value += inv.currentValue;
    } else {
      acc.push({ name: inv.type, value: inv.currentValue });
    }
    return acc;
  }, []);

  const COLORS = ['#6366f1', '#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addInvestment({
      ...formData,
      amount: Number(formData.amount),
      currentValue: Number(formData.currentValue)
    });
    setIsModalOpen(false);
    setFormData({ name: '', type: 'Stock', amount: '', currentValue: '' });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight">Investment Portfolio</h2>
          <p className="text-xs sm:text-base text-slate-500 dark:text-slate-400 font-medium">Track your wealth growth across assets</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 bg-brand-600 text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-bold font-sans text-xs sm:text-sm shadow-lg shadow-brand-500/30 self-start sm:self-auto shrink-0 w-full sm:w-auto"
        >
          <Plus size={16} className="sm:w-5 sm:h-5" />
          Add Asset
        </motion.button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass p-4 sm:p-6 rounded-[20px] sm:rounded-[32px] border border-slate-100 dark:border-white/5"
        >
          <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="p-2.5 sm:p-3 bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 rounded-xl sm:rounded-2xl">
              <Wallet size={20} className="sm:w-6 sm:h-6" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Invested</p>
          </div>
          <p className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white">₹{totalInvested.toLocaleString()}</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass p-4 sm:p-6 rounded-[20px] sm:rounded-[32px] border border-slate-100 dark:border-white/5"
        >
          <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="p-2.5 sm:p-3 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400 rounded-xl sm:rounded-2xl">
              <TrendingUp size={20} className="sm:w-6 sm:h-6" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Current Value</p>
          </div>
          <p className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white">₹{totalCurrentValue.toLocaleString()}</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass p-4 sm:p-6 rounded-[20px] sm:rounded-[32px] border border-slate-100 dark:border-white/5 sm:col-span-2 md:col-span-1"
        >
          <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="p-2.5 sm:p-3 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl sm:rounded-2xl">
              <PieChart size={20} className="sm:w-6 sm:h-6" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Returns</p>
          </div>
          <div className="flex items-baseline gap-2">
            <p className={cn(
              "text-xl sm:text-3xl font-bold",
              totalProfit >= 0 ? "text-emerald-600" : "text-rose-600"
            )}>
              ₹{Math.abs(totalProfit).toLocaleString()}
            </p>
            <span className={cn(
              "text-[10px] sm:text-sm font-bold px-1.5 sm:px-2 py-0.5 rounded-lg",
              totalProfit >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
            )}>
              {totalProfit >= 0 ? '+' : ''}{profitPercentage.toFixed(2)}%
            </span>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        <div className="glass p-5 sm:p-8 rounded-[24px] sm:rounded-[40px] border border-slate-100 dark:border-white/5">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-4 sm:mb-6">Asset Allocation</h3>
          <div className="h-[250px] sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.8)', 
                    borderRadius: '16px', 
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                  }}
                />
                <Legend verticalAlign="bottom" height={36}/>
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass p-5 sm:p-8 rounded-[24px] sm:rounded-[40px] border border-slate-100 dark:border-white/5">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-4 sm:mb-6">Your Assets</h3>
          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
            {investments.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between p-3.5 sm:p-4 bg-slate-50 dark:bg-white/5 rounded-2xl group transition-all">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <div className="p-2 bg-white dark:bg-dark-bg rounded-xl shadow-sm shrink-0">
                    <Briefcase size={18} className="text-brand-600 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white text-xs sm:text-base truncate">{inv.name}</p>
                    <p className="text-[10px] sm:text-xs text-slate-500 font-medium">{inv.type}</p>
                  </div>
                </div>
                <div className="text-right flex items-center gap-3 sm:gap-6 shrink-0">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white text-xs sm:text-base">₹{inv.currentValue.toLocaleString()}</p>
                    <p className={cn(
                      "text-[10px] sm:text-xs font-bold",
                      inv.currentValue >= inv.amount ? "text-emerald-600" : "text-rose-600"
                    )}>
                      {inv.currentValue >= inv.amount ? '+' : ''}{((inv.currentValue - inv.amount) / inv.amount * 100).toFixed(1)}%
                    </p>
                  </div>
                  <button 
                    onClick={() => deleteInvestment(inv.id)}
                    className="p-1.5 sm:p-2 text-slate-400 hover:text-rose-600 transition-colors opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                    title="Delete Asset"
                  >
                    <Trash2 size={16} className="sm:w-4.5 sm:h-4.5" />
                  </button>
                </div>
              </div>
            ))}
            {investments.length === 0 && (
              <div className="text-center py-12">
                <p className="text-slate-400 font-medium text-sm">No investments added yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-dark-card p-8 rounded-[40px] w-full max-w-md shadow-2xl"
          >
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Add New Asset</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Asset Name</label>
                <input 
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-bg focus:ring-2 focus:ring-brand-500 outline-none dark:text-white"
                  placeholder="e.g. Reliance Stocks, HDFC Mutual Fund"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Asset Type</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value as any})}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-bg focus:ring-2 focus:ring-brand-500 outline-none dark:text-white"
                >
                  <option value="Stock">Stock</option>
                  <option value="Mutual Fund">Mutual Fund</option>
                  <option value="Gold">Gold</option>
                  <option value="Fixed Deposit">Fixed Deposit</option>
                  <option value="Crypto">Crypto</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Invested Amount</label>
                  <input 
                    type="number"
                    required
                    value={formData.amount}
                    onChange={e => setFormData({...formData, amount: e.target.value})}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-bg focus:ring-2 focus:ring-brand-500 outline-none dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Current Value</label>
                  <input 
                    type="number"
                    required
                    value={formData.currentValue}
                    onChange={e => setFormData({...formData, currentValue: e.target.value})}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-dark-bg focus:ring-2 focus:ring-brand-500 outline-none dark:text-white"
                  />
                </div>
              </div>
              <div className="flex gap-4 mt-8">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-6 py-3 rounded-2xl font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-6 py-3 rounded-2xl font-bold bg-brand-600 text-white shadow-lg shadow-brand-500/30"
                >
                  Add Asset
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
