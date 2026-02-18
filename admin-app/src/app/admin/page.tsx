'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { ShoppingBag, Users, DollarSign, Clock } from 'lucide-react';

interface DashboardStats {
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
}

export default function AdminDashboard() {
    const [stats, setStats] = useState<DashboardStats>({
        totalOrders: 0,
        totalRevenue: 0,
        pendingOrders: 0,
        completedOrders: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        try {
            const res = await api.get('/orders');
            if (res.data.success) {
                const orders = res.data.data;
                const totalRevenue = orders.reduce((sum: number, order: any) => sum + order.totalAmount, 0);
                const pending = orders.filter((o: any) => ['NEW', 'COOKING', 'READY'].includes(o.status)).length;
                const completed = orders.filter((o: any) => o.status === 'COMPLETED').length;

                setStats({
                    totalOrders: orders.length,
                    totalRevenue,
                    pendingOrders: pending,
                    completedOrders: completed
                });
            }
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const statCards = [
        { title: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-green-600', bg: 'bg-green-100' },
        { title: 'Total Orders', value: stats.totalOrders, icon: ShoppingBag, color: 'text-blue-600', bg: 'bg-blue-100' },
        { title: 'Active Orders', value: stats.pendingOrders, icon: Clock, color: 'text-orange-600', bg: 'bg-orange-100' },
        { title: 'Completed', value: stats.completedOrders, icon: Users, color: 'text-purple-600', bg: 'bg-purple-100' },
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((stat, index) => (
                    <Card key={index} className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                                <p className="text-2xl font-bold text-gray-900 mt-1">{loading ? '...' : stat.value}</p>
                            </div>
                            <div className={`p-3 rounded-full ${stat.bg}`}>
                                <stat.icon className={`w-6 h-6 ${stat.color}`} />
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="p-6">
                    <h2 className="text-lg font-bold mb-4">Recent Activity</h2>
                    <p className="text-gray-500">Feature coming soon...</p>
                </Card>
                <Card className="p-6">
                    <h2 className="text-lg font-bold mb-4">Popular Items</h2>
                    <p className="text-gray-500">Feature coming soon...</p>
                </Card>
            </div>
        </div>
    );
}
