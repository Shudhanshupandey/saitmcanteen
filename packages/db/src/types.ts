// Menu Item
export interface MenuItem {
    id: string;
    name: string;
    description: string;
    price: number;
    prepTime: number; // in minutes
    category: string;
    available: boolean;
    availableFrom?: string; // HH:mm
    availableTill?: string; // HH:mm
    image?: string;
    recommendedWith?: string[];
    popular?: boolean;
}

// Order Item (item in cart/order)
export interface OrderItem {
    menuItemId: string;
    name: string;
    price: number;
    quantity: number;
    prepTime: number;
}

// Order Status
export type OrderStatus = 'NEW' | 'COOKING' | 'READY' | 'COMPLETED' | 'CANCELLED';

// Payment Status
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

// Payment Method
export type PaymentMethod = 'UPI' | 'WALLET' | 'MIXED';

// Student Details
export interface StudentDetails {
    name: string;
    mobile: string;
    rollNumber: string;
}

// Full Order
export interface Order {
    id: string;
    userId?: string; // Optional for compatibility, but should be present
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

// Wallet User
export interface WalletUser {
    id: string;
    mobile: string;
    name: string;
    rollNumber: string;
    walletBalance: number;
    walletActive: boolean;
    createdAt: string;
}

// Wallet Transaction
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

// Analytics Data
export interface AnalyticsData {
    totalSales: number;
    totalOrders: number;
    topItems: { name: string; count: number; revenue: number }[];
    peakHours: { hour: string; orders: number }[];
    period: 'today' | 'week' | 'month' | 'year';
}
