
'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Users, UserPlus, ShoppingBag, CreditCard } from 'lucide-react';
import { StatsCard } from '@/components/admin/StatsCard';

export default function UserAnalyticsPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await api.get('/analytics/users');
                if (res.data.success) {
                    setData(res.data.data);
                }
            } catch (error) {
                console.error('Failed to fetch user analytics:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) return <div className="p-8">Loading...</div>;
    if (!data) return <div className="p-8">Failed to load data</div>;

    return (
        <div className="p-6">
            <h1 className="text-2xl font-bold mb-6">User Analytics</h1>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatsCard
                    title="Total Users"
                    value={data.totalUsers}
                    icon={Users}
                />
                <StatsCard
                    title="Active Users"
                    value={data.activeUsers}
                    description="placed at least 1 order"
                    icon={ShoppingBag}
                />
                <StatsCard
                    title="New Users (Week)"
                    value={data.newUsersThisWeek}
                    icon={UserPlus}
                    className="border-green-500"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Top Spenders */}
                <Card className="p-6">
                    <h2 className="text-lg font-bold mb-4">Top 10 Spenders (All Time)</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left border-b text-gray-500">
                                    <th className="pb-3 font-medium">Customer</th>
                                    <th className="pb-3 font-medium">Orders</th>
                                    <th className="pb-3 font-medium">Total Spent</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {data.topSpenders.map((user: any, i: number) => (
                                    <tr key={i} className="hover:bg-gray-50">
                                        <td className="py-3">
                                            <div className="font-medium">{user.name}</div>
                                            <div className="text-xs text-gray-500">{user.mobile}</div>
                                        </td>
                                        <td className="py-3">{user.orderCount}</td>
                                        <td className="py-3 font-bold">₹{user.totalSpent}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                {/* Most Frequent */}
                <Card className="p-6">
                    <h2 className="text-lg font-bold mb-4">Most Frequent Customers</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left border-b text-gray-500">
                                    <th className="pb-3 font-medium">Customer</th>
                                    <th className="pb-3 font-medium">Orders Count</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {data.mostFrequentUsers.map((user: any, i: number) => (
                                    <tr key={i} className="hover:bg-gray-50">
                                        <td className="py-3">
                                            <div className="font-medium">{user.name}</div>
                                            <div className="text-xs text-gray-500">{user.mobile}</div>
                                        </td>
                                        <td className="py-3 font-bold">{user.orderCount}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </div>
    );
}
