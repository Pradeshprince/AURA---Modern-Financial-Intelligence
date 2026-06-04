import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  MoreVertical, 
  ReceiptText,
  Download,
  Trash2,
  ArrowUpDown,
  CheckSquare,
  Square,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  Target,
  Upload,
  X,
  FileSpreadsheet,
  AlertCircle,
  Check
} from 'lucide-react';
import { Transaction, Category, Goal } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import TransactionModal from './TransactionModal';
import { useFirebase } from '../contexts/FirebaseContext';
import { PROVIDED_CSV_DATASET } from '../data/providedDataset';
import { toast } from 'sonner';

interface Props {
  transactions: Transaction[];
  goals: Goal[];
  onAdd: () => void;
  onEdit: (id: string, data: any) => void;
  onDelete: (ids: string[]) => void;
  onViewGoal: (name: string) => void;
}

type SortField = 'date' | 'amount' | 'description';
type SortOrder = 'asc' | 'desc';

export default function Transactions({ transactions, goals, onAdd, onEdit, onDelete, onViewGoal }: Props) {
  const { addTransaction, deleteTransactions } = useFirebase();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // CSV Import States
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<any[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [clearBeforeImport, setClearBeforeImport] = useState(false);

  const parseCSV = (text: string): any[] => {
    const lines = text.split('\n');
    const results: any[] = [];
    
    let startIndex = 0;
    if (lines[0] && (lines[0].toLowerCase().includes('date') || lines[0].toLowerCase().includes('account'))) {
      startIndex = 1;
    }
    
    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const parts = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
      if (parts.length < 5) continue;
      
      let rawDate = '';
      let categoryRaw = '';
      let descriptionRaw = '';
      let rawINR = '0';
      let typeRaw = '';

      if (parts.length === 11 || (parts.length > 10 && parts[1]?.toLowerCase().includes('online payment'))) {
        rawDate = parts[0]?.trim() || '';
        categoryRaw = parts[2]?.trim() || '';
        descriptionRaw = parts[4]?.replaceAll('"', '').trim() || parts[3]?.trim() || 'Imported Transaction';
        rawINR = parts[5]?.trim() || '0';
        typeRaw = parts[6]?.trim() || '';
      } else {
        // Assume 10-parts syntax (missing Account column)
        rawDate = parts[0]?.trim() || '';
        categoryRaw = parts[1]?.trim() || '';
        descriptionRaw = parts[3]?.replaceAll('"', '').trim() || parts[2]?.trim() || 'Imported Transaction';
        rawINR = parts[4]?.trim() || '0';
        typeRaw = parts[5]?.trim() || '';
      }
      
      let finalDate = new Date().toISOString().split('T')[0];
      try {
        if (rawDate) {
          const [datePart] = rawDate.split(' ');
          if (datePart) {
            const dateParts = datePart.split('/');
            if (dateParts.length === 3) {
              const [month, day, year] = dateParts;
              finalDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            }
          }
        }
      } catch (e) {
        console.warn('Date parse error:', e);
      }
      
      const cleanINR = rawINR.replace(/[^\d.-]/g, '');
      const amount = parseFloat(cleanINR);
      
      // Strict constraint: Skip transactions with NaN, 0, or negative amount to comply with firestore rules (amount > 0)
      if (isNaN(amount) || amount <= 0) {
        console.warn('Skipping zero, negative, or invalid amount transaction:', line);
        continue;
      }
      
      const type = typeRaw.toLowerCase() === 'income' ? 'income' : 'expense';
      
      const mapCategory = (rawCat: string, txType: string): Category => {
        if (txType === 'income') return 'Income';
        const norm = rawCat.trim().toLowerCase();
        if (norm.includes('food')) return 'Food';
        if (norm.includes('trans') || norm.includes('metro') || norm.includes('bus') || norm.includes('auto') || norm.includes('train') || norm.includes('cab')) return 'Transportation';
        if (norm.includes('house') || norm.includes('rent')) return 'Housing';
        if (norm.includes('util') || norm.includes('recharge') || norm.includes('fiber') || norm.includes('electricity') || norm.includes('gpay')) return 'Utilities';
        if (norm.includes('insur')) return 'Insurance';
        if (norm.includes('health') || norm.includes('med') || norm.includes('doctor')) return 'Healthcare';
        if (norm.includes('saving') || norm.includes('invest')) return 'Savings';
        if (norm.includes('entertain') || norm.includes('social') || norm.includes('game') || norm.includes('beer')) return 'Entertainment';
        return 'Personal';
      };
      
      const category = mapCategory(categoryRaw, type);
      
      results.push({
        date: finalDate,
        description: descriptionRaw || `${category} ${type}`,
        amount,
        category,
        type
      });
    }
    
    return results;
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setCsvText(text);
        const parsed = parseCSV(text);
        setParsedPreview(parsed);
      }
    };
    reader.readAsText(file);
  };

  const loadProvidedDataset = () => {
    setCsvText(PROVIDED_CSV_DATASET);
    const parsed = parseCSV(PROVIDED_CSV_DATASET);
    setParsedPreview(parsed);
    toast.success('Provided real expense dataset pre-filled!');
  };

  const handleStartImport = async () => {
    if (parsedPreview.length === 0) return;
    setIsImporting(true);
    setImportProgress(0);
    
    try {
      if (clearBeforeImport) {
        const existingIds = transactions.map(t => t.id);
        if (existingIds.length > 0) {
          await deleteTransactions(existingIds);
        }
      }
      
      // Progressively upload matching standard transaction structure
      const batchSize = 10;
      for (let i = 0; i < parsedPreview.length; i += batchSize) {
        const chunk = parsedPreview.slice(i, i + batchSize);
        await Promise.all(chunk.map(tx => addTransaction(tx)));
        const progress = Math.min(100, Math.round(((i + chunk.length) / parsedPreview.length) * 100));
        setImportProgress(progress);
      }
      
      toast.success(`Successfully imported ${parsedPreview.length} real transactions into your ledger!`);
      setIsImportModalOpen(false);
      setCsvText('');
      setParsedPreview([]);
    } catch (error) {
      console.error('Import process failed:', error);
      toast.error('Failed to import dataset fully. Check console logs.');
    } finally {
      setIsImporting(false);
      setImportProgress(0);
    }
  };

  const findGoal = (description: string) => {
    return goals.find(g => 
      description.toLowerCase().includes(g.name.toLowerCase()) || 
      g.name.toLowerCase().includes(description.toLowerCase())
    );
  };

  const filteredTransactions = transactions
    .filter(t => 
      (categoryFilter === 'All' || t.category === categoryFilter) &&
      (typeFilter === 'all' || t.type === typeFilter) &&
      (t.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
       t.category.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortField === 'amount') {
        comparison = a.amount - b.amount;
      } else {
        comparison = a.description.localeCompare(b.description);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const totalIncome = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredTransactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTransactions.map(t => t.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBatchDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${selectedIds.size} transactions?`)) {
      onDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
    }
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Description', 'Category', 'Type', 'Amount'];
    const rows = filteredTransactions.map(t => [
      t.date,
      t.description,
      t.category,
      t.type,
      t.amount
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `transactions_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <div className="glass p-4 sm:p-6 rounded-2xl sm:rounded-[32px] flex items-center justify-between border border-white/40 dark:border-white/10 shadow-xl backdrop-blur-2xl">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Filtered Income</p>
            <p className="text-xl sm:text-2xl font-display font-bold text-accent-500 tracking-tight">{formatCurrency(totalIncome)}</p>
          </div>
          <div className="p-2.5 sm:p-3 bg-accent-500/10 text-accent-500 rounded-xl sm:rounded-2xl border border-accent-500/20">
            <ArrowUpCircle size={20} className="sm:w-6 sm:h-6" />
          </div>
        </div>
        <div className="glass p-4 sm:p-6 rounded-2xl sm:rounded-[32px] flex items-center justify-between border border-white/40 dark:border-white/10 shadow-xl backdrop-blur-2xl">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Filtered Expenses</p>
            <p className="text-xl sm:text-2xl font-display font-bold text-red-500 tracking-tight">{formatCurrency(totalExpense)}</p>
          </div>
          <div className="p-2.5 sm:p-3 bg-red-500/10 text-red-500 rounded-xl sm:rounded-2xl border border-red-500/20">
            <ArrowDownCircle size={20} className="sm:w-6 sm:h-6" />
          </div>
        </div>
        <div className="glass p-4 sm:p-6 rounded-2xl sm:rounded-[32px] flex items-center justify-between border border-white/40 dark:border-white/10 shadow-xl backdrop-blur-2xl">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">Net Flow</p>
            <p className={cn(
              "text-xl sm:text-2xl font-display font-bold tracking-tight",
              totalIncome - totalExpense >= 0 ? "text-brand-600" : "text-red-600"
            )}>
              {formatCurrency(totalIncome - totalExpense)}
            </p>
          </div>
          <div className={cn(
            "p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border",
            totalIncome - totalExpense >= 0 ? "bg-brand-500/10 text-brand-600 border-brand-500/20" : "bg-red-500/10 text-red-600 border-red-500/20"
          )}>
            <IndianRupee size={20} className="sm:w-6 sm:h-6" />
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="relative w-full lg:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-dark-card border border-slate-200 dark:border-white/5 rounded-2xl focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all shadow-sm"
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <select 
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | 'All')}
            className="flex-1 lg:flex-none bg-white dark:bg-dark-card border border-slate-200 dark:border-white/5 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 outline-none shadow-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-white/10 transition-colors"
          >
            <option value="All">All Categories</option>
            <option value="Income">Income</option>
            <option value="Housing">Housing</option>
            <option value="Food">Food</option>
            <option value="Transportation">Transportation</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Utilities">Utilities</option>
            <option value="Savings">Savings</option>
          </select>

          <select 
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="flex-1 lg:flex-none bg-white dark:bg-dark-card border border-slate-200 dark:border-white/5 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-600 dark:text-slate-400 outline-none shadow-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-white/10 transition-colors"
          >
            <option value="all">All Types</option>
            <option value="income">Income Only</option>
            <option value="expense">Expense Only</option>
          </select>
          
          <div className="flex items-center gap-2 w-full lg:w-auto">
            <button 
              onClick={exportToCSV}
              className="flex-1 lg:flex-none p-2.5 bg-white dark:bg-dark-card border border-slate-200 dark:border-white/5 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/10 transition-all shadow-sm"
              title="Export to CSV"
            >
              <Download size={20} />
            </button>

            <button 
              onClick={() => setIsImportModalOpen(true)}
              className="flex-1 lg:flex-none p-2.5 bg-white dark:bg-dark-card border border-slate-200 dark:border-white/5 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/10 transition-all shadow-sm"
              title="Import CSV Dataset"
            >
              <Upload size={20} />
            </button>

            <button 
              onClick={onAdd}
              className="flex-[2] lg:flex-none bg-brand-600 text-white px-6 py-2.5 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-brand-700 transition-all shadow-lg shadow-brand-500/20 active:scale-95"
            >
              <Plus size={18} />
              <span>Add Transaction</span>
            </button>
          </div>
        </div>
      </div>

      {/* Batch Actions Bar */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-brand-50 dark:bg-brand-500/10 border border-brand-100 dark:border-brand-500/20 p-4 rounded-2xl flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-brand-600 text-white rounded-lg flex items-center justify-center font-bold text-sm">
                {selectedIds.size}
              </div>
              <span className="text-sm font-bold text-brand-700 dark:text-brand-400">Transactions selected</span>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setSelectedIds(new Set())}
                className="text-sm font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                Clear Selection
              </button>
              <button 
                onClick={handleBatchDelete}
                className="bg-red-500 text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-red-600 transition-all shadow-lg shadow-red-500/20 active:scale-95"
              >
                <Trash2 size={16} />
                Delete Selected
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="card-aura overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5">
                <th className="px-3 sm:px-8 py-4 sm:py-5 w-8 sm:w-10">
                  <button 
                    onClick={toggleSelectAll}
                    className="text-slate-400 hover:text-brand-600 transition-colors"
                  >
                    {selectedIds.size === filteredTransactions.length && filteredTransactions.length > 0 
                      ? <CheckSquare size={18} className="text-brand-600" /> 
                      : <Square size={18} />
                    }
                  </button>
                </th>
                <th 
                  className="px-2 sm:px-4 py-4 sm:py-5 text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] cursor-pointer hover:text-slate-600 transition-colors"
                  onClick={() => handleSort('description')}
                >
                  <div className="flex items-center gap-1.5">
                    Transaction
                    {sortField === 'description' && <ArrowUpDown size={11} className={sortOrder === 'asc' ? 'rotate-180' : ''} />}
                  </div>
                </th>
                <th className="px-3 sm:px-8 py-4 sm:py-5 text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] hidden sm:table-cell">Category</th>
                <th 
                  className="px-3 sm:px-8 py-4 sm:py-5 text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] cursor-pointer hover:text-slate-600 transition-colors hidden md:table-cell"
                  onClick={() => handleSort('date')}
                >
                  <div className="flex items-center gap-1.5">
                    Date
                    {sortField === 'date' && <ArrowUpDown size={11} className={sortOrder === 'asc' ? 'rotate-180' : ''} />}
                  </div>
                </th>
                <th 
                  className="px-3 sm:px-8 py-4 sm:py-5 text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] text-right cursor-pointer hover:text-slate-600 transition-colors"
                  onClick={() => handleSort('amount')}
                >
                  <div className="flex items-center justify-end gap-1.5">
                    Amount
                    {sortField === 'amount' && <ArrowUpDown size={11} className={sortOrder === 'asc' ? 'rotate-180' : ''} />}
                  </div>
                </th>
                <th className="px-3 sm:px-8 py-4 sm:py-5 text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] w-12 sm:w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-white/5">
              {filteredTransactions.map((t, index) => (
                <motion.tr 
                  key={t.id} 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className={cn(
                    "hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors group",
                    selectedIds.has(t.id) && "bg-brand-50/50 dark:bg-brand-500/5"
                  )}
                >
                  <td className="px-3 sm:px-8 py-3.5 sm:py-5">
                    <button 
                      onClick={() => toggleSelect(t.id)}
                      className={cn(
                        "transition-colors",
                        selectedIds.has(t.id) ? "text-brand-600" : "text-slate-300 group-hover:text-slate-400"
                      )}
                    >
                      {selectedIds.has(t.id) ? <CheckSquare size={18} /> : <Square size={18} />}
                    </button>
                  </td>
                  <td className="px-2 sm:px-4 py-3.5 sm:py-5">
                    <div className="flex items-center gap-2.5 sm:gap-4">
                      <div className={cn(
                        "w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center font-bold text-sm sm:text-lg transition-transform duration-300 group-hover:scale-110 shadow-sm shrink-0",
                        t.type === 'income' ? "bg-accent-500/10 text-accent-500" : "bg-slate-100 dark:bg-white/10 text-slate-400"
                      )}>
                        {t.description[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-bold text-slate-900 dark:text-white text-xs sm:text-base truncate max-w-[120px] sm:max-w-none">{t.description}</p>
                          {findGoal(t.description) && (
                            <button 
                              onClick={() => onViewGoal(t.description)}
                              className="p-1 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-lg hover:bg-brand-500/20 transition-colors"
                              title="View Associated Goal"
                            >
                              <Target size={11} />
                            </button>
                          )}
                        </div>
                        {/* Mobile sub-metadata that shows category and date when columns are hidden */}
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 block sm:hidden">
                          {t.category} • {format(new Date(t.date), 'MMM dd')}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden sm:block">{t.type === 'income' ? 'Received' : 'Spent'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 sm:px-8 py-3.5 sm:py-5 hidden sm:table-cell">
                    <span className="px-4 py-1.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-400 rounded-xl text-[10px] font-bold uppercase tracking-widest">
                      {t.category}
                    </span>
                  </td>
                  <td className="px-3 sm:px-8 py-3.5 sm:py-5 text-sm font-bold text-slate-500 dark:text-slate-400 hidden md:table-cell">
                    {format(new Date(t.date), 'MMM dd, yyyy')}
                  </td>
                  <td className={cn(
                    "px-3 sm:px-8 py-3.5 sm:py-5 text-right font-display font-bold text-sm sm:text-lg",
                    t.type === 'income' ? "text-accent-500" : "text-slate-900 dark:text-white"
                  )}>
                    {t.type === 'income' ? '+' : ''}{formatCurrency(t.amount)}
                  </td>
                  <td className="px-3 sm:px-8 py-3.5 sm:py-5 text-right">
                    <div className="flex items-center justify-end gap-1 sm:gap-2">
                      <button 
                        onClick={() => setEditingTransaction(t)}
                        className="group/btn text-slate-400 hover:text-brand-600 transition-all p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl hover:bg-brand-50 dark:hover:bg-brand-500/10 active:scale-95 shadow-sm"
                        title="Edit"
                      >
                        <MoreVertical 
                          size={16} 
                          className="transition-transform duration-300 group-hover/btn:scale-110" 
                        />
                      </button>
                      <button 
                        onClick={() => onDelete([t.id])}
                        className="group/btn text-slate-400 hover:text-red-500 transition-all p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl hover:bg-red-50 dark:hover:bg-red-500/10 active:scale-95 shadow-sm"
                        title="Delete"
                      >
                        <Trash2 
                          size={16} 
                          className="transition-transform duration-300 group-hover/btn:scale-110" 
                        />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredTransactions.length === 0 && (
          <div className="p-20 text-center">
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-slate-50 dark:bg-white/5 w-24 h-24 rounded-[32px] flex items-center justify-center mx-auto mb-6 text-slate-300 dark:text-slate-700"
            >
              <ReceiptText size={48} />
            </motion.div>
            <h4 className="text-slate-900 dark:text-white font-display font-bold text-2xl mb-2">No transactions found</h4>
            <p className="text-slate-500 dark:text-slate-400 max-w-xs mx-auto">We couldn't find any transactions matching your current search or filter criteria.</p>
            <button 
              onClick={() => { setSearchTerm(''); setCategoryFilter('All'); setTypeFilter('all'); }}
              className="mt-8 text-brand-600 font-bold hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      <TransactionModal 
        isOpen={!!editingTransaction}
        onClose={() => setEditingTransaction(null)}
        onSubmit={(data) => {
          if (editingTransaction) {
            onEdit(editingTransaction.id, data);
            setEditingTransaction(null);
          }
        }}
        initialData={editingTransaction}
      />

      {/* CSV Datasets Seeder / Importer Dialog */}
      <AnimatePresence>
        {isImportModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              className="bg-white dark:bg-[#0d0d10] w-full max-w-2xl rounded-2xl sm:rounded-[40px] overflow-hidden shadow-2xl border border-slate-200 dark:border-white/10"
            >
              {/* Header */}
              <div className="p-5 sm:p-8 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <div>
                  <h3 className="text-lg sm:text-2xl font-display font-bold text-slate-900 dark:text-white">Real Ledger Dataset Importer</h3>
                  <p className="text-[10px] sm:text-xs text-slate-400 mt-1">Surgical ingestion of live personal ledger CSV files</p>
                </div>
                <button 
                  onClick={() => {
                    setIsImportModalOpen(false);
                    setCsvText('');
                    setParsedPreview([]);
                  }} 
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/5 text-slate-400 dark:text-slate-500 transition-colors"
                  disabled={isImporting}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 sm:p-8 space-y-4 sm:space-y-6 max-h-[65vh] sm:max-h-[70vh] overflow-y-auto">
                {parsedPreview.length === 0 ? (
                  /* Initial State: Paste Text or Upload File */
                  <div className="space-y-4 sm:space-y-6">
                    {/* Drag and Drop Zone */}
                    <div 
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      onClick={() => document.getElementById('csv-file-input')?.click()}
                      className={cn(
                        "p-6 sm:p-10 rounded-2xl sm:rounded-[30px] border-2 border-dashed text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] sm:min-h-[180px]",
                        dragActive 
                           ? "border-brand-500 bg-brand-50/50 dark:bg-brand-500/10" 
                          : "border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.01] hover:bg-slate-100 dark:hover:bg-white/[0.03]"
                      )}
                    >
                      <input 
                        type="file" 
                        id="csv-file-input" 
                        accept=".csv" 
                        onChange={handleFileInput} 
                        className="hidden" 
                      />
                      <FileSpreadsheet className="text-brand-500 mb-3 sm:mb-4 animate-pulse w-8 h-8 sm:w-10 sm:h-10" />
                      <p className="text-xs sm:text-base font-semibold text-slate-700 dark:text-slate-200">
                        Drag and drop your transaction CSV here
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-400 mt-1 sm:mt-2 px-4">
                        Supports standard columns (Date, Category, Description, INR/Amount)
                      </p>
                      <button className="mt-3 sm:mt-4 px-3.5 py-1.5 sm:px-4 sm:py-2 bg-white dark:bg-white/5 dark:border dark:border-white/10 rounded-xl text-[10px] sm:text-xs font-bold text-brand-600 dark:text-brand-400 hover:shadow-md transition-all">
                        Or Browse Local File
                      </button>
                    </div>

                    {/* Pre-fill Option for Prado's Dataset */}
                    <div className="p-4 sm:p-6 bg-brand-50/50 dark:bg-brand-500/5 rounded-2xl sm:rounded-3xl border border-brand-100/50 dark:border-brand-500/15 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3 sm:gap-4 text-left">
                        <div className="p-2.5 sm:p-3 bg-brand-100 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 rounded-xl sm:rounded-2xl">
                          <AlertCircle size={18} />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">Shared Personal Dataset Ready</p>
                          <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">We found the 158-line personal ledger dataset you provided!</p>
                        </div>
                      </div>
                      <button 
                        onClick={loadProvidedDataset}
                        className="w-full sm:w-auto shrink-0 bg-brand-600 hover:bg-brand-700 text-white font-bold px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl text-[10px] sm:text-xs transition-all shadow-md shadow-brand-500/10"
                      >
                        ⚡ Preload Shared Dataset
                      </button>
                    </div>

                    {/* Raw Text Input fallback */}
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                        Or Paste Raw Data Direct (CSV text)
                      </label>
                      <textarea 
                        value={csvText}
                        onChange={(e) => {
                          setCsvText(e.target.value);
                          if (e.target.value.trim()) {
                            setParsedPreview(parseCSV(e.target.value));
                          }
                        }}
                        placeholder="Date,Category,Note,INR,Income/Expense..."
                        className="w-full h-32 sm:h-40 px-4 py-3 bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-xl sm:rounded-2.5xl outline-none focus:ring-2 focus:ring-brand-500/50 text-slate-800 dark:text-slate-300 font-mono text-xs transition-all resize-none"
                      />
                    </div>
                  </div>
                ) : (
                  /* Parsing Preview & Active Ingestion Status */
                  <div className="space-y-4 sm:space-y-6">
                    {/* Parsing success badge */}
                    <div className="flex items-center justify-between p-3 sm:p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                      <div className="flex items-center gap-3">
                        <span className="p-1.5 sm:p-2 bg-emerald-500 text-white rounded-lg sm:rounded-xl">
                          <Check size={14} className="sm:w-4 sm:h-4" />
                        </span>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Validation Success</h4>
                          <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Parsed {parsedPreview.length} items successfully</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          setCsvText('');
                          setParsedPreview([]);
                        }}
                        className="text-[10px] sm:text-xs text-red-500 hover:underline font-bold"
                        disabled={isImporting}
                      >
                        Reset / Clear
                      </button>
                    </div>

                    {/* Parser analytics preview cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div className="p-3.5 sm:p-5 bg-slate-50 dark:bg-white/5 rounded-xl sm:rounded-3xl border border-slate-100 dark:border-white/5">
                        <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Expenses Count</p>
                        <p className="text-base sm:text-xl font-display font-bold text-slate-800 dark:text-white">
                          {parsedPreview.filter(p => p.type === 'expense').length} transactions
                        </p>
                      </div>
                      <div className="p-3.5 sm:p-5 bg-slate-50 dark:bg-white/5 rounded-xl sm:rounded-3xl border border-slate-100 dark:border-white/5">
                        <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Income Count</p>
                        <p className="text-base sm:text-xl font-display font-bold text-slate-800 dark:text-white">
                          {parsedPreview.filter(p => p.type === 'income').length} transactions
                        </p>
                      </div>
                    </div>

                    {/* Preview Table */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Database Records Preview</h4>
                      <div className="card-aura overflow-hidden max-h-[140px] sm:max-h-[180px] overflow-y-auto">
                        <table className="w-full text-left border-collapse text-[11px] sm:text-xs">
                          <thead>
                            <tr className="bg-slate-100/50 dark:bg-white/5 border-b border-slate-200 dark:border-white/5">
                              <th className="px-3 py-2 sm:px-4 sm:py-3 font-bold text-slate-400">Date</th>
                              <th className="px-3 py-2 sm:px-4 sm:py-3 font-bold text-slate-400">Description</th>
                              <th className="px-3 py-2 sm:px-4 sm:py-3 font-bold text-slate-400 hidden sm:table-cell">Category</th>
                              <th className="px-3 py-2 sm:px-4 sm:py-3 font-bold text-slate-400 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {parsedPreview.slice(0, 50).map((row, idx) => (
                              <tr key={idx} className="border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/[0.01]">
                                <td className="px-3 py-2 sm:px-4 sm:py-3 text-slate-450 font-mono text-[10px] sm:text-xs">{row.date}</td>
                                <td className="px-3 py-2 sm:px-4 sm:py-3 text-slate-800 dark:text-slate-200 font-medium truncate max-w-[120px] sm:max-w-[150px]">{row.description}</td>
                                <td className="px-3 py-2 sm:px-4 sm:py-3 hidden sm:table-cell">
                                  <span className={cn(
                                    "px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider text-white",
                                    row.category === 'Food' ? 'bg-rose-500' :
                                    row.category === 'Housing' ? 'bg-indigo-500' :
                                    row.category === 'Transportation' ? 'bg-amber-500' :
                                    row.category === 'Utilities' ? 'bg-yellow-500' :
                                    row.category === 'Healthcare' ? 'bg-teal-500' :
                                    row.category === 'Savings' ? 'bg-emerald-500' :
                                    row.category === 'Personal' ? 'bg-purple-500' :
                                    row.category === 'Entertainment' ? 'bg-pink-500' :
                                    row.category === 'Income' ? 'bg-accent-500' : 'bg-brand-500'
                                  )}>
                                    {row.category}
                                  </span>
                                </td>
                                <td className={cn(
                                  "px-3 py-2 sm:px-4 sm:py-3 text-right font-bold",
                                  row.type === 'income' ? 'text-accent-500' : 'text-slate-800 dark:text-slate-100'
                                )}>
                                  {row.type === 'income' ? '+' : '-'}{formatCurrency(row.amount)}
                                </td>
                              </tr>
                            ))}
                            {parsedPreview.length > 50 && (
                              <tr>
                                <td colSpan={4} className="p-3 text-center text-[10px] sm:text-xs text-slate-400 bg-slate-50/50 dark:bg-white/[0.01]">
                                  + {parsedPreview.length - 50} more records in dataset...
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Option to clear existing database entries first */}
                    <div className="flex items-center gap-3 p-3.5 sm:p-4 bg-amber-500/10 rounded-xl sm:rounded-2xl border border-amber-500/20">
                      <input 
                        type="checkbox" 
                        id="clear-before-import-cb" 
                        checked={clearBeforeImport}
                        onChange={(e) => setClearBeforeImport(e.target.checked)}
                        className="w-4 h-4 sm:w-5 sm:h-5 rounded border-slate-300 dark:border-white/10 text-brand-600 focus:ring-brand-500 bg-white dark:bg-white/5 cursor-pointer shrink-0"
                        disabled={isImporting}
                      />
                      <label htmlFor="clear-before-import-cb" className="text-[11px] sm:text-xs font-bold text-amber-600 dark:text-amber-400 cursor-pointer select-none leading-tight">
                        Clear all current database transactions before importing (Clean Slate)
                      </label>
                    </div>

                    {/* Progress Loader bar */}
                    {isImporting && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-slate-400">
                          <span>Ingesting transactions into Firestore...</span>
                          <span>{importProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-white/5 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-brand-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${importProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 sm:p-8 border-t border-slate-100 dark:border-white/5 flex gap-3 sm:gap-4 justify-end bg-slate-50/50 dark:bg-white/[0.01]">
                <button 
                  onClick={() => {
                    setIsImportModalOpen(false);
                    setCsvText('');
                    setParsedPreview([]);
                  }}
                  className="px-4 py-2.5 sm:px-6 sm:py-3.5 bg-white dark:bg-white/5 dark:border dark:border-white/15 rounded-xl sm:rounded-2xl font-bold text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors"
                  disabled={isImporting}
                >
                  Cancel
                </button>
                {parsedPreview.length > 0 && (
                  <button 
                    onClick={handleStartImport}
                    disabled={isImporting || parsedPreview.length === 0}
                    className="bg-brand-600 hover:bg-brand-700 text-white font-bold px-4 py-2.5 sm:px-6 sm:py-3.5 rounded-xl sm:rounded-2xl text-xs flex items-center justify-center gap-2 transition-all shadow-xl shadow-brand-500/20 disabled:opacity-50"
                  >
                    {isImporting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Seeding...
                      </>
                    ) : (
                      `Import (${parsedPreview.length} Items)`
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
