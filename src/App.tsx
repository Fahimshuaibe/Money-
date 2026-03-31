import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, Users, PieChart, Plus, X, Coffee, Bus, 
  Wallet, ArrowUpRight, ArrowDownLeft, Receipt, 
  Download, Settings, UserCircle2
} from 'lucide-react';
import { 
  PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, 
  Tooltip as RechartsTooltip, Legend 
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- UTILS ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const formatCurrency = (amount: number) => `৳${amount.toLocaleString('en-IN')}`;

const generateId = () => Math.random().toString(36).substring(2, 9);

// --- TYPES ---
type TransactionType = 'income' | 'expense' | 'lent' | 'borrowed' | 'repayment_to' | 'repayment_from' | 'covered_by_friend';

interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  person?: string;
  date: string;
  note?: string;
}

interface User {
  name: string;
  allowance: number;
}

const CATEGORIES = [
  'Food & Drink', 'Transport', 'Education', 'Entertainment', 
  'Shopping', 'Bills', 'Health', 'Other'
];

const COLORS = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6', '#64748b'];

// --- MAIN APP COMPONENT ---
export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [friends, setFriends] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'home' | 'ledger' | 'stats'>('home');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [prefillTransaction, setPrefillTransaction] = useState<Partial<Transaction> | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load data
  useEffect(() => {
    const savedUser = localStorage.getItem('finance_user');
    const savedTx = localStorage.getItem('finance_transactions');
    const savedFriends = localStorage.getItem('finance_friends');
    if (savedUser) setUser(JSON.parse(savedUser));
    if (savedTx) setTransactions(JSON.parse(savedTx));
    if (savedFriends) setFriends(JSON.parse(savedFriends));
    setIsLoaded(true);
  }, []);

  // Save data
  useEffect(() => {
    if (isLoaded) {
      if (user) localStorage.setItem('finance_user', JSON.stringify(user));
      localStorage.setItem('finance_transactions', JSON.stringify(transactions));
      localStorage.setItem('finance_friends', JSON.stringify(friends));
    }
  }, [user, transactions, friends, isLoaded]);

  const handleSaveTransaction = (tx: Omit<Transaction, 'id'>, id?: string) => {
    if (tx.person && !friends.includes(tx.person)) {
      setFriends(prev => [...prev, tx.person!]);
    }
    
    if (id) {
      setTransactions(prev => prev.map(t => t.id === id ? { ...tx, id } : t));
    } else {
      setTransactions(prev => [{ ...tx, id: generateId() }, ...prev]);
    }
    setIsAddModalOpen(false);
    setEditingTransaction(null);
    setPrefillTransaction(null);
  };

  const handleDeleteTransaction = (id: string) => {
    if (confirm("Are you sure you want to delete this transaction?")) {
      setTransactions(prev => prev.filter(t => t.id !== id));
      setIsAddModalOpen(false);
      setEditingTransaction(null);
      setPrefillTransaction(null);
    }
  };

  const handleSettleUp = (person: string, balance: number) => {
    if (balance === 0) return;
    setPrefillTransaction({
      type: balance > 0 ? 'repayment_from' : 'repayment_to',
      amount: Math.abs(balance),
      category: 'Settlement',
      person,
      date: new Date().toISOString(),
      note: 'Settled up balance'
    });
    setIsAddModalOpen(true);
  };

  const exportCSV = () => {
    const headers = ['Date', 'Type', 'Amount', 'Category', 'Person', 'Note'];
    const rows = transactions.map(t => [
      new Date(t.date).toLocaleDateString(),
      t.type,
      t.amount,
      t.category,
      t.person || '',
      t.note || ''
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + headers.join(",") + "\n" 
      + rows.map(e => e.join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "finance_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isLoaded) return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-cyan-400">Loading...</div>;

  if (!user) {
    return <Onboarding onComplete={setUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 flex justify-center">
      {/* Mobile Frame Constraint */}
      <div className="w-full max-w-md bg-slate-950 min-h-screen relative shadow-2xl shadow-cyan-900/20 overflow-hidden flex flex-col">
        
        {/* Header */}
        <header className="px-6 pt-12 pb-4 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10 border-b border-slate-800/50">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-slate-400 text-sm font-medium">Hello,</p>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
                {user.name}
              </h1>
            </div>
            <button 
              onClick={() => {
                if(confirm("Are you sure you want to reset all data?")) {
                  localStorage.clear();
                  window.location.reload();
                }
              }}
              className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-red-400 transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto pb-28 hide-scrollbar">
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              <HomeTab 
                key="home" 
                user={user} 
                transactions={transactions} 
                onQuickAdd={handleSaveTransaction} 
                onEdit={(t) => setEditingTransaction(t)}
              />
            )}
            {activeTab === 'ledger' && (
              <LedgerTab 
                key="ledger" 
                transactions={transactions} 
                onSettleUp={handleSettleUp} 
              />
            )}
            {activeTab === 'stats' && (
              <StatsTab 
                key="stats" 
                transactions={transactions} 
                onExport={exportCSV} 
              />
            )}
          </AnimatePresence>
        </main>

        {/* Floating Action Button */}
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="absolute bottom-24 right-6 w-14 h-14 bg-gradient-to-tr from-cyan-500 to-purple-500 rounded-full flex items-center justify-center shadow-lg shadow-cyan-500/30 text-white hover:scale-105 active:scale-95 transition-transform z-20"
        >
          <Plus className="w-7 h-7" />
        </button>

        {/* Bottom Navigation */}
        <nav className="absolute bottom-0 w-full bg-slate-900/80 backdrop-blur-xl border-t border-slate-800 pb-safe z-10">
          <div className="flex justify-around items-center h-16 px-2">
            <NavButton 
              active={activeTab === 'home'} 
              onClick={() => setActiveTab('home')} 
              icon={<Home className="w-6 h-6" />} 
              label="Home" 
            />
            <NavButton 
              active={activeTab === 'ledger'} 
              onClick={() => setActiveTab('ledger')} 
              icon={<Users className="w-6 h-6" />} 
              label="Ledger" 
            />
            <NavButton 
              active={activeTab === 'stats'} 
              onClick={() => setActiveTab('stats')} 
              icon={<PieChart className="w-6 h-6" />} 
              label="Stats" 
            />
          </div>
        </nav>

        {/* Add Transaction Bottom Sheet */}
        <AnimatePresence>
          {(isAddModalOpen || editingTransaction) && (
            <AddTransactionSheet 
              onClose={() => {
                setIsAddModalOpen(false);
                setEditingTransaction(null);
                setPrefillTransaction(null);
              }} 
              onSave={handleSaveTransaction}
              onDelete={handleDeleteTransaction}
              friends={friends}
              editData={editingTransaction}
              prefillData={prefillTransaction}
            />
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}

// --- ONBOARDING ---
function Onboarding({ onComplete }: { onComplete: (user: User) => void }) {
  const [name, setName] = useState('');
  const [allowance, setAllowance] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && allowance) {
      onComplete({ name, allowance: Number(allowance) });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-slate-100">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-slate-900 p-8 rounded-3xl border border-slate-800 shadow-2xl shadow-cyan-900/20"
      >
        <div className="w-16 h-16 bg-gradient-to-tr from-cyan-500 to-purple-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-cyan-500/20">
          <Wallet className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Welcome to <span className="text-cyan-400">Trackr</span></h1>
        <p className="text-slate-400 mb-8">Let's set up your student finance profile.</p>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Your Name</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
              placeholder="e.g. Rahim"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Monthly Allowance (৳)</label>
            <input 
              type="number" 
              required
              min="0"
              value={allowance}
              onChange={e => setAllowance(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
              placeholder="e.g. 5000"
            />
          </div>
          <button 
            type="submit"
            className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold rounded-xl py-4 shadow-lg shadow-cyan-500/25 hover:opacity-90 active:scale-[0.98] transition-all"
          >
            Get Started
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// --- TABS ---

const HomeTab: React.FC<{ user: User, transactions: Transaction[], onQuickAdd: (tx: any) => void, onEdit: (t: Transaction) => void }> = ({ user, transactions, onQuickAdd, onEdit }) => {
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const { cashBalance, monthlyExpense, totalDebt, totalCredit } = useMemo(() => {
    let cash = 0;
    let expense = 0;
    let debt = 0;
    let credit = 0;
    
    const balances: Record<string, number> = {};

    transactions.forEach(t => {
      const txDate = new Date(t.date);
      const isThisMonth = txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;

      // Cash logic
      if (t.type === 'income') cash += t.amount;
      if (t.type === 'expense') cash -= t.amount;
      if (t.type === 'lent') cash -= t.amount;
      if (t.type === 'borrowed') cash += t.amount;
      if (t.type === 'repayment_to') cash -= t.amount;
      if (t.type === 'repayment_from') cash += t.amount;

      // Expense logic (only this month)
      if (isThisMonth && (t.type === 'expense' || t.type === 'covered_by_friend')) {
        expense += t.amount;
      }

      // Ledger logic
      if (t.person) {
        if (!balances[t.person]) balances[t.person] = 0;
        if (t.type === 'lent') balances[t.person] += t.amount;
        if (t.type === 'borrowed') balances[t.person] -= t.amount;
        if (t.type === 'repayment_to') balances[t.person] += t.amount;
        if (t.type === 'repayment_from') balances[t.person] -= t.amount;
        if (t.type === 'covered_by_friend') balances[t.person] -= t.amount;
      }
    });

    Object.values(balances).forEach(bal => {
      if (bal > 0) credit += bal;
      if (bal < 0) debt += Math.abs(bal);
    });

    return { cashBalance: cash, monthlyExpense: expense, totalDebt: debt, totalCredit: credit };
  }, [transactions, currentMonth, currentYear]);

  const expensePercentage = Math.min((monthlyExpense / user.allowance) * 100, 100);
  const progressColor = expensePercentage > 90 ? 'bg-red-500' : expensePercentage > 75 ? 'bg-yellow-500' : 'bg-cyan-500';

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
      className="p-6 space-y-6"
    >
      {/* Budget Card */}
      <div className="bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
        <h2 className="text-slate-400 font-medium mb-1">Cash Balance</h2>
        <p className="text-4xl font-bold text-white mb-6">{formatCurrency(cashBalance)}</p>
        
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Monthly Budget</span>
            <span className="font-medium">{formatCurrency(monthlyExpense)} / {formatCurrency(user.allowance)}</span>
          </div>
          <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${expensePercentage}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={cn("h-full rounded-full", progressColor)}
            />
          </div>
        </div>
      </div>

      {/* Debt/Credit Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-900/50 rounded-2xl p-4 border border-slate-800 flex items-center space-x-3">
          <div className="p-2 bg-red-500/10 rounded-xl text-red-400">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">You Owe</p>
            <p className="font-bold text-red-400">{formatCurrency(totalDebt)}</p>
          </div>
        </div>
        <div className="bg-slate-900/50 rounded-2xl p-4 border border-slate-800 flex items-center space-x-3">
          <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400">
            <ArrowUpRight className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Owed to You</p>
            <p className="font-bold text-emerald-400">{formatCurrency(totalCredit)}</p>
          </div>
        </div>
      </div>

      {/* Quick Add */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">1-Click Add</h3>
        <div className="flex space-x-3 overflow-x-auto hide-scrollbar pb-2">
          <button 
            onClick={() => onQuickAdd({ type: 'expense', amount: 50, category: 'Food & Drink', date: new Date().toISOString(), note: 'Tea/Snacks' })}
            className="flex-shrink-0 flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-full px-4 py-2 hover:bg-slate-800 active:scale-95 transition-all"
          >
            <Coffee className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-medium">Tea - 50৳</span>
          </button>
          <button 
            onClick={() => onQuickAdd({ type: 'expense', amount: 30, category: 'Transport', date: new Date().toISOString(), note: 'Bus/Rickshaw' })}
            className="flex-shrink-0 flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-full px-4 py-2 hover:bg-slate-800 active:scale-95 transition-all"
          >
            <Bus className="w-4 h-4 text-purple-400" />
            <span className="text-sm font-medium">Transport - 30৳</span>
          </button>
        </div>
      </div>

      {/* Recent Transactions */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">Recent Activity</h3>
        <div className="space-y-3">
          {transactions.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">No transactions yet.</div>
          ) : (
            transactions.map(t => (
              <TransactionItem key={t.id} transaction={t} onEdit={onEdit} />
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
}

const LedgerTab: React.FC<{ transactions: Transaction[], onSettleUp: (person: string, balance: number) => void }> = ({ transactions, onSettleUp }) => {
  const balances = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.forEach(t => {
      if (!t.person) return;
      if (!map[t.person]) map[t.person] = 0;
      if (t.type === 'lent') map[t.person] += t.amount;
      if (t.type === 'borrowed') map[t.person] -= t.amount;
      if (t.type === 'repayment_to') map[t.person] += t.amount;
      if (t.type === 'repayment_from') map[t.person] -= t.amount;
      if (t.type === 'covered_by_friend') map[t.person] -= t.amount;
    });
    return Object.entries(map).filter(([_, bal]) => bal !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  }, [transactions]);

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
      className="p-6 space-y-6"
    >
      <h2 className="text-2xl font-bold">People Ledger</h2>
      
      {balances.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <Users className="w-16 h-16 mb-4 opacity-20" />
          <p>All settled up! No outstanding debts.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {balances.map(([person, balance]) => (
            <div key={person} className="bg-slate-900 rounded-2xl p-4 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-xl font-bold text-slate-400">
                  {person.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{person}</h3>
                  <p className={cn("text-sm font-medium", balance > 0 ? "text-emerald-400" : "text-red-400")}>
                    {balance > 0 ? `Owes you ${formatCurrency(balance)}` : `You owe ${formatCurrency(Math.abs(balance))}`}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => onSettleUp(person, balance)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-xl transition-colors"
              >
                Settle
              </button>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

const StatsTab: React.FC<{ transactions: Transaction[], onExport: () => void }> = ({ transactions, onExport }) => {
  const expenseData = useMemo(() => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const map: Record<string, number> = {};
    
    transactions.forEach(t => {
      const txDate = new Date(t.date);
      if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
        if (t.type === 'expense' || t.type === 'covered_by_friend') {
          map[t.category] = (map[t.category] || 0) + t.amount;
        }
      }
    });
    
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
      className="p-6 space-y-6 flex flex-col h-full"
    >
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">This Month</h2>
        <button 
          onClick={onExport}
          className="flex items-center space-x-2 text-sm text-cyan-400 bg-cyan-500/10 px-3 py-1.5 rounded-lg hover:bg-cyan-500/20 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>Export</span>
        </button>
      </div>

      {expenseData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500 flex-1">
          <PieChart className="w-16 h-16 mb-4 opacity-20" />
          <p>No expenses recorded this month.</p>
        </div>
      ) : (
        <>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={expenseData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {expenseData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', color: '#f1f5f9' }}
                  itemStyle={{ color: '#f1f5f9' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3 mt-4">
            {expenseData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                  <span className="font-medium">{item.name}</span>
                </div>
                <span className="font-bold">{formatCurrency(item.value)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
}

// --- ADD TRANSACTION SHEET ---
const AddTransactionSheet: React.FC<{ 
  onClose: () => void, 
  onSave: (tx: Omit<Transaction, 'id'>, id?: string) => void, 
  onDelete: (id: string) => void,
  friends: string[],
  editData?: Transaction | null,
  prefillData?: Partial<Transaction> | null
}> = ({ onClose, onSave, onDelete, friends, editData, prefillData }) => {
  // Standard Form State
  const [type, setType] = useState<TransactionType>(editData?.type || prefillData?.type || 'expense');
  const [amount, setAmount] = useState(editData?.amount ? String(editData.amount) : prefillData?.amount ? String(prefillData.amount) : '');
  const [category, setCategory] = useState(editData?.category || prefillData?.category || CATEGORIES[0]);
  const [person, setPerson] = useState(editData?.person || prefillData?.person || '');
  const [note, setNote] = useState(editData?.note || prefillData?.note || '');

  const handleStandardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;
    onSave({
      type,
      amount: Number(amount),
      category: type === 'income' ? 'Income' : category,
      person: ['lent', 'borrowed', 'repayment_to', 'repayment_from', 'covered_by_friend'].includes(type) ? person : undefined,
      date: editData?.date || new Date().toISOString(),
      note
    }, editData?.id);
  };

  return (
    <>
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm z-40"
      />
      <motion.div 
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="absolute bottom-0 left-0 w-full bg-slate-900 rounded-t-3xl z-50 flex flex-col max-h-[90vh]"
      >
        <div className="p-4 border-b border-slate-800 flex justify-between items-center sticky top-0 bg-slate-900 rounded-t-3xl z-10">
          <h2 className="text-xl font-bold">{editData ? 'Edit Transaction' : 'New Transaction'}</h2>
          <button onClick={onClose} className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto hide-scrollbar">
          <form onSubmit={handleStandardSubmit} className="space-y-5">
            <div className="grid grid-cols-3 gap-2">
                {(['expense', 'income', 'lent', 'borrowed', 'covered_by_friend'] as TransactionType[]).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={cn(
                      "py-2 px-1 text-xs font-medium rounded-xl border transition-all text-center",
                      type === t 
                        ? "bg-cyan-500/20 border-cyan-500 text-cyan-400" 
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                    )}
                  >
                    {t.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Amount (৳)</label>
                <input 
                  type="number" required min="1" step="any"
                  value={amount} onChange={e => setAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-2xl font-bold text-white focus:outline-none focus:border-cyan-500"
                  placeholder="0"
                />
              </div>

              {type !== 'income' && (
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Category</label>
                  <select 
                    value={category} onChange={e => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-500 appearance-none"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}

              {['lent', 'borrowed', 'repayment_to', 'repayment_from', 'covered_by_friend'].includes(type) && (
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Friend</label>
                  {friends.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {friends.map(f => (
                        <button 
                          key={f} type="button" 
                          onClick={() => setPerson(f)} 
                          className={cn("px-3 py-1.5 rounded-full text-sm font-medium transition-colors", person === f ? "bg-cyan-500 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700")}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  )}
                  <input 
                    type="text" required 
                    value={person} onChange={e => setPerson(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-500"
                    placeholder={friends.length > 0 ? "Or type a new friend's name" : "Friend's name"}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Note (Optional)</label>
                <input 
                  type="text" 
                  value={note} onChange={e => setNote(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-500"
                  placeholder="What was this for?"
                />
              </div>

            {editData ? (
              <div className="flex space-x-3 mt-4">
                <button type="button" onClick={() => onDelete(editData.id)} className="flex-1 bg-red-500/10 text-red-500 font-bold rounded-xl py-4 border border-red-500/20 active:scale-[0.98] transition-transform">
                  Delete
                </button>
                <button type="submit" className="flex-[2] bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold rounded-xl py-4 shadow-lg shadow-cyan-500/25 active:scale-[0.98] transition-transform">
                  Update
                </button>
              </div>
            ) : (
              <button type="submit" className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold rounded-xl py-4 mt-4 shadow-lg shadow-cyan-500/25 active:scale-[0.98] transition-transform">
                Save Transaction
              </button>
            )}
          </form>
        </div>
      </motion.div>
    </>
  );
}

// --- HELPERS ---

const NavButton: React.FC<{ active: boolean, onClick: () => void, icon: React.ReactNode, label: string }> = ({ active, onClick, icon, label }) => {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center w-16 h-full transition-colors",
        active ? "text-cyan-400" : "text-slate-500 hover:text-slate-400"
      )}
    >
      <div className={cn("mb-1 transition-transform", active && "scale-110")}>{icon}</div>
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

const TransactionItem: React.FC<{ transaction: Transaction, onEdit: (t: Transaction) => void }> = ({ transaction: t, onEdit }) => {
  const isPositive = t.type === 'income' || t.type === 'borrowed' || t.type === 'repayment_from';
  const isNeutral = t.type === 'covered_by_friend';
  
  const getIcon = () => {
    switch(t.type) {
      case 'income': return <ArrowDownLeft className="w-5 h-5 text-emerald-400" />;
      case 'expense': return <Receipt className="w-5 h-5 text-slate-400" />;
      case 'lent': return <ArrowUpRight className="w-5 h-5 text-cyan-400" />;
      case 'borrowed': return <ArrowDownLeft className="w-5 h-5 text-purple-400" />;
      case 'repayment_to': return <ArrowUpRight className="w-5 h-5 text-emerald-400" />;
      case 'repayment_from': return <ArrowDownLeft className="w-5 h-5 text-emerald-400" />;
      case 'covered_by_friend': return <UserCircle2 className="w-5 h-5 text-yellow-400" />;
    }
  };

  const getTitle = () => {
    if (t.type === 'lent') return `Lent to ${t.person}`;
    if (t.type === 'borrowed') return `Borrowed from ${t.person}`;
    if (t.type === 'repayment_to') return `Repaid ${t.person}`;
    if (t.type === 'repayment_from') return `${t.person} repaid`;
    if (t.type === 'covered_by_friend') return `${t.person} covered`;
    return t.category;
  };

  return (
    <div 
      onClick={() => onEdit(t)}
      className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl border border-slate-800 active:scale-[0.98] transition-transform cursor-pointer hover:bg-slate-800/50"
    >
      <div className="flex items-center space-x-4">
        <div className="p-2.5 bg-slate-800 rounded-xl">
          {getIcon()}
        </div>
        <div>
          <p className="font-semibold text-sm text-slate-200">{getTitle()}</p>
          <p className="text-xs text-slate-500">{new Date(t.date).toLocaleDateString()} {t.note && `• ${t.note}`}</p>
        </div>
      </div>
      <div className={cn("font-bold", isNeutral ? "text-yellow-400" : isPositive ? "text-emerald-400" : "text-slate-200")}>
        {isNeutral ? '' : isPositive ? '+' : '-'}{formatCurrency(t.amount)}
      </div>
    </div>
  );
}
