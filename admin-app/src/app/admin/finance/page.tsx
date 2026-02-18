
'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { IndianRupee, ArrowUpRight, ArrowDownLeft, FileText, Download } from 'lucide-react';
import { StatsCard } from '@/components/admin/StatsCard';
import { Button } from '@/components/ui/Button';

export default function FinancialPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/analytics/finance');
                if (res.data.success) {
                    setData(res.data.data);
                }
            } catch (error) {
                console.error('Failed to fetch financial stats:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const handleExportReport = async () => {
        // In a real app, this might call an API to generate a PDF/CSV
        // For now, we'll just download the order data as CSV
        try {
            const res = await api.get('/orders?limit=1000'); // Get last 1000 orders
            if (res.data.success) {
                const orders = res.data.data;

                // Convert to CSV
                const headers = ['Order ID', 'Date', 'Customer', 'Mobile', 'Items', 'Total', 'Payment', 'Status'];
                const csvRows = [headers.join(',')];

                orders.forEach((order: any) => {
                    const row = [
                        order.id,
                        new Date(order.createdAt).toLocaleDateString(),
                        `"${order.studentDetails.name}"`,
                        order.studentDetails.mobile,
                        `"${order.items.map((i: any) => `${i.quantity}x ${i.name}`).join('; ')}"`,
                        order.totalAmount,
                        order.paymentMethod,
                        order.status
                    ];
                    csvRows.push(row.join(','));
                });

                const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `finance_report_${new Date().toISOString().split('T')[0]}.csv`;
                a.click();
            }
        } catch (error) {
            console.error('Export failed:', error);
            alert('Failed to export report');
        }
    };

    if (loading) return <div className="p-8">Loading...</div>;
    if (!data) return <div className="p-8">Failed to load data</div>;

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Financial Control</h1>
                <Button onClick={handleExportReport} className="bg-blue-600 text-white">
                    <Download className="w-4 h-4 mr-2" />
                    Export Report (CSV)
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatsCard
                    title="Total Revenue (Lifetime)"
                    value={`₹${data.totalRevenue}`}
                    icon={IndianRupee}
                    className="border-green-500"
                />
                <StatsCard
                    title="Wallet Transactions"
                    value={data.totalWalletTransactions}
                    icon={FileText}
                />
                <StatsCard
                    title="Total Wallet Credit"
                    value={`₹${data.totalWalletCredit}`}
                    icon={ArrowUpRight}
                    className="bg-green-50 dark:bg-green-900/10"
                />
                <StatsCard
                    title="Total Wallet Debit"
                    value={`₹${data.totalWalletDebit}`}
                    icon={ArrowDownLeft}
                    className="bg-red-50 dark:bg-red-900/10"
                />
            </div>

            {/* Hint for future features */}
            <Card className="p-8 text-center bg-gray-50 border-dashed border-2 border-gray-300 dark:bg-gray-800 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400">Detailed Transaction Logs</h3>
                <p className="text-sm text-gray-400 mt-2">Coming soon: Full ledger view with filtering by transaction type.</p>
            </Card>
        </div>
    );
}
