'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Trash2, Plus, Minus, ArrowLeft, Bot, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

export default function CartPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const { items, removeFromCart, updateQuantity, clearCart, getCartTotal, getCartCount } = useCart();
    const [isPlacingOrder, setIsPlacingOrder] = useState(false);

    const total = getCartTotal();
    const count = getCartCount();

    const handlePlaceOrder = () => {
        if (!user) {
            router.push('/login');
            return;
        }

        // Build a cart summary message for the AI assistant
        const cartSummary = items
            .map(item => `${item.name} x${item.quantity}`)
            .join(', ');
        const message = `I have these items in my cart: ${cartSummary}. Total: ₹${total}. I'd like to place this order.`;

        // Navigate to home page with the cart message as a search param
        const encoded = encodeURIComponent(message);
        router.push(`/?cartOrder=${encoded}`);
    };

    if (authLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <div className="container-main py-6 max-w-2xl">
                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                    <Button variant="ghost" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <ShoppingCart className="w-6 h-6 text-orange-600" />
                        Your Cart
                        {count > 0 && (
                            <span className="text-sm font-medium bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                                {count} item{count !== 1 ? 's' : ''}
                            </span>
                        )}
                    </h1>
                </div>

                {items.length === 0 ? (
                    /* Empty Cart State */
                    <div className="text-center py-16">
                        <div className="bg-orange-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <ShoppingBag className="w-10 h-10 text-orange-600" />
                        </div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">
                            Your cart is empty
                        </h3>
                        <p className="text-gray-600 mb-6">
                            Add some delicious items from our menu!
                        </p>
                        <Button onClick={() => router.push('/menu')} className="bg-orange-600 hover:bg-orange-700 text-white">
                            Browse Menu
                        </Button>
                    </div>
                ) : (
                    <>
                        {/* Cart Items */}
                        <div className="space-y-3 mb-6">
                            {items.map((item) => (
                                <Card key={item.menuItemId} className="overflow-hidden">
                                    <div className="p-4 flex items-center gap-4">
                                        {/* Item Info */}
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-semibold text-gray-900 truncate">
                                                {item.name}
                                            </h3>
                                            <p className="text-sm text-gray-500">
                                                ₹{item.price} each
                                            </p>
                                        </div>

                                        {/* Quantity Controls */}
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                                                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors text-gray-700"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <span className="w-8 text-center font-bold text-gray-900">
                                                {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                                                className="w-8 h-8 rounded-full bg-orange-100 hover:bg-orange-200 flex items-center justify-center transition-colors text-orange-700"
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* Subtotal */}
                                        <div className="text-right w-20">
                                            <span className="font-bold text-gray-900">
                                                ₹{item.price * item.quantity}
                                            </span>
                                        </div>

                                        {/* Remove */}
                                        <button
                                            onClick={() => removeFromCart(item.menuItemId)}
                                            className="w-8 h-8 rounded-full hover:bg-red-50 flex items-center justify-center transition-colors text-gray-400 hover:text-red-500"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </Card>
                            ))}
                        </div>

                        {/* Clear Cart */}
                        <div className="flex justify-end mb-4">
                            <Button variant="ghost" size="sm" onClick={clearCart} className="text-red-500 hover:bg-red-50 hover:text-red-600">
                                <Trash2 className="w-4 h-4 mr-1" />
                                Clear Cart
                            </Button>
                        </div>

                        {/* Order Summary */}
                        <Card className="mb-6 shadow-lg">
                            <div className="p-6">
                                <h3 className="text-sm font-medium text-gray-500 mb-4">Order Summary</h3>
                                <div className="space-y-2">
                                    {items.map((item) => (
                                        <div key={item.menuItemId} className="flex justify-between text-sm">
                                            <span className="text-gray-700">
                                                {item.quantity}× {item.name}
                                            </span>
                                            <span className="text-gray-600">
                                                ₹{item.price * item.quantity}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
                                    <span className="text-lg font-semibold text-gray-900">Total</span>
                                    <span className="text-2xl font-bold text-orange-600">₹{total}</span>
                                </div>
                            </div>
                        </Card>

                        {/* Place Order Button */}
                        <Button
                            onClick={handlePlaceOrder}
                            disabled={isPlacingOrder}
                            className="w-full py-4 text-lg font-semibold bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white rounded-xl shadow-lg hover:shadow-xl transition-all"
                            size="lg"
                        >
                            <Bot className="w-5 h-5 mr-2" />
                            Place Order via AI Assistant
                        </Button>
                        <p className="text-center text-xs text-gray-500 mt-2">
                            Our AI assistant will confirm your order before placing it
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
