import mongoose, { Schema, Document, Model } from 'mongoose';

// Interface for MenuItem document
export interface IMenuItem extends Document {
    name: string;
    description: string;
    price: number;
    prepTime: number;
    category: string;
    available: boolean;
    availableFrom?: string; // HH:mm format (24h)
    availableTill?: string; // HH:mm format (24h)
    image?: string;
    recommendedWith: string[];
    popular: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// Schema definition
const MenuItemSchema = new Schema<IMenuItem>(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            unique: true,
            trim: true,
        },
        description: {
            type: String,
            default: '',
        },
        price: {
            type: Number,
            required: [true, 'Price is required'],
            min: [0, 'Price cannot be negative'],
        },
        prepTime: {
            type: Number,
            default: 10,
            min: [1, 'Prep time must be at least 1 minute'],
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            trim: true,
        },
        available: {
            type: Boolean,
            default: true,
            alias: 'isAvailable' // Support both available and isAvailable
        },
        availableFrom: {
            type: String,
            match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:mm)'],
        },
        availableTill: {
            type: String,
            match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:mm)'],
        },
        image: {
            type: String,
            default: '',
        },
        recommendedWith: {
            type: [String],
            default: [],
        },
        popular: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes for common queries
MenuItemSchema.index({ category: 1 });
MenuItemSchema.index({ available: 1 });
MenuItemSchema.index({ popular: 1 });

// Prevent model recompilation in development
const MenuItem: Model<IMenuItem> =
    mongoose.models.MenuItem || mongoose.model<IMenuItem>('MenuItem', MenuItemSchema);

export default MenuItem;
