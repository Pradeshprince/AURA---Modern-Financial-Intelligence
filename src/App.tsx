import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ReceiptText, 
  PiggyBank, 
  Target, 
  MessageSquareText, 
  TrendingUp,
  Menu,
  X,
  Sparkles,
  Moon,
  Sun,
  Calendar as CalendarIcon,
  User,
  Briefcase,
  FileText,
  ArrowLeftRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import Budgets from './components/Budgets';
import Goals from './components/Goals';
import AIAdvisor from './components/AIAdvisor';
import Profile from './components/Profile';
import Calendar from './components/Calendar';
import Investments from './components/Investments';
import Reports from './components/Reports';
import CashFlow from './components/CashFlow';
import NotificationCenter from './components/NotificationCenter';
import TransactionModal from './components/TransactionModal';
import GoalModal from './components/GoalModal';
import GoalDetailModal from './components/GoalDetailModal';
import LandingPage from './components/LandingPage';
import { Toaster, toast } from 'sonner';
import { FinancialState, Transaction, Goal } from './types';
import { FirebaseProvider, useFirebase } from './contexts/FirebaseContext';

type Tab = 'dashboard' | 'transactions' | 'budgets' | 'goals' | 'ai' | 'calendar' | 'profile' | 'investments' | 'reports' | 'cashflow';

function AppContent() {
  const { user, loading, financialState, addTransaction, updateTransaction, deleteTransactions, updateBudget, addGoal, addNotification } = useFirebase();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [selectedGoalForDetail, setSelectedGoalForDetail] = useState<Goal | null>(null);

  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const mainRef = React.useRef<HTMLDivElement>(null);

  // Responsive display state: true if width < 1024 or in portrait orientation (height > width)
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024 || window.innerHeight > window.innerWidth);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    const mainEl = mainRef.current;
    if (!mainEl) return;

    const handleScroll = () => {
      const scrollTop = mainEl.scrollTop;
      setIsScrolled(scrollTop > 15);
      
      const docHeight = mainEl.scrollHeight - mainEl.clientHeight;
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      setScrollProgress(progress);
    };

    mainEl.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      mainEl.removeEventListener('scroll', handleScroll);
    };
  }, [activeTab]);

  // Notification logic
  useEffect(() => {
    if (!user || loading) return;

    // Check for budget alerts
    financialState.budgets.forEach(budget => {
      const ratio = budget.spent / budget.limit;
      if (ratio >= 0.9) {
        const id = `budget_${budget.category}_90`;
        if (!financialState.notifications.some(n => n.id === id)) {
          addNotification({
            id,
            title: 'Budget Alert!',
            message: `You've spent ${Math.round(ratio * 100)}% of your ${budget.category} budget.`,
            type: 'warning'
          });
        }
      }
    });

    // Check for goal milestones
    financialState.goals.forEach(goal => {
      const ratio = goal.currentAmount / goal.targetAmount;
      if (ratio >= 0.5 && ratio < 1) {
        const id = `goal_${goal.id}_50`;
        if (!financialState.notifications.some(n => n.id === id)) {
          addNotification({
            id,
            title: 'Goal Milestone!',
            message: `You're halfway to your "${goal.name}" goal! Keep it up!`,
            type: 'success'
          });
        }
      } else if (ratio >= 1) {
        const id = `goal_${goal.id}_100`;
        if (!financialState.notifications.some(n => n.id === id)) {
          addNotification({
            id,
            title: 'Goal Achieved!',
            message: `Congratulations! You've reached your target for "${goal.name}"!`,
            type: 'success'
          });
        }
      }
    });
  }, [financialState.budgets, financialState.goals, user, loading]);

  // Apply dark mode class to html element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-dark-bg">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Sparkles size={48} className="text-brand-600" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage />
        <Toaster position="bottom-right" theme={isDarkMode ? 'dark' : 'light'} />
      </>
    );
  }

  const handleAddTransaction = async (data: any) => {
    try {
      await addTransaction(data);
      setIsTransactionModalOpen(false);
      toast.success('Transaction added successfully');
    } catch (error) {
      toast.error('Failed to add transaction');
    }
  };

  const handleUpdateTransaction = async (id: string, data: any) => {
    try {
      await updateTransaction(id, data);
      toast.success('Transaction updated successfully');
    } catch (error) {
      toast.error('Failed to update transaction');
    }
  };

  const handleDeleteTransactions = async (ids: string[]) => {
    try {
      await deleteTransactions(ids);
      toast.success(`${ids.length} transaction(s) deleted`);
    } catch (error) {
      toast.error('Failed to delete transactions');
    }
  };

  const handleAddGoal = async (data: any) => {
    try {
      await addGoal(data);
      setIsGoalModalOpen(false);
      toast.success('Goal created successfully');
    } catch (error) {
      toast.error('Failed to create goal');
    }
  };

  const handleUpdateBudget = async (category: string, limit: number) => {
    try {
      await updateBudget(category, limit);
      toast.success('Budget updated');
    } catch (error) {
      toast.error('Failed to update budget');
    }
  };

  const handleViewGoal = (goalName: string) => {
    const goal = financialState.goals.find(g => 
      goalName.toLowerCase().includes(g.name.toLowerCase()) || 
      g.name.toLowerCase().includes(goalName.toLowerCase())
    );
    if (goal) {
      setSelectedGoalForDetail(goal);
    }
  };

  const totalInvestments = financialState.investments?.reduce((sum, inv) => sum + inv.currentValue, 0) || 0;
  const totalBalance = financialState.transactions.reduce((sum, t) => 
    t.type === 'income' ? sum + t.amount : sum - t.amount, 0
  );
  const netWorth = totalBalance + totalInvestments;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ReceiptText },
    { id: 'budgets', label: 'Budgets', icon: PiggyBank },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'investments', label: 'Investments', icon: Briefcase },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'cashflow', label: 'Cash Flow', icon: ArrowLeftRight },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'ai', label: 'AI Advisor', icon: MessageSquareText },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="flex h-screen bg-white dark:bg-dark-bg overflow-hidden transition-colors duration-300">
      {/* Wavy Background */}
      <div className="wave-container">
        <div className="wave wave-top-right" />
        <div className="wave wave-bottom-left" />
      </div>

      {/* Mobile Drawer (Collapsible slide-in overlay menu) */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 lg:hidden"
            />
            
            {/* Drawer body */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-80 bg-white dark:bg-slate-900 border-r border-slate-250/60 dark:border-white/10 shadow-2xl flex flex-col z-55 lg:hidden overflow-hidden"
            >
              <div className="p-6 flex items-center justify-between pb-5 border-b border-slate-100 dark:border-white/5">
                <div className="flex items-center gap-3">
                  <div className="bg-brand-600 p-2.5 rounded-2xl text-white shadow-md">
                    <Sparkles size={20} />
                  </div>
                  <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">
                    Aura
                  </span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-2.5 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as Tab);
                      setIsMobileMenuOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-300 relative overflow-hidden text-left",
                      activeTab === item.id 
                        ? "bg-brand-600 text-white shadow-lg shadow-brand-500/20" 
                        : "text-slate-500 dark:text-slate-400 hover:bg-slate-100/60 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    <item.icon size={20} />
                    <span className="font-semibold text-sm tracking-wide">{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="p-6 border-t border-slate-100 dark:border-white/5 text-center shrink-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aura Finance v1.20</p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar (Only visible on desktop viewports) */}
      {!isMobile && (
        <aside 
          className={cn(
            "flex glass border-r border-slate-200/60 dark:border-white/10 transition-all duration-500 col-span-1 z-20 flex-col",
            isSidebarOpen ? "w-72" : "w-24"
          )}
        >
          <div className="p-8 flex items-center gap-4">
            <motion.div 
              whileHover={{ rotate: 180 }}
              transition={{ duration: 0.5 }}
              className="bg-brand-600 p-2.5 rounded-2xl text-white shadow-lg shadow-brand-500/30"
            >
              <Sparkles size={24} />
            </motion.div>
            {isSidebarOpen && (
              <motion.span 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="font-display font-bold text-2xl tracking-tight text-slate-900 dark:text-white"
              >
                Aura
              </motion.span>
            )}
          </div>

          <nav className="flex-1 px-4 space-y-2">
            {navItems.map((item, index) => (
              <motion.button
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => setActiveTab(item.id as Tab)}
                className={cn(
                  "w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 group relative overflow-hidden",
                  activeTab === item.id 
                    ? "bg-brand-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]" 
                    : "text-slate-500 dark:text-slate-400 hover:bg-white/40 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <item.icon size={22} className={cn(
                  "transition-transform duration-300 group-hover:scale-110",
                  activeTab === item.id ? "text-white" : "group-hover:text-brand-600 dark:group-hover:text-brand-400"
                )} />
                {isSidebarOpen && <span className="font-semibold tracking-wide">{item.label}</span>}
                {activeTab === item.id && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0"
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  />
                )}
              </motion.button>
            ))}
          </nav>

          <div className="p-6 border-t border-slate-100 dark:border-white/5">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="w-full flex items-center gap-4 px-4 py-3 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors rounded-2xl hover:bg-white/40 dark:hover:bg-white/5"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
              {isSidebarOpen && <span className="text-sm font-bold uppercase tracking-widest">Collapse</span>}
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <main 
        ref={mainRef} 
        className={cn(
          "flex-1 relative z-10 scroll-smooth", 
          activeTab === 'ai' ? "overflow-hidden flex flex-col h-full" : "overflow-y-auto"
        )}
      >
        {activeTab !== 'ai' && (
          <header 
            className={cn(
              "sticky top-0 z-40 px-4 sm:px-10 flex flex-col frosted-glass-header transition-all duration-500 ease-in-out relative origin-top",
              isScrolled ? "scrolled shadow-md py-4" : "py-6 sm:py-8 shadow-sm"
            )} 
            style={{ fontFamily: 'Verdana, sans-serif' }}
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                {/* Mobile menu trigger */}
                {isMobile && (
                  <button
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    className="p-2 -ml-2 rounded-xl text-slate-600 dark:text-white hover:bg-slate-100/80 dark:hover:bg-white/5 transition-colors shrink-0"
                  >
                    <Menu size={24} />
                  </button>
                )}

                <div className="flex flex-col">
                  <motion.h1 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className={cn(
                      "font-bold text-slate-900 dark:text-white tracking-tight transition-all duration-500",
                      isScrolled ? "text-xl sm:text-2xl md:text-3xl" : "text-2xl sm:text-3xl md:text-4xl"
                    )}
                  >
                    Good morning, {user.displayName?.split(' ')[0] || 'User'}!
                  </motion.h1>
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.8 }}
                    className="text-slate-500 dark:text-slate-400 font-medium mt-1 inline-flex items-center gap-2 text-[10px] sm:text-xs"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                    Your financial intelligence is ready
                  </motion.p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 sm:gap-6 relative z-20">
                <NotificationCenter />
                <motion.button 
                  whileHover={{ scale: 1.1, rotate: 15 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className="p-2 sm:p-2.5 rounded-2xl bg-white/40 dark:bg-white/5 text-slate-600 dark:text-white hover:bg-white/60 dark:hover:bg-white/10 transition-all shadow-sm border border-white/40 dark:border-white/10 backdrop-blur-md"
                >
                  {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
                </motion.button>
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-right hidden sm:block"
                >
                  <p className="text-[8px] font-bold text-brand-500 dark:text-brand-400 uppercase tracking-[0.2em] mb-0.5">Net Worth</p>
                  <p className={cn(
                    "font-bold text-slate-900 dark:text-white tracking-tight transition-all duration-500",
                    isScrolled ? "text-lg" : "text-xl"
                  )}>
                    ₹{netWorth.toLocaleString()}
                  </p>
                </motion.div>
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ 
                    scale: 1.05,
                    boxShadow: "0 20px 25px -5px rgba(139, 92, 246, 0.4)"
                  }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveTab('profile')}
                  className="w-10 h-10 rounded-2xl bg-brand-600 border-2 border-white dark:border-white/10 flex items-center justify-center text-white font-bold shadow-xl shadow-brand-500/30 cursor-pointer overflow-hidden transition-all duration-500"
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover" />
                  ) : (
                    user.displayName?.charAt(0) || 'U'
                  )}
                </motion.div>
              </div>
            </div>

            {/* Elegant frosted interactive scroll progress gauge bar */}
            <div className="absolute bottom-0 left-0 right-0 h-[2.5px] overflow-hidden pointer-events-none">
              <div 
                className="h-full bg-gradient-to-r from-brand-600 via-indigo-500 to-accent-500 transition-all duration-100 ease-out origin-left shadow-[0_0_10px_rgba(139,92,246,0.6)]"
                style={{ width: `${scrollProgress}%` }}
              />
            </div>
          </header>
        )}

        {/* Inner Content Area - padded to bypass bottom action floating bar */}
        <div className={cn(
          "w-full mx-auto flex-1 flex flex-col min-h-0",
          activeTab === 'ai' 
            ? "p-2 sm:p-4 pb-20 sm:pb-24 lg:pb-6" 
            : "p-4 sm:p-8 pb-32 sm:pb-32 lg:pb-12 max-w-7xl"
        )}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "w-full",
                activeTab === 'ai' ? "flex-1 flex flex-col min-h-0" : ""
              )}
            >
              {activeTab === 'dashboard' && (
                <Dashboard 
                  state={financialState} 
                  onAddTransaction={() => setIsTransactionModalOpen(true)}
                />
              )}
              {activeTab === 'transactions' && (
                <Transactions 
                  transactions={financialState.transactions} 
                  goals={financialState.goals}
                  onAdd={() => setIsTransactionModalOpen(true)}
                  onEdit={handleUpdateTransaction}
                  onDelete={handleDeleteTransactions}
                  onViewGoal={handleViewGoal}
                />
              )}
              {activeTab === 'budgets' && (
                <Budgets 
                  budgets={financialState.budgets} 
                  onUpdate={handleUpdateBudget}
                />
              )}
              {activeTab === 'goals' && (
                <Goals 
                  goals={financialState.goals} 
                  onAdd={() => setIsGoalModalOpen(true)}
                />
              )}
              {activeTab === 'investments' && <Investments />}
              {activeTab === 'reports' && <Reports />}
              {activeTab === 'cashflow' && <CashFlow />}
              {activeTab === 'calendar' && <Calendar />}
              {activeTab === 'ai' && (
                <AIAdvisor 
                  state={financialState} 
                  isMobile={isMobile}
                  onToggleMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
                  user={user}
                  onNavigateProfile={() => setActiveTab('profile')}
                />
              )}
              {activeTab === 'profile' && <Profile />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Floating Bottom Tab-bar on Mobile Viewports */}
      {isMobile && (
        <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white/90 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/60 dark:border-white/10 flex items-center justify-around px-2 z-40 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] pb-safe rounded-t-[24px]">
          {([
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'transactions', label: 'Ledger', icon: ReceiptText },
            { id: 'cashflow', label: 'Flows', icon: ArrowLeftRight },
            { id: 'ai', label: 'Aura AI', icon: MessageSquareText },
            { id: 'menu', label: 'Menu', icon: Menu }
          ] as const).map((item) => {
            const isActive = item.id === 'menu' ? isMobileMenuOpen : (activeTab === item.id);
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'menu') {
                    setIsMobileMenuOpen(!isMobileMenuOpen);
                  } else {
                    setActiveTab(item.id as Tab);
                    setIsMobileMenuOpen(false);
                  }
                }}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all duration-300 relative select-none w-14 sm:w-16 active:scale-95",
                  isActive 
                    ? "text-brand-600 dark:text-brand-400 font-extrabold" 
                    : "text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                )}
              >
                <item.icon size={19} className={cn("transition-transform duration-350", isActive && "scale-115 text-brand-600 dark:text-brand-400")} />
                <span className="text-[9px] tracking-tight mt-1 font-semibold block">{item.label}</span>
                {isActive && item.id !== 'menu' && (
                  <motion.div 
                    layoutId="activeBottomTabDot"
                    className="absolute bottom-1 w-1.5 h-1.5 bg-brand-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                    transition={{ type: "spring", stiffness: 350, damping: 25 }}
                  />
                )}
              </button>
            );
          })}
        </nav>
      )}

      <TransactionModal 
        isOpen={isTransactionModalOpen} 
        onClose={() => setIsTransactionModalOpen(false)}
        onSubmit={handleAddTransaction}
        goals={financialState.goals}
      />
      
      <GoalModal 
        isOpen={isGoalModalOpen} 
        onClose={() => setIsGoalModalOpen(false)}
        onSubmit={handleAddGoal}
      />

      <GoalDetailModal
        isOpen={!!selectedGoalForDetail}
        onClose={() => setSelectedGoalForDetail(null)}
        goal={selectedGoalForDetail}
        transactions={financialState.transactions}
      />

      <Toaster position="bottom-right" theme={isDarkMode ? 'dark' : 'light'} />
    </div>
  );
}

import ErrorBoundary from './components/ErrorBoundary';

export default function App() {
  return (
    <FirebaseProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </FirebaseProvider>
  );
}
