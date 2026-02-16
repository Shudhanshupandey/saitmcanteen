export interface MenuItem {
    id: string;
    name: string;
    description: string;
    price: number;
    prepTime: number;
    category: string;
    available: boolean;
    availableFrom?: string;
    availableTill?: string;
    image?: string;
    recommendedWith?: string[];
    popular?: boolean;
}
export interface OrderItem {
    menuItemId: string;
    name: string;
    price: number;
    quantity: number;
    prepTime: number;
}
export type OrderStatus = 'NEW' | 'COOKING' | 'READY' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type PaymentMethod = 'UPI' | 'WALLET' | 'MIXED';
export interface StudentDetails {
    name: string;
    mobile: string;
    rollNumber: string;
}
export interface Order {
    id: string;
    userId?: string;
    studentDetails: StudentDetails;
    items: OrderItem[];
    totalAmount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: PaymentMethod;
    walletAmountUsed: number;
    upiAmountUsed: number;
    createdAt: string;
    updatedAt: string;
    estimatedReadyTime: string;
    adminAdjustedTime?: boolean;
    preparationTime?: number;
    rating?: number;
    transactionId?: string;
    completedAt?: string;
}
export interface WalletUser {
    id: string;
    mobile: string;
    name: string;
    rollNumber: string;
    walletBalance: number;
    walletActive: boolean;
    createdAt: string;
}
export type TransactionType = 'CREDIT' | 'DEBIT' | 'TRANSFER';
export type TransactionStatus = 'SUCCESS' | 'FAILED' | 'PENDING';
export type TransactionMethod = 'UPI' | 'WALLET';
export interface WalletTransactionRecord {
    id: string;
    userId: string;
    type: TransactionType;
    amount: number;
    method: TransactionMethod;
    referenceId: string;
    status: TransactionStatus;
    description: string;
    balanceAfter: number;
    createdAt: string;
}
export interface AnalyticsData {
    totalSales: number;
    totalOrders: number;
    topItems: {
        name: string;
        count: number;
        revenue: number;
    }[];
    peakHours: {
        hour: string;
        orders: number;
    }[];
    period: 'today' | 'week' | 'month' | 'year';
}
