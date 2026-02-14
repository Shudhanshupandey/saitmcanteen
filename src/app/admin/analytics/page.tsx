'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    ArrowLeft,
    TrendingUp,
    IndianRupee,
    ShoppingBag,
    Clock,
    BarChart3,
    PieChart
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { AnalyticsData } from '@/types';

type Period = 'today' | 'week' | 'month' | 'year';

export default function AnalyticsPage() {
    const router = useRouter();
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState<Period>('today');

    useEffect(() => {
        fetchAnalytics();
    }, [period]);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const response = await fetch(`/api/admin/analytics?period=${period}`);
            const data = await response.json();
            if (data.success) {
                setAnalytics(data.data);
            }
        } catch (error) {
            console.error('Error fetching analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    const periods: { value: Period; label: string }[] = [
        { value: 'today', label: 'Today' },
        { value: 'week', label: 'Last 7 Days' },
        { value: 'month', label: 'Last 30 Days' },
        { value: 'year', label: 'Last Year' },
    ];

    return (
        <div className="py-6">
            <div className="container-main">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" onClick={() => router.push('/admin/dashboard')}>
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back
                        </Button>
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                                Analytics
                            </h1>
                            <p className="text-gray-600 dark:text-gray-400 mt-1">
                                Sales and performance insights
                            </p>
                        </div>
                    </div>
                </div>

                {/* Period Selector */}
                <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
                    {periods.map((p) => (
                        <button
                            key={p.value}
                            onClick={() => setPeriod(p.value)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${period === p.value
                                ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg'
                                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-red-500'
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="grid gap-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl p-6 animate-pulse">
                                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4" />
                                    <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                                </div>
                            ))}
                        </div>
                    </div>
                ) : analytics ? (
                    <>
                        {/* Stats Overview */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                            <StatCard
                                title="Total Sales"
                                value={`₹${analytics.totalSales.toLocaleString()}`}
                                icon={<IndianRupee className="w-6 h-6" />}
                                trend="+12%"
                                color="text-green-500"
                                bgColor="bg-green-50 dark:bg-green-900/20"
                            />
                            <StatCard
                                title="Total Orders"
                                value={analytics.totalOrders.toString()}
                                icon={<ShoppingBag className="w-6 h-6" />}
                                trend="+8%"
                                color="text-blue-500"
                                bgColor="bg-blue-50 dark:bg-blue-900/20"
                            />
                            <StatCard
                                title="Avg. Order Value"
                                value={`₹${analytics.totalOrders > 0 ? Math.round(analytics.totalSales / analytics.totalOrders) : 0}`}
                                icon={<TrendingUp className="w-6 h-6" />}
                                trend="+5%"
                                color="text-purple-500"
                                bgColor="bg-purple-50 dark:bg-purple-900/20"
                            />
                            <StatCard
                                title="Peak Hour"
                                value={analytics.peakHours[0]?.hour || 'N/A'}
                                icon={<Clock className="w-6 h-6" />}
                                subtitle={`${analytics.peakHours[0]?.orders || 0} orders`}
                                color="text-orange-500"
                                bgColor="bg-orange-50 dark:bg-orange-900/20"
                            />
                        </div>

                        {/* Charts Section */}
                        <div className="grid lg:grid-cols-2 gap-6">
                            {/* Top Items */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <BarChart3 className="w-5 h-5 text-red-500" />
                                        Top Selling Items
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {analytics.topItems.slice(0, 5).map((item, index) => (
                                            <div key={item.name} className="flex items-center gap-4">
                                                <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-white text-sm font-bold">
                                                    {index + 1}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="font-medium text-gray-900 dark:text-white">
                                                            {item.name}
                                                        </span>
                                                        <span className="text-sm text-gray-500">
                                                            {item.count} sold
                                                        </span>
                                                    </div>
                                                    <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full gradient-primary rounded-full"
                                                            style={{
                                                                width: `${(item.count / (analytics.topItems[0]?.count || 1)) * 100}%`
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <span className="font-semibold text-green-500">
                                                        ₹{item.revenue.toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Peak Hours */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <PieChart className="w-5 h-5 text-orange-500" />
                                        Peak Ordering Hours
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {analytics.peakHours.slice(0, 6).map((hour) => (
                                            <div key={hour.hour} className="flex items-center gap-4">
                                                <div className="w-16 text-sm font-medium text-gray-600 dark:text-gray-400">
                                                    {hour.hour}
                                                </div>
                                                <div className="flex-1 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden relative">
                                                    <div
                                                        className="h-full bg-gradient-to-r from-orange-400 to-red-500 rounded-lg flex items-center justify-end pr-2"
                                                        style={{
                                                            width: `${(hour.orders / (analytics.peakHours[0]?.orders || 1)) * 100}%`
                                                        }}
                                                    >
                                                        <span className="text-xs font-medium text-white">
                                                            {hour.orders}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Revenue by Item (Table) */}
                        <Card className="mt-6">
                            <CardHeader>
                                <CardTitle>Revenue Breakdown</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b border-gray-200 dark:border-gray-700">
                                                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Item</th>
                                                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Quantity Sold</th>
                                                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Revenue</th>
                                                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">% of Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {analytics.topItems.map((item) => (
                                                <tr key={item.name} className="border-b border-gray-100 dark:border-gray-800">
                                                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                                                        {item.name}
                                                    </td>
                                                    <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">
                                                        {item.count}
                                                    </td>
                                                    <td className="py-3 px-4 text-right font-medium text-green-500">
                                                        ₹{item.revenue.toLocaleString()}
                                                    </td>
                                                    <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">
                                                        {analytics.totalSales > 0
                                                            ? ((item.revenue / analytics.totalSales) * 100).toFixed(1)
                                                            : 0}%
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    </>
                ) : (
                    <Card className="text-center py-16">
                        <div className="text-6xl mb-4">📊</div>
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                            No data available
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400">
                            Analytics will appear once orders are placed
                        </p>
                    </Card>
                )}
            </div>
        </div>
    );
}

function StatCard({
    title,
    value,
    icon,
    trend,
    subtitle,
    color,
    bgColor
}: {
    title: string;
    value: string;
    icon: React.ReactNode;
    trend?: string;
    subtitle?: string;
    color: string;
    bgColor: string;
}) {
    return (
        <Card className="overflow-hidden">
            <CardContent className="p-6">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{title}</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
                        {trend && (
                            <p className="text-sm text-green-500 flex items-center gap-1 mt-1">
                                <TrendingUp className="w-3 h-3" />
                                {trend} vs last period
                            </p>
                        )}
                        {subtitle && (
                            <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
                        )}
                    </div>
                    <div className={`p-3 rounded-xl ${bgColor} ${color}`}>
                        {icon}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
