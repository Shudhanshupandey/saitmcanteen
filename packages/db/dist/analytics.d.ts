/**
 * Analytics Service
 * Provides aggregation pipelines for Admin Dashboard
 */
/**
 * Get Top-Level Dashboard Stats
 */
export declare function getDashboardStats(): Promise<{
    ordersToday: any;
    revenueToday: any;
    ordersMonth: any;
    cooking: any;
    pending: any;
    completed: any;
    cancelled: any;
    totalUsers: number;
    topItem: any;
}>;
/**
 * Get Revenue Analytics (Daily)
 */
export declare function getDailyRevenueAnalytics(days?: number): Promise<any[]>;
/**
 * Get Payment Distribution
 */
export declare function getPaymentDistribution(): Promise<any[]>;
/**
 * Get Item Performance
 */
export declare function getItemPerformance(limit?: number): Promise<any[]>;
/**
 * Get User Analytics
 */
export declare function getUserAnalytics(): Promise<{
    totalUsers: number;
    activeUsers: number;
    newUsersThisWeek: number;
    topSpenders: any[];
    mostFrequentUsers: any[];
}>;
/**
 * Get Financial Stats
 */
export declare function getFinancialStats(): Promise<{
    totalRevenue: any;
    totalWalletTransactions: number;
    totalWalletCredit: any;
    totalWalletDebit: any;
}>;
