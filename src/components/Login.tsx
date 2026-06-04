import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, LogIn, Loader2 } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { toast } from 'sonner';

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      await signInWithGoogle();
      toast.success('Successfully signed in!');
    } catch (error: any) {
      // Don't show toast for user-initiated cancellations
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-dark-bg relative overflow-hidden">
      {/* Wavy Background */}
      <div className="wave-container">
        <div className="wave wave-top-right" />
        <div className="wave wave-bottom-left" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass p-12 rounded-[48px] max-w-md w-full text-center relative z-10 border border-white/20 shadow-2xl"
      >
        <motion.div 
          whileHover={{ rotate: 360 }}
          transition={{ duration: 1 }}
          className="bg-brand-600 w-20 h-20 rounded-3xl flex items-center justify-center text-white mx-auto mb-8 shadow-2xl shadow-brand-500/40"
        >
          <Sparkles size={40} />
        </motion.div>

        <h1 className="text-4xl font-display font-bold text-slate-900 dark:text-white mb-4 tracking-tight">
          Welcome to Aura
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mb-10 font-medium leading-relaxed">
          Your intelligent financial companion. Sign in to access your dashboard, track your wealth, and get AI-powered insights.
        </p>

        <button 
          onClick={handleLogin}
          disabled={isLoading}
          className="w-full bg-brand-600 hover:bg-brand-700 text-white py-5 rounded-[24px] font-bold transition-all shadow-xl shadow-brand-500/30 flex items-center justify-center gap-4 group active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <Loader2 size={24} className="animate-spin" />
          ) : (
            <LogIn size={24} className="group-hover:translate-x-1 transition-transform" />
          )}
          <span>{isLoading ? 'Signing in...' : 'Sign in with Google'}</span>
        </button>

        <p className="mt-8 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
          Secure & Private • Powered by Firebase
        </p>
      </motion.div>
    </div>
  );
}
