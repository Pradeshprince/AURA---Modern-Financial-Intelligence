import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeftRight,
  TrendingUp, 
  TrendingDown, 
  Sparkles,
  Info,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  PiggyBank,
  ArrowRight,
  Coins,
  Shield,
  Zap,
  Activity,
  Calculator,
  Compass
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { getFinancialAdvice } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import { cn, formatCurrency } from '../lib/utils';
import { 
  ComposedChart,
  Bar, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  Cell,
  Area,
  AreaChart
} from 'recharts';
import { toast } from 'sonner';

// Custom markdown components for custom elegant styling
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
    <li className="pl-1 text-slate-955 dark:text-white leading-relaxed" {...props}>
      {children}
    </li>
  ),
  strong: ({ children, ...props }: any) => (
    <span className="font-extrabold text-brand-700 dark:text-brand-300 bg-brand-500/10 dark:bg-brand-500/25 px-1.5 py-0.5 rounded-md inline" {...props}>
      {children}
    </span>
  ),
  em: ({ children, ...props }: any) => (
    <em className="italic text-slate-955 dark:text-slate-50 font-semibold" {...props}>
      {children}
    </em>
  ),
  blockquote: ({ children, ...props }: any) => (
    <blockquote className="border-l-4 border-brand-500 bg-brand-50/40 dark:bg-brand-500/10 pl-5 pr-4 py-3.5 rounded-r-2xl my-6 italic text-slate-900 dark:text-white font-semibold shadow-inner" {...props}>
      {children}
    </blockquote>
  ),
};

export default function CashFlow() {
  const { financialState } = useFirebase();
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [daysFilter, setDaysFilter] = useState<30 | 90 | 180>(180);
  
  // Simulation interactive State variables
  const [simExpenseAdjustment, setSimExpenseAdjustment] = useState<number>(0); // slider percentage (-50% to +50%)
  const [simInflowAdjustment, setSimInflowAdjustment] = useState<number>(0);   // slider percentage (-50% to +50%)
  const [lastSyncedInflow, setLastSyncedInflow] = useState<number>(0);
  const [lastSyncedExpense, setLastSyncedExpense] = useState<number>(0);
  const [riskProfile, setRiskProfile] = useState<'conservative' | 'balanced' | 'aggressive'>('balanced');
  const [simCutSubs, setSimCutSubs] = useState<string[]>([]);

  // Grab user list of transactions
  const transactions = financialState.transactions;
  const investments = financialState.investments;

  // Derive liquid balance and investment base
  const totalBalance = transactions.reduce((sum, t) => 
    t.type === 'income' ? sum + t.amount : sum - t.amount, 0
  );
  const totalInvestments = investments?.reduce((sum, inv) => sum + inv.currentValue, 0) || 0;
  const totalLiquidAssets = totalBalance + totalInvestments;

  // Parse transactions into monthly buckets
  const monthlyDataMap: Record<string, { monthKey: string; monthName: string; income: number; expense: number; txCount: number }> = {};
  
  // Sort transactions in ascending date to reconstruct compounding flow
  const sortedTransactions = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  sortedTransactions.forEach(t => {
    const tDate = new Date(t.date);
    const monthKey = `${tDate.getFullYear()}-${String(tDate.getMonth() + 1).padStart(2, '0')}`;
    const monthName = tDate.toLocaleString('default', { month: 'short', year: '2-digit' });

    if (!monthlyDataMap[monthKey]) {
      monthlyDataMap[monthKey] = {
        monthKey,
        monthName,
        income: 0,
        expense: 0,
        txCount: 0
      };
    }

    if (t.type === 'income') {
      monthlyDataMap[monthKey].income += t.amount;
    } else {
      monthlyDataMap[monthKey].expense += t.amount;
    }
    monthlyDataMap[monthKey].txCount += 1;
  });

  // Convert map to sorted array
  const rawMonthlyList = Object.values(monthlyDataMap).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  
  // Filter list to keep recent records according to daysFilter
  const monthsLimit = daysFilter === 30 ? 1 : daysFilter === 90 ? 3 : 6;
  const monthlyList = rawMonthlyList.slice(-monthsLimit);

  // Cumulative Position compounding calculation
  let runningCumulative = totalLiquidAssets - sortedTransactions.reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);
  
  // Reconstruct history timeline
  const chartData = rawMonthlyList.map(item => {
    runningCumulative += (item.income - item.expense);
    return {
      ...item,
      netFlow: item.income - item.expense,
      cumulativeAssets: runningCumulative
    };
  }).slice(-monthsLimit);

  // Core metrics computation
  const activeMonthsCount = Math.max(monthlyList.length, 1);
  const totalInflow = monthlyList.reduce((sum, m) => sum + m.income, 0);
  const totalOutflow = monthlyList.reduce((sum, m) => sum + m.expense, 0);

  const subscriptionsList = [
    { id: 'ott', label: 'OTT Streaming Bundle', cost: 899, icon: '🎬' },
    { id: 'saas', label: 'Premium Software Seat', cost: 1450, icon: '💻' },
    { id: 'food', label: 'Gourmet Delivery Club', cost: 350, icon: '🍔' },
    { id: 'gym', label: 'Active Fitness Gym', cost: 2200, icon: '🏋️' }
  ];

  const simCutSavings = simCutSubs.reduce((sum, id) => {
    const costMap: Record<string, number> = { ott: 899, saas: 1450, food: 350, gym: 2200 };
    return sum + (costMap[id] || 0);
  }, 0);

  // Dynamic Real-time Safe-to-Spend Computation
  let riskSafetyFactor = 1.5; // Balanced
  if (riskProfile === 'conservative') riskSafetyFactor = 3.0;
  if (riskProfile === 'aggressive') riskSafetyFactor = 0.5;

  const avgMonthlyInflow = totalInflow / activeMonthsCount;
  const baseAvgMonthlyOutflow = totalOutflow / activeMonthsCount;
  const avgMonthlyOutflow = Math.max(0, baseAvgMonthlyOutflow - simCutSavings);
  const avgNetMonthlyCashFlow = avgMonthlyInflow - avgMonthlyOutflow;

  const safetyReserveCushion = avgMonthlyOutflow * riskSafetyFactor;
  const safeToSpendReserve = Math.max(0, totalLiquidAssets - safetyReserveCushion);
  const dailySafeLimit = safeToSpendReserve / 30;

  // Interactive Simulation calculations
  const simulatedMonthlyInflow = avgMonthlyInflow * (1 + simInflowAdjustment / 100);
  const simulatedMonthlyOutflow = avgMonthlyOutflow * (1 + simExpenseAdjustment / 100);
  const simulatedNetCashFlow = simulatedMonthlyInflow - simulatedMonthlyOutflow;

  // Calculate Cash Runway (how many months we can survive using liquid capital)
  const runwayMonths = simulatedNetCashFlow >= 0 
    ? Infinity 
    : totalLiquidAssets / Math.abs(simulatedNetCashFlow);

  // Dynamic Real-time Calculations
  const averageSurplus = avgMonthlyInflow - avgMonthlyOutflow;
  const simulatedSurplus = simulatedMonthlyInflow - simulatedMonthlyOutflow;
  const monthlySavingsDelta = simulatedSurplus - averageSurplus;
  const annualSavingsDelta = monthlySavingsDelta * 12;
  const simulatedSavingsRate = simulatedMonthlyInflow > 0 ? (simulatedSurplus / simulatedMonthlyInflow) * 100 : 0;

  // Compounded value = annualSavingsDelta * (((1.10)^10 - 1) / 0.10) => ~15.937
  const projectedTenYearCompounded = annualSavingsDelta > 0 ? Math.round(annualSavingsDelta * 15.937) : 0;

  // Real-time Visual Grading & Diagnostics
  let liveScoreGrade = 'C';
  let liveScoreColor = 'text-amber-500';
  let liveScoreBg = 'bg-amber-500/10 dark:bg-amber-500/20';
  let liveScoreBorder = 'border-amber-500/20';
  let liveScoreText = 'Moderate Growth & Target Needed';
  let liveScoreDetail = 'Steady base. Secure an extra 5-10% in side-gigs or trim subscriptions to unlock an immediate tier jump.';

  if (simulatedSavingsRate >= 40) {
    liveScoreGrade = 'A+';
    liveScoreColor = 'text-emerald-500 dark:text-emerald-400';
    liveScoreBg = 'bg-emerald-500/10 dark:bg-emerald-500/20';
    liveScoreBorder = 'border-emerald-500/20';
    liveScoreText = 'Elite Wealth Acceleration';
    liveScoreDetail = 'Masterful. Saving over 40% ensures rapid capital growth. You can comfortably automate standard index mutual funds and SIPs.';
  } else if (simulatedSavingsRate >= 25) {
    liveScoreGrade = 'A';
    liveScoreColor = 'text-teal-500 dark:text-teal-400';
    liveScoreBg = 'bg-teal-500/10 dark:bg-teal-500/20';
    liveScoreBorder = 'border-teal-500/20';
    liveScoreText = 'Golden Ratio Compounding';
    liveScoreDetail = 'Excellent saving rate! Your cash flows are perfectly balanced. Over 25% is actively contributing to your financial freedom.';
  } else if (simulatedSavingsRate >= 10) {
    liveScoreGrade = 'B';
    liveScoreColor = 'text-indigo-500 dark:text-indigo-400';
    liveScoreBg = 'bg-indigo-500/10 dark:bg-indigo-500/20';
    liveScoreBorder = 'border-indigo-500/20';
    liveScoreText = 'Healthy Ledger Coverage';
    liveScoreDetail = 'Solid position. Trimming non-essential utility bills or minor dining leaks can accelerate this safely to 25%.';
  } else if (simulatedSavingsRate > 0) {
    liveScoreGrade = 'C';
    liveScoreColor = 'text-amber-500 dark:text-amber-400';
    liveScoreBg = 'bg-amber-500/10 dark:bg-amber-500/20';
    liveScoreBorder = 'border-amber-500/20';
    liveScoreText = 'Tenuous Baseline Safe';
    liveScoreDetail = 'Fragile margins. You are safe but have minimal shock absorber space if unbudgeted events occur.';
  } else if (simulatedSavingsRate === 0) {
    liveScoreGrade = 'D';
    liveScoreColor = 'text-orange-500 dark:text-orange-400';
    liveScoreBg = 'bg-orange-500/10 dark:bg-orange-500/20';
    liveScoreBorder = 'border-orange-500/20';
    liveScoreText = 'Zero Surplus Plateau';
    liveScoreDetail = 'Living paycheck-to-paycheck. Every single rupee coming in went out. Your runway cannot compound further.';
  } else {
    liveScoreGrade = 'F';
    liveScoreColor = 'text-rose-500 dark:text-rose-400';
    liveScoreBg = 'bg-rose-500/10 dark:bg-rose-500/20';
    liveScoreBorder = 'border-rose-500/20';
    liveScoreText = 'Active Capital Bleeding';
    liveScoreDetail = 'Spending exceeding earnings by ' + Math.abs(simulatedSavingsRate).toFixed(0) + '%. Your primary capital reservoir is shrinking monthly. Action suggested.';
  }

  // Pre-configured simulation presets
  const presets = [
    { label: 'Reset (Baseline)', inflow: 0, expense: 0, desc: 'Current average flow' },
    { label: 'Eco Saver', inflow: 0, expense: -15, desc: 'Cut 15% expenses' },
    { label: 'Side Hustle Boost', inflow: 20, expense: 0, desc: 'Gain 20% side income' },
    { label: 'Max Accelerator', inflow: 30, expense: -10, desc: 'Trim outflows & grow inflow' }
  ];

  const handleApplyPreset = (inflow: number, expense: number) => {
    setSimInflowAdjustment(inflow);
    setSimExpenseAdjustment(expense);
    toast.success('Simulation sandbox successfully configured!');
  };

  const triggerStrategicForecast = async () => {
    setIsAiLoading(true);
    setLastSyncedInflow(simInflowAdjustment);
    setLastSyncedExpense(simExpenseAdjustment);
    const prompt = `
      Please compile a professional Cash Flow Strategic Optimization Report for the user based on their historical ledger profile.
      
      Financial Parameters:
      - Total Current Liquid Assets: ₹${totalLiquidAssets.toLocaleString()}
      - Average Monthly Inflow (Income streams): ₹${Math.round(avgMonthlyInflow).toLocaleString()}
      - Average Monthly Outflow (Expenses): ₹${Math.round(avgMonthlyOutflow).toLocaleString()}
      - Average Monthly Net Surplus: ₹${Math.round(avgNetMonthlyCashFlow).toLocaleString()}
      - User's simulated adjustment in interactive sandbox:
         * Simulated Inflow Change: ${simInflowAdjustment >= 0 ? '+' : ''}${simInflowAdjustment}%
         * Simulated Outflow Change: ${simExpenseAdjustment >= 0 ? '+' : ''}${simExpenseAdjustment}%
         * Simulated Net Monthly Position: ₹${Math.round(simulatedNetCashFlow).toLocaleString()}
      
      Historical Monthly Stream:
      ${monthlyList.map(m => `- ${m.monthName}: Inflow: ₹${m.income.toLocaleString()}, Outflow: ₹${m.expense.toLocaleString()}, Net Flow: ₹${(m.income - m.expense).toLocaleString()}`).join('\n')}

      Please organize the advice with:
      1. **Cash Flow Performance Health Audit**: Critically grade current cash flow metrics in the Indian context (A+ down to F based on liquidity and burn velocity).
      2. **Scenario Planning & Velocity Insights**: Evaluate the user's interactive sandbox parameters. Explain the impact of their simulated adjustments (savings or side-hustles) on their cash runway.
      3. **3 High-Impact Accelerations**: Specific actionable ways to compress leak categories or secure higher treasury rates on liquid deposits (such as Sweep-out FDs or high-yield savings in India).
    `;

    try {
      const response = await getFinancialAdvice(financialState, prompt);
      setAiAdvice(response);
    } catch (e) {
      console.error(e);
      toast.error('Could not load AI Cash Flow strategies.');
    } finally {
      setIsAiLoading(false);
    }
  };

  useEffect(() => {
    if (transactions.length > 0 && !aiAdvice) {
      triggerStrategicForecast();
    }
  }, [transactions]);

  return (
    <div className="space-y-8 pb-10">
      {/* Dynamic Tab Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6">
        <div>
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-widest mb-2">
            <Coins size={12} className="animate-spin-slow" /> Active Cash Flow & Liquidity Sandbox
          </div>
          <h2 className="text-xl sm:text-3xl md:text-4xl font-display font-black text-slate-900 dark:text-white tracking-tight">
            Cash Flow Insights
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            Monitor inflows, exits, and compound capital runways
          </p>
        </div>

        {/* Range Selector Controls */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-white/5 rounded-2xl border border-slate-200/50 dark:border-white/5 self-start sm:self-center w-full sm:w-auto overflow-x-auto shrink-0">
          {([
            { label: '30 Days', val: 30 },
            { label: '90 Days', val: 90 },
            { label: '180 Days', val: 180 }
          ] as { label: string; val: 30 | 90 | 180 }[]).map(btn => (
            <button
              key={btn.val}
              onClick={() => setDaysFilter(btn.val)}
              className={cn(
                "flex-1 sm:flex-initial px-3 sm:px-4 py-2 rounded-xl text-[10px] sm:text-xs font-bold transition-all uppercase tracking-wider text-center shrink-0",
                daysFilter === btn.val
                  ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200/30"
                  : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
              )}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Stream */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {[
          { 
            label: 'Avg Monthly Income', 
            val: avgMonthlyInflow, 
            icon: TrendingUp, 
            color: 'text-emerald-500', 
            bg: 'bg-emerald-500/10',
            bdr: 'border-emerald-500/10'
          },
          { 
            label: 'Avg Monthly Expenses', 
            val: avgMonthlyOutflow, 
            icon: TrendingDown, 
            color: 'text-rose-500', 
            bg: 'bg-rose-500/10',
            bdr: 'border-rose-500/10'
          },
          { 
            label: 'Net Surplus Position', 
            val: avgNetMonthlyCashFlow, 
            icon: Activity, 
            color: avgNetMonthlyCashFlow >= 0 ? 'text-cyan-500' : 'text-amber-500', 
            bg: avgNetMonthlyCashFlow >= 0 ? 'bg-cyan-500/10' : 'bg-amber-500/10',
            bdr: avgNetMonthlyCashFlow >= 0 ? 'border-cyan-500/10' : 'border-amber-500/10'
          },
          { 
            label: 'Free Cash Reserve (Liquid)', 
            val: totalLiquidAssets, 
            icon: PiggyBank,
            color: 'text-brand-500', 
            bg: 'bg-brand-500/10',
            bdr: 'border-brand-500/10'
          },
        ].map((kpi, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04 }}
            className={cn("bg-white dark:bg-white/[0.02] p-4 sm:p-6 rounded-2xl sm:rounded-3xl border shadow-premium backdrop-blur-md", kpi.bdr)}
          >
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{kpi.label}</span>
              <div className={cn("p-1.5 sm:p-2 rounded-xl", kpi.bg, kpi.color)}>
                <kpi.icon size={14} className="sm:w-4 sm:h-4" />
              </div>
            </div>
            <p className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {formatCurrency(kpi.val)}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Real-time Safe-to-Spend & Leakage Diagnostics Panel */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass p-5 md:p-6 rounded-[24px] border border-white/50 dark:border-white/10 shadow-xl bg-gradient-to-br from-indigo-50/40 via-white to-indigo-50/20 dark:from-slate-900/60 dark:via-slate-950/80 dark:to-indigo-950/20 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-48 h-48 bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row items-stretch justify-between gap-6 relative z-10">
          
          {/* Section 1: Safe-to-Spend Index Gauge */}
          <div className="flex-1 w-full space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 px-2 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-[9px] font-bold uppercase tracking-wider">Live Treasury Pilot</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              </div>
              <h3 className="text-base sm:text-lg md:text-xl font-display font-black text-slate-900 dark:text-white mt-1.5 leading-none">
                Safe-to-Spend Daily Allowance
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                Risk-adjusted liquid capital allocation designed in real-time to preserve assets
              </p>
            </div>

            {/* Profile Selection triggers */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100/80 dark:bg-white/5 rounded-xl border border-slate-200/45 dark:border-white/5">
              {([
                { id: 'conservative', label: 'Conservative', desc: '3.0mo Cushion' },
                { id: 'balanced', label: 'Balanced', desc: '1.5mo Cushion' },
                { id: 'aggressive', label: 'Growth Booster', desc: '0.5mo Cushion' }
              ] as const).map(prof => (
                <button
                  key={prof.id}
                  onClick={() => {
                    setRiskProfile(prof.id);
                    toast.info(`Safety Profile updated to ${prof.label}`);
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-center transition-all flex flex-col items-center justify-center gap-0.5",
                    riskProfile === prof.id
                      ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200/20"
                      : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                  )}
                >
                  <span>{prof.label}</span>
                  <span className="text-[7px] opacity-70 tracking-normal text-[8px] font-medium font-mono">{prof.desc}</span>
                </button>
              ))}
            </div>

            {/* Display Safe Values */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Daily Allocation Value */}
              <div className="p-3.5 rounded-xl bg-white/70 dark:bg-white/[0.02] border border-slate-200/50 dark:border-white/5 shadow-sm">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Daily Allowance Limit</span>
                <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 block mt-1">
                  {formatCurrency(dailySafeLimit)}
                </span>
                <span className="text-[9px] font-medium text-slate-500 block mt-1">
                  Safe allocation for discretionary outings
                </span>
              </div>

              {/* Preservation Reserve Value */}
              <div className="p-3.5 rounded-xl bg-white/70 dark:bg-white/[0.02] border border-slate-200/50 dark:border-white/5 shadow-sm">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Mandatory Buffer Pool</span>
                <span className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-200 block mt-1.5">
                  {formatCurrency(safetyReserveCushion)}
                </span>
                <span className="text-[9px] font-medium text-slate-500 block mt-1">
                  Core capital protected to survive dry spells
                </span>
              </div>
            </div>
          </div>

          {/* Vertical divider on desktop */}
          <div className="hidden md:block w-px bg-slate-200/60 dark:bg-white/5 self-stretch my-2" />

          {/* Section 2: Zero Leakage Subscriptions Stopper */}
          <div className="w-full md:w-80 space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 px-2 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-mono text-[9px] font-bold uppercase tracking-wider">Zero-Leakage Simulator</span>
              </div>
              <h3 className="text-base sm:text-lg font-display font-black text-slate-900 dark:text-white mt-1.5 leading-none">
                Active Leakage Diagnostic
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                Toggle inactive services to release captured cash-flow instantly 
              </p>
            </div>

            {/* Checkbox Rows of interactive items */}
            <div className="space-y-2">
              {subscriptionsList.map(sub => {
                const isChecked = simCutSubs.includes(sub.id);
                return (
                  <button
                    key={sub.id}
                    onClick={() => {
                      if (isChecked) {
                        setSimCutSubs(prev => prev.filter(x => x !== sub.id));
                        toast.success(`Removed simulated save: ${sub.label}`);
                      } else {
                        setSimCutSubs(prev => [...prev, sub.id]);
                        toast.success(`Simulated subscription cut: Saved ${formatCurrency(sub.cost)}/mo!`);
                      }
                    }}
                    className={cn(
                      "w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all group",
                      isChecked 
                        ? "bg-emerald-500/10 border-emerald-500 dark:bg-emerald-500/20 text-emerald-950 dark:text-emerald-300 shadow-sm"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200/50 dark:bg-white/[0.01] dark:border-white/5 dark:hover:bg-white/[0.03] text-slate-800 dark:text-slate-300"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base shrink-0 select-none">{sub.icon}</span>
                      <div className="min-w-0">
                        <span className="font-bold text-[11px] block truncate group-hover:text-brand-500 transition-colors">
                          {sub.label}
                        </span>
                        <span className="text-[8px] text-slate-400 dark:text-slate-500 block leading-none mt-0.5 uppercase tracking-wider">
                          Recurring outflow
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400 group-hover:text-emerald-500 transition-colors">
                        -{formatCurrency(sub.cost)}
                      </span>
                      <div className={cn(
                        "w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0",
                        isChecked ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 dark:border-white/10"
                      )}>
                        {isChecked && <CheckCircle2 size={11} className="stroke-[3]" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Sum-up impact of cut */}
            {simCutSavings > 0 && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 dark:text-emerald-300 text-[10px] font-bold flex justify-between items-center"
              >
                <span>🚀 Total Speed Released</span>
                <span className="font-black text-xs font-sans">+{formatCurrency(simCutSavings)} / mo</span>
              </motion.div>
            )}
          </div>

        </div>
      </motion.div>

      {/* Main Core Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Cash Flow Visualizer Chart (2/3 Width) */}
        <div className="lg:col-span-2 space-y-6 sm:space-y-8">
          <div className="glass p-4 sm:p-6 md:p-8 rounded-[24px] sm:rounded-[40px] border border-white/50 dark:border-white/10 shadow-2xl bg-gradient-to-br from-white/95 to-slate-50/50 dark:from-white/[0.01]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-base sm:text-lg md:text-xl font-display font-black text-slate-900 dark:text-white leading-tight">Monthly Inflow vs Outflow</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Comparison of entry and exit trends with cumulative assets line</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] sm:text-xs font-semibold flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-lg">
                  <span className="w-2 h-2 sm:w-2.5 sm:h-1 bg-emerald-500 rounded-full" /> Inflows
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-500 bg-rose-500/10 px-2 py-1 rounded-lg">
                  <span className="w-2 h-2 sm:w-2.5 sm:h-1 bg-rose-500 rounded-full" /> Outflows
                </span>
              </div>
            </div>

            <div className="h-[250px] sm:h-[320px] w-full">
              {chartData.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                  <Info size={32} className="text-slate-400 mb-2" />
                  <p className="text-slate-400 text-sm font-semibold">No historical monthly data found. Seeding is required.</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.1)" />
                    <XAxis 
                      dataKey="monthName" 
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                    />
                    <YAxis 
                      yAxisId="left"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                        color: '#000000',
                        borderRadius: '20px', 
                        border: '1px solid rgba(0,0,0,0.05)',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)'
                      }}
                      formatter={(val: any, name: string) => {
                        if (name === "cumulativeAssets") {
                          return [formatCurrency(Number(val)), "Asset Pool"];
                        }
                        if (name === "income") {
                          return [formatCurrency(Number(val)), "Inflow"];
                        }
                        return [formatCurrency(Number(val)), "Outflow"];
                      }}
                    />
                    
                    {/* Area overlay representing net worth compound growth */}
                    <defs>
                      <linearGradient id="colorAssets" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <Area 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="cumulativeAssets" 
                      stroke="#8b5cf6" 
                      strokeWidth={2.5}
                      fillOpacity={1} 
                      fill="url(#colorAssets)" 
                      name="cumulativeAssets"
                    />

                    {/* Bars showing distinct Inflow and Outflow streams */}
                    <Bar yAxisId="left" dataKey="income" fill="#14b8a6" radius={[6, 6, 0, 0]} barSize={12} name="income" />
                    <Bar yAxisId="left" dataKey="expense" fill="#f43f5e" radius={[6, 6, 0, 0]} barSize={12} name="expense" />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Interactive Runway & Sandbox Estimator */}
          <div className="glass p-4 sm:p-6 md:p-8 rounded-[24px] sm:rounded-[40px] border border-white/50 dark:border-white/10 shadow-2xl bg-gradient-to-br from-white/95 to-slate-50/50 dark:from-white/[0.01] relative overflow-hidden transition-all duration-300">
            {/* Absolute visual highlights */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-1 px-2 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-mono text-[9px] font-bold uppercase tracking-wider">Live Sandbox</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                </div>
                <h3 className="text-lg sm:text-2xl font-display font-black text-slate-900 dark:text-white leading-tight mt-1.5">
                  Playground & Live Insights
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
                  Adjust metrics or apply scenario presets to witness instantaneous long-term wealth compounding effects.
                </p>
              </div>
            </div>

            {/* Quick Interactive Presets Rows */}
            <div className="mb-6">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2.5">
                Select a Strategic Preset
              </span>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {presets.map((preset, index) => {
                  const isCurrent = simInflowAdjustment === preset.inflow && simExpenseAdjustment === preset.expense;
                  return (
                    <motion.button
                      key={index}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleApplyPreset(preset.inflow, preset.expense)}
                      className={cn(
                        "p-3 rounded-xl border text-left transition-all relative overflow-hidden group",
                        isCurrent
                          ? "bg-brand-500/10 border-brand-500 dark:bg-brand-500/20 text-brand-900 dark:text-white ring-1 ring-brand-500/30"
                          : "bg-slate-50 hover:bg-slate-100/70 border-slate-200/60 dark:bg-white/[0.01] dark:border-white/5 dark:hover:bg-white/[0.03] text-slate-700 dark:text-slate-300"
                      )}
                    >
                      <span className="font-bold text-[11px] block tracking-tight truncate group-hover:text-brand-500 transition-colors">
                        {preset.label}
                      </span>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 block leading-tight mt-1 truncate">
                        {preset.desc}
                      </span>
                      {isCurrent && (
                        <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brand-500" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Live Insights Dashboard Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mb-8">
              
              {/* Core Dynamic Score Dial (4 cols) */}
              <div className={cn("md:col-span-4 p-5 rounded-2xl border flex flex-col justify-between relative", liveScoreBorder, liveScoreBg)}>
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Aura Tier Score</span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1 block truncate">
                      {liveScoreText}
                    </span>
                  </div>
                  <span className={cn("text-3xl font-black shrink-0 tracking-tight leading-none", liveScoreColor)}>
                    {liveScoreGrade}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    <span>Savings Velocity</span>
                    <span>{simulatedSavingsRate.toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-slate-200/50 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(0, Math.min(100, simulatedSavingsRate))}%` }}
                      transition={{ type: "spring", damping: 15 }}
                      className={cn("h-full rounded-full", simulatedSavingsRate >= 25 ? "bg-emerald-500" : simulatedSavingsRate > 0 ? "bg-indigo-500" : "bg-rose-500")}
                    />
                  </div>
                </div>

                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal font-medium mt-3.5 italic border-t border-slate-500/10 pt-2 shrink-0">
                  {liveScoreDetail}
                </p>
              </div>

              {/* Dynamic Live Calculations metrics (8 cols) */}
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Simulated Inflow */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.01] border border-slate-200/40 dark:border-white/5 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Simulated Inflow</span>
                      <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded-md", simInflowAdjustment >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500")}>
                        {simInflowAdjustment >= 0 ? '+' : ''}{simInflowAdjustment}%
                      </span>
                    </div>
                    <span className="text-xl font-black text-slate-900 dark:text-white mt-2 block">
                      {formatCurrency(simulatedMonthlyInflow)}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mt-2 pt-2 border-t border-slate-100 dark:border-white/5">
                    Original average: {formatCurrency(avgMonthlyInflow)}
                  </span>
                </div>

                {/* Simulated Outflow */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.01] border border-slate-200/40 dark:border-white/5 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Simulated Outflow</span>
                      <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded-md", simExpenseAdjustment <= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500")}>
                        {simExpenseAdjustment >= 0 ? '+' : ''}{simExpenseAdjustment}%
                      </span>
                    </div>
                    <span className="text-xl font-black text-slate-900 dark:text-white mt-2 block">
                      {formatCurrency(simulatedMonthlyOutflow)}
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mt-2 pt-2 border-t border-slate-100 dark:border-white/5">
                    Original average: {formatCurrency(avgMonthlyOutflow)}
                  </span>
                </div>

                {/* Compound wealth accumulation impact */}
                <div className="p-4 rounded-2xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/10 flex flex-col justify-between sm:col-span-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block">Compounding Future Impact</span>
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-semibold mt-1 leading-relaxed">
                        {annualSavingsDelta > 0 ? (
                          <>
                            By deploying these adjustments, you harvest an extra <strong className="text-indigo-600 dark:text-indigo-400">{formatCurrency(annualSavingsDelta)}</strong> every single year!
                          </>
                        ) : annualSavingsDelta < 0 ? (
                          <>
                            This scenario results in a deficit of <strong className="text-rose-500">{formatCurrency(Math.abs(annualSavingsDelta))}</strong> per year against your historical rate.
                          </>
                        ) : (
                          <>You are operating precisely at your normal historical financial equilibrium.</>
                        )}
                      </p>
                    </div>

                    {annualSavingsDelta > 0 && (
                      <div className="text-left sm:text-right shrink-0">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">10-Year Nest Egg</span>
                        <span className="text-lg font-black text-indigo-600 dark:text-indigo-300 block font-sans">
                          +{formatCurrency(projectedTenYearCompounded)}
                        </span>
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">At 10% CAGR</span>
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>

            {/* Sliders Area */}
            <div className="space-y-6 bg-slate-50 dark:bg-white/[0.01] p-5 rounded-2xl border border-slate-200/40 dark:border-white/5">
              
              {/* slider 1: Inflow change */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                      Stream Booster (Inflow Growth)
                    </label>
                  </div>
                  <span className={cn("text-xs font-black px-2 py-0.5 rounded-lg", simInflowAdjustment >= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500")}>
                    {simInflowAdjustment >= 0 ? '+' : ''}{simInflowAdjustment}%
                  </span>
                </div>
                <input 
                  type="range" 
                  min="-50" 
                  max="50" 
                  value={simInflowAdjustment} 
                  onChange={(e) => setSimInflowAdjustment(Number(e.target.value))}
                  className="w-full select-none accent-indigo-500 hover:accent-indigo-600 h-1.5 bg-slate-200 dark:bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-bold text-slate-400 mt-1.5 uppercase tracking-wider">
                  <span>-50% (Loss)</span>
                  <span>Baseline</span>
                  <span>+50% (Side hussle)</span>
                </div>
              </div>

              {/* slider 2: Expense Adjustment */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-1.5">
                    <TrendingDown size={14} className="text-rose-500" />
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                      Friction Reducer (Outflow Cut)
                    </label>
                  </div>
                  <span className={cn("text-xs font-black px-2 py-0.5 rounded-lg", simExpenseAdjustment <= 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500")}>
                    {simExpenseAdjustment >= 0 ? '+' : ''}{simExpenseAdjustment}%
                  </span>
                </div>
                <input 
                  type="range" 
                  min="-50" 
                  max="50" 
                  value={simExpenseAdjustment} 
                  onChange={(e) => setSimExpenseAdjustment(Number(e.target.value))}
                  className="w-full select-none accent-rose-500 hover:accent-rose-600 h-1.5 bg-slate-200 dark:bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[9px] font-bold text-slate-400 mt-1.5 uppercase tracking-wider">
                  <span>-50% (Budget Cut)</span>
                  <span>Baseline</span>
                  <span>+50% (Lifestyle Creep)</span>
                </div>
              </div>

            </div>

            {/* Live Indicator alert when adjustments are unsynced with AI adviser */}
            {(simInflowAdjustment !== lastSyncedInflow || simExpenseAdjustment !== lastSyncedExpense) && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex gap-2.5 items-start">
                  <Sparkles size={16} className="text-indigo-500 mt-0.5 shrink-0 animate-pulse" />
                  <p className="text-xs text-indigo-950 dark:text-indigo-200 font-semibold leading-normal">
                    Sandbox Modified. To generate a custom-tailored tactical report mapping these active playground percentages, re-sync Aura AI.
                  </p>
                </div>
                <button
                  onClick={triggerStrategicForecast}
                  disabled={isAiLoading}
                  className="shrink-0 text-left sm:text-right text-xs font-black text-indigo-600 dark:text-indigo-300 hover:text-indigo-500 transition-colors inline-flex items-center gap-1"
                >
                  Sync Advice Now &rarr;
                </button>
              </motion.div>
            )}

            {/* Sandbox Explainer Banner */}
            <div className="mt-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-400 flex gap-3">
              <Info className="shrink-0 mt-0.5" size={16} />
              <p className="leading-relaxed font-semibold">
                Changing sliders simulates how small behavioral adjustments, when directed into High-Yield fixed investments (like 7.5%+ Sweep-out FDs or SIPs in India), yield disproportionate compound interest over short horizons.
              </p>
            </div>
          </div>
        </div>

        {/* Aura AI Sandbox Strategy Analysis (1/3 Width) */}
        <div className="space-y-6 sm:space-y-8 col-span-1">
          
          {/* AI Advisor Card */}
          <div className="glass p-4 sm:p-6 md:p-8 rounded-[24px] sm:rounded-[40px] border border-white/50 dark:border-brand-500/10 dark:border-white/5 relative overflow-hidden shadow-2xl bg-gradient-to-br from-white/95 via-white/80 to-slate-50/50 dark:from-indigo-950/20 dark:via-black/70 dark:to-brand-950/10 min-h-[400px]">
            {/* Absolute accent glows mimicking deep space visuals */}
            <div className="absolute -top-40 -left-40 w-80 h-80 rounded-full bg-brand-500/10 dark:bg-brand-500/20 blur-[80px] pointer-events-none" />
            <div className="absolute -bottom-40 -right-40 w-80 h-80 rounded-full bg-accent-500/10 dark:bg-accent-500/15 blur-[80px] pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center justify-between pb-4 sm:pb-5 border-b border-slate-200/50 dark:border-white/5 mb-4 sm:mb-6 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-brand-500/15 text-brand-600 dark:text-brand-400 relative shrink-0">
                    <Sparkles size={16} className="animate-pulse" />
                    <span className="absolute top-0 right-0 w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base md:text-lg font-display font-black text-slate-900 dark:text-white leading-none truncate">
                      Aura AI Cash Flow
                    </h3>
                    <p className="text-[8px] sm:text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider mt-1 block">
                      Live Strategy Engine
                    </p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={triggerStrategicForecast}
                  disabled={isAiLoading}
                  className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/25 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[10px] sm:text-xs font-bold hover:bg-indigo-500/20 transition-all hover:border-indigo-500/30 shrink-0"
                >
                  Sync Advice
                </motion.button>
              </div>

              {isAiLoading ? (
                <div className="flex flex-col items-center justify-center py-24 space-y-4">
                  <motion.div
                    animate={{ rotate: 360, scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="relative w-12 h-12 flex items-center justify-center text-brand-500"
                  >
                    <Sparkles size={32} />
                    <div className="absolute inset-0 bg-brand-500/20 blur-xl rounded-full scale-125" />
                  </motion.div>
                  <p className="text-brand-600 dark:text-brand-300 font-bold tracking-tight text-sm animate-pulse">Analyzing liquidity parameters...</p>
                  <p className="text-slate-400 text-[10px] font-medium text-center max-w-xs leading-normal">Formulating dynamic Indian debt, salary, and savings vector advice.</p>
                </div>
              ) : (
                <div className="markdown-body text-slate-950 dark:text-white text-sm leading-relaxed space-y-4 font-semibold selection:bg-brand-500/20">
                  <ReactMarkdown components={markdownComponents}>
                    {aiAdvice || "Tap 'Sync Advice' above to activate Gemini strategy projections based on your 6-month historical cash logs."}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>

          {/* Quick liquidity check / Checklist card */}
          <div className="glass p-4 sm:p-6 rounded-[20px] sm:rounded-[32px] border border-white/50 dark:border-white/5 bg-gradient-to-br from-slate-50 to-white dark:from-white/[0.01] relative overflow-hidden">
            <h4 className="text-xs sm:text-sm font-display font-black text-slate-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Shield className="text-emerald-500 shrink-0" size={16} />
              Liquidity Checklist
            </h4>
            
            <div className="space-y-3.5 text-xs">
              {[
                { label: 'Emergency Fund (3-6 Months Expenses)', achieved: totalLiquidAssets >= avgMonthlyOutflow * 3, desc: `You need at least ${formatCurrency(avgMonthlyOutflow * 3)} to cover emergencies.` },
                { label: 'Positive Net Savings Velocity', achieved: avgNetMonthlyCashFlow > 0, desc: 'Average monthly income is greater than average expenses.' },
                { label: 'Discretionary Outlay < 30%', achieved: avgMonthlyOutflow > 0 && (avgMonthlyOutflow / (avgMonthlyInflow || 1)) < 0.7, desc: 'Your base fixed utility outlays represent healthy proportions.' }
              ].map((item, idx) => (
                <div key={idx} className="flex gap-3 items-start pb-3 border-b border-slate-100 dark:border-white/5 last:border-0 last:pb-0">
                  <CheckCircle2 className={cn("shrink-0 mt-0.5", item.achieved ? "text-emerald-500" : "text-slate-300 dark:text-white/10")} size={14} />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block leading-tight">{item.label}</span>
                    <span className="text-[10px] font-semibold text-slate-500 mt-0.5 block leading-normal">{item.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
