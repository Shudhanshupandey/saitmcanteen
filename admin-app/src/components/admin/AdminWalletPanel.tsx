'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    Wallet,
    Users,
    AlertTriangle,
    ArrowDownLeft,
    ArrowUpRight,
    CheckCircle2,
    XCircle,
    Clock,
    RefreshCw,
    DollarSign,
    TrendingUp,
    Shield,
} from 'lucide-react';

interface WalletTransaction {
    id: string;
    type: 'CREDIT' | 'DEBIT';
    amount: number;
    method: string;
    referenceId: string;
    status: 'SUCCESS' | 'FAILED' | 'PENDING';
    description: string;
    balanceAfter: number;
    createdAt: string;
    userName?: string;
    userPhone?: string;
}

interface WalletUser {
    id: string;
    phone: string;
    name: string;
    rollNumber: string;
    walletBalance: number;
    walletActive: boolean;
    createdAt: string;
}

interface BalanceSummary {
    totalUsers: number;
    activeUsers: number;
    totalBalance: number;
    averageBalance: number;
}

type TabType = 'transactions' | 'balances' | 'suspicious';

export default function AdminWalletPanel() {
    const [activeTab, setActiveTab] = useState<TabType>('transactions');
    const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
    const [users, setUsers] = useState<WalletUser[]>([]);
    const [summary, setSummary] = useState<BalanceSummary | null>(null);
    const [suspiciousTxns, setSuspiciousTxns] = useState<WalletTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchData = useCallback(async (view: TabType) => {
        setLoading(true);
        setError('');

        try {
            const res = await fetch(`/api/admin/wallet?view=${view}`);
            const data = await res.json();

            if (!data.success) {
                setError(data.error || 'Failed to fetch data');
                return;
            }

            switch (view) {
                case 'transactions':
                    setTransactions(data.data.transactions);
                    break;
                case 'balances':
                    setUsers(data.data.users);
                    setSummary(data.data.summary);
                    break;
                case 'suspicious':
                    setSuspiciousTxns(data.data.transactions);
                    break;
            }
        } catch {
            setError('Network error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData(activeTab);
    }, [activeTab, fetchData]);

    const tabs = [
        { id: 'transactions' as TabType, label: 'Transactions', icon: <DollarSign className="w-4 h-4" /> },
        { id: 'balances' as TabType, label: 'Balances', icon: <Users className="w-4 h-4" /> },
        { id: 'suspicious' as TabType, label: 'Suspicious', icon: <AlertTriangle className="w-4 h-4" /> },
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg">
                        <Wallet className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Wallet Management</h2>
                        <p className="text-sm text-gray-500">Monitor student wallets & transactions</p>
                    </div>
                </div>
                <button
                    onClick={() => fetchData(activeTab)}
                    className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                    <RefreshCw className={`w-5 h-5 text-gray-600 dark:text-gray-300 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id
                                ? 'bg-white dark:bg-gray-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                            }`}
                    >
                        {tab.icon}
                        <span className="hidden sm:inline">{tab.label}</span>
                        {tab.id === 'suspicious' && suspiciousTxns.length > 0 && (
                            <span className="ml-1 w-5 h-5 flex items-center justify-center text-xs font-bold bg-red-500 text-white rounded-full">
                                {suspiciousTxns.length}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-400 text-sm">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500" />
                </div>
            ) : (
                <>
                    {/* TRANSACTIONS TAB */}
                    {activeTab === 'transactions' && (
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-500">All Transactions</span>
                                <span className="text-xs text-gray-400">{transactions.length} total</span>
                            </div>
                            {transactions.length === 0 ? (
                                <div className="p-8 text-center text-gray-500">No transactions yet</div>
                            ) : (
                                <div className="divide-y divide-gray-50 dark:divide-gray-700/50 max-h-96 overflow-y-auto">
                                    {transactions.map(txn => (
                                        <TransactionRow key={txn.id} txn={txn} />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* BALANCES TAB */}
                    {activeTab === 'balances' && (
                        <div className="space-y-4">
                            {/* Summary Cards */}
                            {summary && (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    <StatCard icon={<Users className="w-5 h-5" />} label="Total Users" value={summary.totalUsers.toString()} color="blue" />
                                    <StatCard icon={<Shield className="w-5 h-5" />} label="Active" value={summary.activeUsers.toString()} color="green" />
                                    <StatCard icon={<DollarSign className="w-5 h-5" />} label="Total Balance" value={`₹${summary.totalBalance}`} color="emerald" />
                                    <StatCard icon={<TrendingUp className="w-5 h-5" />} label="Avg Balance" value={`₹${summary.averageBalance}`} color="teal" />
                                </div>
                            )}

                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                                <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                                    <span className="text-sm font-medium text-gray-500">User Wallets</span>
                                </div>
                                {users.length === 0 ? (
                                    <div className="p-8 text-center text-gray-500">No users registered</div>
                                ) : (
                                    <div className="divide-y divide-gray-50 dark:divide-gray-700/50 max-h-96 overflow-y-auto">
                                        {users.map(user => (
                                            <div key={user.id} className="flex items-center gap-4 p-4">
                                                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                                                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                                                        {user.name.charAt(0).toUpperCase()}
                                                    </span>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user.name}</p>
                                                    <p className="text-xs text-gray-400">{user.phone} · {user.rollNumber}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-bold text-gray-900 dark:text-white">₹{user.walletBalance}</p>
                                                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${user.walletActive
                                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                            : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                                        }`}>
                                                        {user.walletActive ? 'Active' : 'Disabled'}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* SUSPICIOUS TAB */}
                    {activeTab === 'suspicious' && (
                        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                            <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-500" />
                                <span className="text-sm font-medium text-gray-500">Suspicious / Failed Transactions</span>
                            </div>
                            {suspiciousTxns.length === 0 ? (
                                <div className="p-8 text-center">
                                    <CheckCircle2 className="w-12 h-12 text-green-300 mx-auto mb-3" />
                                    <p className="text-gray-500">No suspicious transactions! 🎉</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-50 dark:divide-gray-700/50 max-h-96 overflow-y-auto">
                                    {suspiciousTxns.map(txn => (
                                        <TransactionRow key={txn.id} txn={txn} showWarning />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

function TransactionRow({ txn, showWarning }: { txn: WalletTransaction; showWarning?: boolean }) {
    return (
        <div className={`flex items-center gap-4 p-4 ${showWarning ? 'bg-amber-50/50 dark:bg-amber-900/10' : ''}`}>
            <div className={`p-2 rounded-xl ${txn.type === 'CREDIT'
                    ? 'bg-emerald-100 dark:bg-emerald-900/30'
                    : 'bg-red-100 dark:bg-red-900/30'
                }`}>
                {txn.type === 'CREDIT' ? (
                    <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                    <ArrowUpRight className="w-4 h-4 text-red-600 dark:text-red-400" />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{txn.description}</p>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-400">
                        {txn.userName} ({txn.userPhone})
                    </span>
                    <span className="text-xs text-gray-300">·</span>
                    <span className="text-xs text-gray-400">
                        {new Date(txn.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                        })}
                    </span>
                    {txn.status === 'SUCCESS' && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                    {txn.status === 'FAILED' && <XCircle className="w-3 h-3 text-red-500" />}
                    {txn.status === 'PENDING' && <Clock className="w-3 h-3 text-yellow-500" />}
                </div>
            </div>
            <div className="text-right">
                <p className={`text-sm font-bold ${txn.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-600'
                    }`}>
                    {txn.type === 'CREDIT' ? '+' : '-'}₹{txn.amount}
                </p>
                <p className="text-xs text-gray-400">Ref: {txn.referenceId.substring(0, 10)}</p>
            </div>
        </div>
    );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
    const colorMap: Record<string, string> = {
        blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
        green: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400',
        emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400',
        teal: 'bg-teal-50 text-teal-600 dark:bg-teal-900/20 dark:text-teal-400',
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <div className={`inline-flex p-2 rounded-lg ${colorMap[color]} mb-2`}>
                {icon}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
    );
}
