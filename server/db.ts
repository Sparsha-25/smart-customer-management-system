import fs from 'fs';
import path from 'path';
import { 
  User, Customer, Product, Order, Payment, Feedback, 
  Complaint, Notification, ChatbotLog, ActivityLog, LiveChatMessage, DashboardStats, UserRole 
} from '../src/types';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'database.json');

interface DatabaseContent {
  users: User[];
  customers: Customer[];
  products: Product[];
  orders: Order[];
  payments: Payment[];
  feedbacks: Feedback[];
  complaints: Complaint[];
  notifications: Notification[];
  chatbot_logs: ChatbotLog[];
  activity_logs: ActivityLog[];
  live_chats: LiveChatMessage[];
}

const defaultDb: DatabaseContent = {
  users: [
    {
      id: "u_1",
      username: "admin",
      email: "admin@crm.com",
      passwordHash: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8", // "password"
      role: "admin",
      createdAt: "2026-05-15T08:00:00Z"
    },
    {
      id: "u_2",
      username: "employee",
      email: "staff@crm.com",
      passwordHash: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8", // "password"
      role: "employee",
      createdAt: "2026-05-16T10:00:00Z"
    },
    {
      id: "u_3",
      username: "customer",
      email: "client@example.com",
      passwordHash: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8", // "password"
      role: "customer",
      createdAt: "2026-05-17T09:00:00Z"
    }
  ],
  customers: [
    {
      id: "c_1",
      userId: "u_3",
      name: "Olivia Harrison",
      email: "client@example.com",
      phone: "+1 (555) 381-9402",
      company: "Stellar Cloud Systems",
      address: "482 Pine Blvd, Seattle, WA",
      status: "active",
      qrData: "{\"id\":\"c_1\",\"name\":\"Olivia Harrison\",\"ref\":\"/customer-profile/c_1\"}",
      createdAt: "2026-05-17T09:12:00Z"
    },
    {
      id: "c_2",
      name: "Marcus Vance",
      email: "marcus@vancetech.io",
      phone: "+1 (555) 720-4311",
      company: "Vance Tech Solutions",
      address: "910 Oak Ave, Austin, TX",
      status: "active",
      qrData: "{\"id\":\"c_2\",\"name\":\"Marcus Vance\",\"ref\":\"/customer-profile/c_2\"}",
      createdAt: "2026-05-18T14:30:00Z"
    },
    {
      id: "c_3",
      name: "Sophia Martinez",
      email: "sophia.m@bloommedia.com",
      phone: "+1 (555) 198-4392",
      company: "Bloom Creative Media",
      address: "73 Broadway St, New York, NY",
      status: "active",
      qrData: "{\"id\":\"c_3\",\"name\":\"Sophia Martinez\",\"ref\":\"/customer-profile/c_3\"}",
      createdAt: "2026-05-20T11:05:00Z"
    },
    {
      id: "c_4",
      name: "Ethan Chen",
      email: "ethan@apexgroup.com",
      phone: "+1 (555) 289-9401",
      company: "Apex Global Group",
      address: "1028 Market St, San Francisco, CA",
      status: "inactive",
      qrData: "{\"id\":\"c_4\",\"name\":\"Ethan Chen\",\"ref\":\"/customer-profile/c_4\"}",
      createdAt: "2026-05-21T16:45:00Z"
    }
  ],
  products: [
    {
      id: "p_1",
      name: "Enterprise Cloud CRM Suite",
      description: "High-performance customer relation management suite with automated triggers and predictive modeling.",
      category: "Software",
      stock: 42,
      price: 1250.00,
      createdAt: "2026-05-10T09:00:00Z"
    },
    {
      id: "p_2",
      name: "Smart Communications API Integrator",
      description: "Advanced SMS, email, and live messaging channel routing engine with multi-role configurations.",
      category: "Integration APIs",
      stock: 120,
      price: 499.00,
      createdAt: "2026-05-11T11:20:00Z"
    },
    {
      id: "p_3",
      name: "Automated Customer Feedback Analyzer",
      description: "Real-time AI text parsing and semantic classifier plugin with fully custom webhook dashboards.",
      category: "AI Plugins",
      stock: 85,
      price: 299.00,
      createdAt: "2026-05-12T14:00:00Z"
    },
    {
      id: "p_4",
      name: "Digital Security Sandbox Setup",
      description: "Professional sandboxed access setup protecting core transaction models and endpoints.",
      category: "Security",
      stock: 15,
      price: 2199.00,
      createdAt: "2026-05-13T10:30:00Z"
    }
  ],
  orders: [
    {
      id: "o_1",
      customerId: "c_1",
      totalAmount: 1749.00,
      paymentStatus: "paid",
      deliveryStatus: "delivered",
      items: [
        { productId: "p_1", productName: "Enterprise Cloud CRM Suite", quantity: 1, price: 1250.00 },
        { productId: "p_3", productName: "Automated Customer Feedback Analyzer", quantity: 1, price: 499.00 }
      ],
      createdAt: "2026-05-19T10:15:00Z"
    },
    {
      id: "o_2",
      customerId: "c_2",
      totalAmount: 998.00,
      paymentStatus: "pending",
      deliveryStatus: "processing",
      items: [
        { productId: "p_2", productName: "Smart Communications API Integrator", quantity: 2, price: 499.00 }
      ],
      createdAt: "2026-05-24T15:40:00Z"
    },
    {
      id: "o_3",
      customerId: "c_3",
      totalAmount: 2199.00,
      paymentStatus: "paid",
      deliveryStatus: "shipped",
      items: [
        { productId: "p_4", productName: "Digital Security Sandbox Setup", quantity: 1, price: 2199.00 }
      ],
      createdAt: "2026-05-27T12:00:00Z"
    }
  ],
  payments: [
    {
      id: "pay_1",
      orderId: "o_1",
      amount: 1749.00,
      paymentMethod: "card",
      status: "completed",
      createdAt: "2026-05-19T10:20:00Z"
    },
    {
      id: "pay_2",
      orderId: "o_3",
      amount: 2199.00,
      paymentMethod: "bank_transfer",
      status: "completed",
      createdAt: "2026-05-27T12:15:00Z"
    }
  ],
  feedbacks: [
    {
      id: "f_1",
      customerId: "c_1",
      rating: 5,
      comment: "The Enterprise CRM is incredibly intuitive. It automated our sales desk workflows completely!",
      sentiment: "positive",
      createdAt: "2026-05-20T14:00:00Z"
    },
    {
      id: "f_2",
      customerId: "c_2",
      rating: 3,
      comment: "API integrator has excellent latency but setup documentation makes it hard to coordinate roles.",
      sentiment: "neutral",
      createdAt: "2026-05-25T17:30:00Z"
    },
    {
      id: "f_3",
      customerId: "c_3",
      rating: 5,
      comment: "Brilliant support! Security solutions set up was flawless. Will purchase more modules shortly.",
      sentiment: "positive",
      createdAt: "2026-05-28T09:15:00Z"
    },
    {
      id: "f_4",
      customerId: "c_4",
      rating: 2,
      comment: "The stock level on critical security elements ran out before our checkout cleared. Quite frustrating.",
      sentiment: "negative",
      createdAt: "2026-05-28T16:20:00Z"
    }
  ],
  complaints: [
    {
      id: "comp_1",
      customerId: "c_2",
      title: "API Endpoint Intermittent Latency Spikes",
      description: "Getting sporadic 504 Gateway errors during webhook callbacks at peak US hours.",
      status: "investigating",
      createdAt: "2026-05-25T11:00:00Z"
    },
    {
      id: "comp_2",
      customerId: "c_4",
      title: "Refund delay on checkout error",
      description: "My digital wallet transfer cleared but order says unpaid. Need system manual authorization.",
      status: "pending",
      createdAt: "2026-05-28T16:45:00Z"
    }
  ],
  notifications: [
    {
      id: "n_1",
      userId: "u_3",
      title: "Order Confirmed!",
      message: "Order #o_1 has been successfully verified. Product assets ready in digital vaults.",
      status: "read",
      type: "order",
      createdAt: "2026-05-19T10:16:00Z"
    },
    {
      id: "n_2",
      userId: "all",
      title: "Smart System 2.0 Update Active",
      message: "Check out our all-new AI Sentiment Classifiers launched across channels. High accuracy indexing now live.",
      status: "unread",
      type: "system",
      createdAt: "2026-05-28T08:00:00Z"
    }
  ],
  chatbot_logs: [
    {
      id: "cb_1",
      customerId: "c_1",
      message: "How can I track my Cloud CRM license?",
      response: "Hello! You can track your Enterprise Cloud CRM Suite status by visiting your Orders profile. Your order #o_1 shows as Delivered. Your license key has been deployed inside your digital vaults.",
      createdAt: "2026-05-19T11:00:00Z"
    }
  ],
  activity_logs: [
    {
      id: "act_1",
      userId: "u_1",
      username: "admin",
      role: "admin",
      action: "System Boot and Seed Integration",
      details: "Loaded 4 core products and synced master schema with relational boundaries.",
      ipAddress: "127.0.0.1",
      createdAt: "2026-05-29T11:33:00Z"
    }
  ],
  live_chats: [
    {
      id: "lc_1",
      senderId: "c_1",
      senderName: "Olivia Harrison",
      receiverId: "support",
      message: "Hi support team! Quick query, is the sandbox secure configuration compliant with SOC2?",
      createdAt: "2026-05-29T10:00:00Z"
    },
    {
      id: "lc_2",
      senderId: "system",
      senderName: "Smart Assistant",
      receiverId: "c_1",
      message: "Support agent is currently reviewing your query. Yes, all Sandbox Security setups comply fully with SOC2 Type II audits.",
      createdAt: "2026-05-29T10:01:00Z"
    }
  ]
};

export function loadDatabase(): DatabaseContent {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2), 'utf-8');
      return defaultDb;
    }

    const data = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(data);

    // Dynamic recovery fallback for any missing database tables
    const tables: (keyof DatabaseContent)[] = [
      'users', 'customers', 'products', 'orders', 'payments', 
      'feedbacks', 'complaints', 'notifications', 'chatbot_logs', 
      'activity_logs', 'live_chats'
    ];
    tables.forEach(t => {
      if (!parsed[t] || !Array.isArray(parsed[t])) {
        parsed[t] = defaultDb[t] || [];
      }
    });

    return parsed as DatabaseContent;
  } catch (err) {
    console.error("Database reading failed, using defaults.", err);
    return defaultDb;
  }
}

export function saveDatabase(data: DatabaseContent): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error("Database writing failed.", err);
  }
}

const db = {
  get: () => loadDatabase(),
  save: (data: DatabaseContent) => saveDatabase(data),

  insert: <K extends keyof DatabaseContent>(table: K, item: DatabaseContent[K][number]): void => {
    const data = loadDatabase();
    (data[table] as any[]).push(item);
    saveDatabase(data);
  },

  update: <K extends keyof DatabaseContent>(table: K, id: string, updates: Partial<DatabaseContent[K][number]>): boolean => {
    const data = loadDatabase();
    const list = data[table] as any[];
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return false;
    list[index] = { ...list[index], ...updates };
    saveDatabase(data);
    return true;
  },

  delete: <K extends keyof DatabaseContent>(table: K, id: string): boolean => {
    const data = loadDatabase();
    const list = data[table] as any[];
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return false;
    list.splice(index, 1);
    saveDatabase(data);
    return true;
  },

  logActivity: (userId: string, username: string, role: UserRole, action: string, details: string, ip: string = "127.0.0.1") => {
    const log: ActivityLog = {
      id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      userId,
      username,
      role,
      action,
      details,
      ipAddress: ip,
      createdAt: new Date().toISOString()
    };
    db.insert('activity_logs', log);
  },

  notify: (userId: string, title: string, message: string, type: Notification['type']) => {
    const notif: Notification = {
      id: `n_${Date.now()}`,
      userId,
      title,
      message,
      status: 'unread',
      type,
      createdAt: new Date().toISOString()
    };
    db.insert('notifications', notif);
  },

  getStats: (): DashboardStats => {
    const data = loadDatabase();
    
    const totalCustomers = data.customers.length;
    const activeCustomers = data.customers.filter(c => c.status === 'active').length;
    const totalOrders = data.orders.length;
    const totalRevenue = data.orders
      .filter(o => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const monthlySales = [
      { month: "Jan", amount: 12500 },
      { month: "Feb", amount: 15400 },
      { month: "Mar", amount: 21000 },
      { month: "Apr", amount: 18200 },
      { month: "May", amount: totalRevenue || 7500 }
    ];

    const productSalesMap: Record<string, number> = {};
    data.products.forEach(p => { productSalesMap[p.name] = 0; });
    data.orders.forEach(o => {
      o.items.forEach(it => {
        productSalesMap[it.productName] = (productSalesMap[it.productName] || 0) + it.quantity * it.price;
      });
    });

    const productPerformance = Object.keys(productSalesMap).map(name => ({
      name: name.length > 18 ? name.substring(0, 18) + '...' : name,
      sales: productSalesMap[name] || 150
    })).slice(0, 5);

    const customerGrowth = [
      { date: "05-24", count: 1 },
      { date: "05-25", count: 2 },
      { date: "05-26", count: 2 },
      { date: "05-27", count: 3 },
      { date: "05-28", count: 3 },
      { date: "05-29", count: totalCustomers }
    ];

    const feedbackStats = { positive: 0, neutral: 0, negative: 0 };
    data.feedbacks.forEach(f => {
      if (f.sentiment === 'positive') feedbackStats.positive++;
      else if (f.sentiment === 'negative') feedbackStats.negative++;
      else feedbackStats.neutral++;
    });

    // Make sure we have some values
    if (data.feedbacks.length === 0) {
      feedbackStats.positive = 3;
      feedbackStats.neutral = 1;
      feedbackStats.negative = 1;
    }

    return {
      totalCustomers,
      activeCustomers,
      totalOrders,
      totalRevenue,
      monthlySales,
      productPerformance,
      customerGrowth,
      feedbackStats
    };
  }
};

export default db;
