'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { OrderItem, MenuItem } from '@/types';

interface CartContextType {
    items: OrderItem[];
    addToCart: (item: MenuItem) => void;
    removeFromCart: (menuItemId: string) => void;
    updateQuantity: (menuItemId: string, quantity: number) => void;
    clearCart: () => void;
    getCartCount: () => number;
    getCartTotal: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'saitm-canteen-cart';

export function CartProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<OrderItem[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // Load cart from localStorage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem(CART_STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed)) {
                    setItems(parsed);
                }
            }
        } catch (error) {
            console.error('[Cart] Failed to load from localStorage:', error);
        }
        setIsLoaded(true);
    }, []);

    // Save to localStorage whenever items change (but only after initial load)
    useEffect(() => {
        if (isLoaded) {
            try {
                localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
            } catch (error) {
                console.error('[Cart] Failed to save to localStorage:', error);
            }
        }
    }, [items, isLoaded]);

    const addToCart = useCallback((menuItem: MenuItem) => {
        setItems(prev => {
            const existing = prev.find(item => item.menuItemId === menuItem.id);
            if (existing) {
                // Increment quantity
                console.log('[Cart] Incrementing quantity for:', menuItem.name);
                return prev.map(item =>
                    item.menuItemId === menuItem.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            // Add new item
            console.log('[Cart] Adding new item:', menuItem.name);
            return [...prev, {
                menuItemId: menuItem.id,
                name: menuItem.name,
                price: menuItem.price,
                quantity: 1,
                prepTime: menuItem.prepTime,
            }];
        });
    }, []);

    const removeFromCart = useCallback((menuItemId: string) => {
        setItems(prev => prev.filter(item => item.menuItemId !== menuItemId));
    }, []);

    const updateQuantity = useCallback((menuItemId: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(menuItemId);
            return;
        }
        setItems(prev =>
            prev.map(item =>
                item.menuItemId === menuItemId
                    ? { ...item, quantity }
                    : item
            )
        );
    }, [removeFromCart]);

    const clearCart = useCallback(() => {
        setItems([]);
        try {
            localStorage.removeItem(CART_STORAGE_KEY);
        } catch (error) {
            console.error('[Cart] Failed to clear localStorage:', error);
        }
    }, []);

    const getCartCount = useCallback(() => {
        return items.reduce((sum, item) => sum + item.quantity, 0);
    }, [items]);

    const getCartTotal = useCallback(() => {
        return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    }, [items]);

    return (
        <CartContext.Provider value={{
            items,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            getCartCount,
            getCartTotal,
        }}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
}
