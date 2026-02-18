import { Document, Model } from 'mongoose';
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
declare const User: Model<IUser>;
export default User;
