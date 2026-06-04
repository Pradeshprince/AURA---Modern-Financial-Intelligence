import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, User, Bot, Loader2, Menu, X, Moon, Sun } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { FinancialState } from '../types';
import { getFinancialAdvice } from '../services/geminiService';
import { cn } from '../lib/utils';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AIAdvisorProps {
  state: FinancialState;
  isMobile?: boolean;
  onToggleMenu?: () => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  user?: any;
  onNavigateProfile?: () => void;
}

export default function AIAdvisor({ 
  state, 
  isMobile, 
  onToggleMenu, 
  isDarkMode, 
  onToggleDarkMode, 
  user, 
  onNavigateProfile 
}: AIAdvisorProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Welcome to Aura. I've analyzed your financial ecosystem. Ready to optimize your 'Emergency Fund' strategy?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    const advice = await getFinancialAdvice(state, userMessage);
    
    setMessages(prev => [...prev, { role: 'assistant', content: advice }]);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-white dark:bg-[#0d0d11] rounded-[24px] sm:rounded-[32px] border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden relative">
      {/* Sleek integrated header to save vertical spacing constraints in portrait viewport layouts */}
      <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/5">
        <div className="flex items-center gap-2 sm:gap-3">
          {isMobile && onToggleMenu && (
            <button
              onClick={onToggleMenu}
              className="p-2 -ml-2 rounded-xl text-slate-600 dark:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 transition-colors shrink-0"
            >
              <Menu size={22} />
            </button>
          )}

          <div className="p-2 bg-brand-600 text-white rounded-xl shrink-0 shadow-md">
            <Sparkles size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-xs sm:text-base text-slate-900 dark:text-white truncate">Aura AI Intelligence</h3>
            <p className="text-[10px] sm:text-xs text-brand-600 dark:text-brand-400 font-medium truncate">Powered by Gemini 3 Flash</p>
          </div>
        </div>

        {/* Dynamic global control elements inside the chat terminal */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {onToggleDarkMode && (
            <button
              onClick={onToggleDarkMode}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 transition-all text-xs"
              title="Toggle Dark Mode"
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          )}
          {user && onNavigateProfile && (
            <button
              onClick={onNavigateProfile}
              className="w-8 h-8 rounded-xl bg-brand-600 border border-white dark:border-white/10 flex items-center justify-center text-white font-bold shadow-md cursor-pointer overflow-hidden text-xs shrink-0 hover:scale-105 active:scale-95 transition-transform"
              title="View Profile"
            >
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                user.displayName?.charAt(0) || 'U'
              )}
            </button>
          )}
        </div>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6 scroll-smooth"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-3 sm:gap-4 max-w-[88%] sm:max-w-[85%]",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className={cn(
                "w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0",
                msg.role === 'user' ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400"
              )}>
                {msg.role === 'user' ? <User size={14} className="sm:size-[16px]" /> : <Bot size={14} className="sm:size-[16px]" />}
              </div>
              <div className={cn(
                "px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl text-xs sm:text-sm leading-relaxed",
                msg.role === 'user' 
                  ? "bg-brand-600 text-white rounded-tr-none" 
                  : "bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-white/5"
              )}>
                <div className="markdown-body prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <div className="flex gap-3 sm:gap-4">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 flex items-center justify-center">
              <Bot size={14} className="sm:size-[16px]" />
            </div>
            <div className="bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl rounded-tl-none border border-slate-100 dark:border-white/5">
              <Loader2 size={14} className="animate-spin text-brand-600 sm:size-[16px]" />
            </div>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/5">
        <div className="relative flex items-center">
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about your spending, budgets, or goals..."
            className="w-full pl-3 pr-11 py-2.5 sm:pl-4 sm:pr-12 sm:py-3 bg-white dark:bg-dark-bg border border-slate-200 dark:border-white/10 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all shadow-sm text-xs sm:text-sm dark:text-white"
          />
          <button 
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="absolute right-1.5 p-1.5 sm:p-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={15} />
          </button>
        </div>
        <p className="text-[9px] sm:text-[10px] text-slate-400 text-center mt-1.5">
          AI can provide helpful insights but should not replace professional financial advice.
        </p>
      </div>
    </div>
  );
}
