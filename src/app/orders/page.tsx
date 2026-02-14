'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Clock, ShoppingBag, Utensils, MapPin } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';

interface Order {
    id: string;
    items: { name: string; quantity: number; price: number }[];
    totalAmount: number;
    status: string;
    createdAt: string;
    estimatedReadyTime: string;
}

export default function OrdersPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/login');
            return;
        }

        if (user) {
            fetchOrders();
        }
    }, [user, authLoading]);

    const fetchOrders = async () => {
        try {
            const res = await fetch('/api/orders/user');
            const data = await res.json();
            if (data.success) {
                setOrders(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch orders:', error);
        } finally {
            setLoading(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="min-h-screen pt-20 flex justify-center">
                <div className="animate-pulse flex flex-col gap-4 w-full max-w-2xl px-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-32 bg-gray-200 dark:bg-gray-800 rounded-xl" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
            <div className="container-main py-6">
                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                    <Button variant="ghost" size="sm" onClick={() => router.push('/')}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Your Orders
                    </h1>
                </div>

                {orders.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="bg-orange-100 dark:bg-orange-900/20 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <ShoppingBag className="w-10 h-10 text-orange-600 dark:text-orange-400" />
                        </div>
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                            No orders yet
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            Start ordering delicious food from the canteen!
                        </p>
                        <Button onClick={() => router.push('/')} className="gradient-primary text-white">
                            Browse Menu
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4 max-w-2xl mx-auto">
                        {orders.map((order) => (
                            <Card key={order.id} className="overflow-hidden">
                                <div className="p-4 sm:p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-gray-900 dark:text-white">
                                                    Order #{order.id}
                                                </span>
                                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getStatusColor(order.status)}`}>
                                                    {order.status}
                                                </span>
                                            </div>
                                            <div className="text-sm text-gray-500 flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {new Date(order.createdAt).toLocaleString()}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="font-bold text-gray-900 dark:text-white">
                                                ₹{order.totalAmount}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="border-t border-gray-100 dark:border-gray-800 pt-4 space-y-2">
                                        {order.items.map((item, idx) => (
                                            <div key={idx} className="flex justify-between text-sm">
                                                <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                                                    <Utensils className="w-3 h-3 text-gray-400" />
                                                    <span>{item.quantity}x {item.name}</span>
                                                </div>
                                                <span className="text-gray-600 dark:text-gray-400">
                                                    ₹{item.price * item.quantity}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
                                        <div className="mt-4 space-y-3">
                                            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
                                                <Clock className="w-4 h-4" />
                                                <span>
                                                    Estimated Ready: {new Date(order.estimatedReadyTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                            <Link href={`/track/${order.id}`}>
                                                <Button size="sm" className="w-full bg-orange-600 hover:bg-orange-700 text-white">
                                                    <MapPin className="w-4 h-4 mr-1" />
                                                    Track Order
                                                </Button>
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function getStatusColor(status: string) {
    switch (status) {
        case 'PENDING': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
        case 'CONFIRMED': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
        case 'PREPARING': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
        case 'READY': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
        case 'COMPLETED': return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400';
        case 'CANCELLED': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
        default: return 'bg-gray-100 text-gray-600';
    }
}
