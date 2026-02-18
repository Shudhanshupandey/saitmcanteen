import mongoose, { Schema, Document, Model } from 'mongoose';

// Interface for User document
export interface IUser extends Document {
    mobile: string;
    name: string;
    rollNumber: string;
    walletBalance: number;
    walletActive: boolean;
    role: 'student' | 'admin';
    password?: string;
    createdAt: Date;
    updatedAt: Date;
}

// User schema
const UserSchema = new Schema<IUser>(
    {
        mobile: {
            type: String,
            required: [true, 'Mobile number is required'],
            unique: true,
            match: [/^[6-9]\d{9}$/, 'Invalid Indian mobile number'],
            trim: true,
        },
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            minlength: [2, 'Name must be at least 2 characters'],
            maxlength: [100, 'Name cannot exceed 100 characters'],
        },
        rollNumber: {
            type: String,
            required: [true, 'Roll number is required'],
            trim: true,
        },
        password: {
            type: String,
            select: false, // Don't return password by default
        },
        walletBalance: {
            type: Number,
            default: 0,
            min: [0, 'Wallet balance cannot be negative'],
        },
        walletActive: {
            type: Boolean,
            default: true,
        },
        role: {
            type: String,
            enum: ['student', 'admin'],
            default: 'student',
        },
    },
    {
        timestamps: true,
        optimisticConcurrency: true,
    }
);

// Indexes
UserSchema.index({ mobile: 1 }, { unique: true });
UserSchema.index({ rollNumber: 1 });
UserSchema.index({ walletActive: 1 });

// Prevent model recompilation in development
// @ts-ignore
if (process.env.NODE_ENV === 'development') delete mongoose.models.User;

const User: Model<IUser> =
    mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;
