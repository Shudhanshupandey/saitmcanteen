import { SharedTypes } from '@saitm/db';

// Re-export Shared Types
export type MenuItem = SharedTypes.MenuItem;
export type OrderItem = SharedTypes.OrderItem;
export type OrderStatus = SharedTypes.OrderStatus;
export type PaymentStatus = SharedTypes.PaymentStatus;
export type PaymentMethod = SharedTypes.PaymentMethod;
export type StudentDetails = SharedTypes.StudentDetails;
export type Order = SharedTypes.Order;
export type WalletUser = SharedTypes.WalletUser;
export type TransactionType = SharedTypes.TransactionType;
export type TransactionStatus = SharedTypes.TransactionStatus;
export type TransactionMethod = SharedTypes.TransactionMethod;
export type WalletTransactionRecord = SharedTypes.WalletTransactionRecord;
export type AnalyticsData = SharedTypes.AnalyticsData;

// App Specific Types

// Chat Message
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  metadata?: {
    orderSummary?: OrderItem[];
    totalAmount?: number;
    estimatedReadyTime?: string;
    paymentRequired?: boolean;
    orderId?: string;
  };
}

// Chat Context (for AI)
export interface ChatContext {
  userId?: string;
  messages: ChatMessage[];
  currentOrder: OrderItem[];
  studentDetails: Partial<StudentDetails>;
  orderStep: 'browsing' | 'selecting' | 'details' | 'confirmation' | 'payment' | 'completed';
  menu: MenuItem[];
  walletBalance?: number;
  paymentMethod?: PaymentMethod;
}

// Socket Events
export interface ServerToClientEvents {
  'order-status-update': (data: { orderId: string; status: OrderStatus }) => void;
  'new-order': (order: Order) => void;
  'order-ready-soon': (data: { orderId: string; minutesLeft: number; message?: string }) => void;
  'order-alert': (data: { orderId: string; message: string }) => void;
  'wallet-balance-update': (data: { mobile: string; balance: number }) => void;
  'menu-updated': () => void;
}

export interface ClientToServerEvents {
  'join-order-room': (orderId: string) => void;
  'leave-order-room': (orderId: string) => void;
  'join-admin-room': () => void;
  'update-order-status': (data: { orderId: string; status: OrderStatus }) => void;
  'new-order': (order: Order) => void;
  'menu-update': () => void;
}

// Chat Response
export interface ChatResponse {
  message: string;
  orderUpdate?: {
    items?: OrderItem[];
    studentDetails?: Partial<StudentDetails>;
    step?: ChatContext['orderStep'];
    readyForPayment?: boolean;
    orderConfirmed?: boolean;
    paymentMethod?: PaymentMethod;
  };
  context?: ChatContext;
}

// API Response
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Recommendation
export interface Recommendation {
  item: MenuItem;
  reason: string;
}

export interface RecommendationResponse {
  recommendations: Recommendation[];
  forItem?: string;
}
