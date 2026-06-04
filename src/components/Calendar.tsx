import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Clock, 
  MapPin, 
  MoreVertical,
  Edit2,
  Trash2,
  CheckCircle,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isToday 
} from 'date-fns';

import { useFirebase } from '../contexts/FirebaseContext';

export default function Calendar() {
  const { events, addEvent, updateEvent, deleteEvent } = useFirebase();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);

  const [newEvent, setNewEvent] = useState({
    title: '',
    time: '12:00 PM',
    category: 'General',
    color: 'bg-brand-600'
  });

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  
  const handleDelete = async (id: string) => {
    try {
      await deleteEvent(id);
      setActiveMenu(null);
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const handleToggleComplete = async (event: any) => {
    try {
      await updateEvent(event.id, { completed: !event.completed });
      setActiveMenu(null);
    } catch (error) {
      console.error('Update failed:', error);
    }
  };

  const handleEditClick = (event: any) => {
    setEditingEvent(event);
    setNewEvent({
      title: event.title,
      time: event.time,
      category: event.category,
      color: event.color
    });
    setIsAddModalOpen(true);
    setActiveMenu(null);
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title) return;
    
    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, newEvent);
      } else {
        await addEvent({ ...newEvent, completed: false, date: format(currentDate, 'yyyy-MM-dd') });
      }
      
      setNewEvent({ title: '', time: '12:00 PM', category: 'General', color: 'bg-brand-600' });
      setEditingEvent(null);
      setIsAddModalOpen(false);
    } catch (error) {
      console.error('Save failed:', error);
    }
  };

  const menuOptions = (event: any) => [
    { label: 'Edit Event', icon: Edit2, color: 'hover:text-brand-600', onClick: () => handleEditClick(event) },
    { 
      label: event.completed ? 'Mark Pending' : 'Mark Completed', 
      icon: CheckCircle, 
      color: 'hover:text-accent-500', 
      onClick: () => handleToggleComplete(event) 
    },
    { label: 'Delete', icon: Trash2, color: 'hover:text-red-500', onClick: () => handleDelete(event.id) },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 min-h-screen lg:min-h-0 lg:h-[calc(100vh-200px)]">
      {/* Add/Edit Event Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              className="bg-white dark:bg-[#0f0f12] w-full max-w-md rounded-2xl sm:rounded-[40px] overflow-hidden shadow-2xl border border-slate-200 dark:border-white/10"
            >
              <div className="p-5 sm:p-8 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h3 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white">
                  {editingEvent ? 'Edit Event' : 'Add New Event'}
                </h3>
                <button 
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingEvent(null);
                    setNewEvent({ title: '', time: '12:00 PM', category: 'General', color: 'bg-brand-600' });
                  }} 
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleAddEvent} className="p-5 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Event Title</label>
                  <input 
                    required
                    type="text" 
                    value={newEvent.title}
                    onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                    className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
                    placeholder="e.g. Rent Payment"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Time</label>
                    <input 
                      type="text" 
                      value={newEvent.time}
                      onChange={e => setNewEvent({...newEvent, time: e.target.value})}
                      className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
                      placeholder="10:00 AM"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Category</label>
                    <input 
                      type="text" 
                      value={newEvent.category}
                      onChange={e => setNewEvent({...newEvent, category: e.target.value})}
                      className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all"
                      placeholder="Housing"
                    />
                  </div>
                </div>
                <button 
                  type="submit"
                  className="w-full bg-brand-600 text-white py-4 rounded-2xl font-bold hover:bg-brand-700 transition-all shadow-xl shadow-brand-600/30 mt-4"
                >
                  {editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Overlay to close menu when clicking outside */}
      <AnimatePresence>
        {activeMenu !== null && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveMenu(null)}
            className="fixed inset-0 z-40 bg-transparent"
          />
        )}
      </AnimatePresence>

      <div className="lg:col-span-2 card-aura p-4 sm:p-6 md:p-8 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-10">
          <div className="flex items-center gap-4 sm:gap-6">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
            <div className="flex items-center gap-2">
              <button 
                onClick={prevMonth}
                className="p-1.5 sm:p-2 rounded-xl bg-slate-50 dark:bg-white/5 text-slate-400 hover:text-brand-600 transition-all hover:bg-brand-50 dark:hover:bg-brand-500/10"
              >
                <ChevronLeft size={16} className="sm:w-5 sm:h-5" />
              </button>
              <button 
                onClick={nextMonth}
                className="p-1.5 sm:p-2 rounded-xl bg-slate-50 dark:bg-white/5 text-slate-400 hover:text-brand-600 transition-all hover:bg-brand-50 dark:hover:bg-brand-500/10"
              >
                <ChevronRight size={16} className="sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="bg-brand-600 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-bold hover:bg-brand-700 transition-all shadow-xl shadow-brand-500/30 flex items-center justify-center gap-2 active:scale-95 text-xs sm:text-sm"
          >
            <Plus size={16} className="sm:w-5 sm:h-5" />
            <span>Add Event</span>
          </button>
        </div>

        <div className="flex-1 grid grid-cols-7 gap-1 sm:gap-4">
          {days.map(day => (
            <div key={day} className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-[0.2em] text-center mb-2 sm:mb-4">
              <span className="hidden sm:inline">{day}</span>
              <span className="sm:hidden">{day.substring(0, 1)}</span>
            </div>
          ))}
          {calendarDays.map((day, idx) => {
            const dayEvents = events.filter(e => e.date === format(day, 'yyyy-MM-dd'));
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isSelected = isSameDay(day, currentDate);

            return (
              <motion.div 
                key={idx} 
                whileHover={{ scale: 1.05, y: -2 }}
                onClick={() => setCurrentDate(day)}
                className={cn(
                  "min-h-[50px] sm:min-h-[100px] p-1.5 sm:p-4 rounded-xl sm:rounded-[32px] border transition-all cursor-pointer relative group",
                  !isCurrentMonth && "opacity-30",
                  isSelected 
                    ? "bg-brand-600 text-white border-transparent shadow-2xl shadow-brand-500/40" 
                    : "bg-slate-50 dark:bg-white/[0.02] border-slate-100 dark:border-white/5 text-slate-600 dark:text-slate-400 hover:border-brand-500/30",
                  isToday(day) && !isSelected && "border-brand-500 ring-1 ring-brand-500"
                )}
              >
                <span className="font-bold text-sm sm:text-lg">{format(day, 'd')}</span>
                {dayEvents.length > 0 && (
                  <div className={cn(
                    "absolute top-1.5 sm:top-4 right-1.5 sm:right-4 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full animate-pulse",
                    isSelected ? "bg-white" : "bg-brand-500"
                  )} />
                )}
                {dayEvents.length > 0 && (
                  <div className="mt-1 sm:mt-2 space-y-1 hidden sm:block">
                    <div className={cn(
                      "h-1.5 w-full rounded-full overflow-hidden",
                      isSelected ? "bg-white/20" : "bg-brand-500/20"
                    )}>
                      <div className={cn(
                        "h-full bg-brand-500 rounded-full",
                        isSelected && "bg-white"
                      )} 
                      style={{ width: `${Math.min(100, (dayEvents.filter(e => e.completed).length / dayEvents.length) * 100)}%` }}
                      />
                    </div>
                    <p className={cn(
                      "text-[8px] font-bold uppercase tracking-widest opacity-80",
                      isSelected ? "text-white" : "text-slate-400"
                    )}>
                      {dayEvents.length} Event{dayEvents.length > 1 ? 's' : ''}
                    </p>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="space-y-8 overflow-y-auto pr-2">
        <div className="card-aura p-8">
          <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white mb-8">
            {isToday(currentDate) ? "Today's" : format(currentDate, 'MMM d')} Schedule
          </h3>
          <div className="space-y-6">
            {events.filter(e => e.date === format(currentDate, 'yyyy-MM-dd')).length === 0 ? (
              <div className="text-center py-10">
                <p className="text-slate-400 font-medium">No events scheduled for this day.</p>
              </div>
            ) : (
              events.filter(e => e.date === format(currentDate, 'yyyy-MM-dd')).map((event, i) => (
                <motion.div 
                  key={event.id} 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={cn("flex gap-4 group", event.completed && "opacity-50")}
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className={cn(
                      "p-2 rounded-xl transition-colors",
                      event.completed ? "bg-accent-500/20 text-accent-500" : "bg-slate-50 dark:bg-white/5 text-slate-400 group-hover:text-brand-600"
                    )}>
                      {event.completed ? <CheckCircle size={16} /> : <Clock size={16} />}
                    </div>
                    <div className="w-0.5 flex-1 bg-slate-100 dark:bg-white/5 rounded-full" />
                  </div>
                  <div className="flex-1 pb-6">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{event.time}</p>
                    <div className={cn(
                      "p-5 rounded-3xl border border-white/10 shadow-sm group-hover:shadow-xl transition-all duration-500 relative",
                      event.color,
                      "text-white",
                      event.completed && "grayscale-[0.5]"
                    )}>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className={cn("font-bold text-lg", event.completed && "line-through")}>{event.title}</h4>
                        <div className="relative">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenu(activeMenu === event.id ? null : event.id);
                            }}
                            className={cn(
                              "p-1.5 rounded-lg transition-all",
                              activeMenu === event.id ? "bg-white/20" : "hover:bg-white/10"
                            )}
                          >
                            <MoreVertical size={16} />
                          </button>

                          <AnimatePresence>
                            {activeMenu === event.id && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                                className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-[#1a1a2e] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-slate-100 dark:border-white/10 overflow-hidden z-50"
                              >
                                <div className="p-2">
                                  {menuOptions(event).map((option, idx) => (
                                    <button
                                      key={idx}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        option.onClick();
                                      }}
                                      className={cn(
                                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all text-slate-600 dark:text-slate-300",
                                        option.color,
                                        "hover:bg-slate-50 dark:hover:bg-white/5"
                                      )}
                                    >
                                      <option.icon size={16} />
                                      {option.label}
                                    </button>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest opacity-80">
                        <MapPin size={12} />
                        <span>{event.category}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        <div className="glass p-8 rounded-[40px] bg-accent-500/10 border-accent-500/20">
          <h4 className="text-lg font-display font-bold text-slate-900 dark:text-white mb-2">Upcoming Bill</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 font-medium">Your electricity bill is due in 3 days.</p>
          <div className="flex items-center justify-between">
            <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">₹2,450.00</p>
            <button className="bg-accent-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-accent-600 transition-all">
              Pay Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
