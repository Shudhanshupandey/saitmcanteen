import { IMenuItem } from '@/models/MenuItem';

/**
 * Checks if a menu item is currently available based on its time window.
 * @param item The menu item to check
 * @returns boolean
 */
export function isItemAvailableForTime(item: IMenuItem): boolean {
    if (!item.available) return false;
    if (!item.availableFrom || !item.availableTill) return true; // No time restriction

    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentTimeValue = currentHours * 60 + currentMinutes;

    const [fromHours, fromMinutes] = item.availableFrom.split(':').map(Number);
    const fromTimeValue = fromHours * 60 + fromMinutes;

    const [tillHours, tillMinutes] = item.availableTill.split(':').map(Number);
    const tillTimeValue = tillHours * 60 + tillMinutes;

    return currentTimeValue >= fromTimeValue && currentTimeValue <= tillTimeValue;
}

/**
 * Calculates the estimated ready time for an order.
 * Basic logic: Max prep time of any item + overhead, or sum of prep times.
 * Current logic: Sum of all prep times (conservative).
 * @param items List of items with prepTime and quantity
 * @returns Date object for estimated ready time
 */
export function calculateEstimatedReadyTime(items: { prepTime: number; quantity: number }[]): Date {
    // Calculate total prep time in minutes
    // We assume some parallelism, but let's be safe: 
    // Take the max prep time item, and add smaller buffers for others, 
    // OR just sum them up. 
    // Let's use Sum for now as requested by user "calculate estimated ready time automatically"
    // usually implies a specific formula. We'll sum total minutes.

    let totalPrepMinutes = items.reduce((total, item) => {
        return total + (item.prepTime * item.quantity);
    }, 0);

    // Add a minimum buffer (e.g. 5 mins for packing/handling)
    totalPrepMinutes += 5;

    const readyTime = new Date();
    readyTime.setMinutes(readyTime.getMinutes() + totalPrepMinutes);

    return readyTime;
}

/**
 * Validates if the admin-provided time is valid (must be in the future).
 * @param timeStr ISO string or Date
 */
export function validateAdminTime(timeStr: string | Date): boolean {
    const time = new Date(timeStr);
    return time.getTime() > Date.now();
}
