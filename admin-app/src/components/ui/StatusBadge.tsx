import { cn } from '@/lib/utils';
import { OrderStatus } from '@/types';

interface StatusBadgeProps {
    status: OrderStatus | string;
    size?: 'sm' | 'md' | 'lg';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
    const getStatusStyles = (status: string) => {
        switch (status.toUpperCase()) {
            case 'NEW':
                return 'bg-blue-100 text-blue-800';
            case 'COOKING':
                return 'bg-yellow-100 text-yellow-800';
            case 'READY':
                return 'bg-green-100 text-green-800';
            case 'COMPLETED':
                return 'bg-gray-100 text-gray-800';
            case 'CANCELLED':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-700';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status.toUpperCase()) {
            case 'NEW':
                return 'Order Placed';
            case 'COOKING':
                return 'Cooking';
            case 'READY':
                return 'Ready for Pickup';
            case 'COMPLETED':
                return 'Completed';
            case 'CANCELLED':
                return 'Cancelled';
            default:
                return status;
        }
    };

    const sizes = {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-3 py-1 text-sm',
        lg: 'px-4 py-1.5 text-base',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center font-medium rounded-full',
                getStatusStyles(status),
                sizes[size]
            )}
        >
            <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 animate-pulse"></span>
            {getStatusLabel(status)}
        </span>
    );
}
