import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import {
    generateOrderId,
    generatePaymentId,
    formatPrice,
    calculateEstimatedReadyTime,
    validatePhone,
    validateRollNumber
} from '@saitm/db/utils';

export {
    generateOrderId,
    generatePaymentId,
    formatPrice,
    calculateEstimatedReadyTime,
    validatePhone,
    validateRollNumber
};

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatTime(minutes: number): string {
    if (minutes < 60) {
        return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function formatDateTime(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: 'short',
    });
}

export function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        PENDING: 'bg-yellow-500',
        CONFIRMED: 'bg-blue-500',
        PREPARING: 'bg-orange-500',
        READY: 'bg-green-500',
        COMPLETED: 'bg-gray-500',
        CANCELLED: 'bg-red-500',
    };
    return colors[status] || 'bg-gray-500';
}

export function getStatusText(status: string): string {
    const texts: Record<string, string> = {
        NEW: 'Order Placed',
        CONFIRMED: 'Order Confirmed',
        PREPARING: 'Being Prepared',
        READY: 'Ready for Pickup',
        COMPLETED: 'Completed',
        CANCELLED: 'Cancelled',
    };
    return texts[status] || status;
}
