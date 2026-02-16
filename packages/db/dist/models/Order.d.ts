import mongoose, { Document, Model } from 'mongoose';
export declare const ORDER_STATUSES: readonly ["NEW", "COOKING", "READY", "COMPLETED", "CANCELLED"];
export type OrderStatusType = typeof ORDER_STATUSES[number];
export declare const ORDER_PAYMENT_METHODS: readonly ["UPI", "WALLET", "MIXED"];
export type OrderPaymentMethodType = typeof ORDER_PAYMENT_METHODS[number];
export declare const PAYMENT_STATUSES: readonly ["PENDING", "COMPLETED", "FAILED", "REFUNDED"];
export type PaymentStatusType = typeof PAYMENT_STATUSES[number];
export interface IOrderItem {
    menuItemId?: string;
    name: string;
    quantity: number;
    price: number;
    prepTime: number;
}
export interface IStudentDetails {
    name: string;
    mobile: string;
    rollNumber: string;
}
export interface IOrder extends Document {
    orderId: string;
    userId: mongoose.Types.ObjectId;
    studentDetails: IStudentDetails;
    items: IOrderItem[];
    totalAmount: number;
    status: OrderStatusType;
    paymentStatus: PaymentStatusType;
    paymentMethod: OrderPaymentMethodType;
    walletAmountUsed: number;
    upiAmountUsed: number;
    estimatedReadyAt: Date;
    adminAdjustedTime: boolean;
    preparationTime: number;
    completedAt?: Date;
    rating?: number;
    transactionId?: string;
    createdAt: Date;
    updatedAt: Date;
}
declare const Order: Model<IOrder>;
export default Order;
