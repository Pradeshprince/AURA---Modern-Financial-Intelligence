import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { getFinancialAdvice } from './src/services/geminiService';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mock data (in a real app, this would be in a database)
const MOCK_DATA = {
  transactions: [
    { id: '1', date: '2024-03-25', amount: 3500, category: 'Income', description: 'Monthly Salary', type: 'income' },
    { id: '2', date: '2024-03-26', amount: 1200, category: 'Housing', description: 'Rent Payment', type: 'expense' },
    { id: '3', date: '2024-03-27', amount: 45.50, category: 'Food', description: 'Whole Foods', type: 'expense' },
    { id: '4', date: '2024-03-28', amount: 15.99, category: 'Entertainment', description: 'Netflix Subscription', type: 'expense' },
    { id: '5', date: '2024-03-29', amount: 65.00, category: 'Transportation', description: 'Gas Station', type: 'expense' },
    { id: '6', date: '2024-03-30', amount: 120.00, category: 'Utilities', description: 'Electric Bill', type: 'expense' },
    { id: '7', date: '2024-03-31', amount: 200.00, category: 'Savings', description: 'Emergency Fund Transfer', type: 'expense' },
    { id: '8', date: '2024-04-01', amount: 35.00, category: 'Food', description: 'Starbucks', type: 'expense' },
  ],
  budgets: [
    { category: 'Housing', limit: 1500, spent: 1200 },
    { category: 'Food', limit: 500, spent: 380 },
    { category: 'Transportation', limit: 300, spent: 150 },
    { category: 'Entertainment', limit: 200, spent: 185 },
    { category: 'Personal', limit: 150, spent: 45 },
  ],
  goals: [
    { id: 'g1', name: 'Emergency Fund', targetAmount: 10000, currentAmount: 4500, icon: 'Shield' },
    { id: 'g2', name: 'New Car', targetAmount: 25000, currentAmount: 8000, icon: 'Car' },
    { id: 'g3', name: 'European Summer', targetAmount: 5000, currentAmount: 1200, icon: 'Plane' },
  ]
};

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json());

  // API Routes
  app.get('/api/financial-state', (req, res) => {
    res.json(MOCK_DATA);
  });

  app.post('/api/transactions', (req, res) => {
    const newTransaction = { ...req.body, id: Date.now().toString() };
    MOCK_DATA.transactions.unshift(newTransaction);
    res.status(201).json(newTransaction);
  });

  app.post('/api/goals', (req, res) => {
    const newGoal = { ...req.body, id: 'g' + Date.now().toString() };
    MOCK_DATA.goals.push(newGoal);
    res.status(201).json(newGoal);
  });

  app.put('/api/budgets', (req, res) => {
    const { category, limit } = req.body;
    const budget = MOCK_DATA.budgets.find(b => b.category === category);
    if (budget) {
      budget.limit = limit;
      res.json(budget);
    } else {
      res.status(404).json({ error: 'Budget not found' });
    }
  });

  app.delete('/api/transactions', (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) {
      return res.status(400).json({ error: 'IDs must be an array' });
    }
    MOCK_DATA.transactions = MOCK_DATA.transactions.filter(t => !ids.includes(t.id));
    res.status(204).send();
  });

  app.post('/api/advice', async (req, res) => {
    const { state, userPrompt } = req.body;
    try {
      const advice = await getFinancialAdvice(state, userPrompt);
      res.json({ advice });
    } catch (error: any) {
      console.error('Error generating advice on server:', error);
      res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
