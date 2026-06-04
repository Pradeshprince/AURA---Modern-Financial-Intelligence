export type Category = 
  | 'Housing' 
  | 'Transportation' 
  | 'Food' 
  | 'Utilities' 
  | 'Insurance' 
  | 'Healthcare' 
  | 'Savings' 
  | 'Personal' 
  | 'Entertainment' 
  | 'Income';

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  category: Category;
  description: string;
  type: 'income' | 'expense';
  goalId?: string;
  isRecurring?: boolean;
  frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface Budget {
  category: Category;
  limit: number;
  spent: number;
  id?: string;
  alertsEnabled?: boolean;
  autoRollOver?: boolean;
  isActive?: boolean;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  icon: string;
  reminderEnabled?: boolean;
  reminderFrequency?: 'daily' | 'weekly';
}

export interface Investment {
  id: string;
  name: string;
  type: 'Stock' | 'Mutual Fund' | 'Gold' | 'Fixed Deposit' | 'Crypto';
  amount: number;
  currentValue: number;
  purchaseDate: string;
}

export interface AuraNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  date: string;
  read: boolean;
}

export interface FinancialState {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  investments: Investment[];
  notifications: AuraNotification[];
}
