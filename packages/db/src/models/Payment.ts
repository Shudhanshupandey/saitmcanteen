import mongoose, { Schema, Document, Model } from 'mongoose';

// Payment status enum (same as Order)
export const PAYMENT_STATUSES = ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatusType = typeof PAYMENT_STATUSES[number];

// Interface for Payment document
export interface IPayment extends Document {
    paymentId: string;
    orderId: string;
    amount: number;
    status: PaymentStatusType;
    transactionId?: string;
    upiReference?: string;
    createdAt: Date;
    updatedAt: Date;
}

// Payment schema
const PaymentSchema = new Schema<IPayment>(
    {
        paymentId: {
            type: String,
            required: true,
            unique: true,
        },
        orderId: {
            type: String,
            required: true,
            index: true,
        },
        amount: {
            type: Number,
            required: true,
            min: [0, 'Amount cannot be negative'],
        },
        status: {
            type: String,
            enum: PAYMENT_STATUSES,
            default: 'PENDING',
        },
        transactionId: {
            type: String,
        },
        upiReference: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes
PaymentSchema.index({ orderId: 1 });
PaymentSchema.index({ status: 1 });
PaymentSchema.index({ createdAt: -1 });

// Prevent model recompilation in development
const Payment: Model<IPayment> =
    mongoose.models.Payment || mongoose.model<IPayment>('Payment', PaymentSchema);

export default Payment;
