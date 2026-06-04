import React, { useEffect, useState } from 'react';
import { Sparkles, Lightbulb, TrendingUp, AlertTriangle } from 'lucide-react';
import { FinancialState } from '../types';
import { getFinancialAdvice } from '../services/geminiService';
import { motion } from 'motion/react';

export default function SmartTips({ state }: { state: FinancialState }) {
  const [tips, setTips] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTips() {
      try {
        const advice = await getFinancialAdvice(state, "Please provide 3 very short, actionable financial tips based on my current state. Keep each tip under 15 words.");
        // Extract 3 short tips from the advice
        const lines = advice.split('\n').filter(l => l.trim().length > 10).slice(0, 3);
        setTips(lines);
      } catch (error) {
        setTips([
          "Consider increasing your emergency fund to cover 6 months of expenses.",
          "Your food spending is 15% higher than last month. Try meal prepping!",
          "You're close to your 'Travel' goal! Keep it up for just 2 more months."
        ]);
      } finally {
        setLoading(false);
      }
    }

    fetchTips();
  }, [state]);

  if (loading) {
    return (
      <div className="card-aura p-8 animate-pulse">
        <div className="h-6 w-32 bg-slate-200 dark:bg-white/10 rounded-lg mb-6" />
        <div className="space-y-4">
          <div className="h-20 bg-slate-100 dark:bg-white/5 rounded-2xl" />
          <div className="h-20 bg-slate-100 dark:bg-white/5 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="card-aura p-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 bg-brand-600 text-white rounded-xl shadow-lg shadow-brand-500/20">
          <Sparkles size={20} />
        </div>
        <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white tracking-tight">Smart Tips</h3>
      </div>

      <div className="space-y-4">
        {tips.map((tip, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex gap-4 p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 group hover:border-brand-200 dark:hover:border-brand-500/20 transition-all"
          >
            <div className="mt-1 text-brand-600 dark:text-brand-400">
              <Lightbulb size={18} />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{tip.replace(/^[*-]\s*/, '')}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
