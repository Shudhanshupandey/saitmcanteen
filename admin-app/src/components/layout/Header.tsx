'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, UtensilsCrossed, Settings, Wallet, User, Menu, ShoppingCart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

export default function Header() {
    const pathname = usePathname();
    const isAdmin = pathname?.startsWith('/admin');
    const { user, logout } = useAuth();
    const { getCartCount } = useCart();
    const cartCount = getCartCount();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <header className="sticky top-0 z-50 w-full border-b bg-white">
            <div className="container-main flex h-16 items-center justify-between">
                {/* Logo Section */}
                <Link href="/" className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <UtensilsCrossed className="h-5 w-5" />
                    </div>
                    <span className="text-lg font-bold tracking-tight text-primary">
                        SAITM<span className="text-orange-600">Canteen</span>
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <nav className="hidden md:flex items-center gap-6">
                    <Link
                        href="/"
                        className={cn(
                            "text-sm font-medium transition-colors hover:text-primary",
                            pathname === "/" ? "text-primary" : "text-muted-foreground"
                        )}
                    >
                        Home
                    </Link>
                    <Link
                        href="/menu"
                        className={cn(
                            "text-sm font-medium transition-colors hover:text-primary",
                            pathname === "/menu" ? "text-primary" : "text-muted-foreground"
                        )}
                    >
                        Menu
                    </Link>
                    {user && (
                        <>
                            <Link
                                href="/orders"
                                className={cn(
                                    "text-sm font-medium transition-colors hover:text-primary",
                                    pathname === "/orders" ? "text-primary" : "text-muted-foreground"
                                )}
                            >
                                Orders
                            </Link>
                            <Link
                                href="/wallet"
                                className={cn(
                                    "flex items-center gap-2 text-sm font-medium transition-colors hover:text-primary",
                                    pathname === "/wallet" ? "text-primary" : "text-muted-foreground"
                                )}
                            >
                                <Wallet className="h-4 w-4" />
                                Wallet
                                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-600">
                                    ₹{user.walletBalance}
                                </span>
                            </Link>
                        </>
                    )}
                </nav>

                {/* Right Actions */}
                <div className="flex items-center gap-4">
                    {user ? (
                        <div className="hidden md:flex items-center gap-4">
                            <span className="text-sm font-medium text-slate-700">
                                Hi, {user.name.split(' ')[0]}
                            </span>
                            <Button variant="ghost" size="sm" onClick={() => logout()}>
                                Logout
                            </Button>
                        </div>
                    ) : (
                        <div className="hidden md:flex items-center gap-2">
                            <Link href="/login">
                                <Button variant="ghost" size="sm">Login</Button>
                            </Link>
                            <Link href="/signup">
                                <Button size="sm" className="bg-orange-600 hover:bg-orange-700 text-white">
                                    Sign Up
                                </Button>
                            </Link>
                        </div>
                    )}

                    {/* Cart Icon */}
                    <Link href="/cart">
                        <Button variant="ghost" size="icon" className="relative">
                            <ShoppingCart className="h-5 w-5" />
                            {cartCount > 0 && (
                                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-orange-600 text-white text-xs flex items-center justify-center font-bold animate-in zoom-in duration-200">
                                    {cartCount}
                                </span>
                            )}
                            <span className="sr-only">Cart</span>
                        </Button>
                    </Link>

                    <Link href="/admin">
                        <Button variant="ghost" size="icon" className={cn(isAdmin && "text-orange-600 bg-orange-50")}>
                            <Settings className="h-5 w-5" />
                            <span className="sr-only">Admin Panel</span>
                        </Button>
                    </Link>

                    {/* Mobile Menu Toggle */}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="md:hidden"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                    >
                        <Menu className="h-6 w-6" />
                        <span className="sr-only">Menu</span>
                    </Button>
                </div>
            </div>

            {/* Mobile Menu (Simple implementation) */}
            {isMenuOpen && (
                <div className="md:hidden border-t p-4 bg-white space-y-4">
                    <nav className="flex flex-col gap-4">
                        <Link href="/" onClick={() => setIsMenuOpen(false)}>Home</Link>
                        <Link href="/menu" onClick={() => setIsMenuOpen(false)}>Menu</Link>
                        {user ? (
                            <>
                                <Link href="/orders" onClick={() => setIsMenuOpen(false)}>Orders</Link>
                                <Link href="/wallet" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-2">
                                    Wallet <span className="font-bold">₹{user.walletBalance}</span>
                                </Link>
                                <div className="pt-2 border-t">
                                    <div className="text-sm text-gray-500 mb-2">Signed in as {user.name}</div>
                                    <Button size="sm" variant="outline" onClick={() => { logout(); setIsMenuOpen(false); }}>
                                        Logout
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <div className="flex gap-2 pt-2 border-t">
                                <Link href="/login" className="flex-1" onClick={() => setIsMenuOpen(false)}>
                                    <Button variant="outline" className="w-full">Login</Button>
                                </Link>
                                <Link href="/signup" className="flex-1" onClick={() => setIsMenuOpen(false)}>
                                    <Button className="w-full bg-orange-600 text-white">Sign Up</Button>
                                </Link>
                            </div>
                        )}
                    </nav>
                </div>
            )}
        </header>
    );
}
