import React, { useState } from 'react';
import { Mail, Phone, MapPin, Shield, Bell, CreditCard, LogOut, ChevronRight, Edit2, Database, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useFirebase } from '../contexts/FirebaseContext';
import { cn } from '../lib/utils';

export default function Profile() {
  const { user, userProfile, signOut, seedDemoData, updateUserProfile } = useFirebase();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState({
    displayName: '',
    phoneNumber: '',
    location: ''
  });

  if (!user) return null;

  const handleEditClick = () => {
    setEditData({
      displayName: userProfile?.displayName || user.displayName || '',
      phoneNumber: userProfile?.phoneNumber || '',
      location: userProfile?.location || ''
    });
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await updateUserProfile(editData);
      setIsEditModalOpen(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const sections = [
    { icon: Bell, label: 'Notifications', value: 'On' },
    { icon: Shield, label: 'Security', value: 'High' },
    { icon: CreditCard, label: 'Payment Methods', value: '2 Cards' },
  ];

  const handleSeed = async () => {
    setIsSeeding(true);
    await seedDemoData();
    setIsSeeding(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Edit Profile Modal */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              className="bg-white dark:bg-[#0f0f12] w-full max-w-md rounded-2xl sm:rounded-[40px] overflow-hidden shadow-2xl border border-slate-200 dark:border-white/10"
            >
              <div className="p-5 sm:p-8 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <h3 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white">Edit Profile</h3>
                <button onClick={() => setIsEditModalOpen(false)} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400">
                  <X size={20} />
                </button>
              </div>
              <div className="p-5 sm:p-8 space-y-6">
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                  <input 
                    type="text" 
                    value={editData.displayName}
                    onChange={(e) => setEditData(prev => ({ ...prev, displayName: e.target.value }))}
                    className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Phone Number</label>
                  <input 
                    type="text" 
                    value={editData.phoneNumber}
                    onChange={(e) => setEditData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Location</label>
                  <input 
                    type="text" 
                    value={editData.location}
                    onChange={(e) => setEditData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-5 py-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-900 dark:text-white transition-all text-sm"
                  />
                </div>
                <button 
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className="w-full bg-brand-600 hover:bg-brand-700 text-white py-3.5 rounded-2xl font-bold transition-all shadow-xl shadow-brand-600/30 mt-4 disabled:opacity-50 text-sm"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="glass rounded-[24px] sm:rounded-[40px] p-5 sm:p-10 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 sm:gap-8">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl sm:rounded-[40px] bg-brand-600 flex items-center justify-center text-white text-3xl sm:text-4xl font-bold shadow-2xl shadow-brand-500/40 border-4 border-white dark:border-white/10 overflow-hidden"
          >
            {user.photoURL ? (
              <img src={user.photoURL} alt={userProfile?.displayName || user.displayName || ''} className="w-full h-full object-cover" />
            ) : (
              (userProfile?.displayName || user.displayName || 'U').charAt(0)
            )}
          </motion.div>
          <div className="text-center md:text-left flex-1 min-w-0">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
              <h2 className="text-2xl sm:text-4xl font-display font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {userProfile?.displayName || user.displayName}
              </h2>
              <button 
                onClick={handleEditClick}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/10 transition-all self-stretch sm:self-center md:self-start shrink-0"
              >
                <Edit2 size={13} className="sm:w-3.5 sm:h-3.5" />
                Edit Profile
              </button>
            </div>
            <p className="text-slate-500 dark:text-slate-400 font-medium mb-3 sm:mb-4 text-xs sm:text-sm">Premium Member • Since March 2024</p>
            <div className="flex flex-wrap justify-center md:justify-start gap-3 sm:gap-4">
              <span className="px-3 py-1.5 sm:px-4 sm:py-2 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-widest border border-brand-100 dark:border-brand-500/20">
                Verified
              </span>
              <span className="px-3 py-1.5 sm:px-4 sm:py-2 bg-accent-500/10 text-accent-500 rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-widest border border-accent-500/20">
                Pro Plan
              </span>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-600/5 rounded-full -mr-32 -mt-32 blur-3xl" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card-aura p-5 sm:p-8 space-y-6"
        >
          <h3 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white mb-2 sm:mb-4">Contact Information</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
              <div className="p-2 bg-white dark:bg-white/10 rounded-lg text-brand-600">
                <Mail size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Address</p>
                <p className="text-slate-900 dark:text-white font-semibold">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
              <div className="p-2 bg-white dark:bg-white/10 rounded-lg text-brand-600">
                <Phone size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Phone Number</p>
                <p className="text-slate-900 dark:text-white font-semibold">{userProfile?.phoneNumber || 'Not provided'}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
              <div className="p-2 bg-white dark:bg-white/10 rounded-lg text-brand-600">
                <MapPin size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Location</p>
                <p className="text-slate-900 dark:text-white font-semibold">{userProfile?.location || 'Not provided'}</p>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card-aura p-5 sm:p-8 space-y-6"
        >
          <h3 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white mb-2 sm:mb-4">Settings & Preferences</h3>
          <div className="space-y-3">
            {sections.map((item) => (
              <button key={item.label} className="w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-all group">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white dark:bg-white/10 rounded-lg text-slate-400 group-hover:text-brand-600 transition-colors">
                    <item.icon size={20} />
                  </div>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">{item.value}</span>
                  <ChevronRight size={16} className="text-slate-300" />
                </div>
              </button>
            ))}
            
            <button 
              onClick={handleSeed}
              disabled={isSeeding}
              className="w-full flex items-center gap-4 p-4 bg-accent-500/10 text-accent-500 hover:bg-accent-500/20 rounded-2xl border border-accent-500/20 transition-all mt-2 group disabled:opacity-50"
            >
              <Database size={20} className={cn(isSeeding && "animate-spin")} />
              <span className="font-bold">{isSeeding ? 'Seeding Data...' : 'Seed Demo Data'}</span>
            </button>

            <button 
              onClick={() => signOut()}
              className="w-full flex items-center gap-4 p-4 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-2xl transition-all mt-4"
            >
              <LogOut size={20} />
              <span className="font-bold">Sign Out</span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
