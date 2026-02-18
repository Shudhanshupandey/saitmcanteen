"use strict";
/**
 * Database Service Layer
 * Replaces Google Sheets operations with MongoDB/Mongoose
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMenu = getMenu;
exports.getAvailableMenu = getAvailableMenu;
exports.getMenuItemById = getMenuItemById;
exports.updateMenuItemAvailability = updateMenuItemAvailability;
exports.updateMenuItem = updateMenuItem;
exports.createMenuItem = createMenuItem;
exports.deleteMenuItem = deleteMenuItem;
exports.createOrder = createOrder;
exports.getOrderById = getOrderById;
exports.getOrdersByStatus = getOrdersByStatus;
exports.getUserOrders = getUserOrders;
exports.getActiveOrders = getActiveOrders;
exports.getAdminActiveOrders = getAdminActiveOrders;
exports.getFilteredOrders = getFilteredOrders;
exports.updateOrderStatus = updateOrderStatus;
exports.updatePaymentStatus = updatePaymentStatus;
exports.updateOrder = updateOrder;
exports.getOrCreateUser = getOrCreateUser;
exports.getUserByMobile = getUserByMobile;
exports.addMoneyToWallet = addMoneyToWallet;
exports.deductFromWallet = deductFromWallet;
exports.rollbackWalletDeduction = rollbackWalletDeduction;
exports.transferMoney = transferMoney;
exports.getWalletTransactions = getWalletTransactions;
exports.getAllWalletBalances = getAllWalletBalances;
exports.getAllWalletTransactions = getAllWalletTransactions;
exports.getSuspiciousTransactions = getSuspiciousTransactions;
exports.getAnalytics = getAnalytics;
const mongodb_1 = require("./mongodb");
const mongoose_1 = require("mongoose");
const models_1 = require("./models");
const utils_1 = require("./utils");
// ====== CONNECTION HELPER ======
async function ensureConnection() {
    await (0, mongodb_1.connectToDatabase)();
}
// ====== MENU OPERATIONS ======
async function getMenu() {
    await ensureConnection();
    const items = await models_1.MenuItem.find().sort({ category: 1, name: 1 }).lean();
    return items.map(item => ({
        id: item._id.toString(),
        name: item.name,
        description: item.description,
        price: item.price,
        prepTime: item.prepTime,
        category: item.category,
        available: item.available,
        availableFrom: item.availableFrom,
        availableTill: item.availableTill,
        image: item.image || '',
        recommendedWith: item.recommendedWith,
        popular: item.popular,
    }));
}
async function getAvailableMenu() {
    await ensureConnection();
    const items = await models_1.MenuItem.find({ available: true }).sort({ category: 1, name: 1 }).lean();
    return items.map(item => ({
        id: item._id.toString(),
        name: item.name,
        description: item.description,
        price: item.price,
        prepTime: item.prepTime,
        category: item.category,
        available: item.available,
        availableFrom: item.availableFrom,
        availableTill: item.availableTill,
        image: item.image || '',
        recommendedWith: item.recommendedWith,
        popular: item.popular,
    }));
}
async function getMenuItemById(itemId) {
    await ensureConnection();
    const item = await models_1.MenuItem.findById(itemId).lean();
    if (!item)
        return null;
    return {
        id: item._id.toString(),
        name: item.name,
        description: item.description,
        price: item.price,
        prepTime: item.prepTime,
        category: item.category,
        available: item.available,
        availableFrom: item.availableFrom,
        availableTill: item.availableTill,
        image: item.image || '',
    };
}
async function updateMenuItemAvailability(itemId, available) {
    await ensureConnection();
    const result = await models_1.MenuItem.findByIdAndUpdate(itemId, { available }, { new: true });
    return result !== null;
}
async function updateMenuItem(itemId, updates) {
    await ensureConnection();
    const item = await models_1.MenuItem.findByIdAndUpdate(itemId, updates, { new: true }).lean();
    if (!item)
        return null;
    return {
        id: item._id.toString(),
        name: item.name,
        description: item.description,
        price: item.price,
        prepTime: item.prepTime,
        category: item.category,
        available: item.available,
        availableFrom: item.availableFrom,
        availableTill: item.availableTill,
        image: item.image || '',
    };
}
async function createMenuItem(data) {
    await ensureConnection();
    const item = await models_1.MenuItem.create(data);
    return {
        id: item._id.toString(),
        name: item.name,
        description: item.description,
        price: item.price,
        prepTime: item.prepTime,
        category: item.category,
        available: item.available,
        availableFrom: item.availableFrom,
        availableTill: item.availableTill,
        image: item.image || '',
    };
}
async function deleteMenuItem(itemId) {
    await ensureConnection();
    const result = await models_1.MenuItem.findByIdAndDelete(itemId);
    return result !== null;
}
// ====== ORDER OPERATIONS ======
function mapOrderToType(order) {
    return {
        id: order.orderId,
        studentDetails: {
            name: order.studentDetails.name,
            mobile: order.studentDetails.mobile,
            rollNumber: order.studentDetails.rollNumber,
        },
        items: order.items.map((item) => ({
            menuItemId: item.menuItemId?.toString() || '',
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            prepTime: item.prepTime,
        })),
        totalAmount: order.totalAmount,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        walletAmountUsed: order.walletAmountUsed,
        upiAmountUsed: order.upiAmountUsed,
        createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : order.createdAt,
        updatedAt: order.updatedAt instanceof Date ? order.updatedAt.toISOString() : order.updatedAt,
        estimatedReadyTime: order.estimatedReadyAt instanceof Date ? order.estimatedReadyAt.toISOString() : order.estimatedReadyAt,
        transactionId: order.transactionId,
        // Add extra fields if needed
        preparationTime: order.preparationTime,
        completedAt: order.completedAt instanceof Date ? order.completedAt.toISOString() : order.completedAt,
        rating: order.rating,
        adminAdjustedTime: order.adminAdjustedTime,
    };
}
async function createOrder(userId, studentDetails, items, totalAmount, estimatedReadyTime, paymentMethod = 'UPI', walletAmountUsed = 0, upiAmountUsed = 0, session, existingOrderId) {
    await ensureConnection();
    const orderId = existingOrderId || (0, utils_1.generateOrderId)();
    // Deduct from wallet if needed
    if (walletAmountUsed > 0) {
        if (!studentDetails.mobile) {
            throw new Error('Mobile number required for wallet deduction');
        }
        const deduction = await deductFromWallet(studentDetails.mobile, walletAmountUsed, orderId, session);
        if (!deduction || !deduction.success) {
            throw new Error('Insufficient wallet balance or failed to deduct');
        }
        console.log(`[CreateOrder] Deducted ₹${walletAmountUsed} from wallet. New Balance: ${deduction.newBalance}`);
    }
    const [order] = await models_1.Order.create([{
            orderId,
            userId: new mongoose_1.Types.ObjectId(userId),
            studentDetails: {
                name: studentDetails.name,
                mobile: studentDetails.mobile,
                rollNumber: studentDetails.rollNumber,
            },
            items,
            totalAmount,
            status: 'NEW',
            paymentStatus: walletAmountUsed >= totalAmount ? 'COMPLETED' : 'PENDING',
            paymentMethod,
            walletAmountUsed,
            upiAmountUsed,
            estimatedReadyAt: new Date(estimatedReadyTime),
        }], { session });
    console.log('[CreateOrder] Order saved to MongoDB:', order.orderId);
    return mapOrderToType(order.toObject());
}
async function getOrderById(orderId) {
    await ensureConnection();
    const order = await models_1.Order.findOne({ orderId }).lean();
    if (!order)
        return null;
    return mapOrderToType(order);
}
async function getOrdersByStatus(status) {
    await ensureConnection();
    const filter = status ? { status } : {};
    const orders = await models_1.Order.find(filter).sort({ createdAt: -1 }).lean();
    return orders.map(mapOrderToType);
}
async function getUserOrders(userId) {
    await ensureConnection();
    console.log('[getUserOrders] Querying for userId:', userId);
    // cast to ObjectId
    const userObjectId = new mongoose_1.Types.ObjectId(userId);
    const orders = await models_1.Order.find({ userId: userObjectId }).sort({ createdAt: -1 }).lean();
    console.log(`[getUserOrders] Found ${orders.length} orders`);
    return orders.map(mapOrderToType);
}
async function getActiveOrders() {
    await ensureConnection();
    const orders = await models_1.Order.find({
        status: { $in: ['NEW', 'COOKING', 'READY'] },
    }).sort({ createdAt: -1 }).lean();
    return orders.map(mapOrderToType);
}
async function getAdminActiveOrders() {
    await ensureConnection();
    // Admin needs to see PENDING orders too if checking payment, but for kitchen:
    const orders = await models_1.Order.find({
        status: { $in: ['NEW', 'COOKING', 'READY'] },
    }).sort({ createdAt: -1 }).lean();
    return orders.map(mapOrderToType);
}
async function getFilteredOrders(filters) {
    await ensureConnection();
    const { status, startDate, endDate, search, page = 1, limit = 20 } = filters;
    const query = {};
    // Status Filter
    if (status && status !== 'ALL') {
        query.status = status;
    }
    // Date Range Filter
    if (startDate || endDate) {
        query.createdAt = {};
        if (startDate)
            query.createdAt.$gte = startDate;
        if (endDate)
            query.createdAt.$lte = endDate;
    }
    // Search Filter
    if (search) {
        const searchRegex = new RegExp(search, 'i');
        query.$or = [
            { orderId: searchRegex },
            { 'studentDetails.name': searchRegex },
            { 'studentDetails.mobile': searchRegex },
            { 'studentDetails.rollNumber': searchRegex }
        ];
    }
    // Pagination
    const skip = (page - 1) * limit;
    const [orders, total] = await Promise.all([
        models_1.Order.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        models_1.Order.countDocuments(query)
    ]);
    return {
        orders: orders.map(mapOrderToType),
        total,
        pages: Math.ceil(total / limit)
    };
}
async function updateOrderStatus(orderId, status) {
    await ensureConnection();
    const result = await models_1.Order.findOneAndUpdate({ orderId }, { status, updatedAt: new Date() }, { new: true });
    return result !== null;
}
async function updatePaymentStatus(orderId, paymentStatus, transactionId) {
    await ensureConnection();
    try {
        // Update order payment status
        const order = await models_1.Order.findOneAndUpdate({ orderId }, {
            paymentStatus,
            transactionId: transactionId || undefined,
            updatedAt: new Date()
        }, { new: true });
        if (!order)
            return false;
        // If payment completed, update order status to NEW if it was PENDING? 
        // Logic from original: if payment completed, set status to NEW.
        // But original logic says: if COMPLETED, status = NEW.
        if (paymentStatus === 'COMPLETED') {
            await models_1.Order.findOneAndUpdate({ orderId }, { status: 'NEW' });
        }
        // Create payment record
        if (transactionId) {
            await models_1.Payment.create({
                paymentId: (0, utils_1.generatePaymentId)(),
                orderId,
                amount: order.totalAmount,
                status: paymentStatus,
                transactionId,
            });
        }
        return true;
    }
    catch (error) {
        console.error('Error updating payment status:', error);
        return false;
    }
}
async function updateOrder(orderId, updates) {
    await ensureConnection();
    try {
        const updateData = { ...updates, updatedAt: new Date() };
        // Handle date conversion for estimatedReadyTime
        if (updates.estimatedReadyTime) {
            updateData.estimatedReadyAt = new Date(updates.estimatedReadyTime);
            delete updateData.estimatedReadyTime;
        }
        const result = await models_1.Order.findOneAndUpdate({ orderId }, updateData, { new: true });
        return result !== null;
    }
    catch (error) {
        console.error('Error updating order:', error);
        return false;
    }
}
// ====== WALLET OPERATIONS ======
function mapUserToType(user) {
    return {
        id: user._id.toString(),
        mobile: user.mobile,
        name: user.name,
        rollNumber: user.rollNumber,
        walletBalance: user.walletBalance,
        walletActive: user.walletActive,
        createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
    };
}
function mapTransactionToType(txn) {
    return {
        id: txn._id.toString(),
        userId: txn.userId.toString(),
        type: txn.type,
        amount: txn.amount,
        method: txn.method,
        referenceId: txn.referenceId,
        status: txn.status,
        description: txn.description,
        balanceAfter: txn.balanceAfter,
        createdAt: txn.createdAt instanceof Date ? txn.createdAt.toISOString() : txn.createdAt,
    };
}
/**
 * Get or create a user by mobile number.
 * If user exists, returns existing user. Otherwise creates new user with wallet.
 */
async function getOrCreateUser(mobile, name, rollNumber) {
    await ensureConnection();
    // Try to find existing user
    let user = await models_1.User.findOne({ mobile }).lean();
    if (!user) {
        // Create new user with wallet
        const newUser = await models_1.User.create({
            mobile,
            name,
            rollNumber,
            walletBalance: 0,
            walletActive: true,
        });
        user = newUser.toObject();
    }
    return mapUserToType(user);
}
/**
 * Get user by mobile number
 */
async function getUserByMobile(mobile) {
    await ensureConnection();
    const user = await models_1.User.findOne({ mobile }).lean();
    if (!user)
        return null;
    return mapUserToType(user);
}
/**
 * Add money to wallet (CREDIT).
 * Uses atomic $inc to safely increment balance.
 * Creates a CREDIT transaction record.
 */
async function addMoneyToWallet(mobile, amount, referenceId) {
    await ensureConnection();
    // Validate amount
    if (amount <= 0 || amount > 10000) {
        return null;
    }
    try {
        // Atomic increment
        const user = await models_1.User.findOneAndUpdate({ mobile, walletActive: true }, { $inc: { walletBalance: amount } }, { new: true });
        if (!user)
            return null;
        // Create CREDIT transaction
        const txn = await models_1.WalletTransaction.create({
            userId: user._id,
            type: 'CREDIT',
            amount,
            method: 'UPI',
            referenceId,
            status: 'SUCCESS',
            description: `Added ₹${amount} via UPI`,
            balanceAfter: user.walletBalance,
        });
        return {
            success: true,
            newBalance: user.walletBalance,
            transactionId: txn._id.toString(),
        };
    }
    catch (error) {
        console.error('Error adding money to wallet:', error);
        // Log failed transaction
        try {
            const user = await models_1.User.findOne({ mobile });
            if (user) {
                await models_1.WalletTransaction.create({
                    userId: user._id,
                    type: 'CREDIT',
                    amount,
                    method: 'UPI',
                    referenceId,
                    status: 'FAILED',
                    description: `Failed to add ₹${amount} via UPI`,
                    balanceAfter: user.walletBalance,
                });
            }
        }
        catch (logError) {
            console.error('Error logging failed transaction:', logError);
        }
        return null;
    }
}
/**
 * Deduct from wallet (DEBIT).
 * Uses atomic findOneAndUpdate with walletBalance >= amount condition
 * to prevent negative balances and double spending.
 */
async function deductFromWallet(mobile, amount, orderId, session) {
    await ensureConnection();
    if (amount <= 0)
        return null;
    try {
        // Atomic deduction — only succeeds if balance is sufficient
        const user = await models_1.User.findOneAndUpdate({
            mobile,
            walletActive: true,
            walletBalance: { $gte: amount }, // Prevent negative balance
        }, { $inc: { walletBalance: -amount } }, { new: true, session });
        if (!user) {
            // Insufficient balance or user not found
            return null;
        }
        // Create DEBIT transaction
        await models_1.WalletTransaction.create([{
                userId: user._id,
                type: 'DEBIT',
                amount,
                method: 'WALLET',
                referenceId: orderId,
                status: 'SUCCESS',
                description: `Paid ₹${amount} for order ${orderId}`,
                balanceAfter: user.walletBalance,
            }], { session });
        return {
            success: true,
            newBalance: user.walletBalance,
        };
    }
    catch (error) {
        console.error('Error deducting from wallet:', error);
        return null;
    }
}
/**
 * Rollback a wallet deduction (e.g., if order creation fails).
 * Credits the amount back and creates a FAILED DEBIT transaction for audit.
 */
async function rollbackWalletDeduction(mobile, amount, orderId) {
    await ensureConnection();
    try {
        const user = await models_1.User.findOneAndUpdate({ mobile }, { $inc: { walletBalance: amount } }, { new: true });
        if (!user)
            return false;
        // Mark the original debit as failed and create refund record
        await models_1.WalletTransaction.create({
            userId: user._id,
            type: 'CREDIT',
            amount,
            method: 'WALLET',
            referenceId: `ROLLBACK-${orderId}`,
            status: 'SUCCESS',
            description: `Refund ₹${amount} - Order ${orderId} failed`,
            balanceAfter: user.walletBalance,
        });
        return true;
    }
    catch (error) {
        console.error('Error rolling back wallet deduction:', error);
        return false;
    }
}
/**
 * Transfer money between wallets.
 * Uses a two-step atomic process with manual rollback to support standalone MongoDB instances.
 */
async function transferMoney(senderMobile, receiverMobile, amount) {
    await ensureConnection();
    if (amount <= 0)
        return { success: false, message: 'Invalid amount' };
    if (senderMobile === receiverMobile)
        return { success: false, message: 'Cannot transfer to self' };
    try {
        // 1. Validate receiver exists
        const receiver = await models_1.User.findOne({ mobile: receiverMobile });
        if (!receiver) {
            return { success: false, message: 'Receiver not found' };
        }
        // 2. Deduct from sender (Atomic check & update)
        const senderResult = await models_1.User.findOneAndUpdate({
            mobile: senderMobile,
            walletActive: true,
            walletBalance: { $gte: amount }
        }, { $inc: { walletBalance: -amount } }, { new: true });
        if (!senderResult) {
            return { success: false, message: 'Insufficient balance or user not found' };
        }
        const transferRefId = `TRF-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        try {
            // 3. Add to receiver (Atomic update)
            const receiverResult = await models_1.User.findOneAndUpdate({ mobile: receiverMobile, walletActive: true }, { $inc: { walletBalance: amount } }, { new: true });
            if (!receiverResult) {
                // Receiver update failed (e.g. account inactive), rollback sender
                throw new Error('Receiver update failed');
            }
            // 4. Create Transaction Records
            // Sender Debit Record
            const senderTxn = await models_1.WalletTransaction.create({
                userId: senderResult._id,
                relatedUserId: receiverResult._id,
                type: 'TRANSFER',
                amount,
                method: 'WALLET',
                referenceId: transferRefId,
                status: 'SUCCESS',
                description: `Transferred ₹${amount} to ${receiverResult.name} (${receiverResult.rollNumber})`,
                balanceAfter: senderResult.walletBalance,
            });
            // Receiver Credit Record
            await models_1.WalletTransaction.create({
                userId: receiverResult._id,
                relatedUserId: senderResult._id,
                type: 'TRANSFER',
                amount,
                method: 'WALLET',
                referenceId: transferRefId,
                status: 'SUCCESS',
                description: `Received ₹${amount} from ${senderResult.name} (${senderResult.rollNumber})`,
                balanceAfter: receiverResult.walletBalance,
            });
            return {
                success: true,
                message: 'Transfer successful',
                transactionId: senderTxn._id.toString()
            };
        }
        catch (error) {
            // ROLLBACK SENDER
            console.error('Transfer failed during receiver update, rolling back sender...', error);
            await models_1.User.findOneAndUpdate({ mobile: senderMobile }, { $inc: { walletBalance: amount } });
            return { success: false, message: 'Transfer failed. Amount refunded.' };
        }
    }
    catch (error) {
        console.error('Error processing transfer:', error);
        return { success: false, message: 'Internal server error' };
    }
}
/**
 * Get wallet transaction history for a user
 */
async function getWalletTransactions(mobile, limit = 50) {
    await ensureConnection();
    const user = await models_1.User.findOne({ mobile }).lean();
    if (!user)
        return [];
    const transactions = await models_1.WalletTransaction.find({ userId: user._id })
        .sort({ createdAt: -1 }) // Ensure newest first
        .limit(limit)
        .lean();
    return transactions.map(mapTransactionToType);
}
// ====== ADMIN WALLET OPERATIONS ======
/**
 * Get all user wallet balances (admin)
 */
async function getAllWalletBalances() {
    await ensureConnection();
    const users = await models_1.User.find().sort({ createdAt: -1 }).lean();
    return users.map(mapUserToType);
}
/**
 * Get all wallet transactions (admin)
 */
async function getAllWalletTransactions(limit = 200) {
    await ensureConnection();
    const transactions = await models_1.WalletTransaction.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('userId', 'name mobile')
        .lean();
    return transactions.map((txn) => ({
        ...mapTransactionToType(txn),
        userName: txn.userId?.name || 'Unknown',
        userMobile: txn.userId?.mobile || 'Unknown',
    }));
}
/**
 * Get suspicious/failed transactions (admin)
 */
async function getSuspiciousTransactions() {
    await ensureConnection();
    const transactions = await models_1.WalletTransaction.find({
        $or: [
            { status: 'FAILED' },
            { status: 'PENDING', createdAt: { $lt: new Date(Date.now() - 30 * 60 * 1000) } }, // Pending for > 30 min
        ],
    })
        .sort({ createdAt: -1 })
        .populate('userId', 'name mobile')
        .lean();
    return transactions.map((txn) => ({
        ...mapTransactionToType(txn),
        userName: txn.userId?.name || 'Unknown',
        userMobile: txn.userId?.mobile || 'Unknown',
    }));
}
// ====== ANALYTICS OPERATIONS ======
async function getAnalytics(period) {
    await ensureConnection();
    const now = new Date();
    let startDate;
    switch (period) {
        case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            break;
        case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
        case 'month':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
        case 'year':
            startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
            break;
    }
    // Get orders for the period with completed payments
    const orders = await models_1.Order.find({
        createdAt: { $gte: startDate },
        paymentStatus: 'COMPLETED',
    }).lean();
    // Calculate total sales and orders
    const totalSales = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const totalOrders = orders.length;
    // Calculate top items using aggregation
    const itemCounts = {};
    orders.forEach((order) => {
        order.items.forEach((item) => {
            if (!itemCounts[item.name]) {
                itemCounts[item.name] = { count: 0, revenue: 0 };
            }
            itemCounts[item.name].count += item.quantity;
            itemCounts[item.name].revenue += item.price * item.quantity;
        });
    });
    const topItems = Object.entries(itemCounts)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    // Calculate peak hours
    const hourCounts = {};
    orders.forEach(order => {
        const createdAt = new Date(order.createdAt);
        const hour = createdAt.getHours();
        const hourKey = `${hour.toString().padStart(2, '0')}:00`;
        hourCounts[hourKey] = (hourCounts[hourKey] || 0) + 1;
    });
    const peakHours = Object.entries(hourCounts)
        .map(([hour, orders]) => ({ hour, orders }))
        .sort((a, b) => b.orders - a.orders);
    return {
        totalSales,
        totalOrders,
        topItems,
        peakHours,
        period,
    };
}
