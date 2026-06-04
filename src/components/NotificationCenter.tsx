import React, { useState } from 'react';
import { Bell, X, Check, Trash2, Info, AlertTriangle, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFirebase } from '../contexts/FirebaseContext';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { AuraNotification } from '../types';

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const { financialState, markNotificationRead, clearNotifications } = useFirebase();
  const { notifications } = financialState;
  
  const unreadCount = notifications.filter(n => !n.read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'info': return <Info size={16} className="text-blue-500" />;
      case 'warning': return <AlertTriangle size={16} className="text-amber-500" />;
      case 'success': return <CheckCircle2 size={16} className="text-emerald-500" />;
      case 'error': return <AlertCircle size={16} className="text-red-500" />;
      default: return <Info size={16} className="text-slate-400" />;
    }
  };

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="p-3 rounded-2xl bg-white/40 dark:bg-white/5 text-slate-600 dark:text-white hover:bg-white/60 dark:hover:bg-white/10 transition-all shadow-sm border border-white/40 dark:border-white/10 backdrop-blur-md relative"
      >
        <Bell size={22} />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-dark-bg">
            {unreadCount}
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)} 
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-4 w-80 md:w-96 glass rounded-[32px] border border-white/40 dark:border-white/10 shadow-2xl z-50 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">Notifications</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">Stay updated</p>
                </div>
                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <button 
                      onClick={() => clearNotifications()}
                      className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                      title="Clear all"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                  <button 
                    onClick={() => setIsOpen(false)}
                    className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="max-h-[400px] overflow-y-auto p-2">
                {notifications.length > 0 ? (
                  <div className="space-y-1">
                    {notifications.map((notification) => (
                      <div 
                        key={notification.id}
                        onClick={() => !notification.read && markNotificationRead(notification.id)}
                        className={cn(
                          "p-4 rounded-2xl transition-all cursor-pointer group relative",
                          notification.read 
                            ? "opacity-60 hover:opacity-100" 
                            : "bg-brand-600/5 dark:bg-brand-600/10 border border-brand-600/10"
                        )}
                      >
                        <div className="flex gap-3">
                          <div className={cn(
                            "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                            notification.read ? "bg-slate-100 dark:bg-white/5" : "bg-white dark:bg-dark-bg shadow-sm"
                          )}>
                            {getIcon(notification.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={cn(
                              "text-sm font-bold text-slate-900 dark:text-white truncate",
                              !notification.read && "text-brand-600 dark:text-brand-400"
                            )}>
                              {notification.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                              {notification.message}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-2 font-medium">
                              {format(new Date(notification.date), 'MMM d, h:mm a')}
                            </p>
                          </div>
                          {!notification.read && (
                            <div className="w-2 h-2 rounded-full bg-brand-600 mt-1.5" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-300 mx-auto mb-4">
                      <Bell size={24} />
                    </div>
                    <p className="text-sm font-medium text-slate-400">No new notifications</p>
                  </div>
                )}
              </div>

              {unreadCount > 0 && (
                <div className="p-4 bg-slate-50/50 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/5">
                  <button 
                    onClick={() => notifications.forEach(n => !n.read && markNotificationRead(n.id))}
                    className="w-full py-2 text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <Check size={14} />
                    Mark all as read
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
