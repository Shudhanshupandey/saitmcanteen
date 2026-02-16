import mongoose, { Schema, Document, Model } from 'mongoose';

// Transaction type enum
export const TRANSACTION_TYPES = ['CREDIT', 'DEBIT', 'TRANSFER'] as const;
export type TransactionType = typeof TRANSACTION_TYPES[number];

// Payment method enum
export const PAYMENT_METHODS = ['UPI', 'WALLET'] as const;
export type PaymentMethodType = typeof PAYMENT_METHODS[number];

// Transaction status enum
export const TRANSACTION_STATUSES = ['SUCCESS', 'FAILED', 'PENDING'] as const;
export type TransactionStatusType = typeof TRANSACTION_STATUSES[number];

// Interface for WalletTransaction document
export interface IWalletTransaction extends Document {
    userId: mongoose.Types.ObjectId;
    relatedUserId?: mongoose.Types.ObjectId; // For transfers
    type: TransactionType;
    amount: number;
    method: PaymentMethodType;
    referenceId: string;
    status: TransactionStatusType;
    description: string;
    balanceAfter: number;
    createdAt: Date;
}

// WalletTransaction schema
const WalletTransactionSchema = new Schema<IWalletTransaction>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
        },
        relatedUserId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
        },
        type: {
            type: String,
            enum: TRANSACTION_TYPES,
            required: [true, 'Transaction type is required'],
        },
        amount: {
            type: Number,
            required: [true, 'Amount is required'],
            min: [0.01, 'Amount must be at least ₹0.01'],
        },
        method: {
            type: String,
            enum: PAYMENT_METHODS,
            required: [true, 'Payment method is required'],
        },
        referenceId: {
            type: String,
            required: [true, 'Reference ID is required'],
            trim: true,
        },
        status: {
            type: String,
            enum: TRANSACTION_STATUSES,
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
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

// Indexes for common queries
WalletTransactionSchema.index({ userId: 1, createdAt: -1 });
WalletTransactionSchema.index({ status: 1 });
WalletTransactionSchema.index({ type: 1 });
WalletTransactionSchema.index({ referenceId: 1 });
WalletTransactionSchema.index({ createdAt: -1 });

// Prevent model recompilation in development
const WalletTransaction: Model<IWalletTransaction> =
    mongoose.models.WalletTransaction ||
    mongoose.model<IWalletTransaction>('WalletTransaction', WalletTransactionSchema);

export default WalletTransaction;
