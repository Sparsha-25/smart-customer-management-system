import React, { useState, useEffect } from 'react';
import { 
  Users, ShoppingBag, FolderHeart, TrendingUp, Search, PlusCircle, Trash, Edit3, 
  MessageSquare, UserCheck, Settings, Download, Database, ShieldAlert, KeyRound, 
  RefreshCw, CheckCircle, Bell, ArrowLeft, Send, Sparkles, FileSpreadsheet, Eye, 
  Layers, Smile, AlertCircle, HelpCircle, Laptop, Menu, X, Check, FileText, ChevronDown, ChevronUp, Camera,
  Activity
} from 'lucide-react';

// Type definitions matching server API
import { User, Customer, Product, Order, Feedback, Complaint, LiveChatMessage, Notification, DashboardStats } from './types';
import { CountUp, KPICard } from './components/CountUp';
import { OrderTimeline } from './components/OrderTimeline';
import { CustomerQrCard } from './components/CustomerQrCard';
import { QrCameraScanner } from './components/QrCameraScanner';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // Navigation & Sessions
  const [sessionUser, setSessionUser] = useState<{
    id: string;
    username: string;
    email: string;
    role: 'admin' | 'employee' | 'customer';
    customerProfile?: Customer | null;
  } | null>(null);

  // Active Main Panel views: 'dashboard', 'customers', 'products', 'orders', 'feedbacks', 'complaints', 'schema', 'logs'
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Mobile UI Sidebar toggle state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Authentication and Register screen variables
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot' | 'otp'>('login');
  const [usernameInput, setUsernameInput] = useState<string>('admin');
  const [passwordInput, setPasswordInput] = useState<string>('password');
  const [emailInput, setEmailInput] = useState<string>('');
  const [fullNameInput, setFullNameInput] = useState<string>('');
  
  // Advanced CRM Form state properties
  const [custPhone, setCustPhone] = useState<string>('');
  const [custCompany, setCustCompany] = useState<string>('');
  const [custAddress, setCustAddress] = useState<string>('');
  
  // Verification security parameters
  const [otpRequiredUserId, setOtpRequiredUserId] = useState<string>('');
  const [otpValueInput, setOtpValueInput] = useState<string>('');
  const [otpSimulatedNotification, setOtpSimulatedNotification] = useState<string | null>(null);
  const [otpCounter, setOtpCounter] = useState<number>(300); // 5 mins countdown

  // Active database list states
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);

  // Search & Filter parameters
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerFilterStatus, setCustomerFilterStatus] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [productFilterCat, setProductFilterCat] = useState('all');

  // Customer Profile Detail Modal View state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState<{
    customer: Customer;
    history: {
      orders: Order[];
      feedbacks: Feedback[];
      complaints: Complaint[];
      chatbotSessions: any[];
    }
  } | null>(null);

  // Master stats counts
  const [stats, setStats] = useState<DashboardStats | null>(null);

  // Loading indicator states
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Active CRUD Dialog Forms
  const [dialogMode, setDialogMode] = useState<'create_customer' | 'edit_customer' | 'create_product' | 'restock_product' | 'create_order' | 'create_feedback' | 'create_complaint' | null>(null);
  const [currentEditId, setCurrentEditId] = useState<string | null>(null);

  // Dialog specific parameters
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formStatus, setFormStatus] = useState<'active' | 'inactive'>('active');

  // Products custom states
  const [formProductCategory, setFormProductCategory] = useState('');
  const [formProductDescription, setFormProductDescription] = useState('');
  const [formProductPrice, setFormProductPrice] = useState('499');
  const [formProductStock, setFormProductStock] = useState('50');

  // Restocking specific states
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockAmount, setRestockAmount] = useState<string>('50');

  // Direct checkout states
  const [orderCartItem, setOrderCartItem] = useState<{ productId: string; quantity: number }>({ productId: '', quantity: 1 });
  const [orderPaymentMethod, setOrderPaymentMethod] = useState<'card' | 'bank_transfer' | 'digital_wallet' | 'unpaid'>('card');
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  const toggleOrderExpansion = (orderId: string) => {
    setExpandedOrders(prev => ({
      ...prev,
      [orderId]: !prev[orderId]
    }));
  };

  // Complaining or review states
  const [formComplaintTitle, setFormComplaintTitle] = useState('');
  const [formComplaintDesc, setFormComplaintDesc] = useState('');
  const [formRatingValue, setFormRatingValue] = useState<number>(5);
  const [formCommentText, setFormCommentText] = useState('');

  // AI Assistant panel toggling
  const [aiWidgetOpen, setAiWidgetOpen] = useState(false);
  const [aiChatLogs, setAiChatLogs] = useState<Array<{ sender: 'user' | 'assistant'; text: string; ts: string }>>([
    { sender: 'assistant', text: "Hello! I am your AI secure CRM assistant. I can fetch live orders, track delivery tags or recommend enterprise systems. How may I support you today?", ts: new Date().toLocaleTimeString() }
  ]);
  const [aiChatPrompt, setAiChatPrompt] = useState('');
  const [aiResponding, setAiResponding] = useState(false);

  // Real-time Live support dashboard states
  const [liveChatRoomActive, setLiveChatRoomActive] = useState(false);
  const [liveChatMessages, setLiveChatMessages] = useState<LiveChatMessage[]>([]);
  const [liveChatInput, setLiveChatInput] = useState('');

  // QR scanner simulation states
  const [simulatedScannerActive, setSimulatedScannerActive] = useState(false);
  const [scannerViewMode, setScannerViewMode] = useState<'camera' | 'simulator'>('camera');
  const [scanResult, setScanResult] = useState<string | null>(null);

  // Load standard analytics database seeds on initial compile
  useEffect(() => {
    fetchCoreData();
    // Simulate real-time logs updating
    const interval = setInterval(() => {
      syncNotifications();
      syncActivityLogs();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Sync OTP timer
  useEffect(() => {
    let timer: any;
    if (authMode === 'otp' && otpCounter > 0) {
      timer = setInterval(() => {
        setOtpCounter(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [authMode, otpCounter]);

  const fetchCoreData = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/customers').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
      fetch('/api/orders').then(r => r.json()),
      fetch('/api/feedbacks').then(r => r.json()),
      fetch('/api/complaints').then(r => r.json()),
      fetch('/api/analytics/stats').then(r => r.json()),
      fetch('/api/admin/activity-logs').then(r => r.json()),
      fetch('/api/notifications').then(r => r.json())
    ]).then(([custs, prods, ords, fb, compl, analyticStats, logs, notifs]) => {
      setCustomers(custs);
      setProducts(prods);
      setOrders(ords);
      setFeedbacks(fb);
      setComplaints(compl);
      if (analyticStats.success) {
        setStats(analyticStats.stats);
      }
      setActivityLogs(logs);
      setNotifications(notifs);
      setLoading(false);
    }).catch(err => {
      console.error("Data syncing error", err);
      setLoading(false);
    });
  };

  const syncNotifications = () => {
    fetch('/api/notifications')
      .then(r => r.json())
      .then(da => {
        setNotifications(da);
      });
  };

  const syncActivityLogs = () => {
    fetch('/api/admin/activity-logs')
      .then(r => r.json())
      .then(data => {
        setActivityLogs(data);
      })
      .catch(err => console.error("Error syncing activity logs:", err));
  };

  // -------------------------------------------------------------
  // CONTROLLERS & ACTIONS HANDLERS
  // -------------------------------------------------------------
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);

    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: usernameInput, password: passwordInput })
    })
    .then(r => r.json())
    .then(res => {
      setSubmitting(false);
      if (res.success) {
        setOtpRequiredUserId(res.userId);
        setOtpCounter(300); // 5 mins
        setAuthMode('otp');
        // Show simulated notification box
        setOtpSimulatedNotification(res.smsSimulatedMessage);
        
        // Auto erase simulated SMS banner after 12s
        setTimeout(() => setOtpSimulatedNotification(null), 12000);
      } else {
        setAuthError(res.message || "Failed credentials.");
      }
    })
    .catch(err => {
      setSubmitting(false);
      setAuthError("Network server authentication offline.");
    });
  };

  const handleVerifyOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);

    fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: otpRequiredUserId, otp: otpValueInput })
    })
    .then(r => r.json())
    .then(res => {
      setSubmitting(false);
      if (res.success) {
        setSessionUser(res.user);
        // Direct roles configuration to matching tabs
        if (res.user.role === 'customer') {
          setActiveTab('dashboard');
        } else {
          setActiveTab('dashboard');
        }
        // Sync tables immediately
        fetchCoreData();
      } else {
        setAuthError(res.message || "Invalid OTP credentials.");
      }
    })
    .catch(err => {
      setSubmitting(false);
      setAuthError("Error connecting to security gateway.");
    });
  };

  const handleResendOtp = () => {
    fetch('/api/auth/resend-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: otpRequiredUserId })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        setOtpCounter(300);
        setOtpSimulatedNotification(res.smsSimulatedMessage);
        setTimeout(() => setOtpSimulatedNotification(null), 12000);
      }
    });
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);

    fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailInput })
    })
    .then(r => r.json())
    .then(res => {
      setSubmitting(false);
      if (res.success) {
        setOtpSimulatedNotification(res.simulatedMessage);
        setAuthMode('login');
      } else {
        setAuthError(res.message || "Email address not recognized.");
      }
    });
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);

    fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: usernameInput,
        email: emailInput,
        password: passwordInput,
        role: 'customer', // Self registration default role is Customer
        name: fullNameInput,
        phone: custPhone,
        company: custCompany,
        address: custAddress
      })
    })
    .then(r => r.json())
    .then(res => {
      setSubmitting(false);
      if (res.success) {
        setAuthMode('login');
        setOtpSimulatedNotification("Simulated Welcome Email and dynamic verification tags created!");
        setTimeout(() => setOtpSimulatedNotification(null), 6000);
      } else {
        setAuthError(res.message || "Registration fields missing or invalid.");
      }
    });
  };

  const handleLogout = () => {
    setSessionUser(null);
    setAuthMode('login');
    setUsernameInput('admin');
    setPasswordInput('password');
    setOtpValueInput('');
  };

  // -------------------------------------------------------------
  // CLIENT CRUDS (Dynamic UI handlers)
  // -------------------------------------------------------------
  const submitCustomerForm = (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = dialogMode === 'edit_customer' ? `/api/customers/${currentEditId}` : '/api/customers';
    const method = dialogMode === 'edit_customer' ? 'PUT' : 'POST';

    fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formName,
        email: formEmail,
        phone: formPhone,
        company: formCompany,
        address: formAddress,
        status: formStatus
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success || res.id || res.customer) {
        setDialogMode(null);
        fetchCoreData();
        clearCustomerForms();
      }
    });
  };

  const clearCustomerForms = () => {
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormCompany('');
    setFormAddress('');
    setFormStatus('active');
    setCurrentEditId(null);
  };

  const openEditCustomer = (cust: Customer) => {
    setFormName(cust.name);
    setFormEmail(cust.email);
    setFormPhone(cust.phone);
    setFormCompany(cust.company);
    setFormAddress(cust.address);
    setFormStatus(cust.status);
    setCurrentEditId(cust.id);
    setDialogMode('edit_customer');
  };

  const triggerDeleteCustomer = (id: string) => {
    if (confirm("Are you sure you want to delete this customer record? This operates on live database profiles.")) {
      fetch(`/api/customers/${id}`, { method: 'DELETE' })
        .then(r => r.json())
        .then(() => {
          fetchCoreData();
          if (selectedCustomerId === id) setSelectedCustomerId(null);
        });
    }
  };

  // Product submission
  const submitProductForm = (e: React.FormEvent) => {
    e.preventDefault();
    fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formName,
        description: formProductDescription,
        category: formProductCategory || 'Software',
        stock: formProductStock,
        price: formProductPrice
      })
    })
    .then(r => r.json())
    .then(() => {
      setDialogMode(null);
      fetchCoreData();
      setFormName('');
      setFormProductDescription('');
      setFormProductCategory('');
    });
  };

  // Inventory restock submission
  const submitRestockForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProduct) return;
    fetch(`/api/products/${restockProduct.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stock: Number(restockAmount)
      })
    })
    .then(r => r.json())
    .then((res) => {
      if (res.success) {
        setDialogMode(null);
        fetchCoreData();
        setRestockProduct(null);
        alert(`Successfully updated inventory stock for ${res.product.name} to ${res.product.stock} units.`);
      } else {
        alert(res.message || "Failed to update inventory.");
      }
    });
  };

  // Checkout submission
  const submitOrderCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderCartItem.productId) return alert("Select product to checkout");
    
    // Auto find match customer ID based on active logged in session
    let targetCustomerId = "";
    if (sessionUser?.role === 'customer') {
      const liveC = customers.find(c => c.userId === sessionUser.id);
      if (liveC) targetCustomerId = liveC.id;
    } else {
      // Admin/Employee can select default customer
      targetCustomerId = customers[0]?.id || "";
    }

    if (!targetCustomerId) {
      return alert("Configure a related Customer Profile first inside records.");
    }

    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: targetCustomerId,
        items: [{
          productId: orderCartItem.productId,
          quantity: Number(orderCartItem.quantity)
        }],
        paymentMethod: orderPaymentMethod
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        setDialogMode(null);
        fetchCoreData();
        if (orderPaymentMethod === 'unpaid') {
          alert(`Unpaid Invoice #${res.order.id} for $${res.order.totalAmount} has been generated. You can verify funds and clear it in the Invoices Ledger.`);
        } else {
          alert(`Payment processed immediately via ${orderPaymentMethod}. Invoice #${res.order.id} ($${res.order.totalAmount}) is cleared!`);
        }
      } else {
        alert(res.message || "Order checkout failed.");
      }
    });
  };

  // Feedback analysis (Classified via automated semantic tool or fallback)
  const submitFeedbackRating = (e: React.FormEvent) => {
    e.preventDefault();
    let targetCustomerId = customers[0]?.id;
    
    if (sessionUser?.role === 'customer') {
      const match = customers.find(c => c.userId === sessionUser.id);
      if (match) targetCustomerId = match.id;
    }

    if (!targetCustomerId) {
      return alert("Customer mapping record missing.");
    }

    fetch('/api/feedbacks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: targetCustomerId,
        rating: formRatingValue,
        comment: formCommentText
      })
    })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        setFormCommentText('');
        setDialogMode(null);
        fetchCoreData();
      }
    });
  };

  // Complaint log
  const submitComplaintLog = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Ticket generated securely. Assigned specialized desk team lead.");
    setDialogMode(null);
  };

  // View Customer profile page with logs
  const handleSelectCustomerProfile = (id: string) => {
    setSelectedCustomerId(id);
    fetch(`/api/customers/${id}`)
      .then(r => r.json())
      .then(res => {
        if (res.success) {
          setSelectedCustomerDetail(res);
        }
      });
  };

  // -------------------------------------------------------------
  // AI CONCIERGE CHATBOT DIALOG HANDLERS
  // -------------------------------------------------------------
  const handleSendAiMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiChatPrompt.trim()) return;

    const userText = aiChatPrompt;
    setAiChatPrompt('');
    
    // Append User message to current layout feed
    setAiChatLogs(prev => [...prev, {
      sender: 'user',
      text: userText,
      ts: new Date().toLocaleTimeString()
    }]);

    setAiResponding(true);

    let customerIdQuery = "";
    if (sessionUser?.role === 'customer') {
      const found = customers.find(c => c.userId === sessionUser.id);
      if (found) customerIdQuery = found.id;
    }

    fetch('/api/chatbot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        customerId: customerIdQuery || undefined
      })
    })
    .then(r => r.json())
    .then(res => {
      setAiResponding(false);
      if (res.success) {
        setAiChatLogs(prev => [...prev, {
          sender: 'assistant',
          text: res.reply,
          ts: new Date().toLocaleTimeString()
        }]);
      }
    })
    .catch(() => {
      setAiResponding(false);
      setAiChatLogs(prev => [...prev, {
        sender: 'assistant',
        text: "My neural gateway timed out. Please specify again.",
        ts: new Date().toLocaleTimeString()
      }]);
    });
  };

  // -------------------------------------------------------------
  // LIVE SIMULATED CHATROOM HANDLERS
  // -------------------------------------------------------------
  const handleSendLiveMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveChatInput.trim()) return;

    const senderId = sessionUser?.id || "guest_1";
    const senderName = sessionUser?.username || "Guest User";

    fetch('/api/chats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderId,
        senderName,
        message: liveChatInput,
        receiverId: 'support'
      })
    })
    .then(r => r.json())
    .then(() => {
      setLiveChatInput('');
      // Reload chats
      syncLiveChats();
    });
  };

  const syncLiveChats = () => {
    fetch('/api/chats')
      .then(r => r.json())
      .then(msgs => {
        setLiveChatMessages(msgs);
      });
  };

  useEffect(() => {
    if (liveChatRoomActive) {
      syncLiveChats();
      const interval = setInterval(() => syncLiveChats(), 4000);
      return () => clearInterval(interval);
    }
  }, [liveChatRoomActive]);


  // -------------------------------------------------------------
  // OFFLINE SVG QR CODE RENDERER (Clean safe client implementation)
  // -------------------------------------------------------------
  const renderSvgQr = (dataText: string) => {
    // Generate simulated high contrast matrix blocks based on hash bytes of the data
    const len = dataText.length;
    const blocks: boolean[][] = Array(12).fill(null).map(() => Array(12).fill(false));
    
    // Seed standard fixed finder pattern blocks
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (r === 0 || r === 3 || c === 0 || c === 3) {
          blocks[r][c] = true;
          blocks[r][11 - c] = true;
          blocks[11 - r][c] = true;
        }
      }
    }

    // Populate data based on string character codes
    for (let i = 0; i < len; i++) {
      const code = dataText.charCodeAt(i);
      const r = (code % 8) + 2;
      const c = ((code * i) % 8) + 2;
      blocks[r][c] = !blocks[r][c];
      blocks[r + 1][c] = true;
      blocks[r][c + 1] = false;
    }

    return (
      <svg className="w-32 h-32 bg-white p-2 rounded-lg" viewBox="0 0 12 12">
        {blocks.map((row, rIdx) => 
          row.map((val, cIdx) => 
            val ? <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width="1.05" height="1.05" fill="#0c0f14" /> : null
          )
        )}
      </svg>
    );
  };

  const downloadQrCode = (cust: Customer) => {
    // Simple mock text export simulating digital scan download
    const blob = new Blob([cust.qrData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `QR_Profile_${cust.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // QR scan simulator popup
  const handleSimulatedScan = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      setScanResult(parsed.id);
      handleSelectCustomerProfile(parsed.id);
      setSimulatedScannerActive(false);
      alert(`QR Code Verified: Found Profile linked to ${parsed.name}`);
    } catch {
      alert("Invalid QR parameters parsed.");
    }
  };

  // Filtered queries lists for frontend tables
  const filteredCustomers = customers.filter(c => {
    const searchMatch = !customerSearch || 
      c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.company.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.email.toLowerCase().includes(customerSearch.toLowerCase());
    
    if (customerFilterStatus === 'all') return searchMatch;
    return searchMatch && c.status === customerFilterStatus;
  });

  const filteredProducts = products.filter(p => {
    const searchMatch = !productSearch || p.name.toLowerCase().includes(productSearch.toLowerCase());
    if (productFilterCat === 'all') return searchMatch;
    return searchMatch && p.category === productFilterCat;
  });


  // -------------------------------------------------------------
  // SECURITY SIGN IN WALL RENDER
  // -------------------------------------------------------------
  if (!sessionUser) {
    return (
      <div className="min-h-screen bg-[#090b0e] text-slate-300 flex items-center justify-center p-4 selection:bg-blue-600 selection:text-white font-sans">
        
        {/* Floating simulated notification banner (e.g. dynamic SMS text simulation) */}
        {otpSimulatedNotification && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 w-full max-w-lg bg-[#0f1218] border-2 border-blue-600/60 p-4 rounded-xl shadow-2xl z-50 text-xs text-white animate-bounce">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-2 text-blue-400 font-bold uppercase tracking-wider">
                <Bell className="w-4 h-4 animate-spin" /> Simulated Message Gateway Alert
              </span>
              <button onClick={() => setOtpSimulatedNotification(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="font-mono whitespace-pre-wrap bg-slate-950 p-2.5 rounded border border-slate-800 text-blue-300">{otpSimulatedNotification}</pre>
          </div>
        )}

        <div className="w-full max-w-md bg-[#0f1218] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden p-8">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black text-white text-lg tracking-tight shadow-lg shadow-blue-600/20">AI</div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tight">Smart CRM Suite</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Relational Customer Engine</p>
            </div>
          </div>

          <div className="flex justify-center gap-4 mb-6 border-b border-slate-800 pb-2">
            <button 
              onClick={() => { setAuthMode('login'); setAuthError(null); }}
              className={`pb-2 text-sm font-bold transition-all ${authMode === 'login' || authMode === 'otp' ? 'text-blue-400 border-b-2 border-blue-500' : 'text-slate-500'}`}>
              Sign In
            </button>
            <button 
              onClick={() => { setAuthMode('register'); setAuthError(null); }}
              className={`pb-2 text-sm font-bold transition-all ${authMode === 'register' ? 'text-blue-400 border-b-2 border-blue-500' : 'text-slate-500'}`}>
              Self Register
            </button>
          </div>

          {authError && (
            <div className="mb-4 bg-red-950/40 border border-red-800 text-red-300 rounded-lg p-3 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {/* LOGIN VIEW */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1.5">User Identity Email or Username</label>
                <input 
                  type="text" 
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono" 
                  placeholder="admin, employee, or customer"
                  required
                />
              </div>

              <div>
                <div className="flex justify-between mb-1.5">
                  <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold">Secure Password</label>
                  <button 
                    type="button"
                    onClick={() => setAuthMode('forgot')}
                    className="text-[10px] text-blue-400 font-medium hover:underline">
                    Forgot Password?
                  </button>
                </div>
                <input 
                  type="password" 
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono" 
                  placeholder="Enter secret credentials"
                  required
                />
              </div>

              <div className="bg-[#161b22] p-3 rounded-lg border border-slate-800 text-[11px] text-slate-500 space-y-1">
                <span className="font-bold text-slate-300 uppercase block">💡 Relational Core Accounts Preseed:</span>
                <div className="grid grid-cols-2 gap-1 font-mono">
                  <span>admin / password</span>
                  <span>staff@crm.com / password</span>
                  <span>client@example.com / password</span>
                </div>
              </div>

              <button 
                type="submit" 
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-lg text-sm transition-all shadow-md shadow-blue-600/10 cursor-pointer disabled:opacity-50">
                {submitting ? "Signing Security Vaults..." : "Verify Identity & Send OTP"}
              </button>
            </form>
          )}

          {/* REGISTER VIEW */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 overflow-y-auto max-h-[420px] pr-1">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Full Client Name *</label>
                <input 
                  type="text" 
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500" 
                  placeholder="Olivia Harrison"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Pre-registered Username *</label>
                <input 
                  type="text" 
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono" 
                  placeholder="unique_username"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Active Email *</label>
                <input 
                  type="email" 
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono" 
                  placeholder="name@company.com"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Phone Number</label>
                <input 
                  type="text" 
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500" 
                  placeholder="+1 (555) 123-4567"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Company Entity</label>
                <input 
                  type="text" 
                  value={custCompany}
                  onChange={(e) => setCustCompany(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500" 
                  placeholder="Stellar Cloud Services"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Corporate Address</label>
                <input 
                  type="text" 
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500" 
                  placeholder="482 Pine Blvd, Seattle, WA"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Account Secret Password *</label>
                <input 
                  type="password" 
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500" 
                  placeholder="Set solid security password"
                  required
                />
              </div>

              <button 
                type="submit" 
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-lg text-sm transition-all cursor-pointer mt-4">
                {submitting ? "Writing Master Schema..." : "Create Account & Synchronize"}
              </button>
            </form>
          )}

          {/* OTP VERIFICATION VIEW */}
          {authMode === 'otp' && (
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div className="bg-blue-950/20 text-blue-400 p-4 rounded-xl border border-blue-900/40 text-center mb-2">
                <ShieldAlert className="w-6 h-6 mx-auto mb-2 text-blue-500 animate-pulse" />
                <span className="text-xs font-bold uppercase block tracking-wider">Dual Channel OTP Activated</span>
                <p className="text-[10px] text-slate-400 mt-1">A dynamic verification message was triggered. Enter the matching 6-digit code inside the security channel timeframe.</p>
              </div>

              <div>
                <div className="flex justify-between mb-1.5">
                  <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold">Verification Key Entry</label>
                  <span className="text-[11px] text-amber-500 font-bold font-mono">
                    Time Limit: {Math.floor(otpCounter / 60)}:{(otpCounter % 60).toString().padStart(2, '0')}
                  </span>
                </div>
                <input 
                  type="text" 
                  maxLength={6}
                  value={otpValueInput}
                  onChange={(e) => setOtpValueInput(e.target.value)}
                  className="w-full bg-[#161b22] tracking-[0.3em] font-black text-center border border-slate-800 rounded-lg px-3.5 py-3 text-lg text-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono" 
                  placeholder="------"
                  required
                />
              </div>

              <div className="flex justify-between text-xs pt-1">
                <button 
                  type="button" 
                  onClick={() => setAuthMode('login')} 
                  className="text-slate-500 hover:text-white flex items-center gap-1 font-medium">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </button>
                <button 
                  type="button" 
                  onClick={handleResendOtp}
                  className="text-blue-400 hover:text-blue-300 flex items-center gap-1 font-bold">
                  <RefreshCw className="w-3.5 h-3.5" /> Resend Security SMS
                </button>
              </div>

              <button 
                type="submit" 
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-lg text-sm transition-all shadow-md shadow-blue-600/10 cursor-pointer">
                {submitting ? "Checking Security Keys..." : "Verify Key & Access Suite"}
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD VIEW */}
          {authMode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="text-center mb-4">
                <KeyRound className="w-8 h-8 mx-auto text-blue-500 mb-2" />
                <h3 className="text-sm font-bold text-white">Dynamic Password Recovery</h3>
                <p className="text-[10px] text-slate-500 mt-1">Provide your corporate registered email. The server will dynamically verify and supply a temporary security password bypass.</p>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1.5">Corporate Email Address</label>
                <input 
                  type="email" 
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none" 
                  placeholder="staff@crm.com or client@example.com"
                  required
                />
              </div>

              <div className="flex justify-between items-center text-xs pt-2">
                <button 
                  type="button" 
                  onClick={() => setAuthMode('login')} 
                  className="text-slate-500 hover:text-white flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Return
                </button>
                <button 
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-lg">
                  Submit Bypass Email
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }


  // -------------------------------------------------------------
  // MASTER BACKEND SUITE VIEWPORTS (Admin Dashboard layout)
  // -------------------------------------------------------------
  return (
    <div className="flex h-screen bg-[#090b0e] text-slate-300 font-sans overflow-hidden selection:bg-blue-600 selection:text-white">

      {/* Dynamic SMS / Simulation overlay alert (visible inside app preview) */}
      {otpSimulatedNotification && (
        <div className="fixed top-4 right-4 max-w-sm bg-[#0f1218] border-2 border-blue-600/60 p-4 rounded-xl shadow-2xl z-50 text-xs text-white animate-bounce">
          <div className="flex items-center justify-between mb-1.5">
            <span className="flex items-center gap-2 text-blue-400 font-black tracking-wider uppercase">
              <Sparkles className="w-4 h-4 text-amber-400" /> SYSTEM MESSAGE INTERCEPTED
            </span>
            <button onClick={() => setOtpSimulatedNotification(null)} className="text-slate-500 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="font-mono bg-slate-950 p-2 rounded text-blue-300 text-[11px] leading-relaxed border border-slate-800">{otpSimulatedNotification}</p>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-[#0f1218] border-r border-slate-800 flex flex-col transform transition-transform duration-300 lg:relative lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-0 lg:translate-x-0'}`}>
        <div className="p-5 flex items-center justify-between border-b border-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-black text-white text-md">AI</div>
            <div>
              <h1 className="text-sm font-black text-white tracking-tight">Smart CRM Suite</h1>
              <span className="text-[9px] text-slate-500 tracking-wider font-extrabold uppercase">Full-Stack Operational v1</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User context cards status */}
        <div className="p-4 border-b border-slate-800/50">
          <div className="bg-[#161b22] p-3 rounded-lg border border-slate-800/80 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-white capitalize text-sm">
              {sessionUser.username[0]}
            </div>
            <div>
              <div className="text-xs font-bold text-white capitalize">{sessionUser.username}</div>
              <div className="text-[10px] uppercase font-bold text-blue-400 mt-0.5 tracking-widest">{sessionUser.role} Account</div>
            </div>
          </div>
        </div>

        {/* Main tabs */}
        <nav className="flex-1 px-4 py-3 space-y-1 overflow-y-auto">
          <div className="text-[9px] uppercase tracking-widest text-slate-500 font-extrabold mb-2.5 px-2">Main Menu</div>
          
          <button 
            onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'dashboard' ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
            <TrendingUp className="w-4 h-4" />
            <span>Dashboard</span>
          </button>

          {(sessionUser.role === 'admin' || sessionUser.role === 'employee') && (
            <button 
              onClick={() => { setActiveTab('customers'); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'customers' ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
              <Users className="w-4 h-4" />
              <span>Customers CRM</span>
            </button>
          )}

          <button 
            onClick={() => { setActiveTab('products'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'products' ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
            <ShoppingBag className="w-4 h-4" />
            <span>Products & Stock</span>
          </button>

          <button 
            onClick={() => { setActiveTab('orders'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'orders' ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
            <FolderHeart className="w-4 h-4" />
            <span>Order History</span>
          </button>

          <button 
            onClick={() => { setActiveTab('feedbacks'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'feedbacks' ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
            <MessageSquare className="w-4 h-4" />
            <span>Customer Feedback</span>
          </button>

          <div className="pt-4 text-[9px] uppercase tracking-widest text-slate-500 font-extrabold mb-2 px-2">Operational Dev Tools</div>

          {sessionUser.role === 'admin' && (
            <button 
              onClick={() => { setActiveTab('logs'); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${activeTab === 'logs' ? 'bg-blue-600/10 text-blue-400 border border-blue-600/20' : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
              <Layers className="w-4 h-4" />
              <span>Operational Activity Logs</span>
            </button>
          )}
        </nav>

        {/* Diagnostic QR Reader Launcher */}
        <div className="mt-auto p-4 border-t border-slate-800/60">
          <button 
            onClick={() => setSimulatedScannerActive(true)}
            className="w-full bg-[#161b22] hover:bg-slate-800 p-3 rounded-lg border border-slate-800 flex items-center gap-3 transition-colors cursor-pointer text-left">
            <div className="w-8 h-8 rounded bg-blue-600/10 text-blue-400 flex items-center justify-center border border-blue-600/25">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">Instant scanner</div>
              <div className="text-[11px] text-blue-400 font-bold">Simulate Scan QR</div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Header */}
        <header className="h-16 border-b border-slate-800/80 bg-[#0c0f14] px-4 lg:px-8 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-slate-400 hover:text-white">
              <Menu className="w-6 h-6" />
            </button>

            <div className="relative hidden sm:block">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input 
                type="text" 
                placeholder="Lookup database records..." 
                className="bg-slate-900 border border-slate-800 rounded-full pl-9 pr-4 py-1.5 text-xs w-60 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-transparent text-slate-300 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-6">
            <div className="flex items-center gap-1.5 text-slate-400 bg-slate-900/60 px-2.5 py-1 rounded-full border border-slate-800">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-ping"></div>
              <span className="text-[9px] font-bold tracking-widest font-mono uppercase text-slate-400">AI AGENT ONLINE</span>
            </div>

            {/* Global Export to PDF Button */}
            <a 
              href="/api/reports/export?type=sales" 
              target="_blank" 
              rel="noopener noreferrer"
              id="global-pdf-export-btn"
              title="Export Sales Ledger structured report"
              className="flex items-center gap-1.5 text-xs font-bold bg-blue-600/10 hover:bg-blue-600/25 border border-blue-600/30 hover:border-blue-500 text-blue-400 px-3 py-1.5 rounded-lg transition-all shadow-md shadow-blue-900/15 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export to PDF</span>
            </a>

            {/* Notification drop indicator */}
            <div className="relative group cursor-pointer">
              <Bell className="w-5 h-5 text-slate-500 hover:text-slate-300 transition-colors" />
              {notifications.filter(n => n.status === 'unread').length > 0 && (
                <span className="absolute -top-1 -right-1.5 w-4.5 h-4.5 bg-blue-600 text-[9px] font-black text-white flex items-center justify-center rounded-full border border-[#0c0f14]">
                  {notifications.filter(n => n.status === 'unread').length}
                </span>
              )}

              {/* Simple dropdown overlay representation */}
              <div className="hidden group-hover:block absolute right-0 mt-2 w-72 bg-[#0f1218] rounded-xl shadow-2xl border border-slate-800 p-3 z-50 space-y-2">
                <span className="text-[10px] text-slate-500 uppercase font-black tracking-wider block">Recent CRM Notifications Feed</span>
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {notifications.slice(0, 5).map(n => (
                    <div key={n.id} className="p-2 rounded bg-[#161b22] text-[10px] space-y-0.5 border border-slate-800">
                      <div className="flex justify-between items-center">
                        <span className="text-white font-bold capitalize">{n.title}</span>
                        <span className="text-slate-600 text-[8px]">{n.createdAt.substring(11, 16)}</span>
                      </div>
                      <p className="text-slate-400">{n.message}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && <span className="text-slate-500 text-xs block text-center py-2">No active notification items.</span>}
                </div>
              </div>
            </div>

            {/* Support Live Chatroom Launcher state */}
            <button 
              onClick={() => setLiveChatRoomActive(prev => !prev)}
              className={`relative p-2 rounded-lg cursor-pointer transition-all ${liveChatRoomActive ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
              <MessageSquare className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-green-500 rounded-full border border-[#0f1218]"></span>
            </button>

            {/* Sign out */}
            <button 
              onClick={handleLogout}
              className="text-xs bg-slate-800/50 hover:bg-red-950/20 text-slate-300 hover:text-red-400 px-3.5 py-1.5 rounded-lg font-bold border border-slate-800 tracking-wide transition-colors cursor-pointer">
              Sign Out
            </button>
          </div>
        </header>

        {/* Sub-view containers router */}
        <div className="flex-1 p-4 lg:p-6 overflow-y-auto space-y-6">
          <AnimatePresence mode="wait">

          {/* 1. MAIN SYSTEM DASHBOARD PANEL */}
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              
              {/* Dynamic KPI stats cards */}
              {stats ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <KPICard
                    title="Database Customers"
                    value={stats.totalCustomers}
                    delayIndex={0}
                  >
                    <div className="mt-1 text-green-400 text-[10px] flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      <span>{stats.activeCustomers} active profiles ({Math.round(stats.activeCustomers / stats.totalCustomers * 100)}%)</span>
                    </div>
                  </KPICard>

                  <KPICard
                    title="Total Active Orders"
                    value={stats.totalOrders}
                    delayIndex={1}
                  >
                    <div className="mt-1 text-blue-400 text-[10px] font-bold">100% database mapped</div>
                  </KPICard>

                  <KPICard
                    title="Revenue Performance"
                    value={stats.totalRevenue}
                    prefix="$"
                    valueClassName="text-2xl font-black text-emerald-400 tracking-tight"
                    delayIndex={2}
                  >
                    <div className="mt-1 text-slate-500 text-[10px] font-medium uppercase tracking-widest font-mono">Completed payments only</div>
                  </KPICard>

                  <motion.div 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3, ease: [0.25, 0.1, 0.25, 1.0] }}
                    className="bg-[#161b22] p-4.5 rounded-xl border border-slate-800 shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-slate-500 text-[10px] font-black uppercase tracking-wider block mb-1">Sentiment Ratings Map</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Smile className="w-5 h-5 text-yellow-500" />
                        <span className="text-sm font-bold text-white">Positive Index</span>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden block">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.round((stats.feedbackStats.positive / (stats.feedbackStats.positive + stats.feedbackStats.neutral + stats.feedbackStats.negative || 1)) * 100)}%` }}
                          transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
                          className="h-full bg-emerald-500"
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 font-bold">
                        <CountUp end={Math.round((stats.feedbackStats.positive / (stats.feedbackStats.positive + stats.feedbackStats.neutral + stats.feedbackStats.negative || 1)) * 100)} suffix="%" />
                      </span>
                    </div>
                  </motion.div>
                </div>
              ) : (
                <div className="bg-[#161b22] p-8 text-center rounded-xl border border-slate-800/85">Loading CRM analytical stats...</div>
              )}

              {/* Dynamic analytics graphs using highly compliant clean styled inline SVGs */}
              {stats && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Monthly Sales Revenue Chart (Dynamic SVG Bars) */}
                  <div className="lg:col-span-8 bg-[#161b22] rounded-xl border border-slate-800 p-5 flex flex-col shadow-md">
                    <div className="flex justify-between items-center mb-5">
                      <div>
                        <h3 className="text-xs font-black text-white uppercase tracking-wider">Revenue Billing Performance & Sales Tracks</h3>
                        <p className="text-[10px] text-slate-500">Includes real-time invoice calculations across active database schemas</p>
                      </div>
                      <div className="flex gap-2">
                        <a 
                          href="/api/reports/export?type=sales" 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-[10px] font-bold bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-600/20 px-3.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors">
                          <Download className="w-3.5 h-3.5" />
                          <span>Sales PDF Ledger</span>
                        </a>
                      </div>
                    </div>

                    <div className="flex-1 min-h-[220px] flex items-end gap-3 pb-2 pt-4 border-b border-slate-800">
                      {stats.monthlySales.map((item, i) => {
                        const maxVal = Math.max(...stats.monthlySales.map(m => m.amount)) || 1;
                        const barHeightPercent = Math.max(10, Math.round((item.amount / maxVal) * 100));
                        return (
                          <div key={item.month} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                            <span className="text-[9px] font-black font-mono text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">${item.amount.toLocaleString()}</span>
                            <div 
                              role="img"
                              className="w-full bg-blue-600/20 group-hover:bg-blue-600 rounded-t-md transition-all duration-300 relative border-t-2 border-blue-400"
                              style={{ height: `${barHeightPercent}%` }}>
                              <div className="absolute inset-0 bg-gradient-to-t from-transparent to-blue-500/10 rounded-t-md"></div>
                            </div>
                            <span className="text-[10px] font-mono uppercase text-slate-500 group-hover:text-white font-bold">{item.month}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Feedback Sentiment Statistics (Dynamic Pie Chart visualizer) */}
                  <div className="lg:col-span-4 bg-[#161b22] rounded-xl border border-slate-800 p-5 flex flex-col shadow-md">
                    <h3 className="text-xs font-black text-white uppercase tracking-wider mb-4">Customer Sentiment Index</h3>
                    
                    <div className="flex-1 flex items-center justify-center p-2">
                      <svg className="w-36 h-36 drop-shadow-lg" viewBox="0 0 42 42">
                        {/* Circular Rings demonstrating segments layout */}
                        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#1e293b" strokeWidth="6" />
                        
                        {/* Dynamic calculations of segments dasharrays */}
                        {(() => {
                          const total = stats.feedbackStats.positive + stats.feedbackStats.neutral + stats.feedbackStats.negative || 1;
                          const pPct = Math.round((stats.feedbackStats.positive / total) * 100);
                          const nPct = Math.round((stats.feedbackStats.neutral / total) * 100);
                          const negPct = 100 - pPct - nPct;

                          return (
                            <>
                              <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#10b981" strokeWidth="6" 
                                strokeDasharray={`${pPct} ${100 - pPct}`} strokeDashoffset="25" />
                              <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#3b82f6" strokeWidth="6" 
                                strokeDasharray={`${nPct} ${100 - nPct}`} strokeDashoffset={25 - pPct} />
                              <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#ef4444" strokeWidth="6" 
                                strokeDasharray={`${negPct} ${100 - negPct}`} strokeDashoffset={25 - pPct - nPct} />
                            </>
                          );
                        })()}

                        <g className="text-center">
                          <text x="50%" y="54%" dominantBaseline="middle" textAnchor="middle" fill="#fff" className="font-extrabold text-[5px] font-mono">CRM</text>
                        </g>
                      </svg>
                    </div>

                    <div className="space-y-2 mt-4 text-[10px] font-mono">
                      <div className="flex justify-between items-center border-b border-slate-800/40 pb-1">
                        <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span> Positive Feedbacks
                        </span>
                        <span className="text-white font-bold">{stats.feedbackStats.positive} submits</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-slate-800/40 pb-1">
                        <span className="flex items-center gap-1.5 text-blue-400 font-bold">
                          <span className="w-2.5 h-2.5 bg-blue-500 rounded-full"></span> Neutral Feedbacks
                        </span>
                        <span className="text-white font-bold">{stats.feedbackStats.neutral} submits</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-1.5 text-red-400 font-bold">
                          <span className="w-2.5 h-2.5 bg-red-400 rounded-full"></span> Negative Complaints
                        </span>
                        <span className="text-white font-bold">{stats.feedbackStats.negative} submits</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bento Grid layout combining AI Suggestions and Recent Activity Feed */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
                
                {/* Left side: AI Recommendations */}
                <div className="lg:col-span-7 bg-[#161b22] rounded-xl border border-slate-800 p-5 shadow-md flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-yellow-500 animate-spin" /> 
                          AI Smart Recommendations Engine
                        </h3>
                        <p className="text-[10px] text-slate-500">Contextual pricing models recommended dynamically based on catalog inventory triggers</p>
                      </div>
                      <button 
                        onClick={() => { setOrderCartItem({ productId: products[0]?.id || '', quantity: 1 }); setDialogMode('create_order'); }}
                        className="text-[11px] font-bold bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer">
                        <PlusCircle className="w-3.5 h-3.5" /> Checkout Cart
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {products.slice(0, 3).map((prod) => (
                        <div key={prod.id} className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/80 flex flex-col justify-between hover:border-blue-600/30 transition-all text-xs">
                          <div>
                            <div className="flex justify-between items-start gap-1">
                              <span className="text-[9px] font-extrabold font-mono bg-blue-600/10 text-blue-400 border border-blue-600/25 px-1.5 py-0.5 rounded uppercase tracking-wider block whitespace-nowrap overflow-hidden text-ellipsis max-w-[70px]">{prod.category}</span>
                              <span className="text-xs font-black font-mono text-emerald-400">${prod.price}</span>
                            </div>
                            <h4 className="text-xs font-bold text-white mt-2 line-clamp-1">{prod.name}</h4>
                            <p className="text-[9px] text-slate-500 mt-1 leading-relaxed line-clamp-2">{prod.description}</p>
                          </div>
                          <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-800/45">
                            <span className="text-[9px] text-slate-500 font-bold font-mono">Stock: {prod.stock}</span>
                            <button 
                              onClick={() => { setOrderCartItem({ productId: prod.id, quantity: 1 }); setDialogMode('create_order'); }}
                              className="text-[9px] text-blue-400 hover:text-white font-bold tracking-wider uppercase">
                              Buy &rarr;
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right side: Modern Recent Activity Panel */}
                <div className="lg:col-span-5 bg-[#161b22] rounded-xl border border-slate-800 p-5 shadow-md flex flex-col justify-between min-h-[300px]">
                  <div>
                    <div className="flex justify-between items-center mb-4 border-b border-slate-800/60 pb-3">
                      <div>
                        <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                          <Activity className="w-4 h-4 text-blue-400 animate-pulse" />
                          Recent Live Activity
                        </h3>
                        <p className="text-[10px] text-slate-500">Live scrolling feed of the last 10 system database actions</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                        <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest pl-0.5">Live Feed</span>
                      </div>
                    </div>

                    <div className="overflow-y-auto max-h-[220px] space-y-2.5 pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                      {activityLogs.length === 0 ? (
                        <div className="py-12 text-center text-slate-500 text-[11px] font-mono">
                          Waiting for live actions...
                        </div>
                      ) : (
                        activityLogs.slice(0, 10).map((log, index) => {
                          let LogIcon = Layers;
                          let actionColor = "text-blue-400 bg-blue-500/10 border-blue-500/20";
                          const act = log.action.toLowerCase();
                          
                          if (act.includes("create") || act.includes("add")) {
                            LogIcon = PlusCircle;
                            actionColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
                          } else if (act.includes("delete") || act.includes("remove")) {
                            LogIcon = Trash;
                            actionColor = "text-rose-400 bg-rose-500/10 border-rose-500/20";
                          } else if (act.includes("update") || act.includes("restock") || act.includes("modif")) {
                            LogIcon = Edit3;
                            actionColor = "text-amber-400 bg-amber-500/10 border-amber-500/20";
                          } else if (act.includes("checkout") || act.includes("order")) {
                            LogIcon = ShoppingBag;
                            actionColor = "text-indigo-400 bg-indigo-500/10 border-indigo-500/20";
                          } else if (act.includes("payment")) {
                            LogIcon = FileText;
                            actionColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
                          } else if (act.includes("feedback") || act.includes("comment") || act.includes("submit")) {
                            LogIcon = MessageSquare;
                            actionColor = "text-cyan-400 bg-cyan-500/10 border-cyan-500/20";
                          } else if (act.includes("session") || act.includes("auth")) {
                            LogIcon = ShieldAlert;
                            actionColor = "text-purple-400 bg-purple-500/10 border-purple-500/20";
                          }

                          return (
                            <motion.div 
                              key={log.id}
                              initial={{ opacity: 0, x: 10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.2, delay: index * 0.02 }}
                              className="p-2.5 bg-slate-900/40 border border-slate-805 rounded-xl flex items-start gap-2.5 hover:bg-slate-900/70 transition-colors"
                            >
                              <div className={`p-1.5 rounded-lg border flex-shrink-0 ${actionColor}`}>
                                <LogIcon className="w-3.5 h-3.5" />
                              </div>
                              <div className="flex-1 min-w-0 space-y-0.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-black text-slate-200 truncate capitalize">{log.username}</span>
                                  <span className="text-[9px] font-mono text-slate-500 whitespace-nowrap">{log.createdAt ? log.createdAt.substring(11, 19) : "Just now"}</span>
                                </div>
                                <p className="text-[10px] text-slate-400 leading-normal">
                                  <span className="text-blue-400 font-bold mr-1">[{log.action}]</span>
                                  {log.details}
                                </p>
                              </div>
                            </motion.div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          )}


          {/* 2. CUSTOMERS CRM PANEL */}
          {activeTab === 'customers' && (
            <motion.div 
              key="customers"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              
              {/* Filter controls header */}
              <div className="bg-[#161b22] p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Lookup customer profile..." 
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg pl-8.5 pr-4 py-1.5 text-xs w-full sm:w-60 focus:outline-none focus:ring-1 focus:ring-blue-600 text-slate-300 font-mono"
                    />
                  </div>
                  <select 
                    value={customerFilterStatus}
                    onChange={(e) => setCustomerFilterStatus(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-xs rounded-lg px-3 py-1.5 focus:outline-none text-slate-400">
                    <option value="all">All Accounts Status</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Inactive Only</option>
                  </select>
                </div>

                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  <a 
                    href="/api/reports/export?type=customers" 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors">
                    <FileSpreadsheet className="w-4 h-4" /> Export Register PDF
                  </a>
                  <button 
                    onClick={() => { clearCustomerForms(); setDialogMode('create_customer'); }}
                    className="text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer">
                    <PlusCircle className="w-4 h-4" /> Add Clientele Record
                  </button>
                </div>
              </div>

              {/* Detailed custom profile view block splits */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Customers Ledger list */}
                <div className={`bg-[#161b22] rounded-xl border border-slate-800 shadow-md ${selectedCustomerId ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
                  <div className="p-4 border-b border-slate-800/60 font-bold text-slate-300 text-xs uppercase tracking-widest flex justify-between items-center">
                    <span>Active CRM Clientele Database</span>
                    <span className="text-[10px] text-slate-500 font-normal capitalize">Found {filteredCustomers.length} matching rows</span>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950 text-slate-500 border-b border-slate-800 uppercase font-mono">
                          <th className="p-3">CRM Profile name</th>
                          <th className="p-3">Company Entitity</th>
                          <th className="p-3">Phone</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Database action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {filteredCustomers.map((c) => (
                          <tr 
                            key={c.id} 
                            onClick={() => handleSelectCustomerProfile(c.id)}
                            className={`hover:bg-slate-800/30 transition-colors cursor-pointer ${selectedCustomerId === c.id ? 'bg-blue-600/5 border-l-2 border-blue-500' : ''}`}>
                            <td className="p-3">
                              <div className="font-bold text-white mb-0.5">{c.name}</div>
                              <div className="text-[10px] text-slate-500 font-mono">{c.email}</div>
                            </td>
                            <td className="p-3 font-medium text-slate-400">{c.company}</td>
                            <td className="p-3 text-slate-400 font-mono">{c.phone || "---"}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${c.status === 'active' ? 'bg-green-950/40 text-green-400 border border-green-900/35' : 'bg-slate-900 text-slate-500 border border-slate-800'}`}>
                                {c.status}
                              </span>
                            </td>
                            <td className="p-3 text-right space-x-1.5" onClick={(e) => e.stopPropagation()}>
                              <button 
                                onClick={() => openEditCustomer(c)}
                                className="p-1 text-slate-400 hover:text-white transition-colors" title="Edit schema detail">
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => triggerDeleteCustomer(c.id)}
                                className="p-1 text-slate-400 hover:text-red-400 transition-colors" title="Purge dataset record">
                                <Trash className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredCustomers.length === 0 && (
                          <tr>
                            <td colSpan={5} className="text-center py-8 text-slate-500">No customers registered match query.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Selected customer detailed profile with history */}
                {selectedCustomerId && selectedCustomerDetail && (
                  <div className="lg:col-span-5 space-y-6">
                    
                    {/* Primary Bio card */}
                    <div className="bg-[#161b22] rounded-xl border border-slate-800 p-5 shadow-lg relative">
                      <button 
                        onClick={() => setSelectedCustomerId(null)} 
                        className="absolute top-4 right-4 text-slate-400 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>

                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center font-black text-white text-lg">
                          {selectedCustomerDetail.customer.name[0]}
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-white">{selectedCustomerDetail.customer.name}</h3>
                          <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Member CRM ID: {selectedCustomerDetail.customer.id}</span>
                        </div>
                      </div>

                      {/* Bio Metadata */}
                      <div className="space-y-2 text-xs border-b border-slate-800/40 pb-4 mb-4">
                        <div className="flex justify-between"><span className="text-slate-500">Corporate Email:</span> <span className="font-mono text-white">{selectedCustomerDetail.customer.email}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Company Entity:</span> <span className="font-bold text-slate-300">{selectedCustomerDetail.customer.company}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Primary Contact:</span> <span className="font-mono text-slate-300">{selectedCustomerDetail.customer.phone || "---"}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Physical Address:</span> <span className="text-slate-400 text-right">{selectedCustomerDetail.customer.address || "---"}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Registered:</span> <span className="text-slate-400">{new Date(selectedCustomerDetail.customer.createdAt).toLocaleDateString()}</span></div>
                      </div>

                      {/* Customer QR-Based Identity Code */}
                      <CustomerQrCard 
                        customer={selectedCustomerDetail.customer} 
                        history={selectedCustomerDetail.history} 
                      />
                    </div>

                    {/* Historical Activity Logs Tab Section */}
                    <div className="bg-[#161b22] rounded-xl border border-slate-800 p-5 shadow-lg">
                      <h4 className="text-xs font-black text-white uppercase tracking-wider mb-3">Customer Relational Activities History</h4>

                      <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                        {/* Feedbacks history */}
                        {selectedCustomerDetail.history.feedbacks.map(f => (
                          <div key={f.id} className="p-3 rounded-lg bg-emerald-950/10 border border-emerald-900/25 space-y-1">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="text-emerald-400 font-extrabold font-mono uppercase tracking-wider">★ Left feedback ({f.rating}/5)</span>
                              <span className="text-slate-500 font-mono">{f.createdAt.substring(0, 10)}</span>
                            </div>
                            <p className="text-slate-300 italic text-[11px]">"{f.comment}"</p>
                            <span className="inline-block text-[9px] font-black uppercase text-emerald-400 bg-emerald-900/30 px-2 py-0.5 rounded-full border border-emerald-900/40">Classified: {f.sentiment}</span>
                          </div>
                        ))}

                        {/* Orders history */}
                        {selectedCustomerDetail.history.orders.map(o => (
                          <div key={o.id} className="p-3 rounded-lg bg-blue-950/10 border border-blue-900/25 space-y-1.5">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="text-blue-400 font-extrabold font-mono uppercase tracking-wider">🛍 Purchase: #{o.id}</span>
                              <span className="text-rose-400 font-black tracking-widest uppercase text-[9px] font-mono">${o.totalAmount}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 pr-1">
                              {o.items.map(it => `${it.quantity}x ${it.productName}`).join(", ")}
                            </div>
                            <div className="flex justify-between text-[9px] text-slate-500">
                              <span>Logistics: {o.deliveryStatus}</span>
                              <span>Payment Key: {o.paymentStatus}</span>
                            </div>
                          </div>
                        ))}

                        {/* Log empty fallbacks */}
                        {selectedCustomerDetail.history.feedbacks.length === 0 && selectedCustomerDetail.history.orders.length === 0 && (
                          <span className="text-slate-500 text-xs block text-center py-8">No historical transaction activity logs yet.</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}


          {/* 3. PRODUCTS MANAGEMENT MODULE */}
          {activeTab === 'products' && (
            <motion.div 
              key="products"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              
              {/* Product list filters */}
              <div className="bg-[#161b22] p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Lookup products catalog..." 
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg pl-8.5 pr-4 py-1.5 text-xs w-full sm:w-60 focus:outline-none text-slate-300 font-mono"
                    />
                  </div>
                  <select 
                    value={productFilterCat}
                    onChange={(e) => setProductFilterCat(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-xs rounded-lg px-3 py-1.5 focus:outline-none text-slate-400">
                    <option value="all">All Category Domains</option>
                    <option value="Software">Enterprise Software</option>
                    <option value="Integration APIs">Integration APIs</option>
                    <option value="AI Plugins">AI Plugins/Models</option>
                    <option value="Security">Database & Security</option>
                  </select>
                </div>

                {sessionUser.role !== 'customer' && (
                  <button 
                    onClick={() => { setFormName(''); setDialogMode('create_product'); }}
                    className="text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer">
                    <PlusCircle className="w-4 h-4" /> Add Product SKU
                  </button>
                )}
              </div>

              {/* Products listing display */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((p) => (
                  <div key={p.id} className={`bg-[#161b22] rounded-xl border p-5 shadow-md flex flex-col justify-between hover:border-blue-600/30 transition-all group ${p.stock < 5 ? 'border-rose-900/60 ring-1 ring-rose-500/20' : 'border-slate-800'}`}>
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-[9px] font-extrabold font-mono bg-blue-600/10 text-blue-400 border border-blue-600/25 px-2 py-0.5 rounded uppercase">{p.category}</span>
                        <span className="text-xs font-black font-mono text-emerald-400">${p.price}</span>
                      </div>
                      
                      <h4 className="text-xs font-extrabold text-white mt-3 group-hover:text-blue-400 transition-colors">{p.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-2 leading-relaxed h-11 overflow-hidden line-clamp-3">{p.description}</p>
                      
                      {p.stock < 5 ? (
                        <div className="mt-3 flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/25 text-rose-400 px-2 py-1 rounded">
                          <AlertCircle className="w-3 h-3 animate-pulse text-rose-500 flex-shrink-0" />
                          <span className="text-[9px] font-bold tracking-wide uppercase font-mono">Critical Low Supply Warning</span>
                        </div>
                      ) : p.stock < 20 ? (
                        <div className="mt-3 flex items-center gap-1.5 bg-amber-500/5 border border-amber-500/15 text-amber-500 px-2 py-1 rounded">
                          <AlertCircle className="w-3 h-3 text-amber-500 flex-shrink-0" />
                          <span className="text-[9px] font-semibold tracking-wide uppercase font-mono">Moderate Inventory Supply</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-800/50 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[9px] text-slate-500 font-bold uppercase block tracking-wider">STOCK INVENTORY</span>
                        <span className={`text-[10px] font-mono font-bold ${p.stock < 5 ? 'text-rose-500 font-black animate-pulse' : p.stock < 20 ? 'text-amber-400 animate-pulse' : 'text-slate-300'}`}>{p.stock} licenses left</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={() => { 
                            setRestockProduct(p); 
                            setRestockAmount(String(p.stock)); 
                            setDialogMode('restock_product'); 
                          }}
                          className={`text-[10px] font-bold px-2 py-1.5 rounded-lg border transition-all cursor-pointer ${
                            p.stock < 5 
                              ? 'bg-rose-950/40 text-rose-400 border-rose-900/60 hover:bg-rose-900/40 hover:text-white' 
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                          }`}>
                          Restock
                        </button>
                        <button 
                          onClick={() => { setOrderCartItem({ productId: p.id, quantity: 1 }); setDialogMode('create_order'); }}
                          className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 px-3 py-1.5 rounded-lg transition-all cursor-pointer">
                          Buy Now
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}


          {/* 4. ORDERS MANAGEMENT MODULE */}
          {activeTab === 'orders' && (
            <motion.div 
              key="orders"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              
              <div className="bg-[#161b22] rounded-xl border border-slate-800 shadow-md">
                <div className="p-4 border-b border-slate-800/60 font-bold text-slate-300 text-xs uppercase tracking-widest flex justify-between items-center">
                  <span>Dynamic Invoice Systems Ledger</span>
                  <button 
                    onClick={() => { setOrderCartItem({ productId: products[0]?.id || '', quantity: 1 }); setDialogMode('create_order'); }}
                    className="text-xs font-semibold text-blue-400 hover:text-white flex items-center gap-1 bg-slate-900 border border-slate-850 px-2.5 py-1 rounded">
                    + New Invoice
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-500 border-b border-slate-800 uppercase font-mono">
                        <th className="p-3">Invoice Ref</th>
                        <th className="p-3">Target Customer</th>
                        <th className="p-3">Product details summary</th>
                        <th className="p-3 text-right">Invoice total</th>
                        <th className="p-3 text-center">Payment</th>
                        <th className="p-3 text-center">Logistics tracking</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {orders.map((o) => (
                        <React.Fragment key={o.id}>
                          <tr 
                            onClick={() => toggleOrderExpansion(o.id)}
                            className="hover:bg-slate-800/15 transition-colors cursor-pointer select-none group"
                          >
                            <td className="p-3 font-bold font-mono text-white group-hover:text-blue-400 transition-colors">#{o.id}</td>
                            <td className="p-3">
                              <span className="font-bold text-slate-300 block">{o.customerName || "Default Clientele"}</span>
                              <span className="text-[10px] text-slate-500 font-mono">C_ID: {o.customerId}</span>
                            </td>
                            <td className="p-3 font-medium text-slate-400 max-w-sm">
                              {o.items.map(it => `${it.quantity}x ${it.productName}`).join(", ")}
                            </td>
                            <td className="p-3 text-right text-emerald-400 font-bold font-mono">${o.totalAmount}</td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${o.paymentStatus === 'paid' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/35' : 'bg-red-950/20 text-red-400 border border-red-900/25'}`}>
                                {o.paymentStatus}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <div className="inline-flex items-center gap-1.5 justify-center bg-slate-900 hover:bg-slate-850 px-2.5 py-1.5 rounded-lg border border-slate-800 text-[10px] text-slate-300 font-medium transition-all shadow-inner">
                                <span className="capitalize">🚚 {o.deliveryStatus}</span>
                                {expandedOrders[o.id] ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-blue-400" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition-colors animate-pulse" />
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-right space-x-1 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              {o.paymentStatus !== 'paid' && (
                                <button 
                                  onClick={() => {
                                    fetch(`/api/orders/${o.id}`, {
                                      method: 'PUT',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ paymentStatus: 'paid' })
                                    }).then(() => {
                                      fetchCoreData();
                                      alert(`Invoice #${o.id} cleared successfully! Funds verified.`);
                                    });
                                  }}
                                  className="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2 py-1 rounded cursor-pointer transition-colors shadow shadow-emerald-900/40">
                                  Verify Funds & Clear Invoice
                                </button>
                              )}
                              {sessionUser.role !== 'customer' && (
                                <>
                                  {o.paymentStatus !== 'paid' && (
                                    <button 
                                      onClick={() => {
                                        fetch(`/api/orders/${o.id}`, {
                                          method: 'PUT',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ paymentStatus: 'paid', deliveryStatus: 'shipped' })
                                        }).then(() => fetchCoreData());
                                      }}
                                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-2 py-1 rounded border border-slate-700 cursor-pointer">
                                      Mark Paid
                                    </button>
                                  )}
                                  {o.deliveryStatus !== 'delivered' && (
                                    <button 
                                      onClick={() => {
                                        fetch(`/api/orders/${o.id}`, {
                                          method: 'PUT',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ deliveryStatus: 'delivered' })
                                        }).then(() => fetchCoreData());
                                      }}
                                      className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white font-bold px-2 py-1 rounded cursor-pointer">
                                      Delivered
                                    </button>
                                  )}
                                </>
                              )}
                            </td>
                          </tr>
                          
                          {/* Expanded Visual Timeline Sub-Row */}
                          {expandedOrders[o.id] && (
                            <tr className="bg-slate-950/20">
                              <td colSpan={7} className="p-3.5 pt-0">
                                <OrderTimeline 
                                  order={o} 
                                  isOpen={true} 
                                  onToggle={() => toggleOrderExpansion(o.id)}
                                />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}


          {/* 5. FEEDBACKS & RATINGS MODULE */}
          {activeTab === 'feedbacks' && (
            <motion.div 
              key="feedbacks"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="space-y-6"
            >
              
              <div className="bg-[#161b22] p-4.5 rounded-xl border border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider">Client Sentiments Feed</h3>
                  <p className="text-[10px] text-slate-500">Live sentiment analysis classifications computed instantly using Gemini text translation models</p>
                </div>
                <button 
                  onClick={() => setDialogMode('create_feedback')}
                  className="text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-lg transition-all cursor-pointer">
                  + Submit Feedback
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {feedbacks.map((f) => (
                  <div key={f.id} className="p-5 rounded-xl bg-[#161b22] border border-slate-800 shadow-md flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-extrabold text-white">{f.customerName}</span>
                        <span className="text-slate-500 font-mono">{f.createdAt.substring(0, 10)}</span>
                      </div>

                      {/* Display star row */}
                      <div className="flex gap-0.5" role="img" aria-label={`Rating: ${f.rating} stars`}>
                        {Array(5).fill(null).map((_, i) => (
                          <span key={i} className={`text-sm ${i < f.rating ? 'text-yellow-500' : 'text-slate-700'}`}>★</span>
                        ))}
                      </div>

                      <p className="text-slate-300 italic text-[11px] leading-relaxed">"{f.comment}"</p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-800/40 flex justify-between items-center">
                      <span className="text-[10px] text-slate-500 font-mono">Invoice Reference Context Mapped</span>
                      
                      {/* Sentiment classification block */}
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                        f.sentiment === 'positive' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-950' : 
                        f.sentiment === 'negative' ? 'bg-rose-950/20 text-rose-400 border-rose-950' : 
                        'bg-blue-950/20 text-blue-400 border-blue-950'
                      }`}>
                        {f.sentiment} Sentiment
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}





          {/* 7. RECENT OPERATIONAL LOGS AUDIT */}
          {activeTab === 'logs' && (
            <motion.div 
              key="logs"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="bg-[#161b22] rounded-xl border border-slate-800 p-5 space-y-4 text-xs"
            >
              <div>
                <h3 className="text-xs font-black text-white uppercase tracking-wider">Access Security Audit Trails & Security Monitoring</h3>
                <p className="text-[10px] text-slate-500">Live operational events indexed dynamically inside relational context monitors</p>
              </div>

              <div className="overflow-x-auto border border-slate-805 rounded-xl">
                <table className="w-full text-left font-mono">
                  <thead>
                    <tr className="bg-slate-950 text-slate-500 border-b border-slate-850 uppercase font-black tracking-wider p-2">
                      <th className="p-2.5">Event ID</th>
                      <th className="p-2.5">Operational Actor</th>
                      <th className="p-2.5">Action Code</th>
                      <th className="p-2.5">Diagnostic Details</th>
                      <th className="p-2.5">IP Address</th>
                      <th className="p-2.5 text-right font-bold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-[11px] text-slate-400">
                    {activityLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-900/50">
                        <td className="p-2.5 text-slate-500">{log.id}</td>
                        <td className="p-2.5"><span className="text-white capitalize font-bold">{log.username}</span> ({log.role})</td>
                        <td className="p-2.5 text-blue-400 font-bold">{log.action}</td>
                        <td className="p-2.5 text-slate-300">{log.details}</td>
                        <td className="p-2.5 text-slate-500">{log.ipAddress}</td>
                        <td className="p-2.5 text-right text-slate-600">{log.createdAt.substring(11, 19)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          </AnimatePresence>
        </div>
      </main>


      {/* -------------------------------------------------------------
          8. LIVE REAL-TIME CHAT SUPPORT SIMULATOR PANEL
      ------------------------------------------------------------- */}
      <AnimatePresence>
        {liveChatRoomActive && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="fixed bottom-20 right-6 w-96 max-w-full bg-[#0f1218] border-2 border-slate-800 shadow-2xl rounded-2xl flex flex-col overflow-hidden z-40 h-[480px]"
          >
          <div className="bg-[#161b22] border-b border-slate-800 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse"></span>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider leading-none">Smart CRM Desk Room</h4>
                <span className="text-[9px] text-slate-500 font-medium">Real-time Admin-Customer Chat Simulator</span>
              </div>
            </div>
            <button onClick={() => setLiveChatRoomActive(false)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#090b0e]">
            {liveChatMessages.map((m) => {
              const isMe = m.senderId === sessionUser.id;
              return (
                <div key={m.id} className={`flex flex-col max-w-[85%] ${isMe ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
                  <span className="text-[8px] text-slate-500 font-mono font-bold mb-0.5 text-neutral-300 uppercase">{m.senderName}</span>
                  <div className={`p-2.5 rounded-2xl text-[11px] leading-relaxed ${isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-slate-800 text-slate-200 rounded-tl-none'}`}>
                    {m.message}
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSendLiveMessage} className="p-3 border-t border-slate-800 bg-[#0f1218] flex gap-2">
            <input 
              type="text" 
              placeholder="Type message to support specialized desks..." 
              value={liveChatInput}
              onChange={(e) => setLiveChatInput(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-800 text-xs rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-600 text-slate-300"
            />
            <button className="bg-blue-600 hover:bg-blue-500 text-white px-3 rounded-lg flex items-center justify-center cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>


      {/* -------------------------------------------------------------
          9. FLOATING MULTI-MODAL AI CHATBOT ASSISTANT WIDGET
      ------------------------------------------------------------- */}
      <div className="fixed bottom-6 right-6 z-50">
        <AnimatePresence mode="wait">
          {!aiWidgetOpen ? (
            <motion.button 
              key="trigger"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              onClick={() => setAiWidgetOpen(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white p-3.5 rounded-full shadow-2xl transition-all cursor-pointer flex items-center justify-center border border-blue-500 hover:scale-105 active:scale-95 group"
            >
              <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            </motion.button>
          ) : (
            <motion.div 
              key="widget"
              initial={{ scale: 0.85, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0, y: 30 }}
              transition={{ type: "spring", stiffness: 260, damping: 25 }}
              className="w-80 shadow-2xl rounded-2xl border-2 border-slate-800 bg-[#0f1218] flex flex-col overflow-hidden h-[440px]"
            >
            <div className="bg-blue-600 px-4 py-3 flex items-center justify-between shadow">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                <span className="text-xs font-black text-white uppercase tracking-widest">Smart Assistant AI</span>
              </div>
              <button onClick={() => setAiWidgetOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat list views */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[#090b0e]">
              {aiChatLogs.map((it, idx) => (
                <div key={idx} className={`flex gap-2 items-start ${it.sender === 'user' ? 'justify-end' : ''}`}>
                  {it.sender === 'assistant' && (
                    <div className="w-6 h-6 rounded-full bg-blue-600 flex-shrink-0 flex items-center justify-center text-[9px] font-black text-white">AI</div>
                  )}
                  <div className={`p-2.5 rounded-2xl text-[11px] leading-relaxed max-w-[85%] ${it.sender === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-slate-805 text-slate-200 rounded-tl-none border border-slate-800/40'}`}>
                    {it.text}
                  </div>
                </div>
              ))}
              {aiResponding && (
                <div className="flex gap-2 items-start">
                  <div className="w-6 h-6 rounded-full bg-blue-600 flex-shrink-0 flex items-center justify-center text-[10px] font-black text-white animate-spin">AI</div>
                  <div className="bg-[#161b22] text-slate-400 p-2 text-xs rounded-lg animate-pulse font-mono">Assistant thinking...</div>
                </div>
              )}
            </div>

            {/* Prompt send panel */}
            <form onSubmit={handleSendAiMessage} className="p-2.5 border-t border-slate-800/80 bg-[#0f1218] flex gap-1.5 flex-shrink-0">
              <input 
                type="text" 
                placeholder="Ask about active orders, track products..." 
                value={aiChatPrompt}
                onChange={(e) => setAiChatPrompt(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-slate-700"
              />
              <button className="bg-blue-600 hover:bg-blue-500 text-white px-2.5 rounded-lg flex items-center justify-center cursor-pointer">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
      </div>


      {/* -------------------------------------------------------------
          10. ACTION MODAL FORMS DIALOGS
      ------------------------------------------------------------- */}
      <AnimatePresence>
        {dialogMode && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="w-full max-w-lg bg-[#0f1218] rounded-2xl border border-slate-800 shadow-2xl p-6 relative"
            >
            <button 
              onClick={() => setDialogMode(null)} 
              className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>

            {/* CUSTOMER CREATE FORM */}
            {(dialogMode === 'create_customer' || dialogMode === 'edit_customer') && (
              <form onSubmit={submitCustomerForm} className="space-y-4">
                <h3 className="text-xs font-black text-white uppercase tracking-wider">{dialogMode === 'edit_customer' ? "Edit Clientele details" : "Add Customer record in DB"}</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Corporate Name *</label>
                    <input 
                      type="text" 
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                      placeholder="Olivia Harrison"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Registered Email *</label>
                    <input 
                      type="email" 
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                      placeholder="olivia@stellar.com"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Phone</label>
                    <input 
                      type="text" 
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Company Entity</label>
                    <input 
                      type="text" 
                      value={formCompany}
                      onChange={(e) => setFormCompany(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                      placeholder="Stellar Cloud Services"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Corporate Billing/Shipping Address</label>
                  <input 
                    type="text" 
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                    placeholder="482 Pine Blvd, Seattle, WA"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Customer CRM Status</label>
                  <select 
                    value={formStatus}
                    onChange={(e: any) => setFormStatus(e.target.value)}
                    className="w-full bg-[#161b22] border border-slate-800 text-xs rounded-lg px-3 py-2 text-slate-300">
                    <option value="active">Active System Client</option>
                    <option value="inactive">Inactive Sandbox Mode</option>
                  </select>
                </div>

                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded-lg text-xs mt-2">
                  {dialogMode === 'edit_customer' ? "Commit detail updates" : "Register client schema"}
                </button>
              </form>
            )}

            {/* PRODUCTS LOG SKU FORM */}
            {dialogMode === 'create_product' && (
              <form onSubmit={submitProductForm} className="space-y-4">
                <h3 className="text-xs font-black text-white uppercase tracking-wider">Configure Catalog product SKU</h3>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Software Title *</label>
                  <input 
                    type="text" 
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                    placeholder="Premium Cloud Sandbox Integrator"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">SKU Category Group</label>
                  <select 
                    value={formProductCategory}
                    onChange={(e) => setFormProductCategory(e.target.value)}
                    className="w-full bg-[#161b22] border border-slate-800 text-xs rounded-lg px-3 py-2">
                    <option value="Software">Software</option>
                    <option value="Integration APIs">Integration APIs</option>
                    <option value="AI Plugins">AI Plugins</option>
                    <option value="Security">Security</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Price USD ($) *</label>
                    <input 
                      type="number" 
                      value={formProductPrice}
                      onChange={(e) => setFormProductPrice(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                      placeholder="499"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Initial Stock Supply count</label>
                    <input 
                      type="number" 
                      value={formProductStock}
                      onChange={(e) => setFormProductStock(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs" 
                      placeholder="50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Dynamic Description</label>
                  <textarea 
                    value={formProductDescription}
                    onChange={(e) => setFormProductDescription(e.target.value)}
                    className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs h-16" 
                    placeholder="Enter features specifications description..."
                  />
                </div>

                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded-lg text-xs mt-2">
                  Commit Catalog parameters
                </button>
              </form>
            )}

            {/* INVENTORY RESTOCK FORM */}
            {dialogMode === 'restock_product' && restockProduct && (
              <form onSubmit={submitRestockForm} className="space-y-4">
                <div className="flex items-center gap-2 mb-2 p-3 bg-amber-950/20 text-amber-400 border border-amber-900/40 rounded-xl">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 animate-pulse text-amber-500" />
                  <p className="text-[10px]">
                    <strong>Product replenishment console:</strong> Restocking will immediately update the active catalog system inventory in our secure ledger.
                  </p>
                </div>

                <h3 className="text-xs font-black text-white uppercase tracking-wider">Restock Inventory Console</h3>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Product Title</label>
                  <p className="text-xs font-bold text-white bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
                    {restockProduct.name} <span className="text-[10px] text-slate-500 font-mono font-normal ml-1 bg-slate-950 border border-slate-850 px-2 py-0.5 rounded">ID: {restockProduct.id}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Current Active Stock</label>
                    <p className="text-xs font-mono font-bold text-slate-300 bg-slate-900/60 border border-slate-800/60 rounded-lg px-3 py-2">
                      {restockProduct.stock} units
                    </p>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Updated Stock Level *</label>
                    <input 
                      type="number" 
                      min={0}
                      value={restockAmount}
                      onChange={(e) => setRestockAmount(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:ring-1 focus:ring-amber-500/30 focus:border-amber-500" 
                      placeholder="100"
                      required
                    />
                  </div>
                </div>

                <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg text-[10px] text-slate-500 flex justify-between items-center font-mono">
                  <span>Replenishment Offset:</span>
                  <span className={`${Number(restockAmount) - restockProduct.stock >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {Number(restockAmount) - restockProduct.stock >= 0 ? '+' : ''}
                    {Number(restockAmount) - restockProduct.stock} units
                  </span>
                </div>

                <button type="submit" className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 px-4 rounded-lg text-xs mt-2 transition-all shadow-md shadow-amber-950/40">
                  Update Inventory Supply Status
                </button>
              </form>
            )}

            {/* TRANSACTIONS BILLING CHECKOUT FORM */}
            {dialogMode === 'create_order' && (
              <form onSubmit={submitOrderCheckout} className="space-y-4">
                <div className="flex items-center gap-2 mb-2 p-3 bg-blue-950/20 text-blue-400 border border-blue-900/40 rounded-xl">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 animate-bounce" />
                  <p className="text-[10px]"><strong>Stock constraints checkpoint active:</strong> Submitting checkout automatically adjusts database inventory registers on delivery.</p>
                </div>

                <h3 className="text-xs font-black text-white uppercase tracking-wider">Dynamic CRM Checkout Portal</h3>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Target Product Portfolio *</label>
                  <select 
                    value={orderCartItem.productId}
                    onChange={(e) => setOrderCartItem(prev => ({ ...prev, productId: e.target.value }))}
                    className="w-full bg-[#161b22] border border-slate-800 text-xs rounded-lg px-3 py-2 text-slate-300">
                    <option value="">Select license asset...</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Licenses Quantity</label>
                    <input 
                      type="number" 
                      min={1}
                      value={orderCartItem.quantity}
                      onChange={(e) => setOrderCartItem(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                      className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-4 py-2 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Payment Method</label>
                    <select 
                      value={orderPaymentMethod}
                      onChange={(e: any) => setOrderPaymentMethod(e.target.value)}
                      className="w-full bg-[#161b22] border border-slate-800 text-xs rounded-lg px-3 py-2 text-slate-400">
                      <option value="card">Card Payment</option>
                      <option value="bank_transfer">Wire Bank Transfer</option>
                      <option value="digital_wallet">Secure Digital Wallet</option>
                      <option value="unpaid">Pay Later / Deferred Invoice (Unpaid)</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded-lg text-xs mt-2">
                  {orderPaymentMethod === 'unpaid' ? 'Generate Unpaid Invoiced Checkout' : 'Verify Funds & Process Payment'}
                </button>
              </form>
            )}

            {/* CRM FEEDBACK RATINGS FORM */}
            {dialogMode === 'create_feedback' && (
              <form onSubmit={submitFeedbackRating} className="space-y-4">
                <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1">
                  <Smile className="text-yellow-500" /> Share Client Feedback Rating
                </h3>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Assigned Star Level</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button 
                        key={star}
                        type="button"
                        onClick={() => setFormRatingValue(star)}
                        className={`text-2xl transition-all ${star <= formRatingValue ? 'text-yellow-500 scale-110' : 'text-slate-850'}`}>
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Feedback review comments *</label>
                  <textarea 
                    value={formCommentText}
                    onChange={(e) => setFormCommentText(e.target.value)}
                    className="w-full bg-[#161b22] border border-slate-800 rounded-lg px-3 py-2 text-xs h-20 text-white" 
                    placeholder="Enter review comments. Note: Sentiment classifiers evaluate texts instantly upon submit..."
                    required
                  />
                </div>

                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded-lg text-xs mt-2">
                  Save review & run AI evaluation
                </button>
              </form>
            )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


      {/* -------------------------------------------------------------
          11. DUAL-MODE REAL CAMERA & SIMULATOR QR CONTROL HUB
      ------------------------------------------------------------- */}
      <AnimatePresence>
        {simulatedScannerActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="w-full max-w-md bg-[#0f1218] rounded-2xl border border-slate-800/80 p-5 relative shadow-2xl shadow-black"
            >
            {/* Close trigger button */}
            <button 
              onClick={() => setSimulatedScannerActive(false)} 
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors p-1 bg-slate-900/60 hover:bg-slate-800 border border-slate-800/80 rounded-lg cursor-pointer z-30"
              title="Close scanner and release camera tracks"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Modal Title Block */}
            <div className="mb-4">
              <span className="text-[9px] font-extrabold tracking-widest text-slate-500 font-mono uppercase bg-slate-900 border border-slate-850 px-2 py-0.5 rounded">CRM Identity Scanner</span>
              <h3 className="text-sm font-black text-white uppercase tracking-wider mt-1.5 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-blue-400" />
                <span>QR Verification Terminal</span>
              </h3>
            </div>

            {/* Premium Sliding Segment Tab selectors */}
            <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-900 mb-5">
              <button
                type="button"
                onClick={() => setScannerViewMode('camera')}
                className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  scannerViewMode === 'camera'
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 font-black shadow-inner shadow-blue-900/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Active Camera Stream</span>
              </button>
              <button
                type="button"
                onClick={() => setScannerViewMode('simulator')}
                className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  scannerViewMode === 'simulator'
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 font-black shadow-inner shadow-blue-900/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Profile Simulation Bank</span>
              </button>
            </div>

            {/* Dynamic Content Views */}
            <div className="min-h-[280px] flex flex-col justify-center">
              {scannerViewMode === 'camera' ? (
                /* Hardware-accelerated camera stream matrix reader */
                <QrCameraScanner 
                  onScanSuccess={handleSimulatedScan} 
                  onClose={() => setSimulatedScannerActive(false)} 
                />
              ) : (
                /* Sandbox target data rows for direct simulator scans */
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-500 leading-normal">
                      Select any registered customer profile from the repository data bank below to simulate an incoming QR matrix scan transaction immediately.
                    </p>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1.5 divide-y divide-slate-900 pt-1">
                    {customers.map((c) => (
                      <button 
                        key={c.id}
                        type="button"
                        onClick={() => handleSimulatedScan(c.qrData)}
                        className="w-full text-left bg-[#161b22] hover:bg-slate-800 border border-slate-850 hover:border-slate-800 rounded-xl p-3 flex justify-between items-center text-xs transition-colors cursor-pointer group mt-2"
                      >
                        <div>
                          <div className="font-bold text-white group-hover:text-blue-400 transition-colors mb-0.5">{c.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{c.company}</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9px] font-mono font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/15 group-hover:bg-blue-600 group-hover:text-white transition-all uppercase">
                            Load Scan &rarr;
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
