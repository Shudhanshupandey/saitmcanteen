import { Document, Model } from 'mongoose';
export interface IMenuItem extends Document {
    name: string;
    description: string;
    price: number;
    prepTime: number;
    category: string;
    available: boolean;
    availableFrom?: string;
    availableTill?: string;
    image?: string;
    recommendedWith: string[];
    popular: boolean;
    createdAt: Date;
    updatedAt: Date;
}
declare const MenuItem: Model<IMenuItem>;
export default MenuItem;
