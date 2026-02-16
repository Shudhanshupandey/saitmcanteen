import mongoose, { Schema, Document, Model } from 'mongoose';

// New Order status enum
export const ORDER_STATUSES = ['NEW', 'COOKING', 'READY', 'COMPLETED', 'CANCELLED'] as const;
export type OrderStatusType = typeof ORDER_STATUSES[number];

// Payment method enum
export const ORDER_PAYMENT_METHODS = ['UPI', 'WALLET', 'MIXED'] as const;
export type OrderPaymentMethodType = typeof ORDER_PAYMENT_METHODS[number];

// Payment status enum
export const PAYMENT_STATUSES = ['PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatusType = typeof PAYMENT_STATUSES[number];

// Order item subdocument
export interface IOrderItem {
    menuItemId?: string;
    name: string;
    quantity: number;
    price: number;
    prepTime: number;
}

// Student details subdocument
export interface IStudentDetails {
    name: string;
    mobile: string;
    rollNumber: string;
}

// Interface for Order document
export interface IOrder extends Document {
    orderId: string;
    userId: mongoose.Types.ObjectId; // Reference to User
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
    preparationTime: number; // Added for manually set prep time
    completedAt?: Date; // Added for tracking completion time
    rating?: number;
    transactionId?: string;
    createdAt: Date;
    updatedAt: Date;
}

// Order item schema
const OrderItemSchema = new Schema<IOrderItem>(
    {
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
    },
    { _id: false }
);

// Student details schema
const StudentDetailsSchema = new Schema<IStudentDetails>(
    {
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
    },
    { _id: false }
);

// Order schema
const OrderSchema = new Schema<IOrder>(
    {
        orderId: {
            type: String,
            required: true,
            unique: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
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
                validator: (items: IOrderItem[]) => items.length > 0,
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
            enum: ORDER_STATUSES,
            default: 'NEW', // Changed default to NEW
        },
        paymentStatus: {
            type: String,
            enum: PAYMENT_STATUSES,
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
            enum: ORDER_PAYMENT_METHODS,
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
    },
    {
        timestamps: true,
    }
);

// Indexes
OrderSchema.index({ status: 1 });
OrderSchema.index({ paymentStatus: 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ 'studentDetails.mobile': 1 });

const Order: Model<IOrder> =
    mongoose.models.Order || mongoose.model<IOrder>('Order', OrderSchema);

export default Order;
