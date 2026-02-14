'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Clock, CheckCircle2, ChefHat, Package, AlertCircle, Home, Phone, User, Timer } from 'lucide-react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Order, OrderStatus } from '@/types';
import { formatDateTime, formatPrice } from '@/lib/utils';

// Countdown Timer Component
function CountdownTimer({ targetTime }: { targetTime: string }) {
    const [timeLeft, setTimeLeft] = useState({ minutes: 0, seconds: 0, expired: false });

    useEffect(() => {
        const update = () => {
            const now = new Date().getTime();
            const target = new Date(targetTime).getTime();
            const diff = target - now;

            if (diff <= 0) {
                setTimeLeft({ minutes: 0, seconds: 0, expired: true });
                return;
            }

            const minutes = Math.floor(diff / 60000);
            const seconds = Math.floor((diff % 60000) / 1000);
            setTimeLeft({ minutes, seconds, expired: false });
        };

        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [targetTime]);

    if (timeLeft.expired) {
        return (
            <div className="text-center">
                <p className="text-lg font-bold text-green-600 animate-pulse">Should be ready now! 🎉</p>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center gap-3">
            <div className="text-center bg-white dark:bg-gray-800 rounded-xl px-4 py-2 shadow-sm border">
                <span className="text-3xl font-bold text-gray-900 dark:text-white font-mono">
                    {String(timeLeft.minutes).padStart(2, '0')}
                </span>
                <p className="text-xs text-gray-500 mt-0.5">min</p>
            </div>
            <span className="text-2xl font-bold text-gray-400">:</span>
            <div className="text-center bg-white dark:bg-gray-800 rounded-xl px-4 py-2 shadow-sm border">
                <span className="text-3xl font-bold text-gray-900 dark:text-white font-mono">
                    {String(timeLeft.seconds).padStart(2, '0')}
                </span>
                <p className="text-xs text-gray-500 mt-0.5">sec</p>
            </div>
        </div>
    );
}

const statusSteps: { status: OrderStatus; label: string; icon: React.ReactNode }[] = [
    { status: 'CONFIRMED', label: 'Confirmed', icon: <CheckCircle2 className="w-5 h-5" /> },
    { status: 'PREPARING', label: 'Preparing', icon: <ChefHat className="w-5 h-5" /> },
    { status: 'READY', label: 'Ready', icon: <Package className="w-5 h-5" /> },
    { status: 'COMPLETED', label: 'Completed', icon: <CheckCircle2 className="w-5 h-5" /> },
];

export default function TrackOrderPage() {
    const params = useParams();
    const orderId = params.orderId as string;

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (orderId) {
            fetchOrder();
            // Poll for updates every 5 seconds
            const interval = setInterval(fetchOrder, 5000);
            return () => clearInterval(interval);
        }
    }, [orderId]);

    const fetchOrder = async () => {
        try {
            const response = await fetch(`/api/orders/${orderId}`);
            const data = await response.json();

            if (data.success) {
                setOrder(data.data);
                setError(null);
            } else {
                setError(data.error || 'Order not found');
            }
        } catch (err) {
            setError('Failed to fetch order');
        } finally {
            setLoading(false);
        }
    };

    const getCurrentStepIndex = (status: OrderStatus) => {
        const index = statusSteps.findIndex(s => s.status === status);
        return index === -1 ? 0 : index;
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-400">Loading order...</p>
                </div>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center py-12">
                <div className="container-main max-w-lg">
                    <Card className="text-center py-12">
                        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                            Order Not Found
                        </h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            {error || "We couldn't find this order. Please check the order ID."}
                        </p>
                        <Link href="/">
                            <Button>
                                <Home className="w-4 h-4 mr-2" />
                                Go Home
                            </Button>
                        </Link>
                    </Card>
                </div>
            </div>
        );
    }

    const currentStep = getCurrentStepIndex(order.status);
    const isCompleted = order.status === 'COMPLETED';
    const isCancelled = order.status === 'CANCELLED';

    return (
        <div className="py-8">
            <div className="container-main max-w-2xl">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full gradient-primary mb-4">
                        {isCompleted ? (
                            <CheckCircle2 className="w-10 h-10 text-white" />
                        ) : (
                            <Package className="w-10 h-10 text-white" />
                        )}
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {isCompleted ? 'Order Completed!' : 'Track Your Order'}
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        Order ID: <span className="font-mono font-semibold">{order.id}</span>
                    </p>
                </div>

                {/* Status Timeline */}
                <Card className="mb-6 shadow-lg">
                    <div className="p-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-6">Order Status</h3>

                        <div className="relative">
                            {/* Progress Line */}
                            <div className="absolute left-6 top-0 h-full w-0.5 bg-gray-200 dark:bg-gray-700" />
                            <div
                                className="absolute left-6 top-0 w-0.5 bg-green-500 transition-all duration-500"
                                style={{ height: `${(currentStep / (statusSteps.length - 1)) * 100}%` }}
                            />

                            {/* Steps */}
                            <div className="space-y-8">
                                {statusSteps.map((step, index) => {
                                    const isActive = index === currentStep;
                                    const isPast = index < currentStep;

                                    return (
                                        <div key={step.status} className="relative flex items-start gap-4">
                                            <div className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center transition-all ${isPast || isActive
                                                ? 'bg-green-500 text-white'
                                                : 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                                                } ${isActive ? 'ring-4 ring-green-100 dark:ring-green-900' : ''}`}>
                                                {step.icon}
                                            </div>
                                            <div className="flex-1 pt-2">
                                                <p className={`font-medium ${isPast || isActive
                                                    ? 'text-gray-900 dark:text-white'
                                                    : 'text-gray-400'
                                                    }`}>
                                                    {step.label}
                                                </p>
                                                {isActive && !isCompleted && (
                                                    <p className="text-sm text-green-500 animate-pulse">
                                                        In progress...
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </Card>

                {/* Estimated Time */}
                {!isCompleted && !isCancelled && (
                    <Card className="mb-6 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-800">
                        <div className="p-6">
                            <div className="flex items-center gap-2 mb-4">
                                <Timer className="w-5 h-5 text-orange-500" />
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Time Remaining</p>
                            </div>
                            <CountdownTimer targetTime={order.estimatedReadyTime} />
                            <p className="text-xs text-gray-500 text-center mt-3">
                                Estimated ready at {formatDateTime(order.estimatedReadyTime)}
                            </p>
                        </div>
                    </Card>
                )}

                {/* Order Details */}
                <Card className="mb-6 shadow-lg">
                    <div className="p-6">
                        <h3 className="text-sm font-medium text-gray-500 mb-4">Order Details</h3>

                        {/* Student Info */}
                        <div className="flex flex-wrap gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                            <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-gray-400" />
                                <span className="text-sm">{order.studentDetails.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-gray-400" />
                                <span className="text-sm">{order.studentDetails.mobile}</span>
                            </div>
                        </div>

                        {/* Items */}
                        <div className="space-y-3 mb-6">
                            {order.items.map((item, index) => (
                                <div key={index} className="flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <span className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-sm font-medium">
                                            {item.quantity}×
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            {item.name}
                                        </span>
                                    </div>
                                    <span className="text-gray-600 dark:text-gray-400">
                                        {formatPrice(item.price * item.quantity)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Total */}
                        <div className="flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700">
                            <span className="text-lg font-semibold text-gray-900 dark:text-white">Total</span>
                            <span className="text-2xl font-bold gradient-primary bg-clip-text text-transparent">
                                {formatPrice(order.totalAmount)}
                            </span>
                        </div>
                    </div>
                </Card>

                {/* Actions */}
                <div className="flex gap-4">
                    <Link href="/" className="flex-1">
                        <Button variant="outline" className="w-full">
                            <Home className="w-4 h-4 mr-2" />
                            Home
                        </Button>
                    </Link>
                    <Link href="/menu" className="flex-1">
                        <Button className="w-full">
                            Order Again
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
