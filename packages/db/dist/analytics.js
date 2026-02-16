"use strict";
/**
 * Analytics Service
 * Provides aggregation pipelines for Admin Dashboard
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardStats = getDashboardStats;
exports.getDailyRevenueAnalytics = getDailyRevenueAnalytics;
exports.getPaymentDistribution = getPaymentDistribution;
exports.getItemPerformance = getItemPerformance;
exports.getUserAnalytics = getUserAnalytics;
exports.getFinancialStats = getFinancialStats;
const mongodb_1 = require("./mongodb");
const models_1 = require("./models");
// ====== DASHBOARD OVERVIEW CONSTANTS ======
const TODAY_START = new Date();
TODAY_START.setHours(0, 0, 0, 0);
const TODAY_END = new Date();
TODAY_END.setHours(23, 59, 59, 999);
const MONTH_START = new Date();
MONTH_START.setDate(1);
MONTH_START.setHours(0, 0, 0, 0);
/**
 * Get Top-Level Dashboard Stats
 */
async function getDashboardStats() {
    await (0, mongodb_1.connectToDatabase)();
    const stats = await models_1.Order.aggregate([
        {
            $facet: {
                totalOrdersToday: [
                    { $match: { createdAt: { $gte: TODAY_START, $lte: TODAY_END } } },
                    { $count: "count" }
                ],
                totalRevenueToday: [
                    {
                        $match: {
                            createdAt: { $gte: TODAY_START, $lte: TODAY_END },
                            status: { $ne: 'CANCELLED' },
                            paymentStatus: { $ne: 'FAILED' }
                        }
                    },
                    { $group: { _id: null, total: { $sum: "$totalAmount" } } }
                ],
                totalOrdersMonth: [
                    { $match: { createdAt: { $gte: MONTH_START } } },
                    { $count: "count" }
                ],
                cookingOrders: [
                    { $match: { status: 'COOKING' } },
                    { $count: "count" }
                ],
                pendingOrders: [
                    { $match: { status: 'NEW' } },
                    { $count: "count" }
                ],
                completedOrders: [
                    { $match: { createdAt: { $gte: TODAY_START }, status: 'COMPLETED' } },
                    { $count: "count" }
                ],
                cancelledOrders: [
                    { $match: { createdAt: { $gte: TODAY_START }, status: 'CANCELLED' } },
                    { $count: "count" }
                ]
            }
        }
    ]);
    const userCount = await models_1.User.countDocuments({ role: 'student' });
    // Get Top Selling Item Today
    const topItem = await models_1.Order.aggregate([
        { $match: { createdAt: { $gte: TODAY_START, $lte: TODAY_END }, status: { $ne: 'CANCELLED' } } },
        { $unwind: "$items" },
        { $group: { _id: "$items.name", count: { $sum: "$items.quantity" } } },
        { $sort: { count: -1 } },
        { $limit: 1 }
    ]);
    const result = stats[0];
    return {
        ordersToday: result.totalOrdersToday[0]?.count || 0,
        revenueToday: result.totalRevenueToday[0]?.total || 0,
        ordersMonth: result.totalOrdersMonth[0]?.count || 0,
        cooking: result.cookingOrders[0]?.count || 0,
        pending: result.pendingOrders[0]?.count || 0,
        completed: result.completedOrders[0]?.count || 0,
        cancelled: result.cancelledOrders[0]?.count || 0,
        totalUsers: userCount,
        topItem: topItem[0]?._id || 'N/A'
    };
}
/**
 * Get Revenue Analytics (Daily)
 */
async function getDailyRevenueAnalytics(days = 7) {
    await (0, mongodb_1.connectToDatabase)();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);
    return await models_1.Order.aggregate([
        {
            $match: {
                createdAt: { $gte: startDate },
                status: { $ne: 'CANCELLED' },
                paymentStatus: { $ne: 'FAILED' }
            }
        },
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                revenue: { $sum: "$totalAmount" },
                orders: { $sum: 1 }
            }
        },
        { $sort: { _id: 1 } }
    ]);
}
/**
 * Get Payment Distribution
 */
async function getPaymentDistribution() {
    await (0, mongodb_1.connectToDatabase)();
    return await models_1.Order.aggregate([
        { $match: { status: { $ne: 'CANCELLED' } } },
        { $group: { _id: "$paymentMethod", count: { $sum: 1 }, revenue: { $sum: "$totalAmount" } } }
    ]);
}
/**
 * Get Item Performance
 */
async function getItemPerformance(limit = 5) {
    await (0, mongodb_1.connectToDatabase)();
    return await models_1.Order.aggregate([
        { $match: { status: { $ne: 'CANCELLED' } } },
        { $unwind: "$items" },
        {
            $group: {
                _id: "$items.name",
                sales: { $sum: "$items.quantity" },
                revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } }
            }
        },
        { $sort: { sales: -1 } },
        { $limit: limit }
    ]);
}
/**
 * Get User Analytics
 */
async function getUserAnalytics() {
    await (0, mongodb_1.connectToDatabase)();
    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const [totalUsers, activeUsers, // Users with at least one order
    newUsersThisWeek, topSpenders, mostFrequentUsers // Based on order count
    ] = await Promise.all([
        models_1.User.countDocuments({}),
        models_1.Order.distinct('userId').then(ids => ids.length),
        models_1.User.countDocuments({ createdAt: { $gte: lastWeek } }),
        models_1.Order.aggregate([
            { $match: { status: 'COMPLETED' } },
            { $group: { _id: "$userId", totalSpent: { $sum: "$totalAmount" }, count: { $sum: 1 } } },
            { $sort: { totalSpent: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: "$user" },
            {
                $project: {
                    _id: 1,
                    name: "$user.name",
                    mobile: "$user.mobile",
                    totalSpent: 1,
                    orderCount: "$count"
                }
            }
        ]),
        models_1.Order.aggregate([
            { $match: { status: 'COMPLETED' } },
            { $group: { _id: "$userId", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: "$user" },
            {
                $project: {
                    _id: 1,
                    name: "$user.name",
                    mobile: "$user.mobile",
                    orderCount: "$count"
                }
            }
        ])
    ]);
    return {
        totalUsers,
        activeUsers,
        newUsersThisWeek,
        topSpenders,
        mostFrequentUsers
    };
}
/**
 * Get Financial Stats
 */
async function getFinancialStats() {
    await (0, mongodb_1.connectToDatabase)();
    const [totalRevenue, totalWalletTransactions, creditTransactions, debitTransactions] = await Promise.all([
        models_1.Order.aggregate([
            { $match: { status: { $ne: 'CANCELLED' }, paymentStatus: 'COMPLETED' } },
            { $group: { _id: null, total: { $sum: "$totalAmount" } } }
        ]),
        models_1.WalletTransaction.countDocuments({}),
        models_1.WalletTransaction.aggregate([
            { $match: { type: 'CREDIT', status: 'SUCCESS' } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]),
        models_1.WalletTransaction.aggregate([
            { $match: { type: 'DEBIT', status: 'SUCCESS' } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ])
    ]);
    return {
        totalRevenue: totalRevenue[0]?.total || 0,
        totalWalletTransactions,
        totalWalletCredit: creditTransactions[0]?.total || 0,
        totalWalletDebit: debitTransactions[0]?.total || 0
    };
}
