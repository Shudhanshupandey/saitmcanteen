
'use client';

import { Order, OrderStatus } from '@/types';
import { formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Edit, Eye } from 'lucide-react';

interface OrderTableProps {
    orders: Order[];
    loading: boolean;
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onViewOrder: (order: Order) => void;
}

export function OrderTable({ orders, loading, page, totalPages, onPageChange, onViewOrder }: OrderTableProps) {
    if (loading) {
        return <div className="p-8 text-center text-gray-500">Loading orders...</div>;
    }

    if (orders.length === 0) {
        return <div className="p-8 text-center text-gray-500">No orders found matching your filters.</div>;
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                        <tr>
                            <th className="px-6 py-3">Order ID</th>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">Customer</th>
                            <th className="px-6 py-3">Items</th>
                            <th className="px-6 py-3">Total</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orders.map((order) => (
                            <tr key={order.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                                    #{order.id.slice(-6).toUpperCase()}
                                </td>
                                <td className="px-6 py-4">
                                    {formatDateTime(order.createdAt)}
                                </td>
                                <td className="px-6 py-4">
                                    <div>{order.studentDetails.name}</div>
                                    <div className="text-xs text-gray-500">{order.studentDetails.mobile}</div>
                                </td>
                                <td className="px-6 py-4">
                                    {order.items.length} items
                                </td>
                                <td className="px-6 py-4">
                                    ₹{order.totalAmount}
                                </td>
                                <td className="px-6 py-4">
                                    <StatusBadge status={order.status} size="sm" />
                                </td>
                                <td className="px-6 py-4">
                                    <Button variant="ghost" size="sm" onClick={() => onViewOrder(order)}>
                                        <Eye className="w-4 h-4" />
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-700">
                <span className="text-sm text-gray-700 dark:text-gray-400">
                    Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onPageChange(page - 1)}
                        disabled={page <= 1}
                    >
                        Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onPageChange(page + 1)}
                        disabled={page >= totalPages}
                    >
                        Next
                    </Button>
                </div>
            </div>
        </div>
    );
}
