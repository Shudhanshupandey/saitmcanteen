'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    Wallet,
    Plus,
    ArrowDownLeft,
    ArrowUpRight,
    CheckCircle2,
    XCircle,
    Clock,
    LogIn,
    RefreshCw,
    IndianRupee,
    History,
    CreditCard,
} from 'lucide-react';

interface WalletData {
    phone: string;
    name: string;
    walletBalance: number;
    walletActive: boolean;
}

interface Transaction {
    id: string;
    type: 'CREDIT' | 'DEBIT';
    amount: number;
    method: string;
    referenceId: string;
    status: 'SUCCESS' | 'FAILED' | 'PENDING';
    description: string;
    balanceAfter: number;
    createdAt: string;
}

export default function WalletPage() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [walletData, setWalletData] = useState<WalletData | null>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Registration form
    const [phone, setPhone] = useState('');
    const [name, setName] = useState('');
    const [rollNumber, setRollNumber] = useState('');
    const [regLoading, setRegLoading] = useState(false);

    // Add money form
    const [showAddMoney, setShowAddMoney] = useState(false);
    const [addAmount, setAddAmount] = useState('');
    const [referenceId, setReferenceId] = useState('');
    const [addLoading, setAddLoading] = useState(false);
    const [addSuccess, setAddSuccess] = useState('');

    const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID || 'saitm@upi';

    // Check if user is logged in
    const checkAuth = useCallback(async () => {
        try {
            const res = await fetch('/api/wallet?action=balance');
            if (res.ok) {
                const data = await res.json();
                if (data.success) {
                    setWalletData(data.data);
                    setIsLoggedIn(true);
                    // Fetch transactions
                    const txnRes = await fetch('/api/wallet?action=transactions');
                    if (txnRes.ok) {
                        const txnData = await txnRes.json();
                        if (txnData.success) {
                            setTransactions(txnData.data.transactions);
                        }
                    }
                }
            }
        } catch {
            // Not logged in
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    // Register / Login
    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setRegLoading(true);

        try {
            const res = await fetch('/api/wallet', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'register', phone, name, rollNumber }),
            });

            const data = await res.json();

            if (data.success) {
                setIsLoggedIn(true);
                setWalletData(data.data);
                // Fetch transactions after login
                checkAuth();
            } else {
                setError(data.error || 'Registration failed');
            }
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setRegLoading(false);
        }
    };

    // Add money
    const handleAddMoney = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setAddSuccess('');
        setAddLoading(true);

        const amount = parseFloat(addAmount);
        if (isNaN(amount) || amount <= 0) {
            setError('Please enter a valid amount');
            setAddLoading(false);
            return;
        }

        try {
            const res = await fetch('/api/wallet', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'add-money', amount, referenceId }),
            });

            const data = await res.json();

            if (data.success) {
                setAddSuccess(data.data.message);
                setAddAmount('');
                setReferenceId('');
                setShowAddMoney(false);
                // Refresh balance and transactions
                checkAuth();
            } else {
                setError(data.error || 'Failed to add money');
            }
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setAddLoading(false);
        }
    };

    // Quick amount buttons
    const quickAmounts = [50, 100, 200, 500, 1000];

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
            </div>
        );
    }

    // ====== LOGIN / REGISTER SCREEN ======
    if (!isLoggedIn) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
                <div className="container-main py-8 px-4">
                    <div className="max-w-md mx-auto">
                        {/* Hero */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-xl mb-4">
                                <Wallet className="w-10 h-10 text-white" />
                            </div>
                            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                                Student Wallet
                            </h1>
                            <p className="text-gray-600 dark:text-gray-400">
                                Add money, pay instantly — no waiting!
                            </p>
                        </div>

                        {/* Register Form */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6">
                            <div className="flex items-center gap-2 mb-6">
                                <LogIn className="w-5 h-5 text-emerald-600" />
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Login / Register
                                </h2>
                            </div>

                            {error && (
                                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleRegister} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Phone Number
                                    </label>
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                        placeholder="Enter 10-digit phone"
                                        required
                                        pattern="[6-9][0-9]{9}"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                        placeholder="Your full name"
                                        required
                                        minLength={2}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Roll Number
                                    </label>
                                    <input
                                        type="text"
                                        value={rollNumber}
                                        onChange={e => setRollNumber(e.target.value)}
                                        placeholder="Your roll number"
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={regLoading}
                                    className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl hover:from-emerald-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {regLoading ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                            Processing...
                                        </span>
                                    ) : (
                                        'Continue to Wallet'
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ====== WALLET DASHBOARD ======
    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
            <div className="container-main py-6 px-4">
                <div className="max-w-lg mx-auto space-y-6">

                    {/* Balance Card */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 p-6 shadow-2xl">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <Wallet className="w-6 h-6 text-white/80" />
                                    <span className="text-white/80 text-sm font-medium">Wallet Balance</span>
                                </div>
                                <button
                                    onClick={checkAuth}
                                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                                >
                                    <RefreshCw className="w-4 h-4 text-white" />
                                </button>
                            </div>

                            <div className="flex items-baseline gap-1 mb-4">
                                <span className="text-white/70 text-2xl">₹</span>
                                <span className="text-5xl font-bold text-white tracking-tight">
                                    {walletData?.walletBalance?.toFixed(0) || '0'}
                                </span>
                                <span className="text-white/50 text-lg">
                                    .{((walletData?.walletBalance || 0) % 1 * 100).toFixed(0).padStart(2, '0')}
                                </span>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5 text-white/70 text-sm">
                                    <CreditCard className="w-4 h-4" />
                                    <span>{walletData?.name || 'Student'}</span>
                                </div>
                                <span className="text-white/40">|</span>
                                <span className="text-white/70 text-sm">{walletData?.phone}</span>
                            </div>
                        </div>
                    </div>

                    {/* Success Message */}
                    {addSuccess && (
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                            {addSuccess}
                        </div>
                    )}

                    {error && (
                        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center gap-2">
                            <XCircle className="w-5 h-5 flex-shrink-0" />
                            {error}
                        </div>
                    )}

                    {/* Add Money Button / Form */}
                    {!showAddMoney ? (
                        <button
                            onClick={() => setShowAddMoney(true)}
                            className="w-full py-4 bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 flex items-center justify-center gap-3 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-50 dark:hover:bg-gray-750 transition-all duration-200 group"
                        >
                            <div className="p-2 rounded-full bg-emerald-100 dark:bg-emerald-900/30 group-hover:scale-110 transition-transform">
                                <Plus className="w-5 h-5" />
                            </div>
                            Add Money to Wallet
                        </button>
                    ) : (
                        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2">
                                    <IndianRupee className="w-5 h-5 text-emerald-600" />
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Add Money</h3>
                                </div>
                                <button
                                    onClick={() => { setShowAddMoney(false); setError(''); }}
                                    className="text-gray-400 hover:text-gray-600 text-sm"
                                >
                                    Cancel
                                </button>
                            </div>

                            {/* Quick Amount Buttons */}
                            <div className="flex flex-wrap gap-2 mb-4">
                                {quickAmounts.map(amt => (
                                    <button
                                        key={amt}
                                        onClick={() => setAddAmount(amt.toString())}
                                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${addAmount === amt.toString()
                                                ? 'bg-emerald-500 text-white shadow-md'
                                                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/30'
                                            }`}
                                    >
                                        ₹{amt}
                                    </button>
                                ))}
                            </div>

                            <form onSubmit={handleAddMoney} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Amount (₹)
                                    </label>
                                    <input
                                        type="number"
                                        value={addAmount}
                                        onChange={e => setAddAmount(e.target.value)}
                                        placeholder="Enter amount"
                                        required
                                        min="1"
                                        max="10000"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all text-lg font-semibold"
                                    />
                                </div>

                                {/* UPI Payment Instructions */}
                                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
                                    <p className="text-sm text-blue-800 dark:text-blue-300 font-medium mb-2">
                                        💳 Pay via UPI:
                                    </p>
                                    <div className="bg-white dark:bg-gray-700 rounded-lg px-3 py-2 font-mono text-lg text-center text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700">
                                        {UPI_ID}
                                    </div>
                                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                                        Send ₹{addAmount || '___'} to this UPI ID and enter the transaction reference below
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        UPI Transaction Reference ID
                                    </label>
                                    <input
                                        type="text"
                                        value={referenceId}
                                        onChange={e => setReferenceId(e.target.value)}
                                        placeholder="e.g. 1234567890"
                                        required
                                        minLength={3}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={addLoading}
                                    className="w-full py-3 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl hover:from-emerald-600 hover:to-teal-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {addLoading ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                            Adding Money...
                                        </span>
                                    ) : (
                                        `Add ₹${addAmount || '0'} to Wallet`
                                    )}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Transaction History */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-2 p-5 border-b border-gray-100 dark:border-gray-700">
                            <History className="w-5 h-5 text-gray-500" />
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Transaction History
                            </h3>
                            <span className="ml-auto text-sm text-gray-400">{transactions.length} txns</span>
                        </div>

                        {transactions.length === 0 ? (
                            <div className="p-8 text-center">
                                <Wallet className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                                <p className="text-gray-500 dark:text-gray-400">No transactions yet</p>
                                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                                    Add money to get started!
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                                {transactions.map(txn => (
                                    <div key={txn.id} className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                                        {/* Icon */}
                                        <div className={`p-2 rounded-xl ${txn.type === 'CREDIT'
                                                ? 'bg-emerald-100 dark:bg-emerald-900/30'
                                                : 'bg-red-100 dark:bg-red-900/30'
                                            }`}>
                                            {txn.type === 'CREDIT' ? (
                                                <ArrowDownLeft className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                            ) : (
                                                <ArrowUpRight className="w-5 h-5 text-red-600 dark:text-red-400" />
                                            )}
                                        </div>

                                        {/* Details */}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                                {txn.description}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="text-xs text-gray-400">
                                                    {new Date(txn.createdAt).toLocaleDateString('en-IN', {
                                                        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                                                    })}
                                                </span>
                                                {txn.status === 'SUCCESS' && (
                                                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                                )}
                                                {txn.status === 'FAILED' && (
                                                    <XCircle className="w-3 h-3 text-red-500" />
                                                )}
                                                {txn.status === 'PENDING' && (
                                                    <Clock className="w-3 h-3 text-yellow-500" />
                                                )}
                                            </div>
                                        </div>

                                        {/* Amount */}
                                        <div className="text-right">
                                            <p className={`text-sm font-bold ${txn.type === 'CREDIT'
                                                    ? 'text-emerald-600 dark:text-emerald-400'
                                                    : 'text-red-600 dark:text-red-400'
                                                }`}>
                                                {txn.type === 'CREDIT' ? '+' : '-'}₹{txn.amount}
                                            </p>
                                            <p className="text-xs text-gray-400">
                                                Bal: ₹{txn.balanceAfter}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
