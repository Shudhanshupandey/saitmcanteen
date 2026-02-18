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
exports.TRANSACTION_STATUSES = exports.PAYMENT_METHODS = exports.TRANSACTION_TYPES = void 0;
const mongoose_1 = __importStar(require("mongoose"));
// Transaction type enum
exports.TRANSACTION_TYPES = ['CREDIT', 'DEBIT', 'TRANSFER'];
// Payment method enum
exports.PAYMENT_METHODS = ['UPI', 'WALLET'];
// Transaction status enum
exports.TRANSACTION_STATUSES = ['SUCCESS', 'FAILED', 'PENDING'];
// WalletTransaction schema
const WalletTransactionSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User ID is required'],
    },
    relatedUserId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
    },
    type: {
        type: String,
        enum: exports.TRANSACTION_TYPES,
        required: [true, 'Transaction type is required'],
    },
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
        min: [0.01, 'Amount must be at least ₹0.01'],
    },
    method: {
        type: String,
        enum: exports.PAYMENT_METHODS,
        required: [true, 'Payment method is required'],
    },
    referenceId: {
        type: String,
        required: [true, 'Reference ID is required'],
        trim: true,
    },
    status: {
        type: String,
        enum: exports.TRANSACTION_STATUSES,
        default: 'PENDING',
    },
    description: {
        type: String,
        default: '',
        maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    balanceAfter: {
        type: Number,
        required: [true, 'Balance after transaction is required'],
        min: [0, 'Balance after cannot be negative'],
    },
}, {
    timestamps: { createdAt: true, updatedAt: false },
});
// Indexes for common queries
WalletTransactionSchema.index({ userId: 1, createdAt: -1 });
WalletTransactionSchema.index({ status: 1 });
WalletTransactionSchema.index({ type: 1 });
WalletTransactionSchema.index({ referenceId: 1 });
WalletTransactionSchema.index({ createdAt: -1 });
// Prevent model recompilation in development
const WalletTransaction = mongoose_1.default.models.WalletTransaction ||
    mongoose_1.default.model('WalletTransaction', WalletTransactionSchema);
exports.default = WalletTransaction;
