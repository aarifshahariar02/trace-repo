import React, { useState, useMemo, useEffect } from 'react';
import { Eye, EyeOff, Plus, ArrowUpRight, ArrowDownLeft, Bell, Home, BarChart3, Wallet, User, CreditCard, ChevronRight, TrendingUp, TrendingDown, History } from 'lucide-react';
import { Transaction, CategoryType } from './types';
import { INITIAL_TRANSACTIONS, CATEGORY_ICONS, CATEGORY_COLORS } from './constants';
import { GhostValue } from './components/GhostValue';
import { ExpenseChart } from './components/ExpenseChart';
import { AddTransactionModal } from './components/AddTransactionModal';
import { CalendarHeatmap } from './components/CalendarHeatmap';
import { MonthSelector } from './components/MonthSelector';
import { isSameMonth, startOfMonth, endOfMonth, eachDayOfInterval, subDays, isSameDay, format } from 'date-fns';
import { Toaster, toast } from 'sonner';
import { useAuth } from './src/context/AuthContext';
import { Auth } from './src/components/Auth';
import { supabase } from './src/lib/supabase';
import { Loader2 } from 'lucide-react';

const App: React.FC = () => {
    const { user, loading, signOut } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isGhostMode, setIsGhostMode] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [currency, setCurrency] = useState<'USD' | 'EUR' | 'BDT'>('USD');
    const [activeTab, setActiveTab] = useState<'home' | 'stats' | 'history' | 'profile'>('home');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [statsPeriod, setStatsPeriod] = useState<'week' | 'month'>('week');

    useEffect(() => {
        if (!user) return;

        const fetchTransactions = async () => {
            const { data, error } = await supabase
                .from('transactions')
                .select('*')
                .order('date', { ascending: false });

            if (error) {
                toast.error('Error loading transactions');
                return;
            }

            if (data) {
                const formatted = data.map(t => ({
                    ...t,
                    amount: Number(t.amount),
                    date: new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                }));
                setTransactions(formatted);
            }
        };

        fetchTransactions();
    }, [user]);

    const currencySymbol = useMemo(() => {
        switch (currency) {
            case 'EUR': return '€';
            case 'BDT': return '৳';
            default: return '$';
        }
    }, [currency]);

    // Helper to parse transaction date strings into Date objects
    const parseTransactionDate = (dateStr: string): Date => {
        const today = new Date();
        // Reset time part for accurate day comparison
        today.setHours(0, 0, 0, 0);

        if (dateStr.toLowerCase().includes('today')) return today;
        if (dateStr.toLowerCase().includes('yesterday')) {
            const d = new Date(today);
            d.setDate(d.getDate() - 1);
            return d;
        }
        // Try parsing standard "MMM DD, YYYY" format
        const parsed = Date.parse(dateStr);
        if (!isNaN(parsed)) {
            const d = new Date(parsed);
            d.setHours(0, 0, 0, 0);
            return d;
        }
        return today; // Fallback
    };

    // Filter transactions based on selected month (for Home view)
    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            const tDate = parseTransactionDate(t.date);
            return isSameMonth(tDate, currentDate);
        });
    }, [transactions, currentDate]);

    const monthlyIncome = useMemo(() => {
        return filteredTransactions.filter(t => t.amount > 0).reduce((acc, curr) => acc + curr.amount, 0);
    }, [filteredTransactions]);

    const monthlyExpense = useMemo(() => {
        return filteredTransactions.filter(t => t.amount < 0).reduce((acc, curr) => acc + curr.amount, 0);
    }, [filteredTransactions]);

    const totalBalance = useMemo(() => {
        // Monthly Net Balance
        return monthlyIncome + monthlyExpense;
    }, [monthlyIncome, monthlyExpense]);

    // Group transactions by date string for list display
    const groupedTransactions = useMemo(() => {
        const groups: { [key: string]: Transaction[] } = {};
        const order: string[] = [];

        filteredTransactions.forEach(t => {
            const dateKey = t.date.split(',')[0].trim(); // Simplify date grouping key
            if (!groups[dateKey]) {
                groups[dateKey] = [];
                order.push(dateKey);
            }
            groups[dateKey].push(t);
        });

        return order.map(date => ({ title: date, items: groups[date] }));
    }, [filteredTransactions]);

    // Group ALL transactions by Month for History tab
    const historyGroups = useMemo(() => {
        const sorted = [...transactions].sort((a, b) => {
            return parseTransactionDate(b.date).getTime() - parseTransactionDate(a.date).getTime();
        });

        const groups: { [key: string]: Transaction[] } = {};
        const order: string[] = [];

        sorted.forEach(t => {
            const dateObj = parseTransactionDate(t.date);
            const monthKey = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

            if (!groups[monthKey]) {
                groups[monthKey] = [];
                order.push(monthKey);
            }
            groups[monthKey].push(t);
        });

        return order.map(month => ({ title: month, items: groups[month] }));
    }, [transactions]);

    // Category Breakdown for Stats
    const categoryBreakdown = useMemo(() => {
        const statsTransactions = transactions; // Use all transactions for broader stats

        const totals: Record<string, number> = {};
        let expenseSum = 0;

        statsTransactions.forEach(t => {
            if (t.amount < 0) {
                const amount = Math.abs(t.amount);
                totals[t.category] = (totals[t.category] || 0) + amount;
                expenseSum += amount;
            }
        });

        return Object.entries(totals)
            .map(([cat, amount]) => ({
                category: cat as CategoryType,
                amount,
                percentage: expenseSum > 0 ? (amount / expenseSum) * 100 : 0
            }))
            .sort((a, b) => b.amount - a.amount);
    }, [transactions]);

    // Chart Data Logic
    const chartData = useMemo(() => {
        const data: { name: string; amount: number; date: string }[] = [];

        if (statsPeriod === 'week') {
            // Last 7 days
            for (let i = 6; i >= 0; i--) {
                const d = subDays(new Date(), i);
                d.setHours(0, 0, 0, 0);

                const dayTransactions = transactions.filter(t => {
                    const tDate = parseTransactionDate(t.date);
                    return isSameDay(tDate, d) && t.amount < 0;
                });
                const total = dayTransactions.reduce((acc, t) => acc + Math.abs(t.amount), 0);
                data.push({
                    name: format(d, 'EEE'), // Mon, Tue
                    amount: total,
                    date: format(d, 'MMM d, yyyy')
                });
            }
        } else {
            // Selected Month (based on currentDate state if we want that, or just current month? Let's use currentDate for context)
            // Actually, for "Month" view in stats, usually people want to see the trend of the CURRENT active month context or just the current calendar month.
            // Let's use the `currentDate` state to allow exploring past months in stats too if we wanted, 
            // but the MonthSelector is on Home tab. Let's assume Stats "Month" means "This Month" (currentDate)

            const start = startOfMonth(currentDate);
            const end = endOfMonth(currentDate);
            const days = eachDayOfInterval({ start, end });

            days.forEach(d => {
                const dayTransactions = transactions.filter(t => {
                    const tDate = parseTransactionDate(t.date);
                    return isSameDay(tDate, d) && t.amount < 0;
                });
                const total = dayTransactions.reduce((acc, t) => acc + Math.abs(t.amount), 0);
                data.push({
                    name: format(d, 'd'), // 1, 2, 3
                    amount: total,
                    date: format(d, 'MMM d, yyyy')
                });
            });
        }
        return data;
    }, [transactions, statsPeriod, currentDate]);


    const handleSaveTransaction = async (amount: number, category: CategoryType, title: string, date: string, id?: string) => {
        if (!user) return;

        // Format date for local display (MMM DD, YYYY)
        const [y, m, d] = date.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d);
        const formattedDate = dateObj.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        try {
            const transactionData = {
                user_id: user.id,
                amount,
                category,
                title,
                date, // Save YYYY-MM-DD to DB
            };

            if (id) {
                const { error } = await supabase
                    .from('transactions')
                    .update(transactionData)
                    .eq('id', id);

                if (error) throw error;

                setTransactions(prev => prev.map(t =>
                    t.id === id
                        ? { ...t, ...transactionData, date: formattedDate }
                        : t
                ));
                toast.success('Transaction updated');
            } else {
                const { data, error } = await supabase
                    .from('transactions')
                    .insert(transactionData)
                    .select()
                    .single();

                if (error) throw error;

                if (data) {
                    const newTransaction: Transaction = {
                        ...data,
                        amount: Number(data.amount),
                        date: formattedDate
                    };
                    setTransactions(prev => [newTransaction, ...prev]);
                    toast.success('Transaction added');
                }
            }
            setEditingTransaction(null);
        } catch (error: any) {
            toast.error(error.message);
        }
    };

    const handleDeleteTransaction = async (id: string) => {
        try {
            const { error } = await supabase
                .from('transactions')
                .delete()
                .eq('id', id);

            if (error) throw error;

            setTransactions(prev => prev.filter(t => t.id !== id));
            setEditingTransaction(null);
            toast.success('Transaction deleted');
        } catch (error: any) {
            toast.error(error.message);
        }
    };

    const openAddModal = () => {
        setEditingTransaction(null);
        setIsModalOpen(true);
    };

    const openEditModal = (transaction: Transaction) => {
        setEditingTransaction(transaction);
        setIsModalOpen(true);
    };

    const cycleCurrency = () => {
        setCurrency(prev => {
            if (prev === 'USD') return 'EUR';
            if (prev === 'EUR') return 'BDT';
            return 'USD';
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
        );
    }

    if (!user) {
        return <Auth />;
    }

    return (
        <div className="min-h-screen bg-background text-white font-sans selection:bg-white/20">
            <Toaster theme="dark" position="bottom-center" />

            {/* Mobile Container */}
            <div className="max-w-md mx-auto min-h-screen relative flex flex-col">

                {/* Header */}
                <header className="px-6 pt-8 pb-4 flex justify-between items-center sticky top-0 bg-background/80 backdrop-blur-md z-20 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 border border-white/10 flex items-center justify-center">
                            <span className="text-xs font-bold">JD</span>
                        </div>
                        <div>
                            <p className="text-xs text-secondary">Good Morning,</p>
                            <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold">{user.email?.split('@')[0]}</p>
                                <button
                                    onClick={cycleCurrency}
                                    className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-medium text-secondary hover:text-white hover:bg-white/20 transition-all border border-white/5"
                                >
                                    {currency}
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={openAddModal}
                            className="flex items-center gap-1 bg-white text-black px-3 py-2 rounded-full text-xs font-bold hover:bg-gray-200 transition-colors active:scale-95"
                        >
                            <Plus className="w-4 h-4" />
                            <span>New</span>
                        </button>
                        <button
                            onClick={() => setIsGhostMode(!isGhostMode)}
                            className={`p-2 rounded-full transition-all duration-300 ${isGhostMode ? 'bg-white/20 text-white' : 'bg-surfaceLight text-secondary hover:bg-white/10 hover:text-white'}`}
                        >
                            {isGhostMode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>
                </header>

                {/* Main Content Scroll Area */}
                <main className="flex-1 px-6 pb-24 overflow-y-auto no-scrollbar">

                    {/* HOME TAB */}
                    {activeTab === 'home' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pt-2">

                            {/* Month Selector */}
                            <MonthSelector currentDate={currentDate} onMonthChange={setCurrentDate} />

                            {/* Unified Monthly Summary Panel */}
                            <div className="bg-surface rounded-3xl p-6 border border-white/5 mb-6 relative overflow-hidden">
                                {/* Decorative blur effect */}
                                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>

                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <p className="text-secondary text-sm font-medium mb-1">Net Balance</p>
                                            <h1 className="text-4xl font-bold text-white tracking-tight">
                                                <GhostValue value={totalBalance} isGhostMode={isGhostMode} prefix={currencySymbol} />
                                            </h1>
                                        </div>
                                        <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-secondary">
                                            {currentDate.toLocaleDateString('en-US', { month: 'long' })}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        {/* Income */}
                                        <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
                                                    <TrendingUp className="w-3 h-3 text-emerald-400" />
                                                </div>
                                                <span className="text-xs text-secondary uppercase tracking-wider font-medium">Income</span>
                                            </div>
                                            <p className="text-lg font-semibold text-emerald-400">
                                                <GhostValue value={monthlyIncome} isGhostMode={isGhostMode} prefix={`+${currencySymbol}`} />
                                            </p>
                                        </div>

                                        {/* Expense */}
                                        <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-6 h-6 rounded-full bg-rose-500/20 flex items-center justify-center">
                                                    <TrendingDown className="w-3 h-3 text-rose-400" />
                                                </div>
                                                <span className="text-xs text-secondary uppercase tracking-wider font-medium">Expense</span>
                                            </div>
                                            <p className="text-lg font-semibold text-rose-400">
                                                <GhostValue value={Math.abs(monthlyExpense)} isGhostMode={isGhostMode} prefix={`-${currencySymbol}`} />
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Filtered Transactions List */}
                            <div>
                                <h2 className="text-lg font-semibold mb-2">Transactions</h2>
                                <div className="space-y-6">
                                    {groupedTransactions.map((group) => (
                                        <div key={group.title}>
                                            <h3 className="text-xs font-bold text-secondary uppercase tracking-wider mb-3 px-1 sticky top-0 bg-background py-2 z-0">
                                                {group.title}
                                            </h3>
                                            <div className="space-y-3">
                                                {group.items.map((transaction) => {
                                                    const Icon = CATEGORY_ICONS[transaction.category];
                                                    const colorClass = CATEGORY_COLORS[transaction.category];
                                                    const isPositive = transaction.amount > 0;

                                                    return (
                                                        <div
                                                            key={transaction.id}
                                                            onClick={() => openEditModal(transaction)}
                                                            className="group flex items-center justify-between p-4 rounded-2xl bg-surface border border-white/5 hover:border-white/20 hover:bg-surfaceLight transition-all duration-200 cursor-pointer active:scale-[0.98]"
                                                        >
                                                            <div className="flex items-center gap-4">
                                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${colorClass}`}>
                                                                    <Icon className="w-5 h-5" />
                                                                </div>
                                                                <div>
                                                                    <h3 className="font-medium text-sm group-hover:text-white transition-colors">{transaction.title}</h3>
                                                                    <p className="text-xs text-secondary mt-0.5">{transaction.category}</p>
                                                                </div>
                                                            </div>
                                                            <div className="text-right">
                                                                <div className={`font-semibold text-sm ${isPositive ? 'text-emerald-400' : 'text-white'}`}>
                                                                    <GhostValue
                                                                        value={Math.abs(transaction.amount)}
                                                                        isGhostMode={isGhostMode}
                                                                        prefix={isPositive ? `+${currencySymbol}` : `-${currencySymbol}`}
                                                                    />
                                                                </div>
                                                                <p className="text-[10px] text-secondary mt-1">{transaction.date}</p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}

                                    {groupedTransactions.length === 0 && (
                                        <div className="flex flex-col items-center justify-center py-12 text-secondary text-sm bg-surface rounded-3xl border border-white/5 border-dashed">
                                            <div className="w-12 h-12 bg-surfaceLight rounded-full flex items-center justify-center mb-3">
                                                <CreditCard className="w-5 h-5 text-secondary/50" />
                                            </div>
                                            <p>No transactions in {currentDate.toLocaleDateString('en-US', { month: 'long' })}</p>
                                            <button
                                                onClick={openAddModal}
                                                className="mt-4 text-white text-xs font-bold bg-white/10 px-4 py-2 rounded-full hover:bg-white/20 transition-colors"
                                            >
                                                Add First Transaction
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STATS TAB */}
                    {activeTab === 'stats' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pt-2">
                            <h2 className="text-2xl font-bold mb-6">Analytics</h2>

                            {/* Calendar Heatmap */}
                            <CalendarHeatmap
                                transactions={transactions}
                                isGhostMode={isGhostMode}
                                currencySymbol={currencySymbol}
                            />

                            {/* Chart Section */}
                            <div className="bg-surface rounded-3xl p-4 border border-white/5 mb-6">
                                <div className="flex justify-between items-end px-2 mb-4">
                                    <div>
                                        <p className="text-xs text-secondary uppercase tracking-wider">Spending Trend</p>
                                        <h3 className="text-lg font-semibold">
                                            {statsPeriod === 'week' ? 'Last 7 Days' : format(currentDate, 'MMMM yyyy')}
                                        </h3>
                                    </div>
                                    <div className="flex bg-surfaceLight rounded-lg p-1 gap-1">
                                        <button
                                            onClick={() => setStatsPeriod('week')}
                                            className={`px-3 py-1 text-xs rounded-md font-medium transition-all duration-200 ${statsPeriod === 'week' ? 'bg-white/10 text-white' : 'text-secondary hover:text-white'}`}
                                        >
                                            Week
                                        </button>
                                        <button
                                            onClick={() => setStatsPeriod('month')}
                                            className={`px-3 py-1 text-xs rounded-md font-medium transition-all duration-200 ${statsPeriod === 'month' ? 'bg-white/10 text-white' : 'text-secondary hover:text-white'}`}
                                        >
                                            Month
                                        </button>
                                    </div>
                                </div>
                                <ExpenseChart
                                    isGhostMode={isGhostMode}
                                    currencySymbol={currencySymbol}
                                    data={chartData}
                                />
                            </div>

                            {/* Category Breakdown */}
                            <div>
                                <h3 className="text-lg font-semibold mb-4">Spending by Category</h3>
                                <div className="space-y-3">
                                    {categoryBreakdown.map((item) => {
                                        const Icon = CATEGORY_ICONS[item.category];
                                        const colorClass = CATEGORY_COLORS[item.category];

                                        return (
                                            <div key={item.category} className="bg-surface p-4 rounded-2xl border border-white/5 flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorClass}`}>
                                                    <Icon className="w-5 h-5" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="text-sm font-medium">{item.category}</span>
                                                        <span className="text-sm font-bold">
                                                            <GhostValue value={item.amount} isGhostMode={isGhostMode} prefix={`-${currencySymbol}`} />
                                                        </span>
                                                    </div>
                                                    <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-white/20 rounded-full"
                                                            style={{ width: `${item.percentage}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {categoryBreakdown.length === 0 && (
                                        <div className="text-center py-10 text-secondary text-sm bg-surface rounded-2xl border border-white/5">
                                            No expense data available
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* HISTORY TAB */}
                    {activeTab === 'history' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pt-2">
                            <h2 className="text-2xl font-bold mb-6">Transaction History</h2>

                            <div className="space-y-8">
                                {historyGroups.map(group => (
                                    <div key={group.title}>
                                        <h3 className="text-xs font-bold text-secondary uppercase tracking-wider mb-4 sticky top-0 bg-background py-2 z-10 backdrop-blur-sm">
                                            {group.title}
                                        </h3>
                                        <div className="space-y-3">
                                            {group.items.map((transaction) => {
                                                const Icon = CATEGORY_ICONS[transaction.category];
                                                const colorClass = CATEGORY_COLORS[transaction.category];
                                                const isPositive = transaction.amount > 0;

                                                return (
                                                    <div
                                                        key={transaction.id}
                                                        onClick={() => openEditModal(transaction)}
                                                        className="group flex items-center justify-between p-4 rounded-2xl bg-surface border border-white/5 hover:border-white/20 hover:bg-surfaceLight transition-all duration-200 cursor-pointer active:scale-[0.98]"
                                                    >
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${colorClass}`}>
                                                                <Icon className="w-5 h-5" />
                                                            </div>
                                                            <div>
                                                                <h3 className="font-medium text-sm group-hover:text-white transition-colors">{transaction.title}</h3>
                                                                <p className="text-xs text-secondary mt-0.5">{transaction.category}</p>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <div className={`font-semibold text-sm ${isPositive ? 'text-emerald-400' : 'text-white'}`}>
                                                                <GhostValue
                                                                    value={Math.abs(transaction.amount)}
                                                                    isGhostMode={isGhostMode}
                                                                    prefix={isPositive ? `+${currencySymbol}` : `-${currencySymbol}`}
                                                                />
                                                            </div>
                                                            <p className="text-[10px] text-secondary mt-1">{transaction.date}</p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}

                                {historyGroups.length === 0 && (
                                    <div className="flex flex-col items-center justify-center py-20 text-secondary text-sm bg-surface rounded-3xl border border-white/5 border-dashed">
                                        <div className="w-12 h-12 bg-surfaceLight rounded-full flex items-center justify-center mb-3">
                                            <History className="w-5 h-5 text-secondary/50" />
                                        </div>
                                        <p>No transaction history found.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* PROFILE TAB (Placeholder) */}
                    {activeTab === 'profile' && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pt-2">
                            <h2 className="text-2xl font-bold mb-6">Profile</h2>
                            <div className="bg-surface rounded-3xl p-6 border border-white/5 flex items-center gap-4 mb-6">
                                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-xl font-bold">
                                    {user.email?.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold">{user.user_metadata?.full_name || user.email?.split('@')[0]}</h3>
                                    <p className="text-secondary text-sm">{user.email}</p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="bg-surface rounded-2xl p-4 border border-white/5 flex justify-between items-center cursor-pointer hover:bg-surfaceLight transition-colors">
                                    <span className="text-sm font-medium">Account Settings</span>
                                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-secondary">Coming Soon</span>
                                </div>
                                <div className="bg-surface rounded-2xl p-4 border border-white/5 flex justify-between items-center cursor-pointer hover:bg-surfaceLight transition-colors">
                                    <span className="text-sm font-medium">Security & Privacy</span>
                                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-secondary">Coming Soon</span>
                                </div>
                                <div className="bg-surface rounded-2xl p-4 border border-white/5 flex justify-between items-center cursor-pointer hover:bg-surfaceLight transition-colors">
                                    <span className="text-sm font-medium">Export Data</span>
                                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-secondary">Coming Soon</span>
                                </div>
                                <div onClick={() => signOut()} className="bg-surface rounded-2xl p-4 border border-white/5 flex justify-between items-center cursor-pointer hover:bg-surfaceLight transition-colors">
                                    <span className="text-sm font-medium text-red-400">Sign Out</span>
                                </div>
                            </div>
                        </div>
                    )}

                </main>

                {/* Add/Edit Transaction Modal */}
                <AddTransactionModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveTransaction}
                    onDelete={handleDeleteTransaction}
                    currencySymbol={currencySymbol}
                    editTransaction={editingTransaction}
                />

                {/* Functional Bottom Navigation */}
                <div className="fixed bottom-0 left-0 w-full bg-background/80 backdrop-blur-xl border-t border-white/5 px-6 py-2 z-30">
                    <div className="max-w-md mx-auto flex justify-between items-center text-secondary">

                        <button
                            onClick={() => setActiveTab('home')}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${activeTab === 'home' ? 'text-white' : 'hover:text-white/70'}`}
                        >
                            <Home className={`w-6 h-6 ${activeTab === 'home' ? 'fill-white/10' : ''}`} />
                            <span className="text-[10px] font-medium">Home</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('stats')}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${activeTab === 'stats' ? 'text-white' : 'hover:text-white/70'}`}
                        >
                            <BarChart3 className={`w-6 h-6 ${activeTab === 'stats' ? 'fill-white/10' : ''}`} />
                            <span className="text-[10px] font-medium">Stats</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('history')}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${activeTab === 'history' ? 'text-white' : 'hover:text-white/70'}`}
                        >
                            <History className={`w-6 h-6 ${activeTab === 'history' ? 'fill-white/10' : ''}`} />
                            <span className="text-[10px] font-medium">History</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-colors ${activeTab === 'profile' ? 'text-white' : 'hover:text-white/70'}`}
                        >
                            <User className={`w-6 h-6 ${activeTab === 'profile' ? 'fill-white/10' : ''}`} />
                            <span className="text-[10px] font-medium">Profile</span>
                        </button>

                    </div>
                </div>

            </div>
        </div>
    );
};

export default App;