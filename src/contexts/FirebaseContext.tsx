import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, where, orderBy, deleteDoc, getDocs } from 'firebase/firestore';
import { toast } from 'sonner';
import { auth, db, signInWithGoogle, logOut } from '../firebase';
import { FinancialState, Transaction, Goal, Budget, Investment, AuraNotification } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  phoneNumber?: string;
  location?: string;
  currency: string;
  createdAt: string;
  role: string;
}

interface FirebaseContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  financialState: FinancialState;
  events: any[];
  signIn: () => Promise<User>;
  signOut: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
  addTransaction: (data: any) => Promise<void>;
  updateTransaction: (id: string, data: any) => Promise<void>;
  deleteTransactions: (ids: string[]) => Promise<void>;
  updateBudget: (category: string, limit: number, settings?: { alertsEnabled?: boolean; autoRollOver?: boolean; isActive?: boolean }) => Promise<void>;
  addGoal: (data: any) => Promise<void>;
  updateGoal: (id: string, data: any) => Promise<void>;
  addInvestment: (data: any) => Promise<void>;
  deleteInvestment: (id: string) => Promise<void>;
  addEvent: (data: any) => Promise<void>;
  updateEvent: (id: string, data: any) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  addNotification: (data: any) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  clearNotifications: () => Promise<void>;
  seedDemoData: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [financialState, setFinancialState] = useState<FinancialState>({
    transactions: [],
    budgets: [],
    goals: [],
    investments: [],
    notifications: [],
  });
  const [events, setEvents] = useState<any[]>([]);



  useEffect(() => {
    let unsubs: (() => void)[] = [];

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      try {
        setUser(user);
        
        // Clean up previous listeners
        unsubs.forEach(unsub => unsub());
        unsubs = [];

        if (user) {
          // Ensure user document exists
          const userDocRef = doc(db, 'users', user.uid);
          
          // Listen to user profile changes
          const unsubProfile = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
              setUserProfile(doc.data() as UserProfile);
            }
          }, (error) => {
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
          });
          unsubs.push(unsubProfile);

          let userDoc;
          try {
            userDoc = await getDoc(userDocRef);
          } catch (error) {
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
          }

          if (!userDoc?.exists()) {
            try {
              await setDoc(userDocRef, {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                currency: 'INR',
                createdAt: new Date().toISOString(),
                role: 'user'
              });
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
            }
          }

          // Set up real-time listeners
          const transactionsQuery = query(
            collection(db, 'transactions'),
            where('userId', '==', user.uid),
            orderBy('date', 'desc')
          );
          const budgetsQuery = query(
            collection(db, 'budgets'),
            where('userId', '==', user.uid)
          );
          const goalsQuery = query(
            collection(db, 'goals'),
            where('userId', '==', user.uid)
          );
          const eventsQuery = query(
            collection(db, 'events'),
            where('userId', '==', user.uid),
            orderBy('date', 'asc')
          );
          const investmentsQuery = query(
            collection(db, 'investments'),
            where('userId', '==', user.uid)
          );

          unsubs.push(onSnapshot(transactionsQuery, (snapshot) => {
            const txs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as Transaction));
            setFinancialState(prev => {
              const updatedBudgets = prev.budgets.map(budget => {
                const spent = txs
                  .filter(t => t.type === 'expense' && t.category === budget.category)
                  .reduce((sum, t) => sum + t.amount, 0);
                return { ...budget, spent };
              });
              return {
                ...prev,
                transactions: txs,
                budgets: updatedBudgets
              };
            });
          }, (error) => handleFirestoreError(error, OperationType.GET, 'transactions')));

          unsubs.push(onSnapshot(budgetsQuery, (snapshot) => {
            const bgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as Budget));
            setFinancialState(prev => {
              const updatedBudgets = bgs.map(budget => {
                const spent = prev.transactions
                  .filter(t => t.type === 'expense' && t.category === budget.category)
                  .reduce((sum, t) => sum + t.amount, 0);
                return { ...budget, spent };
              });
              return {
                ...prev,
                budgets: updatedBudgets
              };
            });
          }, (error) => handleFirestoreError(error, OperationType.GET, 'budgets')));

          unsubs.push(onSnapshot(goalsQuery, (snapshot) => {
            setFinancialState(prev => ({
              ...prev,
              goals: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as Goal))
            }));
          }, (error) => handleFirestoreError(error, OperationType.GET, 'goals')));

          unsubs.push(onSnapshot(eventsQuery, (snapshot) => {
            setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
          }, (error) => handleFirestoreError(error, OperationType.GET, 'events')));

          unsubs.push(onSnapshot(investmentsQuery, (snapshot) => {
            setFinancialState(prev => ({
              ...prev,
              investments: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as Investment))
            }));
          }, (error) => handleFirestoreError(error, OperationType.GET, 'investments')));

          const notificationsQuery = query(
            collection(db, 'users', user.uid, 'notifications'),
            orderBy('date', 'desc')
          );
          unsubs.push(onSnapshot(notificationsQuery, (snapshot) => {
            const rawNotifications = snapshot.docs.map(doc => {
              const data = doc.data();
              return { id: doc.id, ...data } as unknown as AuraNotification;
            });
            const seenIds = new Set<string>();
            const uniqueNotifications = rawNotifications.filter(n => {
              if (!n.id) return true;
              if (seenIds.has(n.id)) return false;
              seenIds.add(n.id);
              return true;
            });
            setFinancialState(prev => ({
              ...prev,
              notifications: uniqueNotifications
            }));
          }, (error) => handleFirestoreError(error, OperationType.GET, 'notifications')));
        } else {
          setFinancialState({ transactions: [], budgets: [], goals: [], investments: [], notifications: [] });
          setEvents([]);
        }
      } catch (error) {
        console.error('Firebase Auth/Listener Error:', error);
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      unsubs.forEach(unsub => unsub());
    };
  }, []);

  const signOut = async () => {
    await logOut();
    setUserProfile(null);
  };

  const updateUserProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const path = `users/${user.uid}`;
    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, data, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const addTransaction = async (data: any) => {
    if (!user) return;
    const path = 'transactions';
    try {
      const docRef = doc(collection(db, path));
      await setDoc(docRef, {
        ...data,
        userId: user.uid,
        date: data.date || new Date().toISOString()
      });

      // If linked to a goal, update goal's currentAmount
      if (data.goalId) {
        const goal = financialState.goals.find(g => g.id === data.goalId);
        if (goal) {
          await updateGoal(goal.id, {
            currentAmount: goal.currentAmount + data.amount
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const updateTransaction = async (id: string, data: any) => {
    if (!user) return;
    const path = `transactions/${id}`;
    try {
      const docRef = doc(db, 'transactions', id);
      await setDoc(docRef, data, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const deleteTransactions = async (ids: string[]) => {
    if (!user) return;
    const path = 'transactions';
    try {
      for (const id of ids) {
        const transaction = financialState.transactions.find(t => t.id === id);
        if (transaction?.goalId) {
          const goal = financialState.goals.find(g => g.id === transaction.goalId);
          if (goal) {
            await updateGoal(goal.id, {
              currentAmount: Math.max(0, goal.currentAmount - transaction.amount)
            });
          }
        }
        await deleteDoc(doc(db, path, id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const updateBudget = async (category: string, limit: number, settings?: { alertsEnabled?: boolean; autoRollOver?: boolean; isActive?: boolean }) => {
    if (!user) return;
    const path = `budgets/${user.uid}_${category}`;
    try {
      const budgetRef = doc(db, 'budgets', `${user.uid}_${category}`);
      await setDoc(budgetRef, {
        userId: user.uid,
        category,
        limit,
        ...settings
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const addGoal = async (data: any) => {
    if (!user) return;
    const path = 'goals';
    try {
      const docRef = doc(collection(db, path));
      await setDoc(docRef, {
        ...data,
        userId: user.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const updateGoal = async (id: string, data: any) => {
    if (!user) return;
    const path = `goals/${id}`;
    try {
      const docRef = doc(db, 'goals', id);
      await setDoc(docRef, data, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const addInvestment = async (data: any) => {
    if (!user) return;
    const path = 'investments';
    try {
      const docRef = doc(collection(db, path));
      await setDoc(docRef, {
        ...data,
        userId: user.uid,
        purchaseDate: data.purchaseDate || new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const deleteInvestment = async (id: string) => {
    if (!user) return;
    const path = `investments/${id}`;
    try {
      await deleteDoc(doc(db, 'investments', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const addEvent = async (data: any) => {
    if (!user) return;
    const path = 'events';
    try {
      const docRef = doc(collection(db, path));
      await setDoc(docRef, {
        ...data,
        userId: user.uid,
        date: data.date || new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const updateEvent = async (id: string, data: any) => {
    if (!user) return;
    const path = `events/${id}`;
    try {
      const docRef = doc(db, 'events', id);
      await setDoc(docRef, data, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const deleteEvent = async (id: string) => {
    if (!user) return;
    const path = `events/${id}`;
    try {
      await deleteDoc(doc(db, 'events', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const addNotification = async (data: any) => {
    if (!user) return;
    const path = `users/${user.uid}/notifications`;
    try {
      const docRef = data.id ? doc(db, path, data.id) : doc(collection(db, path));
      await setDoc(docRef, {
        ...data,
        date: data.date || new Date().toISOString(),
        read: data.read !== undefined ? data.read : false
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const markNotificationRead = async (id: string) => {
    if (!user) return;
    const path = `users/${user.uid}/notifications`;
    try {
      await setDoc(doc(db, path, id), { read: true }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const clearNotifications = async () => {
    if (!user) return;
    const path = `users/${user.uid}/notifications`;
    try {
      const snapshot = await getDocs(collection(db, path));
      for (const doc of snapshot.docs) {
        await deleteDoc(doc.ref);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const seedDemoData = async () => {
    if (!user) return;
    
    try {
      // Step 1: Clean up existing data for the user to avoid duplicate entries
      try {
        const txIds = financialState.transactions.map(t => t.id);
        if (txIds.length > 0) {
          await deleteTransactions(txIds);
        }

        for (const b of financialState.budgets) {
          await deleteDoc(doc(db, 'budgets', `${user.uid}_${b.category}`));
        }

        for (const g of financialState.goals) {
          await deleteDoc(doc(db, 'goals', g.id));
        }

        for (const inv of financialState.investments) {
          await deleteDoc(doc(db, 'investments', inv.id));
        }

        for (const ev of events) {
          await deleteDoc(doc(db, 'events', ev.id));
        }
      } catch (cleanError) {
        console.warn('Non-blocking cleanup error during seeding:', cleanError);
      }

      // Step 2: Seed realistic dynamic dynamic 6-month historical data
      const today = new Date();
      
      // Helper to generate full dates relative to today's month offset
      const getDateOffset = (monthOffset: number, dayOfMonth: number): string => {
        const date = new Date(today.getFullYear(), today.getMonth() - monthOffset, dayOfMonth);
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
      };

      // Create realistic budgets
      const budgets = [
        { category: 'Food', limit: 15000 },
        { category: 'Transportation', limit: 8000 },
        { category: 'Entertainment', limit: 5000 },
        { category: 'Utilities', limit: 4000 },
        { category: 'Housing', limit: 30000 },
      ];
      for (const b of budgets) {
        await updateBudget(b.category, b.limit);
      }

      // Create realistic savings goals
      const goals = [
        { name: 'New SUV / Car', targetAmount: 1200000, currentAmount: 480000, deadline: getDateOffset(-12, 1), category: 'Savings', icon: 'Car', reminderEnabled: true, reminderFrequency: 'weekly' },
        { name: 'Dream Home Rent Deposit', targetAmount: 200000, currentAmount: 150000, deadline: getDateOffset(-6, 1), category: 'Housing', icon: 'Home', reminderEnabled: false, reminderFrequency: 'weekly' },
        { name: 'Tokyo Getaway', targetAmount: 350000, currentAmount: 180000, deadline: getDateOffset(-3, 15), category: 'Travel', icon: 'Plane', reminderEnabled: true, reminderFrequency: 'daily' },
      ];
      for (const g of goals) {
        await addGoal(g);
      }

      // Generate 6 months of transactions (from current month backwards)
      for (let i = 0; i < 6; i++) {
        // Income
        const baseSalary = 95000;
        const devSalaryBonus = Math.floor(Math.random() * 5000) - 2500;
        await addTransaction({
          description: i === 0 ? 'Monthly Salary' : `Monthly Salary (Offset ${i}m)`,
          amount: baseSalary + devSalaryBonus,
          category: 'Income',
          type: 'income',
          date: getDateOffset(i, 1)
        });

        // Rent (Housing)
        await addTransaction({
          description: 'Apartment Monthly Rent',
          amount: 25000,
          category: 'Housing',
          type: 'expense',
          date: getDateOffset(i, 2)
        });

        // Internet & Grid Utilities
        await addTransaction({
          description: 'Electricity & Fiber Bill',
          amount: 2200 + Math.floor(Math.random() * 400),
          category: 'Utilities',
          type: 'expense',
          date: getDateOffset(i, 5)
        });

        // Food & Groceries
        await addTransaction({
          description: 'Weekly Organic Grocery Stock',
          amount: 5200 + Math.floor(Math.random() * 800),
          category: 'Food',
          type: 'expense',
          date: getDateOffset(i, 10)
        });

        // Dining Out (Food)
        await addTransaction({
          description: 'Weekend Dining & Grill Out',
          amount: 2500 + Math.floor(Math.random() * 1000),
          category: 'Food',
          type: 'expense',
          date: getDateOffset(i, 18)
        });

        // Transportation (Fuel/Cab)
        await addTransaction({
          description: 'Automobile Fuel & Toll Charges',
          amount: 3200 + Math.floor(Math.random() * 600),
          category: 'Transportation',
          type: 'expense',
          date: getDateOffset(i, 14)
        });

        // Subscription & Fun (Entertainment)
        await addTransaction({
          description: 'Media Streaming Bundle',
          amount: 989,
          category: 'Entertainment',
          type: 'expense',
          date: getDateOffset(i, 15)
        });

        // Personal Expense
        await addTransaction({
          description: 'Aesthetic Fashion Shopping',
          amount: 4500 + Math.floor(Math.random() * 1500),
          category: 'Personal',
          type: 'expense',
          date: getDateOffset(i, 22)
        });

        // Healthcare / Wellness Checkup
        await addTransaction({
          description: 'Fitness Gym & Health Supplement',
          amount: 1500 + Math.floor(Math.random() * 500),
          category: 'Healthcare',
          type: 'expense',
          date: getDateOffset(i, 25)
        });
      }

      // Add realistic current investments
      const investments = [
        { name: 'Nifty 50 Index Fund', type: 'Mutual Fund', amount: 350000, currentValue: 385000, purchaseDate: getDateOffset(9, 15) },
        { name: 'TCS Equity Shares', type: 'Stock', amount: 120000, currentValue: 135000, purchaseDate: getDateOffset(6, 12) },
        { name: 'Digital Bullion Deposit', type: 'Gold', amount: 80000, currentValue: 88000, purchaseDate: getDateOffset(11, 28) },
      ];
      for (const inv of investments) {
        await addInvestment(inv);
      }

      // Add active payment & review events
      const eventsData = [
        { title: 'Rent Payment Due', time: '10:00 AM', category: 'Housing', color: 'bg-brand-600', completed: false, date: getDateOffset(0, 2) },
        { title: 'Utility Check & Grid Pay', time: '02:00 PM', category: 'Utilities', color: 'bg-red-500', completed: false, date: getDateOffset(0, 5) },
        { title: 'Bi-Annual Investment Review', time: '11:00 AM', category: 'Finance', color: 'bg-accent-500', completed: false, date: getDateOffset(0, 10) },
      ];
      for (const ev of eventsData) {
        await addEvent(ev);
      }

      toast.success('Live-action dynamic metrics dataset seeded successfully!');
    } catch (error) {
      console.error('Dynamic Seeding failed:', error);
      toast.error('Failed to seed demo data cleanly. Check developer console.');
    }
  };

  return (
    <FirebaseContext.Provider value={{ 
      user, 
      userProfile,
      loading, 
      financialState, 
      events,
      signIn: signInWithGoogle, 
      signOut,
      updateUserProfile,
      addTransaction,
      updateTransaction,
      deleteTransactions,
      updateBudget,
      addGoal,
      updateGoal,
      addInvestment,
      deleteInvestment,
      addEvent,
      updateEvent,
      deleteEvent,
      addNotification,
      markNotificationRead,
      clearNotifications,
      seedDemoData
    }}>
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
}
