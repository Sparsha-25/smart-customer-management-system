export type UserRole = 'admin' | 'employee' | 'customer';

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
  otpCode?: string;
  otpExpiresAt?: string;
  otpVerified?: boolean;
}

export interface Customer {
  id: string;
  userId?: string; // Links to User table if a customer registers/logs in
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  status: 'active' | 'inactive';
  qrData: string; // The URL/content contained in their QR Code
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  stock: number;
  price: number;
  image?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName?: string; // Join helper
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    price: number; // Snapshot of price
  }>;
  totalAmount: number;
  paymentStatus: 'paid' | 'unpaid' | 'pending';
  deliveryStatus: 'pending' | 'processing' | 'shipped' | 'delivered';
  createdAt: string;
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  paymentMethod: 'card' | 'bank_transfer' | 'cash' | 'digital_wallet';
  status: 'completed' | 'failed' | 'pending';
  createdAt: string;
}

export interface Feedback {
  id: string;
  customerId: string;
  customerName?: string; // Join helper
  rating: number; // 1 to 5 stars
  comment: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  createdAt: string;
}

export interface Complaint {
  id: string;
  customerId: string;
  customerName?: string; // Join helper
  title: string;
  description: string;
  status: 'pending' | 'investigating' | 'resolved';
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string; // Target user or 'all'
  title: string;
  message: string;
  status: 'unread' | 'read';
  type: 'otp' | 'order' | 'promotional' | 'system' | 'complaint';
  createdAt: string;
}

export interface ChatbotLog {
  id: string;
  customerId?: string;
  message: string;
  response: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  username: string;
  role: UserRole;
  action: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface LiveChatMessage {
  id: string;
  senderId: string; // "customer_id", "admin", "employee_id", or "system"
  senderName: string;
  receiverId: string; // Target, or "support"
  message: string;
  createdAt: string;
}

export interface DashboardStats {
  totalCustomers: number;
  activeCustomers: number;
  totalOrders: number;
  totalRevenue: number;
  monthlySales: { month: string; amount: number }[];
  productPerformance: { name: string; sales: number }[];
  customerGrowth: { date: string; count: number }[];
  feedbackStats: { positive: number; neutral: number; negative: number };
}
