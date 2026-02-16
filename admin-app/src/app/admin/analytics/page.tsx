
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw, Calendar, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { RevenueChart, OrdersBarChart } from '@/components/admin/charts/RevenueChart';
import { ItemPerformanceChart } from '@/components/admin/charts/ItemPerformanceChart';
import api from '@/lib/api';

export default function AnalyticsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [revenueData, setRevenueData] = useState([]);
    const [itemData, setItemData] = useState([]);
    const [days, setDays] = useState(7);

    useEffect(() => {
        fetchData();
    }, [days]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [revenueRes, itemsRes] = await Promise.all([
                api.get(`/analytics/revenue?days=${days}`),
                api.get('/analytics/items?limit=5')
            ]);

            if (revenueRes.data.success) {
                setRevenueData(revenueRes.data.data);
            }
            if (itemsRes.data.success) {
                setItemData(itemsRes.data.data);
            }
        } catch (error) {
            console.error('Error fetching analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="py-6 min-h-screen bg-gray-50 dark:bg-gray-900">
            <div className="container-main">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" onClick={() => router.back()}>
                            <ArrowLeft className="w-4 h-4" />
                        </Button>
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                                Analytics
                            </h1>
                            <p className="text-gray-600 dark:text-gray-400 mt-1">
                                Performance metrics and sales insights
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700">
                            <button
                                onClick={() => setDays(7)}
                                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${days === 7
                                        ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                                        : 'text-gray-500 hover:text-gray-900 dark:text-gray-400'
                                    }`}
                            >
                                7 Days
                            </button>
                            <button
                                onClick={() => setDays(30)}
                                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${days === 30
                                        ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                                        : 'text-gray-500 hover:text-gray-900 dark:text-gray-400'
                                    }`}
                            >
                                30 Days
                            </button>
                        </div>
                        <Button variant="outline" onClick={fetchData}>
                            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                        </Button>
                    </div>
                </div>

                {loading && !revenueData.length ? (
                    <div className="grid gap-6">
                        <div className="h-96 bg-gray-200 dark:bg-gray-800 rounded-xl animate-pulse" />
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="h-80 bg-gray-200 dark:bg-gray-800 rounded-xl animate-pulse" />
                            <div className="h-80 bg-gray-200 dark:bg-gray-800 rounded-xl animate-pulse" />
                        </div>
                    </div>
                ) : (
                    <div className="grid gap-6">
                        {/* Revenue Line Chart */}
                        <div className="grid grid-cols-1">
                            <RevenueChart data={revenueData} />
                        </div>

                        {/* Secondary Charts */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <OrdersBarChart data={revenueData} />
                            <ItemPerformanceChart data={itemData} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
