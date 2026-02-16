"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAYMENT_STATUSES = exports.ORDER_PAYMENT_METHODS = exports.ORDER_STATUSES = void 0;
const mongoose_1 = __importStar(require("mongoose"));
// New Order status enum
exports.ORDER_STATUSES = ['NEW', 'COOKING', 'READY', 'COMPLETED', 'CANCELLED'];
// Payment method enum
exports.ORDER_PAYMENT_METHODS = ['UPI', 'WALLET', 'MIXED'];
// Payment status enum
exports.PAYMENT_STATUSES = ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'];
// Order item schema
const OrderItemSchema = new mongoose_1.Schema({
    menuItemId: {
        type: String,
        required: false,
    },
    name: {
        type: String,
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: [1, 'Quantity must be at least 1'],
    },
    price: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative'],
    },
    prepTime: {
        type: Number,
        required: true,
        min: [0, 'Prep time cannot be negative'],
    },
}, { _id: false });
// Student details schema
const StudentDetailsSchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: [true, 'Student name is required'],
        trim: true,
    },
    mobile: {
        type: String,
        required: [true, 'Mobile number is required'],
        match: [/^[6-9]\d{9}$/, 'Invalid Indian mobile number'],
    },
    rollNumber: {
        type: String,
        required: [true, 'Roll number is required'],
        trim: true,
    },
}, { _id: false });
// Order schema
const OrderSchema = new mongoose_1.Schema({
    orderId: {
        type: String,
        required: true,
        unique: true,
    },
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    studentDetails: {
        type: StudentDetailsSchema,
        required: true,
    },
    items: {
        type: [OrderItemSchema],
        required: true,
        validate: {
            validator: (items) => items.length > 0,
            message: 'Order must have at least one item',
        },
    },
    totalAmount: {
        type: Number,
        required: true,
        min: [0, 'Total amount cannot be negative'],
    },
    status: {
        type: String,
        enum: exports.ORDER_STATUSES,
        default: 'NEW', // Changed default to NEW
    },
    paymentStatus: {
        type: String,
        enum: exports.PAYMENT_STATUSES,
        default: 'PENDING',
    },
    estimatedReadyAt: {
        type: Date,
        required: true,
    },
    adminAdjustedTime: {
        type: Boolean,
        default: false,
    },
    preparationTime: {
        type: Number,
        default: 0
    },
    completedAt: {
        type: Date
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
    },
    paymentMethod: {
        type: String,
        enum: exports.ORDER_PAYMENT_METHODS,
        default: 'UPI',
    },
    walletAmountUsed: {
        type: Number,
        default: 0,
        min: [0, 'Wallet amount cannot be negative'],
    },
    upiAmountUsed: {
        type: Number,
        default: 0,
        min: [0, 'UPI amount cannot be negative'],
    },
    transactionId: {
        type: String,
    },
}, {
    timestamps: true,
});
// Indexes
OrderSchema.index({ status: 1 });
OrderSchema.index({ paymentStatus: 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ 'studentDetails.mobile': 1 });
const Order = mongoose_1.default.models.Order || mongoose_1.default.model('Order', OrderSchema);
exports.default = Order;
