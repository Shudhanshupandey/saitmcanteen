'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CheckCircle2, Clock, ChefHat, Package, Star, X } from 'lucide-react';
import { joinOrderRoom, leaveOrderRoom, onOrderStatusUpdate, onOrderReadySoon } from '@/lib/socket';
import { Order, OrderStatus } from '@/types';
import { cn } from '@/lib/utils'; // Assuming cn exists

// Customizable Progress Component if not available
function ProgressBar({ value, className }: { value: number; className?: string }) {
    return (
        <div className={cn("h-2 w-full bg-secondary rounded-full overflow-hidden", className)}>
            <div
                className="h-full bg-primary transition-all duration-500 ease-in-out"
                style={{ width: `${value}%` }}
            />
        </div>
    );
}

interface OrderTrackerProps {
    orderId: string;
    onClose: () => void;
}

export default function OrderTracker({ orderId, onClose }: OrderTrackerProps) {
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [minutesLeft, setMinutesLeft] = useState<number | null>(null);
    const [alertMessage, setAlertMessage] = useState<string | null>(null);
    const [rating, setRating] = useState(0);
    const [isRatingSubmitting, setIsRatingSubmitting] = useState(false);
    const [ratingSubmitted, setRatingSubmitted] = useState(false);

    useEffect(() => {
        // Fetch initial order details
        fetchOrder();

        // Join socket room
        joinOrderRoom(orderId);

        // Listeners
        const unsubStatus = onOrderStatusUpdate(({ orderId: id, status }) => {
            if (id === orderId) {
                setOrder(prev => prev ? { ...prev, status: status as OrderStatus } : null);
            }
        });

        const unsubReady = onOrderReadySoon(({ orderId: id, minutesLeft }) => {
            if (id === orderId) {
                setMinutesLeft(minutesLeft);
                setAlertMessage(`Your order will be ready in about ${minutesLeft} minutes!`);
            }
        });

        return () => {
            unsubStatus();
            unsubReady();
            leaveOrderRoom(orderId);
        };
    }, [orderId]);

    const fetchOrder = async () => {
        try {
            const res = await fetch(`/api/orders/${orderId}`);
            const data = await res.json();
            if (data.success) {
                setOrder(data.data);
                // Check if already rated
                if (data.data.rating) {
                    setRating(data.data.rating);
                    setRatingSubmitted(true);
                }
            }
        } catch (error) {
            console.error('Failed to fetch order:', error);
        } finally {
            setLoading(false);
        }
    };

    const submitRating = async () => {
        if (rating === 0) return;
        setIsRatingSubmitting(true);
        try {
            await fetch(`/api/orders/${orderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rating }),
            });
            setRatingSubmitted(true);
        } catch (error) {
            console.error('Failed to submit rating:', error);
        } finally {
            setIsRatingSubmitting(false);
        }
    };

    if (loading) {
        return (
            <Card className="w-full max-w-md mx-auto animate-pulse">
                <CardContent className="p-6">
                    <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                    <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </CardContent>
            </Card>
        );
    }

    if (!order) return null;

    const getProgress = (status: OrderStatus) => {
        switch (status) {
            case 'PENDING': return 10;
            case 'CONFIRMED': return 30;
            case 'PREPARING': return 60;
            case 'READY': return 90;
            case 'COMPLETED': return 100;
            default: return 0;
        }
    };

    const getStatusInfo = (status: OrderStatus) => {
        switch (status) {
            case 'PENDING': return { label: 'Order Sent', icon: Clock, color: 'text-yellow-500' };
            case 'CONFIRMED': return { label: 'Confirmed', icon: CheckCircle2, color: 'text-blue-500' };
            case 'PREPARING': return { label: 'Preparing', icon: ChefHat, color: 'text-orange-500' };
            case 'READY': return { label: 'Ready for Pickup', icon: Package, color: 'text-green-500' };
            case 'COMPLETED': return { label: 'Completed', icon: CheckCircle2, color: 'text-gray-500' };
            default: return { label: 'Unknown', icon: Clock, color: 'text-gray-400' };
        }
    };

    const statusInfo = getStatusInfo(order.status);
    const StatusIcon = statusInfo.icon;

    return (
        <Card className="w-full max-w-md mx-auto shadow-lg border-2 border-orange-100 overflow-hidden">
            <div className="bg-orange-50 p-4 border-b border-orange-100 flex justify-between items-center">
                <div>
                    <h3 className="font-bold text-gray-900">Order #{orderId.slice(-6)}</h3>
                    <p className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                </div>
                <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-gray-500 hover:text-gray-900">
                    <X className="h-4 w-4" />
                </Button>
            </div>

            <CardContent className="p-6 space-y-6">
                {/* Status Indicator */}
                <div className="text-center">
                    <div className={`inline-flex p-3 rounded-full bg-white shadow-md mb-3 ${statusInfo.color}`}>
                        <StatusIcon className="w-8 h-8" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900">{statusInfo.label}</h2>
                    {alertMessage && (
                        <div className="mt-2 text-sm text-orange-600 bg-orange-50 px-3 py-1 rounded-full animate-pulse inline-block">
                            {alertMessage}
                        </div>
                    )}
                </div>

                {/* Progress Bar */}
                <div className="space-y-2">
                    <div className="flex justify-between text-xs text-gray-500 font-medium">
                        <span>Ordered</span>
                        <span>Preparing</span>
                        <span>Ready</span>
                    </div>
                    <ProgressBar value={getProgress(order.status)} className="h-3 bg-gray-100" />
                </div>

                {/* Estimated Time */}
                {order.status !== 'COMPLETED' && order.status !== 'READY' && order.status !== 'CANCELLED' && (
                    <div className="text-center bg-gray-50 rounded-lg p-3">
                        <p className="text-sm text-gray-500 mb-1">Estimated Ready Time</p>
                        <p className="text-2xl font-bold text-gray-900">
                            {new Date(order.estimatedReadyTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                    </div>
                )}

                {/* Order Summary */}
                <div className="border-t pt-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Order Summary</h4>
                    <ul className="text-sm space-y-1">
                        {order.items.map((item, i) => (
                            <li key={i} className="flex justify-between text-gray-600">
                                <span>{item.quantity}x {item.name}</span>
                                <span>₹{item.price * item.quantity}</span>
                            </li>
                        ))}
                    </ul>
                    <div className="flex justify-between font-bold text-gray-900 mt-3 pt-2 border-t border-dashed">
                        <span>Total</span>
                        <span>₹{order.totalAmount}</span>
                    </div>
                </div>

                {/* Rating (Only shown when Completed) */}
                {order.status === 'COMPLETED' && (
                    <div className="text-center pt-2 animate-in fade-in">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">Rate your experience</h4>
                        <div className="flex justify-center gap-2 mb-4">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    onClick={() => !ratingSubmitted && setRating(star)}
                                    disabled={ratingSubmitted}
                                    className={`transition-all ${rating >= star ? 'text-yellow-400 scale-110' : 'text-gray-300 hover:text-yellow-200'}`}
                                >
                                    <Star className="w-8 h-8 fill-current" />
                                </button>
                            ))}
                        </div>
                        {!ratingSubmitted ? (
                            <Button
                                onClick={submitRating}
                                disabled={rating === 0 || isRatingSubmitting}
                                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                            >
                                {isRatingSubmitting ? 'Submitting...' : 'Submit Review'}
                            </Button>
                        ) : (
                            <p className="text-green-600 font-medium">Thank you for your feedback! ⭐</p>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
