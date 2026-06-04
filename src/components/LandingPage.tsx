import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  LogIn, 
  Loader2, 
  TrendingUp, 
  Shield, 
  Zap, 
  Target, 
  PieChart, 
  ArrowRight,
  CheckCircle2,
  Moon,
  Sun
} from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export default function LandingPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleLogin = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      await signInWithGoogle();
      toast.success('Successfully signed in!');
    } catch (error: any) {
      if (
        error.code === 'auth/popup-closed-by-user' || 
        error.code === 'auth/cancelled-popup-request'
      ) {
        console.log('Login cancelled by user');
      } else {
        console.error('Login failed:', error);
        toast.error(`Login failed: ${error.message || 'Please check if popups are blocked'}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    {
      title: "AI-Powered Insights",
      description: "Get personalized financial advice powered by Gemini AI. Understand your spending patterns like never before.",
      icon: Sparkles,
      color: "text-brand-600",
      bg: "bg-brand-50 dark:bg-brand-500/10"
    },
    {
      title: "Goal Tracking",
      description: "Set ambitious savings goals and track your progress with beautiful visualizations and real-time updates.",
      icon: Target,
      color: "text-accent-500",
      bg: "bg-accent-50 dark:bg-accent-500/10"
    },
    {
      title: "Smart Budgeting",
      description: "Stay on top of your finances with intelligent budget alerts and category-wise spending analysis.",
      icon: PieChart,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-500/10"
    },
    {
      title: "Investment Portfolio",
      description: "Monitor your wealth growth across stocks, mutual funds, and more in one unified dashboard.",
      icon: TrendingUp,
      color: "text-cyan-600",
      bg: "bg-cyan-50 dark:bg-cyan-500/10"
    }
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-dark-bg transition-colors duration-500 overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-slate-200/60 dark:border-white/10 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-brand-600 p-2 rounded-xl text-white shadow-lg shadow-brand-500/30">
            <Sparkles size={20} />
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">Aura</span>
        </div>
        
        <div className="flex items-center gap-6">
          <button 
            onClick={toggleDarkMode}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-white hover:bg-slate-200 dark:hover:bg-white/10 transition-all"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button 
            onClick={handleLogin}
            disabled={isLoading}
            className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-brand-500/30 active:scale-95 flex items-center gap-2"
          >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
            <span>Get Started</span>
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-24 px-8 relative">
        <div className="wave-container opacity-30">
          <div className="wave wave-top-right" />
          <div className="wave wave-bottom-left" />
        </div>

        <div className="max-w-7xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block px-4 py-1.5 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-full text-xs font-bold uppercase tracking-widest mb-6">
              The Future of Personal Finance
            </span>
            <h1 className="text-6xl md:text-8xl font-display font-bold text-slate-900 dark:text-white mb-8 tracking-tight leading-[1.1]">
              Master Your Money with <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-accent-500">Intelligent Insights</span>
            </h1>
            <p className="text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed font-medium">
              Aura combines powerful tracking with Gemini AI to give you a complete picture of your financial health. Track goals, manage budgets, and grow your wealth.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <button 
                onClick={handleLogin}
                disabled={isLoading}
                className="w-full sm:w-auto bg-brand-600 hover:bg-brand-700 text-white px-10 py-5 rounded-3xl font-bold text-lg transition-all shadow-2xl shadow-brand-500/40 flex items-center justify-center gap-3 active:scale-95"
              >
                {isLoading ? <Loader2 size={24} className="animate-spin" /> : <LogIn size={24} />}
                <span>Start Your Journey</span>
              </button>
              <button className="w-full sm:w-auto px-10 py-5 rounded-3xl font-bold text-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-all flex items-center justify-center gap-2">
                Learn More <ArrowRight size={20} />
              </button>
            </div>
          </motion.div>

          {/* Dashboard Preview */}
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="mt-24 relative max-w-5xl mx-auto"
          >
            <div className="absolute inset-0 bg-brand-600/20 blur-[120px] rounded-full" />
            <div className="glass rounded-[48px] border border-white/40 dark:border-white/10 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] overflow-hidden aspect-video relative z-10">
              <div className="absolute inset-0 bg-gradient-to-br from-brand-500/10 to-accent-500/10" />
              <div className="p-8 h-full flex flex-col">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                </div>
                <div className="flex-1 grid grid-cols-3 gap-6">
                  <div className="col-span-2 bg-white/40 dark:bg-white/5 rounded-3xl border border-white/40 dark:border-white/10" />
                  <div className="bg-white/40 dark:bg-white/5 rounded-3xl border border-white/40 dark:border-white/10" />
                  <div className="bg-white/40 dark:bg-white/5 rounded-3xl border border-white/40 dark:border-white/10" />
                  <div className="col-span-2 bg-white/40 dark:bg-white/5 rounded-3xl border border-white/40 dark:border-white/10" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-8 bg-slate-50 dark:bg-white/[0.02]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-display font-bold text-slate-900 dark:text-white mb-6 tracking-tight">Everything you need to thrive</h2>
            <p className="text-lg text-slate-500 dark:text-slate-400 font-medium max-w-2xl mx-auto">
              Aura provides a comprehensive suite of tools designed to help you understand, manage, and grow your money.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass p-8 rounded-[40px] border border-white/40 dark:border-white/10 hover:border-brand-500/50 transition-all group"
              >
                <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform", feature.bg, feature.color)}>
                  <feature.icon size={28} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{feature.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Section */}
      <section className="py-24 px-8 relative overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-full text-xs font-bold uppercase tracking-widest mb-8">
              <Sparkles size={14} />
              Powered by Gemini AI
            </div>
            <h2 className="text-4xl md:text-6xl font-display font-bold text-slate-900 dark:text-white mb-8 tracking-tight leading-tight">
              Your personal AI <br />
              <span className="text-brand-600">Financial Advisor</span>
            </h2>
            <p className="text-lg text-slate-500 dark:text-slate-400 mb-10 font-medium leading-relaxed">
              Aura doesn't just show you numbers. It understands them. Get deep analysis of your spending habits, personalized saving tips, and smart predictions for your financial future.
            </p>
            <ul className="space-y-4 mb-10">
              {[
                "Personalized spending analysis",
                "Smart savings recommendations",
                "Predictive budget alerts",
                "Interactive financial Q&A"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-slate-700 dark:text-slate-300 font-bold">
                  <CheckCircle2 size={20} className="text-brand-600" />
                  {item}
                </li>
              ))}
            </ul>
            <button 
              onClick={handleLogin}
              className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-8 py-4 rounded-2xl font-bold shadow-xl hover:opacity-90 transition-all active:scale-95"
            >
              Experience AI Insights
            </button>
          </div>
          <div className="flex-1 relative">
            <div className="absolute inset-0 bg-brand-600/20 blur-[100px] rounded-full" />
            <motion.div 
              animate={{ y: [0, -20, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="glass p-8 rounded-[48px] border border-white/40 dark:border-white/10 shadow-2xl relative z-10"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className="w-10 h-10 bg-brand-600 rounded-full flex items-center justify-center text-white">
                  <Sparkles size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Aura AI</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Financial Assistant</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    "I've noticed your 'Food' spending is up 15% this month. If you reduce it by ₹2,000, you'll reach your 'New Car' goal 2 months earlier!"
                  </p>
                </div>
                <div className="p-4 bg-brand-600/10 rounded-2xl border border-brand-600/20">
                  <p className="text-sm text-brand-600 dark:text-brand-400 font-bold">
                    Smart Tip: Consider meal prepping on Sundays to save ₹3,500 monthly.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="py-24 px-8 bg-slate-900 text-white overflow-hidden relative">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-brand-600 via-transparent to-transparent" />
        </div>
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <div className="w-20 h-20 bg-brand-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-brand-600/40">
            <Shield size={40} />
          </div>
          <h2 className="text-4xl md:text-5xl font-display font-bold mb-6 tracking-tight">Your data is safe with us</h2>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-12 font-medium">
            We use industry-standard encryption and secure Google Authentication to ensure your financial data remains private and protected.
          </p>
          <div className="flex flex-wrap justify-center gap-8">
            <div className="flex items-center gap-3 px-6 py-3 bg-white/5 rounded-2xl border border-white/10">
              <Zap size={20} className="text-brand-500" />
              <span className="font-bold tracking-wide">Real-time Sync</span>
            </div>
            <div className="flex items-center gap-3 px-6 py-3 bg-white/5 rounded-2xl border border-white/10">
              <Shield size={20} className="text-brand-500" />
              <span className="font-bold tracking-wide">Secure Auth</span>
            </div>
            <div className="flex items-center gap-3 px-6 py-3 bg-white/5 rounded-2xl border border-white/10">
              <CheckCircle2 size={20} className="text-brand-500" />
              <span className="font-bold tracking-wide">Private Data</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-8 border-t border-slate-200/60 dark:border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col md:row items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <div className="bg-brand-600 p-2 rounded-xl text-white">
              <Sparkles size={20} />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">Aura</span>
          </div>
          
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
            © 2024 Aura Financial. All rights reserved. Built with passion for financial freedom.
          </p>
          
          <div className="flex items-center gap-6">
            <a href="#" className="text-slate-400 hover:text-brand-600 transition-colors">Twitter</a>
            <a href="#" className="text-slate-400 hover:text-brand-600 transition-colors">GitHub</a>
            <a href="#" className="text-slate-400 hover:text-brand-600 transition-colors">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
