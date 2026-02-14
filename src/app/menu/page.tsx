'use client';

import { useState, useEffect } from 'react';
import { Search, Clock, IndianRupee, Flame, Leaf, Filter, ShoppingCart, Check } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MenuItem } from '@/types';
import { useCart } from '@/context/CartContext';

const categories = [
    { id: 'all', name: 'All', icon: '🍽️' },
    { id: 'Snacks', name: 'Snacks', icon: '🥟' },
    { id: 'South Indian', name: 'South Indian', icon: '🥘' },
    { id: 'North Indian', name: 'North Indian', icon: '🍛' },
    { id: 'Rice', name: 'Rice', icon: '🍚' },
    { id: 'Meals', name: 'Meals', icon: '🍱' },
    { id: 'Beverages', name: 'Beverages', icon: '☕' },
    { id: 'Street Food', name: 'Street Food', icon: '🌮' },
];

export default function MenuPage() {
    const [menu, setMenu] = useState<MenuItem[]>([]);
    const [filteredMenu, setFilteredMenu] = useState<MenuItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');

    useEffect(() => {
        fetchMenu();
    }, []);

    useEffect(() => {
        filterMenu();
    }, [menu, searchQuery, selectedCategory]);

    const fetchMenu = async () => {
        try {
            const response = await fetch('/api/menu');
            const data = await response.json();
            if (data.success) {
                setMenu(data.data);
            }
        } catch (error) {
            console.error('Error fetching menu:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterMenu = () => {
        let filtered = [...menu];

        // Filter by category
        if (selectedCategory !== 'all') {
            filtered = filtered.filter(item => item.category === selectedCategory);
        }

        // Filter by search
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(item =>
                item.name.toLowerCase().includes(query) ||
                item.description.toLowerCase().includes(query)
            );
        }

        setFilteredMenu(filtered);
    };

    return (
        <div className="py-8">
            <div className="container-main">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-3">
                        Our Menu
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 max-w-xl mx-auto">
                        Explore our delicious offerings. Fresh food prepared with love!
                    </p>
                </div>

                {/* Search and Filter */}
                <div className="mb-8 space-y-6">
                    {/* Search Bar */}
                    <div className="relative max-w-lg mx-auto">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search for food..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-red-500 shadow-lg transition-all"
                        />
                    </div>

                    {/* Category Pills */}
                    <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar justify-center flex-wrap">
                        {categories.map((category) => (
                            <button
                                key={category.id}
                                onClick={() => setSelectedCategory(category.id)}
                                className={`flex items-center gap-2 px-5 py-2.5 rounded-full whitespace-nowrap transition-all ${selectedCategory === category.id
                                    ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg'
                                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-red-500'
                                    }`}
                            >
                                <span>{category.icon}</span>
                                <span className="text-sm font-medium">{category.name}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Menu Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-4 animate-pulse">
                                <div className="h-40 bg-gray-200 dark:bg-gray-700 rounded-xl mb-4" />
                                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
                                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                            </div>
                        ))}
                    </div>
                ) : filteredMenu.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="text-6xl mb-4">🍽️</div>
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                            No items found
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400">
                            Try adjusting your search or filter
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredMenu.map((item) => (
                            <MenuCard key={item.id} item={item} />
                        ))}
                    </div>
                )}

                {/* Order CTA */}
                <div className="mt-12 text-center">
                    <Card className="inline-block p-8 max-w-lg">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                            Ready to Order?
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                            Use our AI assistant to place your order quickly and easily!
                        </p>
                        <Button size="lg" onClick={() => window.location.href = '/'}>
                            Start Ordering with AI
                        </Button>
                    </Card>
                </div>

                {/* Toast notification */}
                <CartToast />
            </div>
        </div>
    );
}

function MenuCard({ item }: { item: MenuItem }) {
    const { addToCart, items } = useCart();
    const [justAdded, setJustAdded] = useState(false);
    const cartItem = items.find(i => i.menuItemId === item.id);
    const quantity = cartItem?.quantity || 0;

    const handleAddToCart = () => {
        addToCart(item);
        setJustAdded(true);
        // Dispatch a custom event for the toast
        window.dispatchEvent(new CustomEvent('cart-item-added', { detail: item.name }));
        setTimeout(() => setJustAdded(false), 1500);
    };

    return (
        <Card className="overflow-hidden group hover:shadow-md transition-shadow">
            {/* Image Placeholder */}
            <div className="h-40 bg-gradient-to-br from-orange-100 to-red-100 dark:from-orange-900/30 dark:to-red-900/30 rounded-xl mb-4 flex items-center justify-center relative overflow-hidden">
                <span className="text-6xl group-hover:scale-110 transition-transform">
                    {getCategoryEmoji(item.category)}
                </span>

                {/* Badges */}
                <div className="absolute top-2 left-2 flex gap-2">
                    {item.available && (
                        <span className="px-2 py-1 bg-green-500 text-white text-xs font-medium rounded-full flex items-center gap-1">
                            <Leaf className="w-3 h-3" /> Available
                        </span>
                    )}
                </div>

                {/* Cart quantity badge */}
                {quantity > 0 && (
                    <div className="absolute top-2 right-2">
                        <span className="px-2 py-1 bg-orange-600 text-white text-xs font-bold rounded-full">
                            {quantity} in cart
                        </span>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="space-y-3">
                <div>
                    <span className="text-xs font-medium text-red-500 uppercase tracking-wide">
                        {item.category}
                    </span>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
                        {item.name}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                        {item.description}
                    </p>
                </div>

                {/* Price and Time */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-1 text-lg font-bold gradient-primary bg-clip-text text-transparent">
                        <IndianRupee className="w-4 h-4 text-red-500" />
                        {item.price}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                        <Clock className="w-4 h-4" />
                        {item.prepTime} min
                    </div>
                </div>

                {/* Add to Cart Button */}
                <button
                    onClick={handleAddToCart}
                    className={`w-full mt-2 py-2.5 px-4 font-medium rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${justAdded
                        ? 'bg-green-500 text-white'
                        : 'bg-gradient-to-r from-red-500 to-orange-500 text-white hover:shadow-lg hover:scale-[1.02]'
                        }`}
                >
                    {justAdded ? (
                        <><Check className="w-4 h-4" /> Added!</>
                    ) : (
                        <><ShoppingCart className="w-4 h-4" /> {quantity > 0 ? `Add More (${quantity})` : 'Add to Cart'}</>
                    )}
                </button>
            </div>
        </Card>
    );
}

function getCategoryEmoji(category: string): string {
    const emojis: Record<string, string> = {
        'Snacks': '🥟',
        'South Indian': '🥘',
        'North Indian': '🍛',
        'Rice': '🍚',
        'Meals': '🍱',
        'Beverages': '☕',
        'Street Food': '🌮',
    };
    return emojis[category] || '🍽️';
}

function CartToast() {
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        const handler = (e: Event) => {
            const name = (e as CustomEvent).detail;
            setMessage(`${name} added to cart!`);
            setTimeout(() => setMessage(null), 2500);
        };
        window.addEventListener('cart-item-added', handler);
        return () => window.removeEventListener('cart-item-added', handler);
    }, []);

    if (!message) return null;

    return (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
            <div className="bg-gray-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                    <Check className="w-4 h-4" />
                </div>
                <span className="font-medium">{message}</span>
            </div>
        </div>
    );
}
