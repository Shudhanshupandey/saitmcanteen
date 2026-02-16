import mongoose, { Document, Model } from 'mongoose';
export declare const TRANSACTION_TYPES: readonly ["CREDIT", "DEBIT", "TRANSFER"];
export type TransactionType = typeof TRANSACTION_TYPES[number];
export declare const PAYMENT_METHODS: readonly ["UPI", "WALLET"];
export type PaymentMethodType = typeof PAYMENT_METHODS[number];
export declare const TRANSACTION_STATUSES: readonly ["SUCCESS", "FAILED", "PENDING"];
export type TransactionStatusType = typeof TRANSACTION_STATUSES[number];
export interface IWalletTransaction extends Document {
    userId: mongoose.Types.ObjectId;
    relatedUserId?: mongoose.Types.ObjectId;
    type: TransactionType;
    amount: number;
    method: PaymentMethodType;
    referenceId: string;
    status: TransactionStatusType;
    description: string;
    balanceAfter: number;
    createdAt: Date;
}
declare const WalletTransaction: Model<IWalletTransaction>;
export default WalletTransaction;
