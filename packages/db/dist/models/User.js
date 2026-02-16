"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
// User schema
const UserSchema = new mongoose_1.Schema({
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
}, {
    timestamps: true,
    optimisticConcurrency: true,
});
// Indexes
UserSchema.index({ mobile: 1 }, { unique: true });
UserSchema.index({ rollNumber: 1 });
UserSchema.index({ walletActive: 1 });
// Prevent model recompilation in development
// @ts-ignore
if (process.env.NODE_ENV === 'development')
    delete mongoose_1.default.models.User;
const User = mongoose_1.default.models.User || mongoose_1.default.model('User', UserSchema);
exports.default = User;
