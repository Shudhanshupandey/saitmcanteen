// Menu Item
export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  prepTime: number; // in minutes
  category: string;
  available: boolean;
  availableFrom?: string; // HH:mm
  availableTill?: string; // HH:mm
  image?: string;
  recommendedWith?: string[];
  popular?: boolean;
}

// Order Item (item in cart/order)
export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  prepTime: number;
}

// Order Status
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';

// Payment Status
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

// Payment Method
export type PaymentMethod = 'UPI' | 'WALLET' | 'MIXED';

// Student Details
export interface StudentDetails {
  name: string;
  mobile: string;
  rollNumber: string;
}

// Full Order
export interface Order {
  id: string;
  userId?: string; // Optional for compatibility, but should be present
  studentDetails: StudentDetails;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  walletAmountUsed: number;
  upiAmountUsed: number;
  createdAt: string;
  updatedAt: string;
  estimatedReadyTime: string;
  adminAdjustedTime?: boolean;
  rating?: number;
  transactionId?: string;
}

// Wallet User
export interface WalletUser {
  id: string;
  mobile: string;
  name: string;
  rollNumber: string;
  walletBalance: number;
  walletActive: boolean;
  createdAt: string;
}

// Wallet Transaction
export type TransactionType = 'CREDIT' | 'DEBIT';
export type TransactionStatus = 'SUCCESS' | 'FAILED' | 'PENDING';
export type TransactionMethod = 'UPI' | 'WALLET';

export interface WalletTransactionRecord {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  method: TransactionMethod;
  referenceId: string;
  status: TransactionStatus;
  description: string;
  balanceAfter: number;
  createdAt: string;
}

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

// Analytics Data
export interface AnalyticsData {
  totalSales: number;
  totalOrders: number;
  topItems: { name: string; count: number; revenue: number }[];
  peakHours: { hour: string; orders: number }[];
  period: 'today' | 'week' | 'month' | 'year';
}

// Socket Events
export interface ServerToClientEvents {
  'order-status-update': (data: { orderId: string; status: OrderStatus }) => void;
  'new-order': (order: Order) => void;
  'order-ready-soon': (data: { orderId: string; minutesLeft: number; message?: string }) => void;
  'order-alert': (data: { orderId: string; message: string }) => void;
  'wallet-balance-update': (data: { mobile: string; balance: number }) => void;
}

export interface ClientToServerEvents {
  'join-order-room': (orderId: string) => void;
  'leave-order-room': (orderId: string) => void;
  'join-admin-room': () => void;
  'update-order-status': (data: { orderId: string; status: OrderStatus }) => void;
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


