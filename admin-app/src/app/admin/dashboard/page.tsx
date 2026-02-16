'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    RefreshCw,
    Clock,
    CheckCircle2,
    ChefHat,
    Package,
    Phone,
    User,
    IndianRupee,
    LogOut,
    BarChart3,
    Wallet,
    TrendingUp,
    ShoppingBag,
    XCircle,
    Users
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import AdminWalletPanel from '@/components/admin/AdminWalletPanel';
import { StatsCard } from '@/components/admin/StatsCard';
import { ActivityFeed } from '@/components/admin/ActivityFeed';
import { Order, OrderStatus } from '@/types';
import { formatDateTime } from '@/lib/utils';
import { joinAdminRoom, onNewOrder, onOrderStatusUpdate } from '@/lib/socket';
import api from '@/lib/api';

interface DashboardStats {
    ordersToday: number;
    revenueToday: number;
    ordersMonth: number;
    cooking: number;
    pending: number;
    completed: number;
    cancelled: number;
    totalUsers: number;
    topItem: string;
}

export default function AdminDashboard() {
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
    const [filter, setFilter] = useState<'all' | 'active'>('active');
    const [showWallet, setShowWallet] = useState(false);

    useEffect(() => {
        checkAuth();
        fetchData();

        // Join admin room for real-time updates
        joinAdminRoom();

        // Socket listeners
        const unsubNewOrder = onNewOrder((order) => {
            setOrders((prev) => [order, ...prev]);
            refreshStats(); // Update stats on new order
        });

        const unsubStatusUpdate = onOrderStatusUpdate(({ orderId, status }) => {
            setOrders((prev) =>
                prev.map((o) => (o.id === orderId ? { ...o, status: status as OrderStatus } : o))
            );
            refreshStats(); // Update stats on status change
        });

        return () => {
            unsubNewOrder();
            unsubStatusUpdate();
        };
    }, [filter]);

    const checkAuth = async () => {
        try {
            // Using api instance which handles token
            await api.get('/admin/auth');
        } catch (error) {
            router.push('/admin');
        }
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            await Promise.all([fetchOrders(), fetchStats()]);
        } finally {
            setLoading(false);
        }
    };

    const refreshStats = async () => {
        await fetchStats();
    };

    const fetchStats = async () => {
        try {
            const res = await api.get('/analytics/overview');
            if (res.data.success) {
                setStats(res.data.data);
            }
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const fetchOrders = async () => {
        try {
            const url = filter === 'active'
                ? '/orders?active=true'
                : '/orders';
            const res = await api.get(url);
            if (res.data.success) {
                setOrders(res.data.data);
            }
        } catch (error) {
            console.error('Error fetching orders:', error);
        }
    };

    const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
        setUpdatingOrder(orderId);
        try {
            const res = await api.patch(`/orders/${orderId}`, { status });
            if (res.data.success) {
                setOrders((prev) =>
                    prev.map((o) => (o.id === orderId ? { ...o, status } : o))
                );
                refreshStats();
            }
        } catch (error) {
            console.error('Error updating order:', error);
        } finally {
            setUpdatingOrder(null);
        }
    };

    const updateOrderTime = async (orderId: string, newTime: Date) => {
        setUpdatingOrder(orderId);
        try {
            const res = await api.patch(`/orders/${orderId}`, {
                estimatedReadyTime: newTime.toISOString(),
                adminAdjustedTime: true
            });
            if (res.data.success) {
                setOrders((prev) =>
                    prev.map((o) => (o.id === orderId ? { ...o, estimatedReadyTime: newTime.toISOString(), adminAdjustedTime: true } : o))
                );
            }
        } catch (error) {
            console.error('Error updating time:', error);
        } finally {
            setUpdatingOrder(null);
        }
    }

    const handleLogout = async () => {
        try {
            await api.delete('/admin/auth');
        } catch (e) {
            console.error('Logout error', e);
        }
        router.push('/admin');
    };

    const getNextStatus = (currentStatus: OrderStatus): OrderStatus | null => {
        const flow: Record<OrderStatus, OrderStatus | null> = {
            NEW: 'COOKING',
            COOKING: 'READY',
            READY: 'COMPLETED',
            COMPLETED: null,
            CANCELLED: null,
        };
        return flow[currentStatus];
    };

    const getActionButton = (status: OrderStatus) => {
        switch (status) {
            case 'NEW':
                return { label: 'Start Cooking', icon: <ChefHat className="w-4 h-4" />, color: 'bg-blue-500' };
            case 'COOKING':
                return { label: 'Mark Ready', icon: <CheckCircle2 className="w-4 h-4" />, color: 'bg-green-500' };
            case 'READY':
                return { label: 'Complete', icon: <Package className="w-4 h-4" />, color: 'bg-gray-500' };
            default:
                return null;
        }
    };

    return (
        <div className="py-6">
            <div className="container-main">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                            Dashboard
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Real-time overview of your canteen
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium animate-pulse">
                            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                            Live
                        </div>
                        <Button variant="outline" onClick={() => setShowWallet(!showWallet)}>
                            <Wallet className="w-4 h-4 mr-2" />
                            {showWallet ? 'Orders' : 'Wallet'}
                        </Button>
                        <Button variant="outline" onClick={() => router.push('/admin/analytics')}>
                            <BarChart3 className="w-4 h-4 mr-2" />
                            Analytics
                        </Button>
                        <Button variant="ghost" onClick={handleLogout}>
                            <LogOut className="w-4 h-4 mr-2" />
                            Logout
                        </Button>
                    </div>
                </div>

                {!showWallet && stats && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                        <StatsCard
                            title="Daily Revenue"
                            value={`₹${stats.revenueToday}`}
                            icon={IndianRupee}
                            className="bg-white border-l-4 border-l-green-500"
                        />
                        <StatsCard
                            title="Orders Today"
                            value={stats.ordersToday}
                            icon={ShoppingBag}
                            className="bg-white border-l-4 border-l-blue-500"
                        />
                        <StatsCard
                            title="Pending Orders"
                            value={stats.pending}
                            icon={Clock}
                            className="bg-white border-l-4 border-l-yellow-500"
                        />
                        <StatsCard
                            title="Cooking"
                            value={stats.cooking}
                            icon={ChefHat}
                            className="bg-white border-l-4 border-l-orange-500"
                        />
                        <StatsCard
                            title="Total Users"
                            value={stats.totalUsers}
                            icon={Users}
                            className="bg-white"
                        />
                        <StatsCard
                            title="Completed (Today)"
                            value={stats.completed}
                            icon={CheckCircle2}
                            className="bg-white"
                        />
                        <StatsCard
                            title="Cancelled (Today)"
                            value={stats.cancelled}
                            icon={XCircle}
                            className="bg-white"
                        />
                        <StatsCard
                            title="Top Selling Item"
                            value={stats.topItem}
                            icon={TrendingUp}
                            className="bg-white"
                        />
                    </div>
                )}

                {showWallet ? (
                    <AdminWalletPanel />
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                        <div className="lg:col-span-3">
                            {/* Filter Tabs */}
                            <div className="flex items-center gap-4 mb-6">
                                <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
                                    <button
                                        onClick={() => setFilter('active')}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === 'active'
                                            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow'
                                            : 'text-gray-600 dark:text-gray-400'
                                            }`}
                                    >
                                        Active Orders
                                    </button>
                                    <button
                                        onClick={() => setFilter('all')}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filter === 'all'
                                            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow'
                                            : 'text-gray-600 dark:text-gray-400'
                                            }`}
                                    >
                                        All Orders
                                    </button>
                                </div>

                                <Button variant="ghost" onClick={fetchData} className="ml-auto">
                                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                    Refresh
                                </Button>
                            </div>

                            {/* Orders Grid */}
                            {loading && !orders.length ? (
                                <div className="grid gap-4">
                                    {[...Array(3)].map((_, i) => (
                                        <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-6 animate-pulse">
                                            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4" />
                                            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2" />
                                            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                                        </div>
                                    ))}
                                </div>
                            ) : orders.length === 0 ? (
                                <Card className="text-center py-16">
                                    <div className="text-6xl mb-4">📋</div>
                                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                                        No orders yet
                                    </h3>
                                    <p className="text-gray-600 dark:text-gray-400">
                                        Orders will appear here when students place them
                                    </p>
                                </Card>
                            ) : (
                                <div className="grid gap-4">
                                    {orders.map((order) => (
                                        <OrderCard
                                            key={order.id}
                                            order={order}
                                            onUpdateStatus={updateOrderStatus}
                                            onUpdateTime={updateOrderTime}
                                            updating={updatingOrder === order.id}
                                            getActionButton={getActionButton}
                                            getNextStatus={getNextStatus}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="lg:col-span-1">
                            <ActivityFeed />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function OrderCard({
    order,
    onUpdateStatus,
    onUpdateTime,
    updating,
    getActionButton,
    getNextStatus
}: {
    order: Order;
    onUpdateStatus: (id: string, status: OrderStatus) => void;
    onUpdateTime: (id: string, time: Date) => void;
    updating: boolean;
    getActionButton: (status: OrderStatus) => { label: string; icon: React.ReactNode; color: string } | null;
    getNextStatus: (status: OrderStatus) => OrderStatus | null;
}) {
    const nextStatus = getNextStatus(order.status);
    const actionButton = getActionButton(order.status);
    const [isEditingTime, setIsEditingTime] = useState(false);
    const [newTimeStr, setNewTimeStr] = useState('');

    const handleEditTime = () => {
        const date = new Date(order.estimatedReadyTime);
        // Format for input type="datetime-local" (YYYY-MM-DDTHH:mm)
        // Adjust for local timezone offset if needed, but ISO slice usually gives UTC. 
        // Ideally we use a date library but native is fine for MVP admin.
        // Quick hack for local time string:
        const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
        const iso = local.toISOString().slice(0, 16);
        setNewTimeStr(iso);
        setIsEditingTime(true);
    };

    const saveTime = () => {
        if (newTimeStr) {
            onUpdateTime(order.id, new Date(newTimeStr));
        }
        setIsEditingTime(false);
    };

    return (
        <Card className="overflow-hidden">
            <div className="p-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between gap-4 mb-4">
                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white font-bold">
                            {order.studentDetails.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                                {order.id}
                            </h3>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <User className="w-3 h-3" />
                                {order.studentDetails.name}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <StatusBadge status={order.status} />
                        <span className="text-sm text-gray-500">
                            {formatDateTime(order.createdAt)}
                        </span>
                    </div>
                </div>

                {/* Student Details */}
                <div className="grid sm:grid-cols-3 gap-4 mb-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                    <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">{order.studentDetails.mobile}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 flex items-center justify-center font-bold text-gray-400 text-xs border border-gray-400 rounded-sm">ID</div>
                        <span className="text-sm">Roll: {order.studentDetails.rollNumber}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">Ready by:
                            {isEditingTime ? (
                                <div className="flex items-center gap-2">
                                    <input
                                        type="datetime-local"
                                        value={newTimeStr}
                                        onChange={(e) => setNewTimeStr(e.target.value)}
                                        className="text-xs p-1 border rounded"
                                    />
                                    <button onClick={saveTime} className="text-green-600 text-xs font-bold">Save</button>
                                    <button onClick={() => setIsEditingTime(false)} className="text-red-600 text-xs">Cancel</button>
                                </div>
                            ) : (
                                <>
                                    {formatDateTime(order.estimatedReadyTime)}
                                    <button onClick={handleEditTime} className="ml-2 text-blue-500 hover:underline text-xs">Edit</button>
                                </>
                            )}
                        </span>
                    </div>
                </div>

                {/* Items */}
                <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Items:</h4>
                    <div className="flex flex-wrap gap-2">
                        {order.items.map((item, i) => (
                            <span
                                key={i}
                                className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm"
                            >
                                {item.name} × {item.quantity}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                        <IndianRupee className="w-5 h-5 text-green-500" />
                        <span className="text-2xl font-bold text-gray-900 dark:text-white">
                            ₹{order.totalAmount}
                        </span>
                        <StatusBadge status={order.paymentStatus} size="sm" />
                    </div>

                    {nextStatus && actionButton && (
                        <Button
                            onClick={() => onUpdateStatus(order.id, nextStatus)}
                            isLoading={updating}
                            className={`${actionButton.color} hover:opacity-90`}
                        >
                            {actionButton.icon}
                            <span className="ml-2">{actionButton.label}</span>
                        </Button>
                    )}
                </div>
            </div>
        </Card>
    );
}
