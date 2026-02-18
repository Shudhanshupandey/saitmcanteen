/**
 * Database Service Layer
 * Replaces Google Sheets operations with MongoDB/Mongoose
 */
import type { ClientSession } from 'mongoose';
import type { MenuItem as MenuItemType, Order as OrderType, OrderStatus, PaymentStatus, PaymentMethod, AnalyticsData, OrderItem, StudentDetails, WalletUser, WalletTransactionRecord } from './types';
export declare function getMenu(): Promise<MenuItemType[]>;
export declare function getAvailableMenu(): Promise<MenuItemType[]>;
export declare function getMenuItemById(itemId: string): Promise<MenuItemType | null>;
export declare function updateMenuItemAvailability(itemId: string, available: boolean): Promise<boolean>;
export declare function updateMenuItem(itemId: string, updates: Partial<{
    name: string;
    description: string;
    price: number;
    prepTime: number;
    category: string;
    available: boolean;
    availableFrom: string;
    availableTill: string;
    image: string;
    recommendedWith: string[];
    popular: boolean;
}>): Promise<MenuItemType | null>;
export declare function createMenuItem(data: {
    name: string;
    description?: string;
    price: number;
    prepTime?: number;
    category: string;
    available?: boolean;
    availableFrom?: string;
    availableTill?: string;
    image?: string;
    recommendedWith?: string[];
    popular?: boolean;
}): Promise<MenuItemType>;
export declare function deleteMenuItem(itemId: string): Promise<boolean>;
export declare function createOrder(userId: string, studentDetails: StudentDetails, items: OrderItem[], totalAmount: number, estimatedReadyTime: string, paymentMethod?: PaymentMethod, walletAmountUsed?: number, upiAmountUsed?: number, session?: ClientSession, existingOrderId?: string): Promise<OrderType | null>;
export declare function getOrderById(orderId: string): Promise<OrderType | null>;
export declare function getOrdersByStatus(status?: OrderStatus): Promise<OrderType[]>;
export declare function getUserOrders(userId: string): Promise<OrderType[]>;
export declare function getActiveOrders(): Promise<OrderType[]>;
export declare function getAdminActiveOrders(): Promise<OrderType[]>;
export declare function getFilteredOrders(filters: {
    status?: OrderStatus | 'ALL';
    startDate?: Date;
    endDate?: Date;
    search?: string;
    page?: number;
    limit?: number;
}): Promise<{
    orders: OrderType[];
    total: number;
    pages: number;
}>;
export declare function updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean>;
export declare function updatePaymentStatus(orderId: string, paymentStatus: PaymentStatus, transactionId?: string): Promise<boolean>;
export declare function updateOrder(orderId: string, updates: Partial<{
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    transactionId: string;
    estimatedReadyTime: string;
    adminAdjustedTime: boolean;
    rating: number;
}>): Promise<boolean>;
/**
 * Get or create a user by mobile number.
 * If user exists, returns existing user. Otherwise creates new user with wallet.
 */
export declare function getOrCreateUser(mobile: string, name: string, rollNumber: string): Promise<WalletUser>;
/**
 * Get user by mobile number
 */
export declare function getUserByMobile(mobile: string): Promise<WalletUser | null>;
/**
 * Add money to wallet (CREDIT).
 * Uses atomic $inc to safely increment balance.
 * Creates a CREDIT transaction record.
 */
export declare function addMoneyToWallet(mobile: string, amount: number, referenceId: string): Promise<{
    success: boolean;
    newBalance: number;
    transactionId: string;
} | null>;
/**
 * Deduct from wallet (DEBIT).
 * Uses atomic findOneAndUpdate with walletBalance >= amount condition
 * to prevent negative balances and double spending.
 */
export declare function deductFromWallet(mobile: string, amount: number, orderId: string, session?: ClientSession): Promise<{
    success: boolean;
    newBalance: number;
} | null>;
/**
 * Rollback a wallet deduction (e.g., if order creation fails).
 * Credits the amount back and creates a FAILED DEBIT transaction for audit.
 */
export declare function rollbackWalletDeduction(mobile: string, amount: number, orderId: string): Promise<boolean>;
/**
 * Transfer money between wallets.
 * Uses a two-step atomic process with manual rollback to support standalone MongoDB instances.
 */
export declare function transferMoney(senderMobile: string, receiverMobile: string, amount: number): Promise<{
    success: boolean;
    message: string;
    transactionId?: string;
} | null>;
/**
 * Get wallet transaction history for a user
 */
export declare function getWalletTransactions(mobile: string, limit?: number): Promise<WalletTransactionRecord[]>;
/**
 * Get all user wallet balances (admin)
 */
export declare function getAllWalletBalances(): Promise<WalletUser[]>;
/**
 * Get all wallet transactions (admin)
 */
export declare function getAllWalletTransactions(limit?: number): Promise<(WalletTransactionRecord & {
    userName?: string;
    userMobile?: string;
})[]>;
/**
 * Get suspicious/failed transactions (admin)
 */
export declare function getSuspiciousTransactions(): Promise<(WalletTransactionRecord & {
    userName?: string;
    userMobile?: string;
})[]>;
export declare function getAnalytics(period: 'today' | 'week' | 'month' | 'year'): Promise<AnalyticsData>;
