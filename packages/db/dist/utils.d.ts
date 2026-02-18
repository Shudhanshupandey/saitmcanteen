export declare function generateOrderId(): string;
export declare function generatePaymentId(): string;
export declare function formatPrice(price: number): string;
export declare function formatTime(minutes: number): string;
export declare function calculateEstimatedReadyTime(items: {
    prepTime: number;
}[]): Date;
export declare function formatDateTime(date: Date | string): string;
export declare function validatePhone(phone: string): boolean;
export declare function validateRollNumber(rollNumber: string): boolean;
