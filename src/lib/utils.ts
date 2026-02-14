import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function generateOrderId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 7);
    return `ORD-${timestamp}-${random}`.toUpperCase();
}

export function generatePaymentId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 7);
    return `PAY-${timestamp}-${random}`.toUpperCase();
}

export function formatPrice(price: number): string {
    return `₹${price.toFixed(2)}`;
}

export function formatTime(minutes: number): string {
    if (minutes < 60) {
        return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function calculateEstimatedReadyTime(items: { prepTime: number }[]): Date {
    const maxPrepTime = Math.max(...items.map(item => item.prepTime), 0);
    const now = new Date();
    return new Date(now.getTime() + maxPrepTime * 60 * 1000);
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

export function validatePhone(phone: string): boolean {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(phone);
}

export function validateRollNumber(rollNumber: string): boolean {
    // Basic validation - at least 4 characters
    return rollNumber.length >= 4;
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
        PENDING: 'Pending Payment',
        CONFIRMED: 'Order Confirmed',
        PREPARING: 'Being Prepared',
        READY: 'Ready for Pickup',
        COMPLETED: 'Completed',
        CANCELLED: 'Cancelled',
    };
    return texts[status] || status;
}
