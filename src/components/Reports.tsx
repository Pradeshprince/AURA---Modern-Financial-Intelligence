import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Sparkles, 
  Download, 
  Calendar, 
  ArrowRight,
  Home,
  Car,
  Utensils,
  Lightbulb,
  Shield,
  Heart,
  User,
  Film,
  HelpCircle,
  PiggyBank,
  CheckCircle2,
  AlertTriangle,
  Award,
  Zap,
  Info
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { getFinancialAdvice } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import { cn, formatCurrency } from '../lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { jsPDF } from 'jspdf';
import autoTable, { applyPlugin } from 'jspdf-autotable';

// Apply the autoTable plugin to jsPDF to avoid "doc.autoTable is not a function" error
applyPlugin(jsPDF);
import { toast } from 'sonner';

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

// Custom ReactMarkdown renderers for pristine elegant typography and brighter elements
const markdownComponents = {
  h1: ({ children, ...props }: any) => (
    <h1 className="text-xl sm:text-2xl font-display font-black text-slate-950 dark:text-white mt-8 mb-4 border-b border-brand-500/10 pb-2 flex items-center gap-2" {...props}>
      <span className="w-1.5 h-6 bg-brand-500 rounded-full shrink-0" />
      {children}
    </h1>
  ),
  h2: ({ children, ...props }: any) => (
    <h2 className="text-lg sm:text-xl font-display font-black text-slate-900 dark:text-slate-100 mt-6 mb-3 flex items-center gap-1.5" {...props}>
      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: any) => (
    <h3 className="text-base sm:text-lg font-sans font-bold text-slate-900 dark:text-slate-200 mt-5 mb-2" {...props}>
      {children}
    </h3>
  ),
  p: ({ children, ...props }: any) => (
    <p className="text-sm sm:text-base text-slate-900 dark:text-white font-medium leading-relaxed mb-4" {...props}>
      {children}
    </p>
  ),
  ul: ({ children, ...props }: any) => (
    <ul className="list-disc pl-6 space-y-2.5 mb-6 text-slate-900 dark:text-white font-medium text-sm sm:text-base" {...props}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }: any) => (
    <ol className="list-decimal pl-6 space-y-2.5 mb-6 text-slate-900 dark:text-white font-medium text-sm sm:text-base" {...props}>
      {children}
    </ol>
  ),
  li: ({ children, ...props }: any) => (
    <li className="pl-1 text-slate-950 dark:text-white leading-relaxed" {...props}>
      {children}
    </li>
  ),
  strong: ({ children, ...props }: any) => (
    <span className="font-extrabold text-brand-700 dark:text-brand-300 bg-brand-500/10 dark:bg-brand-500/25 px-1.5 py-0.5 rounded-md inline" {...props}>
      {children}
    </span>
  ),
  em: ({ children, ...props }: any) => (
    <em className="italic text-slate-950 dark:text-slate-50 font-semibold" {...props}>
      {children}
    </em>
  ),
  blockquote: ({ children, ...props }: any) => (
    <blockquote className="border-l-4 border-brand-500 bg-brand-50/40 dark:bg-brand-500/10 pl-5 pr-4 py-3.5 rounded-r-2xl my-6 italic text-slate-900 dark:text-white font-semibold shadow-inner" {...props}>
      {children}
    </blockquote>
  ),
};

export default function Reports() {
  const { financialState } = useFirebase();
  const [aiReport, setAiReport] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeSegment, setActiveSegment] = useState<'all' | 'essential' | 'discretionary'>('all');

  const currentMonth = new Date().toLocaleString('default', { month: 'long' });
  const currentYear = new Date().getFullYear();

  const monthlyTransactions = financialState.transactions.filter(t => {
    const date = new Date(t.date);
    return date.getMonth() === new Date().getMonth() && date.getFullYear() === new Date().getFullYear();
  });

  const totalIncome = monthlyTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = monthlyTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  // Aggregate category wise expenses
  const categorySpending = monthlyTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc: any[], t) => {
      const existing = acc.find(item => item.name === t.category);
      if (existing) {
        existing.value += t.amount;
      } else {
        acc.push({ name: t.category, value: t.amount });
      }
      return acc;
    }, [])
    .sort((a, b) => b.value - a.value);

  // Divide categories into Essential (Housing, Utilities, Food, Transportation, Insurance, Healthcare) vs Discretionary (Personal, Entertainment, Savings)
  const filteredCategorySpending = categorySpending.filter(item => {
    const essentialCategories = ['Housing', 'Utilities', 'Food', 'Transportation', 'Insurance', 'Healthcare'];
    if (activeSegment === 'all') return true;
    if (activeSegment === 'essential') return essentialCategories.includes(item.name);
    return !essentialCategories.includes(item.name);
  });

  const totalFilteredExps = filteredCategorySpending.reduce((sum, i) => sum + i.value, 0);

  // Dynamic Finance Rating based on savings rate and spending limits
  const { grade, gradeColor, gradeText, description } = (() => {
    if (savingsRate >= 30) {
      return { grade: 'A+', gradeColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', gradeText: 'Optimal Wealth Cultivator', description: 'Excellent savings velocity. Capital growth potential is extremely high.' };
    } else if (savingsRate >= 20) {
      return { grade: 'A', gradeColor: 'text-teal-500 bg-teal-500/10 border-teal-500/20', gradeText: 'Balanced Growth Engine', description: 'Strong surplus management. Budget configuration is serving targets well.' };
    } else if (savingsRate >= 10) {
      return { grade: 'B', gradeColor: 'text-brand-500 bg-brand-500/10 border-brand-500/20', gradeText: 'Moderate Capitalizer', description: 'Surplus flow is healthy but discretionary spending carries optimization flags.' };
    } else if (savingsRate >= 0) {
      return { grade: 'C', gradeColor: 'text-amber-500 bg-amber-500/10 border-amber-500/20', gradeText: 'Margin Level Saver', description: 'Your net income is positive but safety buffers are vulnerable to volatility scale.' };
    } else {
      return { grade: 'D', gradeColor: 'text-rose-500 bg-rose-500/10 border-rose-500/20', gradeText: 'Deficit Risk Profile', description: 'Monthly spending dominates input ledger streams. Consolidate discretionary cards.' };
    }
  })();

  const generateAIReport = async () => {
    setIsLoading(true);
    const prompt = `
      Please generate a comprehensive monthly financial report for ${currentMonth} ${currentYear}.
      Summary data:
      - Total Income: ₹${totalIncome}
      - Total Expenses: ₹${totalExpenses}
      - Net Savings: ₹${netSavings}
      - Savings Rate: ${savingsRate.toFixed(1)}%
      - Top Spending Categories: ${categorySpending.slice(0, 3).map(c => `${c.name}: ₹${c.value}`).join(', ')}
      
      Structure the report with:
      1. **Executive Summary**: A high-level overview of the month.
      2. **Spending Analysis**: Insights into where the money went (e.g. key focus on top categories).
      3. **Goal Progress**: How this month's performance impacts long-term goals.
      4. **Actionable Recommendations**: 3 specific things to improve next month.
      5. **Financial Health Grade**: Assign a grade (A+ to F) with a brief justification.
    `;
    const advice = await getFinancialAdvice(financialState, prompt);
    setAiReport(advice);
    setIsLoading(false);
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      
      // Header
      doc.setFillColor(79, 70, 229); // Brand color
      doc.rect(0, 0, pageWidth, 40, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.text('AURA FINANCIAL REPORT', 20, 25);
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(`${currentMonth} ${currentYear}`, 20, 33);
      
      // Summary Section
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Monthly Summary', 20, 55);
      
      const summaryData = [
        ['Total Income', formatCurrency(totalIncome)],
        ['Total Expenses', formatCurrency(totalExpenses)],
        ['Net Savings', formatCurrency(netSavings)],
        ['Savings Rate', `${savingsRate.toFixed(1)}%`]
      ];
      
      autoTable(doc, {
        startY: 60,
        head: [['Metric', 'Value']],
        body: summaryData,
        theme: 'striped',
        headStyles: { fillColor: [79, 70, 229] },
        margin: { left: 20, right: 20 }
      });
      
      // Category Spending
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Spending by Category', 20, (doc as any).lastAutoTable.finalY + 15);
      
      const categoryData = categorySpending.map(c => [c.name, formatCurrency(c.value)]);
      
      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 20,
        head: [['Category', 'Amount']],
        body: categoryData,
        theme: 'grid',
        headStyles: { fillColor: [6, 182, 212] },
        margin: { left: 20, right: 20 }
      });
      
      // AI Insights
      if (aiReport) {
        doc.addPage();
        doc.setFillColor(79, 70, 229);
        doc.rect(0, 0, pageWidth, 20, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(14);
        doc.text('Aura AI Insights', 20, 13);
        
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        
        const splitText = doc.splitTextToSize(aiReport.replace(/[*#]/g, ''), pageWidth - 40);
        doc.text(splitText, 20, 35);
      }
      
      doc.save(`Aura_Report_${currentMonth}_${currentYear}.pdf`);
      toast.success('Report exported successfully');
    } catch (error) {
      console.error('PDF Export failed:', error);
      toast.error('Failed to export PDF');
    }
  };

  useEffect(() => {
    if (financialState.transactions.length > 0 && !aiReport) {
      generateAIReport();
    }
  }, [financialState.transactions]);

  return (
    <div className="space-y-8 pb-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-2">
            <Zap size={12} className="animate-pulse" /> Diagnostic & Strategy Engine
          </div>
          <h2 className="text-3xl sm:text-4xl font-display font-black text-slate-900 dark:text-white tracking-tight">Financial Insights</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Performance report for {currentMonth} {currentYear}</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={generateAIReport}
            disabled={isLoading}
            className="flex items-center gap-2 bg-white dark:bg-white/5 text-slate-800 dark:text-white px-5 py-3 rounded-2xl font-bold border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 shadow-sm transition-all"
          >
            <Sparkles size={18} className="text-brand-500" />
            Recalculate Focus
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExportPDF}
            className="flex items-center gap-2 bg-brand-600 text-white px-5 py-3 rounded-2xl font-bold shadow-lg shadow-brand-500/20 hover:bg-brand-700 hover:shadow-brand-500/30 transition-all"
          >
            <Download size={18} />
            Export Portfolio
          </motion.button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Income', value: totalIncome, icon: TrendingUp, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/15', bdr: 'border-emerald-500/10 dark:border-emerald-500/5' },
          { label: 'Total Expenses', value: totalExpenses, icon: TrendingDown, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/15', bdr: 'border-rose-500/10 dark:border-rose-500/5' },
          { label: 'Net Savings', value: netSavings, icon: Target, color: 'text-brand-600 dark:text-brand-400', bg: 'bg-brand-50 dark:bg-brand-900/15', bdr: 'border-brand-500/10 dark:border-brand-500/5' },
          { label: 'Savings Rate', value: `${savingsRate.toFixed(1)}%`, icon: FileText, color: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-50 dark:bg-cyan-900/15', bdr: 'border-cyan-500/10 dark:border-cyan-500/5' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={cn("bg-white dark:bg-white/[0.02] p-6 rounded-3xl border shadow-premium backdrop-blur-md", stat.bdr)}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{stat.label}</span>
              <div className={cn("p-2.5 rounded-xl", stat.bg, stat.color)}>
                <stat.icon size={18} />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {typeof stat.value === 'number' ? `₹${stat.value.toLocaleString()}` : stat.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Smart Diagnostics Section - Clean, Elegant, Highly Human-Readable */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-[40px] p-6 sm:p-8 border border-white/50 dark:border-white/10 shadow-2xl relative overflow-hidden bg-gradient-to-br from-white/80 to-slate-50/50 dark:from-white/[0.01] dark:to-transparent"
      >
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6 justify-between">
          <div className="flex items-center gap-5">
            <div className={cn("w-16 h-16 sm:w-20 sm:h-20 rounded-[28px] border-2 flex items-center justify-center font-display font-black text-3xl sm:text-4xl shadow-md", gradeColor)}>
              {grade}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest">Diagnostic Efficiency Rating</span>
                <span className="w-1.5 h-1.5 bg-brand-500 rounded-full animate-ping" />
              </div>
              <h3 className="text-xl sm:text-2xl font-display font-black text-slate-900 dark:text-white leading-tight mt-1">
                {gradeText}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-medium mt-1.5 max-w-xl">
                {description}
              </p>
            </div>
          </div>
          
          <div className="w-full md:w-auto self-stretch md:self-auto flex items-center gap-4 p-4 rounded-3xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/50 dark:border-white/5">
            <div className="flex-1 md:text-right">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Month Surplus Pool</span>
              <span className={cn("text-xl font-bold block mt-0.5", netSavings >= 0 ? "text-emerald-500" : "text-rose-500")}>
                {netSavings >= 0 ? '+' : ''}{formatCurrency(netSavings)}
              </span>
            </div>
            <div className="w-px h-10 bg-slate-200 dark:bg-white/10" />
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Ledger Efficiency</span>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="h-2 w-16 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-brand-500" 
                    style={{ width: `${Math.max(0, Math.min(savingsRate, 100))}%` }} 
                  />
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{Math.round(savingsRate)}%</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Main Core View Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Aura AI Analysis Box (2/3 width) */}
        <div className="lg:col-span-2">
          <div className="glass p-8 md:p-10 rounded-[40px] border border-white/50 dark:border-emerald-500/10 dark:border-white/5 relative overflow-hidden shadow-2xl bg-gradient-to-br from-white/95 via-white/80 to-slate-50/50 dark:from-indigo-950/20 dark:via-black/70 dark:to-brand-950/10 min-h-[500px]">
            {/* Elegant light paths modeling space glowing essence */}
            <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-brand-500/10 dark:bg-brand-500/25 blur-[90px] pointer-events-none" />
            <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-accent-500/10 dark:bg-accent-500/20 blur-[90px] pointer-events-none" />

            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pb-6 border-b border-slate-200/50 dark:border-white/5">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-brand-500/15 text-brand-600 dark:text-brand-400 shadow-sm relative">
                    <Sparkles size={22} className="animate-pulse" />
                    <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-display font-black bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:via-brand-200 dark:to-cyan-200 bg-clip-text text-transparent flex items-center gap-1.5 leading-none">
                      Aura AI Analysis
                    </h3>
                    <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 gap-1.5 tracking-wider mt-1.5 flex items-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Live Gemini Strategy Model
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="px-3.5 py-1.5 bg-brand-500/10 dark:bg-brand-500/20 border border-brand-500/20 text-brand-700 dark:text-brand-300 rounded-full text-xs font-bold uppercase tracking-widest shadow-sm">
                    Strategic Advisor
                  </div>
                  <div className="w-2.5 h-2.5 bg-brand-500 dark:bg-brand-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(139,92,246,0.6)]" />
                </div>
              </div>

              {/* Glowing Interactive Diagnostics Warning */}
              {totalIncome === 0 && (
                <div className="p-4 mb-6 rounded-2xl bg-amber-500/10 border border-amber-505/20 flex gap-3 text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="shrink-0 mt-0.5" size={18} />
                  <p className="text-xs font-semibold leading-relaxed">
                    Income ledger is blank. Add income streams in standard sheets transactions to populate critical cashflow ratios.
                  </p>
                </div>
              )}

              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-28 space-y-4">
                  <motion.div
                    animate={{ rotate: 360, scale: [1, 1.1, 1] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    className="relative w-16 h-16 flex items-center justify-center"
                  >
                    <Sparkles size={48} className="text-brand-500" />
                    <div className="absolute inset-0 bg-brand-500/30 blur-2xl rounded-full scale-110" />
                  </motion.div>
                  <p className="text-brand-600 dark:text-brand-300 font-bold tracking-tight text-base animate-pulse">Aura is executing financial vectors...</p>
                  <p className="text-slate-400 text-xs font-medium max-w-xs text-center leading-normal">Parsing transaction patterns and compiling personalized savings advice.</p>
                </div>
              ) : (
                <div className="markdown-body text-slate-950 dark:text-white text-base leading-relaxed break-words space-y-4 font-semibold selection:bg-brand-500/30 selection:text-white">
                  <ReactMarkdown components={markdownComponents}>
                    {aiReport || "No data available to generate a report yet. Add personal daily ledger transactions, then tap 'Recalculate Focus' above."}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Financial Metrics & Categories (1/3 width) */}
        <div className="space-y-8">
          
          {/* Spending Analysis Section */}
          <div className="glass p-8 rounded-[40px] border border-white/50 dark:border-white/5 relative overflow-hidden bg-gradient-to-br from-white/95 to-slate-50/50 dark:from-white/[0.01]">
            <div className="mb-6">
              <h3 className="text-xl font-display font-black text-slate-900 dark:text-white leading-tight">Spending allocation</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Allocation parameters across custom limits</p>
            </div>

            {/* Segment Controls for Better Visual Navigation */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-white/5 rounded-2xl border border-slate-200/50 dark:border-white/5 mb-6">
              {[
                { id: 'all', label: 'All' },
                { id: 'essential', label: 'Needs' },
                { id: 'discretionary', label: 'Wants' }
              ].map(segment => (
                <button
                  key={segment.id}
                  onClick={() => setActiveSegment(segment.id as any)}
                  className={cn(
                    "py-2 px-1 text-center rounded-xl text-xs font-bold transition-all uppercase tracking-wider",
                    activeSegment === segment.id 
                      ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200/30" 
                      : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                  )}
                >
                  {segment.label}
                </button>
              ))}
            </div>

            <div className="h-[240px] relative">
              {filteredCategorySpending.length === 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                  <Info size={28} className="text-slate-400 mb-2" />
                  <p className="text-slate-400 text-xs font-medium">No active outlay recorded for this category segment.</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={filteredCategorySpending} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(128,128,128,0.1)" />
                    <XAxis type="number" hide />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      width={90} 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                    />
                    <Tooltip 
                      cursor={{ fill: 'rgba(99, 102, 241, 0.04)' }}
                      contentStyle={{ 
                        backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                        color: '#000000',
                        borderRadius: '16px', 
                        border: '1px solid rgba(0,0,0,0.05)',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                      }}
                      formatter={(val: number) => [`₹${val.toLocaleString()}`, 'Spent']}
                    />
                    <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={14}>
                      {filteredCategorySpending.map((entry, index) => {
                        // Color progression down the chart
                        const colors = ['#8b5cf6', '#6366f1', '#06b6d4', '#14b8a6', '#0ea5e9'];
                        return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Segment Outlays List */}
            {filteredCategorySpending.length > 0 && (
              <div className="mt-6 space-y-3.5 border-t border-slate-100 dark:border-white/5 pt-5">
                {filteredCategorySpending.slice(0, 4).map((item, idx) => {
                  const Icon = categoryIcons[item.name] || HelpCircle;
                  const percent = totalFilteredExps > 0 ? (item.value / totalFilteredExps) * 100 : 0;
                  return (
                    <div key={idx} className="flex items-center gap-3 justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-slate-100 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400">
                          <Icon size={14} />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block leading-tight">{item.name}</span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{Math.round(percent)}% Weight</span>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">{formatCurrency(item.value)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Next Month’s Focus Action Banner Card - Bold, Clean Accent styling */}
          <div className="glass p-8 rounded-[40px] border border-white/50 dark:border-brand-500/15 relative overflow-hidden bg-gradient-to-br from-brand-600 via-indigo-600 to-indigo-800 text-white shadow-2xl">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -translate-y-8 translate-x-8 pointer-events-none" />
            <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-brand-500/30 rounded-full blur-xl pointer-events-none" />

            <div className="relative z-10 flex flex-col justify-between h-full">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-1.5 bg-white/20 text-white px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider">
                  <Award size={11} /> Strategy Focus
                </div>
                <h3 className="text-xl font-display font-black leading-tight tracking-tight">Active Advisory Plan</h3>
                
                <p className="text-white/80 text-xs sm:text-sm font-semibold leading-relaxed">
                  Based on your tracking metrics, curbing discretionary outlay by as little as 10% next month can compound interest channels or fulfill target goals 40 days ahead of forecast velocity curves.
                </p>
              </div>

              <div className="mt-8 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-400 inline shrink-0" />
                    <span className="text-[10px] uppercase font-bold text-white/90 tracking-wide">Action Plan Enabled</span>
                  </div>
                  <button className="flex items-center gap-1 text-xs font-black hover:gap-1.5 transition-all text-white bg-white/15 px-3 py-1.5 rounded-xl border border-white/10 hover:bg-white/25">
                    View Advice <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
