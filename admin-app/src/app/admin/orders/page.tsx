
'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { OrderTable } from '@/components/admin/OrderTable'; // Ensure this matches filename
import { CheckCircle, Clock, ChefHat, RefreshCcw, Search, Filter } from 'lucide-react';
import { onNewOrder, onOrderStatusUpdate } from '@/lib/socket';
import { Order, OrderStatus } from '@/types';
import { Card } from '@/components/ui/Card'; // Ensure basic Card is available
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/lib/utils';

export default function AdminOrdersPage() {
    const [activeTab, setActiveTab] = useState<'live' | 'history'>('live');

    // Live Board State
    const [liveOrders, setLiveOrders] = useState<Order[]>([]);

    // History Table State
    const [historyOrders, setHistoryOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
    const [dateFilter, setDateFilter] = useState('');

    // Shared State
    const [prepTimeModal, setPrepTimeModal] = useState<{ open: boolean; orderId: string | null }>({ open: false, orderId: null });
    const [prepTimeInput, setPrepTimeInput] = useState(10);

    // Initial Fetch
    useEffect(() => {
        fetchLiveOrders();
        fetchHistoryOrders();

        // Socket Listeners
        const unsubNewOrder = onNewOrder((newOrder: any) => {
            // Update Live Board
            setLiveOrders(prev => {
                if (prev.find(o => o.id === newOrder.id)) return prev;
                return [newOrder, ...prev];
            });
            // Update History (if on first page)
            if (page === 1) fetchHistoryOrders();
        });

        const unsubStatusUpdate = onOrderStatusUpdate(({ orderId, status }: { orderId: string, status: OrderStatus }) => {
            setLiveOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
            // For history, we might need to refresh if the status change affects the filter
            // Simplest is to update if present in list
            setHistoryOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
        });

        return () => {
            unsubNewOrder();
            unsubStatusUpdate();
        };
    }, []);

    // Effect for History Filters
    useEffect(() => {
        fetchHistoryOrders();
    }, [page, search, statusFilter, dateFilter]);

    const fetchLiveOrders = async () => {
        try {
            const res = await api.get('/orders?active=true');
            if (res.data.success) {
                setLiveOrders(res.data.data);
            }
        } catch (error) {
            console.error('Failed to fetch live orders:', error);
        }
    };

    const fetchHistoryOrders = async () => {
        setLoading(true);
        try {
            let query = `/orders?page=${page}&limit=20`;
            if (search) query += `&search=${search}`;
            if (statusFilter !== 'ALL') query += `&status=${statusFilter}`;
            if (dateFilter) query += `&startDate=${dateFilter}`;

            const res = await api.get(query);
            if (res.data.success) {
                setHistoryOrders(res.data.data);
                setTotalPages(res.data.pagination.pages);
            }
        } catch (error) {
            console.error('Failed to fetch history orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = async (orderId: string, status: string, time?: number) => {
        try {
            const res = await api.patch(`/orders/${orderId}`, {
                status,
                estimatedReadyTime: time ? new Date(Date.now() + time * 60000).toISOString() : undefined,
                adminAdjustedTime: !!time
            });

            if (res.data.success) {
                const updatedOrder = res.data.data;
                // Update local state
                setLiveOrders(prev => prev.map(o => o.id === orderId ? updatedOrder : o));
                setHistoryOrders(prev => prev.map(o => o.id === orderId ? updatedOrder : o));
            }
        } catch (error) {
            console.error('Failed to update status:', error);
        }
    };

    const handleProcessOrder = (orderId: string) => {
        setPrepTimeModal({ open: true, orderId });
    };

    const confirmPrepTime = () => {
        if (prepTimeModal.orderId) {
            updateStatus(prepTimeModal.orderId, 'COOKING', prepTimeInput);
            setPrepTimeModal({ open: false, orderId: null });
        }
    };

    // Derived State for Live Board
    const sections = {
        New: liveOrders.filter(o => o.status === 'NEW'),
        Cooking: liveOrders.filter(o => o.status === 'COOKING'),
        Ready: liveOrders.filter(o => o.status === 'READY' || o.status === 'COMPLETED'),
    };

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Order Management</h1>
                    <div className="flex mt-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
                        <button
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'live' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}
                            onClick={() => setActiveTab('live')}
                        >Live Board</button>
                        <button
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'history' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}
                            onClick={() => setActiveTab('history')}
                        >Order History</button>
                    </div>
                </div>

                <Button variant="outline" onClick={() => { fetchLiveOrders(); fetchHistoryOrders(); }} size="sm">
                    <RefreshCcw className="w-4 h-4 mr-2" />
                    Refresh
                </Button>
            </div>

            {activeTab === 'live' ? (
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden">
                    {/* Live Columns code (reused) */}
                    <div className="flex flex-col bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 h-full">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse" />
                            <h2 className="font-bold text-gray-700 dark:text-gray-300">New Orders ({sections.New.length})</h2>
                        </div>
                        <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
                            {sections.New.map(order => (
                                <OrderCard
                                    key={order.id}
                                    order={order}
                                    action={
                                        <Button
                                            className="w-full bg-blue-600 hover:bg-blue-700 text-white mt-3"
                                            onClick={() => handleProcessOrder(order.id)}
                                        >
                                            Accept & Cook
                                        </Button>
                                    }
                                />
                            ))}
                            {sections.New.length === 0 && <p className="text-center text-gray-400 py-10">No new orders</p>}
                        </div>
                    </div>

                    <div className="flex flex-col bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4 border border-orange-200 dark:border-orange-800 h-full">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-3 h-3 bg-orange-500 rounded-full animate-spin-slow" />
                            <h2 className="font-bold text-gray-700 dark:text-gray-300">Cooking ({sections.Cooking.length})</h2>
                        </div>
                        <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
                            {sections.Cooking.map(order => (
                                <OrderCard
                                    key={order.id}
                                    order={order}
                                    action={
                                        <Button
                                            className="w-full bg-green-600 hover:bg-green-700 text-white mt-3"
                                            onClick={() => updateStatus(order.id, 'READY')}
                                        >
                                            <CheckCircle className="w-4 h-4 mr-2" />
                                            Mark Ready
                                        </Button>
                                    }
                                />
                            ))}
                            {sections.Cooking.length === 0 && <p className="text-center text-gray-400 py-10">No orders cooking</p>}
                        </div>
                    </div>

                    <div className="flex flex-col bg-green-50 dark:bg-green-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800 h-full">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-3 h-3 bg-green-500 rounded-full" />
                            <h2 className="font-bold text-gray-700 dark:text-gray-300">Ready / Completed ({sections.Ready.length})</h2>
                        </div>
                        <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
                            {sections.Ready.map(order => (
                                <OrderCard
                                    key={order.id}
                                    order={order}
                                    isCompleted={order.status === 'COMPLETED'}
                                    action={
                                        order.status === 'READY' ? (
                                            <Button
                                                className="w-full bg-gray-600 hover:bg-gray-700 text-white mt-3"
                                                onClick={() => updateStatus(order.id, 'COMPLETED')}
                                            >
                                                Mark Picked Up
                                            </Button>
                                        ) : undefined
                                    }
                                />
                            ))}
                            {sections.Ready.length === 0 && <p className="text-center text-gray-400 py-10">No ready orders</p>}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex flex-col gap-4">
                    {/* Filters */}
                    <Card className="p-4 grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search Order ID, Name, Phone..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm bg-gray-50 dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'ALL')}
                            className="px-4 py-2 border rounded-lg text-sm bg-gray-50 dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="NEW">New</option>
                            <option value="COOKING">Cooking</option>
                            <option value="READY">Ready</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="CANCELLED">Cancelled</option>
                        </select>
                        <input
                            type="date"
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            className="px-4 py-2 border rounded-lg text-sm bg-gray-50 dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </Card>

                    {/* Table */}
                    <div className="flex-1 overflow-auto">
                        <OrderTable
                            orders={historyOrders}
                            loading={loading}
                            page={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                            onViewOrder={(order) => console.log('View', order)}
                        />
                    </div>
                </div>
            )}

            {/* Prep Time Modal */}
            {prepTimeModal.open && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl w-full max-w-sm shadow-xl border dark:border-gray-700">
                        <h3 className="text-lg font-bold mb-4 dark:text-white">Set Preparation Time</h3>
                        <div className="flex gap-2 mb-6">
                            {[5, 10, 15, 20].map(time => (
                                <button
                                    key={time}
                                    onClick={() => setPrepTimeInput(time)}
                                    className={`px-4 py-2 rounded-lg border ${prepTimeInput === time ? 'bg-orange-100 border-orange-500 text-orange-700 dark:bg-orange-900/30' : 'bg-gray-50 border-gray-200 dark:bg-gray-700 dark:border-gray-600'}`}
                                >
                                    {time}m
                                </button>
                            ))}
                            <input
                                type="number"
                                value={prepTimeInput}
                                onChange={(e) => setPrepTimeInput(Number(e.target.value))}
                                className="w-16 px-2 border rounded-lg text-center dark:bg-gray-700 dark:text-white dark:border-gray-600"
                            />
                        </div>
                        <div className="flex gap-3">
                            <Button variant="outline" className="flex-1" onClick={() => setPrepTimeModal({ open: false, orderId: null })}>Cancel</Button>
                            <Button className="flex-1 bg-orange-600 text-white" onClick={confirmPrepTime}>Confirm</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function OrderCard({ order, action, isCompleted }: { order: Order; action?: React.ReactNode; isCompleted?: boolean }) {
    return (
        <Card className={`p-4 ${isCompleted ? 'opacity-70' : ''} hover:shadow-md transition-shadow dark:bg-gray-800 dark:border-gray-700`}>
            <div className="flex justify-between items-start mb-2">
                <div>
                    <span className="text-xs font-bold text-gray-500 uppercase">#{order.id.slice(-6).toUpperCase()}</span>
                    <h4 className="font-bold text-gray-900 dark:text-white">{order.studentDetails.name}</h4>
                </div>
                <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-gray-600 dark:text-gray-300">
                    {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
            </div>

            <div className="space-y-1 mb-3">
                {order.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm">
                        <span className="text-gray-700 dark:text-gray-300"> {item.quantity}x {item.name}</span>
                    </div>
                ))}
            </div>

            <div className="flex justify-between items-center text-sm border-t pt-2 border-gray-100 dark:border-gray-700">
                <span className="font-bold text-gray-900 dark:text-white">₹{order.totalAmount}</span>
                <span className="text-gray-500 uppercase text-xs">{order.paymentMethod}</span>
            </div>

            {order.estimatedReadyTime && !isCompleted && (
                <div className="mt-2 text-xs bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 px-2 py-1 rounded flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Est: {new Date(order.estimatedReadyTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
            )}

            {action}
        </Card>
    );
}
