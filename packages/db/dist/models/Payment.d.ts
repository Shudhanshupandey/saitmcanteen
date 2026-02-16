import { Document, Model } from 'mongoose';
export declare const PAYMENT_STATUSES: readonly ["PENDING", "COMPLETED", "FAILED", "REFUNDED"];
export type PaymentStatusType = typeof PAYMENT_STATUSES[number];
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
declare const Payment: Model<IPayment>;
export default Payment;
