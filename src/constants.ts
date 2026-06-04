import { Transaction, Budget, Goal } from './types';

export const MOCK_TRANSACTIONS: Transaction[] = [
  { id: '1', date: '2024-03-25', amount: 120000, category: 'Income', description: 'Monthly Salary', type: 'income' },
  { id: '2', date: '2024-03-26', amount: 35000, category: 'Housing', description: 'Rent Payment', type: 'expense' },
  { id: '3', date: '2024-03-27', amount: 4500, category: 'Food', description: 'BigBasket Grocery', type: 'expense' },
  { id: '4', date: '2024-03-28', amount: 999, category: 'Entertainment', description: 'Netflix Premium', type: 'expense' },
  { id: '5', date: '2024-03-29', amount: 3500, category: 'Transportation', description: 'Petrol Refill', type: 'expense' },
  { id: '6', date: '2024-03-30', amount: 2500, category: 'Utilities', description: 'Electricity Bill', type: 'expense' },
  { id: '7', date: '2024-03-31', amount: 15000, category: 'Savings', description: 'Emergency Fund Transfer', type: 'expense' },
  { id: '8', date: '2024-04-01', amount: 850, category: 'Food', description: 'Zomato Order', type: 'expense' },
];

export const MOCK_BUDGETS: Budget[] = [
  { category: 'Housing', limit: 40000, spent: 35000 },
  { category: 'Food', limit: 15000, spent: 12000 },
  { category: 'Transportation', limit: 8000, spent: 5500 },
  { category: 'Entertainment', limit: 5000, spent: 3200 },
  { category: 'Personal', limit: 10000, spent: 4500 },
];

export const MOCK_GOALS: Goal[] = [
  { id: 'g1', name: 'Emergency Fund', targetAmount: 500000, currentAmount: 150000, icon: 'Shield' },
  { id: 'g2', name: 'New Car', targetAmount: 1200000, currentAmount: 350000, icon: 'Car' },
  { id: 'g3', name: 'Leh Ladakh Trip', targetAmount: 80000, currentAmount: 25000, icon: 'Plane' },
];
