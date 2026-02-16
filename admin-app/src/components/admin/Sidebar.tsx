'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    PlusCircle,
    List,
    ShoppingBag,
    LogOut,
    UtensilsCrossed
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

interface SidebarProps {
    className?: string;
}

export default function AdminSidebar({ className }: SidebarProps) {
    const pathname = usePathname();

    const navItems = [
        {
            title: 'Dashboard',
            href: '/admin',
            icon: LayoutDashboard
        },
        {
            title: 'Orders',
            href: '/admin/orders',
            icon: ShoppingBag
        },
        {
            title: 'Menu Items',
            href: '/admin/menu',
            icon: List
        }
    ];

    return (
        <div className={cn("flex flex-col h-screen border-r bg-slate-900 text-white w-64", className)}>
            <div className="p-6 border-b border-slate-800">
                <Link href="/admin" className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white">
                        <UtensilsCrossed className="h-5 w-5" />
                    </div>
                    <span className="text-xl font-bold tracking-tight">
                        Admin<span className="text-orange-500">Panel</span>
                    </span>
                </Link>
            </div>

            <nav className="flex-1 p-4 space-y-2">
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                                isActive
                                    ? "bg-orange-600 text-white shadow-md"
                                    : "text-slate-400 hover:text-white hover:bg-slate-800"
                            )}
                        >
                            <item.icon className="w-5 h-5" />
                            {item.title}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-slate-800">
                <Button
                    variant="ghost"
                    className="w-full justify-start text-slate-400 hover:text-red-400 hover:bg-slate-800"
                    onClick={() => {
                        localStorage.removeItem('admin_token');
                        localStorage.removeItem('admin_user');
                        window.location.href = '/';
                    }}
                >
                    <LogOut className="w-5 h-5 mr-3" />
                    Exit Admin
                </Button>
            </div>
        </div>
    );
}
