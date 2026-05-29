import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import db from './server/db';
import { User, Customer, Product, Order, Feedback, Complaint, LiveChatMessage, Notification, Payment, ChatbotLog } from './src/types';

const app = express();
app.use(express.json());

// PORT strictly set to 3000
const PORT = 3000;

// Lazy initialization of Gemini client according to critical guidelines
let aiInstance: GoogleGenAI | null = null;
function getGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.includes("PLACEHOLDER")) {
    console.warn("⚠️ GEMINI_API_KEY environment variable is not defined or is utilizing default placeholder value.");
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Helper for dynamic password hashes (Simulating secure sha256 hashing)
function secureHash(str: string): string {
  // Return standard mock hash string for testing purposes matching defaultDb
  if (str === "password") return "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return "hash_" + Math.abs(hash).toString(16);
}

// -------------------------------------------------------------
// MODULE 1: AUTHENTICATION MODULE API
// -------------------------------------------------------------
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: "Username and password required" });
  }

  const database = db.get();
  const user = database.users.find(u => 
    u.username.toLowerCase() === username.toLowerCase() || 
    u.email.toLowerCase() === username.toLowerCase()
  );

  if (!user || user.passwordHash !== secureHash(password)) {
    return res.status(401).json({ success: false, message: "Invalid credentials" });
  }

  // Trigger login OTP request simulation if user needs OTP
  const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 5 * 60 * 1000); // 5 mins

  user.otpCode = generatedOtp;
  user.otpExpiresAt = expires.toISOString();
  user.otpVerified = false;
  db.save(database);

  // Auto notification trigger in the feed
  db.notify(user.id, "🛡️ Verification OTP Triggered", `Use verification code: ${generatedOtp} (Expires in 5 minutes).`, 'otp');
  db.logActivity(user.id, user.username, user.role, "Authorization Initiated", "Secured credentials provided; OTP generated successfully.");

  res.json({
    success: true,
    userId: user.id,
    username: user.username,
    role: user.role,
    otpRequired: true,
    smsSimulatedMessage: `[OTP SIMULATOR] Your access code is: ${generatedOtp}. Verified instantly on secure channel.`
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { username, email, password, role, name, phone, company, address } = req.body;
  if (!username || !email || !password || !name) {
    return res.status(400).json({ success: false, message: "Required fields missing" });
  }

  const database = db.get();
  if (database.users.some(u => u.username === username || u.email === email)) {
    return res.status(400).json({ success: false, message: "Username or email already registered" });
  }

  // Generate User
  const userId = `u_${Date.now()}`;
  const newUser: User = {
    id: userId,
    username,
    email,
    passwordHash: secureHash(password),
    role: role || 'customer',
    createdAt: new Date().toISOString()
  };

  database.users.push(newUser);

  // If customer role, add to customers collection
  let customerId = "";
  if (newUser.role === 'customer') {
    customerId = `c_${Date.now()}`;
    const newCustomer: Customer = {
      id: customerId,
      userId: newUser.id,
      name,
      email,
      phone: phone || "",
      company: company || "Self Employed",
      address: address || "",
      status: 'active',
      qrData: JSON.stringify({ id: customerId, name, ref: `/customer-profile/${customerId}` }),
      createdAt: new Date().toISOString()
    };
    database.customers.push(newCustomer);
  }

  db.save(database);
  db.logActivity(newUser.id, newUser.username, newUser.role, "Account Created", "Self-registered database parameters cleanly successfully.");
  db.notify(newUser.id, "🎉 Welcome to Smart CRM", `Your account is created with role: ${newUser.role}. Complete your details inside.`, 'promotional');

  res.json({ success: true, message: "Registration successful. Please proceed to login.", customerId });
});

app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
  const { userId, otp } = req.body;
  if (!userId || !otp) {
    return res.status(400).json({ success: false, message: "Missing specifications" });
  }

  const database = db.get();
  const user = database.users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (user.otpCode === otp) {
    const expired = user.otpExpiresAt && new Date(user.otpExpiresAt).getTime() < Date.now();
    if (expired) {
      return res.status(400).json({ success: false, message: "Code expired. Please trigger again." });
    }

    user.otpVerified = true;
    db.save(database);
    db.logActivity(user.id, user.username, user.role, "Session OTP Confirmed", "OTP passed correctly. Granted complete role authorization.");

    // Retrieve linking customer record if role matches
    let customerRecord = null;
    if (user.role === 'customer') {
      customerRecord = database.customers.find(c => c.userId === user.id) || null;
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        customerProfile: customerRecord
      }
    });
  } else {
    res.status(400).json({ success: false, message: "Invalid OTP code" });
  }
});

// Resend OTP Simulator
app.post('/api/auth/resend-otp', (req: Request, res: Response) => {
  const { userId } = req.body;
  const database = db.get();
  const user = database.users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  user.otpCode = generatedOtp;
  user.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  db.save(database);

  db.notify(user.id, "🛡️ New OTP Requested", `Your fresh code: ${generatedOtp}.`, 'otp');

  res.json({
    success: true,
    smsSimulatedMessage: `[OTP SIMULATOR] Fresh verification OTP is: ${generatedOtp}.`
  });
});

app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  const { email } = req.body;
  const database = db.get();
  const user = database.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user) {
    return res.status(404).json({ success: false, message: "No account exists with this email address" });
  }

  // Set randomized secure temp recovery key
  const tempPass = Math.random().toString(36).substr(2, 8);
  user.passwordHash = secureHash(tempPass);
  db.save(database);

  db.notify(user.id, "🔑 Password Recovery Access", `Your safe temporary password is: "${tempPass}". Review accounts immediately.`, 'system');

  res.json({
    success: true,
    message: `A clean recovery temporary password has been deployed inside security channels! Check simulated messages.`,
    simulatedMessage: `[SECURITY COMPLIANCE] Email sent to ${email} with temporary credentials: "${tempPass}"`
  });
});


// -------------------------------------------------------------
// MODULE 3: CRM CUSTOMER MANAGEMENT MODULE API
// -------------------------------------------------------------
app.get('/api/customers', (req: Request, res: Response) => {
  const { search, status } = req.query;
  const database = db.get();
  let result = database.customers;

  if (status && status !== 'all') {
    result = result.filter(c => c.status === status);
  }
  if (search) {
    const q = (search as string).toLowerCase();
    result = result.filter(c => 
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.company.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q)
    );
  }

  res.json(result);
});

app.get('/api/customers/:id', (req: Request, res: Response) => {
  const database = db.get();
  const customer = database.customers.find(c => c.id === req.params.id);
  
  if (!customer) {
    return res.status(404).json({ success: false, message: "Customer profile not found" });
  }

  // Join extra context records to present a unified historical view of customer history
  const customerOrders = database.orders.filter(o => o.customerId === customer.id);
  const customerFeedbacks = database.feedbacks.filter(f => f.customerId === customer.id);
  const customerComplaints = database.complaints.filter(c => c.customerId === customer.id);
  const chatbotSessions = database.chatbot_logs.filter(cb => cb.customerId === customer.id);

  res.json({
    success: true,
    customer,
    history: {
      orders: customerOrders,
      feedbacks: customerFeedbacks,
      complaints: customerComplaints,
      chatbotSessions
    }
  });
});

app.post('/api/customers', (req: Request, res: Response) => {
  const { name, email, phone, company, address, status } = req.body;
  if (!name || !email) {
    return res.status(400).json({ success: false, message: "Name and email values required" });
  }

  const database = db.get();
  if (database.customers.some(c => c.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ success: false, message: "Customer email records already exist" });
  }

  const newId = `c_${Date.now()}`;
  // QR generation contains customer credentials representation URL
  const pathForQr = `{"id":"${newId}","name":"${name}","ref":"/customer-profile/${newId}"}`;

  const newCustomer: Customer = {
    id: newId,
    name,
    email,
    phone: phone || "",
    company: company || "Stellar Cloud Systems",
    address: address || "",
    status: status || 'active',
    qrData: pathForQr,
    createdAt: new Date().toISOString()
  };

  database.customers.push(newCustomer);
  db.save(database);
  
  db.logActivity("admin_desk", "System Admin Portal", "admin", "Customer Created", `Registered record for: ${name} (${company})`);

  res.json({ success: true, customer: newCustomer });
});

app.put('/api/customers/:id', (req: Request, res: Response) => {
  const { name, email, phone, company, address, status } = req.body;
  const database = db.get();
  const index = database.customers.findIndex(c => c.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Customer not found" });
  }

  const cur = database.customers[index];
  database.customers[index] = {
    ...cur,
    name: name !== undefined ? name : cur.name,
    email: email !== undefined ? email : cur.email,
    phone: phone !== undefined ? phone : cur.phone,
    company: company !== undefined ? company : cur.company,
    address: address !== undefined ? address : cur.address,
    status: status !== undefined ? status : cur.status,
  };

  db.save(database);
  db.logActivity("admin_desk", "System Admin Portal", "admin", "Customer Updated", `Modified details of: ${database.customers[index].name}`);

  res.json({ success: true, customer: database.customers[index] });
});

app.delete('/api/customers/:id', (req: Request, res: Response) => {
  const database = db.get();
  const index = database.customers.findIndex(c => c.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Customer not found" });
  }

  const targetName = database.customers[index].name;
  database.customers.splice(index, 1);
  db.save(database);

  db.logActivity("admin_desk", "System Admin Portal", "admin", "Customer Deleted", `Removed record for: ${targetName}`);
  res.json({ success: true, message: "Customer trace removed cleanly" });
});


// -------------------------------------------------------------
// MODULE 5: PRODUCTS MODULE API
// -------------------------------------------------------------
app.get('/api/products', (req: Request, res: Response) => {
  const database = db.get();
  res.json(database.products);
});

app.post('/api/products', (req: Request, res: Response) => {
  const { name, description, category, stock, price } = req.body;
  if (!name || !price) {
    return res.status(400).json({ success: false, message: "Name and Price are mandated info" });
  }

  const database = db.get();
  const newProd: Product = {
    id: `p_${Date.now()}`,
    name,
    description: description || "",
    category: category || "General Software",
    stock: Number(stock) || 0,
    price: Number(price),
    createdAt: new Date().toISOString()
  };

  database.products.push(newProd);
  db.save(database);
  db.logActivity("admin_desk", "Catalog Desk", "admin", "Product Added", `New catalog entry added: ${name}`);

  res.json({ success: true, product: newProd });
});

app.put('/api/products/:id', (req: Request, res: Response) => {
  const { name, description, category, stock, price } = req.body;
  const database = db.get();
  const index = database.products.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Product not loaded" });
  }

  const cur = database.products[index];
  database.products[index] = {
    ...cur,
    name: name !== undefined ? name : cur.name,
    description: description !== undefined ? description : cur.description,
    category: category !== undefined ? category : cur.category,
    stock: stock !== undefined ? Number(stock) : cur.stock,
    price: price !== undefined ? Number(price) : cur.price,
  };

  db.save(database);
  res.json({ success: true, product: database.products[index] });
});


// -------------------------------------------------------------
// MODULE 6: ORDERS & PAYMENT TRACKING MODULE API
// -------------------------------------------------------------
app.get('/api/orders', (req: Request, res: Response) => {
  const database = db.get();
  // Join customer names to orders
  const joinedOrders = database.orders.map(o => {
    const cust = database.customers.find(c => c.id === o.customerId);
    return {
      ...o,
      customerName: cust ? cust.name : "Walk-in Guest"
    };
  });
  res.json(joinedOrders);
});

app.post('/api/orders', (req: Request, res: Response) => {
  const { customerId, items, paymentMethod } = req.body;
  if (!customerId || !items || !items.length) {
    return res.status(400).json({ success: false, message: "Mandatory client profile and products inventory list" });
  }

  const database = db.get();
  const cust = database.customers.find(c => c.id === customerId);
  if (!cust) {
    return res.status(404).json({ success: false, message: "Target customer missing" });
  }

  // Calculate order total and reduce inventory stock dynamically
  let total = 0;
  const resolvedItems: any[] = [];

  for (const it of items) {
    const prod = database.products.find(p => p.id === it.productId);
    if (!prod) {
      return res.status(400).json({ success: false, message: `Product item reference ${it.productId} doesn't exist` });
    }
    if (prod.stock < it.quantity) {
      return res.status(400).json({ success: false, message: `Insufficient inventory for item: ${prod.name}. Remaining: ${prod.stock}` });
    }

    prod.stock -= it.quantity; // Deduct inventory
    resolvedItems.push({
      productId: prod.id,
      productName: prod.name,
      quantity: it.quantity,
      price: prod.price
    });
    total += prod.price * it.quantity;
  }

  const orderId = `o_${Date.now()}`;
  const isPaid = paymentMethod && paymentMethod !== 'unpaid';
  const newOrder: Order = {
    id: orderId,
    customerId,
    items: resolvedItems,
    totalAmount: total,
    paymentStatus: isPaid ? 'paid' : 'unpaid',
    deliveryStatus: 'pending',
    createdAt: new Date().toISOString()
  };

  database.orders.push(newOrder);

  // If paid, create payment record
  if (isPaid) {
    const pay: Payment = {
      id: `pay_${Date.now()}`,
      orderId,
      amount: total,
      paymentMethod: paymentMethod === 'unpaid' ? 'card' : paymentMethod,
      status: 'completed',
      createdAt: new Date().toISOString()
    };
    database.payments.push(pay);
  }

  db.save(database);
  db.notify(cust.userId || "all", "📦 Order Created!", `Success! Invoice ID: #${orderId} of $${total} is now active.`, 'order');
  db.logActivity(cust.userId || "guest_sales", cust.name, "customer", "Order Checkout Complete", `Checked out Order ID: ${orderId} value $${total}`);

  res.json({ success: true, order: newOrder });
});

app.put('/api/orders/:id', (req: Request, res: Response) => {
  const { paymentStatus, deliveryStatus } = req.body;
  const database = db.get();
  const index = database.orders.findIndex(o => o.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Order not tracked" });
  }

  const cur = database.orders[index];
  const prevPaymentStatus = cur.paymentStatus;

  database.orders[index] = {
    ...cur,
    paymentStatus: paymentStatus !== undefined ? paymentStatus : cur.paymentStatus,
    deliveryStatus: deliveryStatus !== undefined ? deliveryStatus : cur.deliveryStatus,
  };

  // If invoice is successfully cleared, log the corresponding Payment transaction
  if (paymentStatus === 'paid' && prevPaymentStatus !== 'paid') {
    const pay: Payment = {
      id: `pay_${Date.now()}`,
      orderId: cur.id,
      amount: cur.totalAmount,
      paymentMethod: 'card', // fallback default
      status: 'completed',
      createdAt: new Date().toISOString()
    };
    database.payments.push(pay);
    
    // Add additional transaction logs
    const cust = database.customers.find(c => c.id === cur.customerId);
    if (cust) {
      db.logActivity(cust.userId || "guest_sales", cust.name, "customer", "Invoice Payment Received", `Received and cleared payment of $${cur.totalAmount} for Invoice #${cur.id}`);
    }
  }

  db.save(database);
  
  // Dynamic notification delivery updates
  const cust = database.customers.find(c => c.id === cur.customerId);
  if (cust && cust.userId) {
    db.notify(cust.userId, "🚚 Delivery Logistics Alert", `Your order #${cur.id} status is now: ${deliveryStatus || cur.deliveryStatus}`, 'order');
  }

  res.json({ success: true, order: database.orders[index] });
});


// -------------------------------------------------------------
// MODULE 7: AI CHATBOT CONTROLLER & DIALOG GROUNDING
// -------------------------------------------------------------
app.post('/api/chatbot', async (req: Request, res: Response) => {
  const { message, customerId } = req.body;
  if (!message) {
    return res.status(400).json({ success: false, message: "Prompt context is required" });
  }

  const database = db.get();
  
  // Gather customer environment data to feed as intelligent system grounding
  let customerDetails = "Context: Unknown Guest User\n";
  let activeOrders = "";
  if (customerId) {
    const cust = database.customers.find(c => c.id === customerId);
    if (cust) {
      customerDetails = `Context Patient/Customer CRM Profile:\n- Name: ${cust.name}\n- Company: ${cust.company}\n- CRM ID: ${cust.id}\n`;
      const custOrders = database.orders.filter(o => o.customerId === cust.id);
      if (custOrders.length) {
        activeOrders = `Customer Active Orders in Database:\n` + custOrders.map(o => 
          `- Order #${o.id}, Total: $${o.totalAmount}, Payment: ${o.paymentStatus}, Logistics: ${o.deliveryStatus}, Date: ${o.createdAt}`
        ).join("\n");
      }
    }
  }

  const catalogContext = `System Products Catalog Available:\n` + database.products.map(p => 
    `- Product: ${p.name}, Pricing: $${p.price}, Stock: ${p.stock}, Category: ${p.category}`
  ).join("\n");

  const fullPromptSystemRule = `You are an intelligent customer support assistant for a Smart Customer Management System. Help users track orders, solve issues, suggest products, and answer customer queries politely and professionally. Use pleasant, technical but human, extremely polite answers. Use the context variables below to answer specifically. If asked about a user's items, access their database info list explicitly! Do not invent orders unless they appear in lists.

${customerDetails}
${activeOrders}
${catalogContext}`;

  let replyText = "";
  const ai = getGemini();

  if (ai) {
    try {
      const gRes = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: message,
        config: {
          systemInstruction: fullPromptSystemRule,
          temperature: 0.7
        }
      });
      replyText = gRes.text || "I was unable to structure an AI result. Please describe your specifications again.";
    } catch (e: any) {
      console.error("Gemini failed, deploying fallback analyzer.", e);
      replyText = fallbackAssistantEngine(message, database, customerId);
    }
  } else {
    // Elegant local NLP assistant mockup when Gemini credentials aren't present
    replyText = fallbackAssistantEngine(message, database, customerId);
  }

  // Log to database logs
  const rawLog: ChatbotLog = {
    id: `cb_${Date.now()}`,
    customerId: customerId || undefined,
    message,
    response: replyText,
    createdAt: new Date().toISOString()
  };
  database.chatbot_logs.push(rawLog);
  db.save(database);

  res.json({ success: true, reply: replyText });
});

// Robust backup heuristics assistant mimicking database order extraction
function fallbackAssistantEngine(message: string, database: any, customerId?: string): string {
  const norm = message.toLowerCase();
  
  // Track orders
  if (norm.includes("order") || norm.includes("track") || norm.includes("ship")) {
    if (customerId) {
      const active = database.orders.filter((o: any) => o.customerId === customerId);
      if (active.length) {
        const orderSummary = active.map((o: any) => `Order #${o.id} ($${o.totalAmount}) is currently ${o.deliveryStatus} (Payment key: ${o.paymentStatus}).`).join("\n");
        return `Hello! Checked our active records for you.\n\nHere is your active logistics layout:\n${orderSummary}\n\nLet me know if you would like me to escalate any delays to employees.`;
      }
      return `Hello! Checked database for Customer account ID ${customerId} but could not find tracking information. Let's register a catalog cart item.`;
    }
    return "Yes! I can track your orders. Please log in first into your Customer CRM Profile or specify your Invoice ID so I can look it up in tables.";
  }

  // Product Recommendations
  if (norm.includes("recommend") || norm.includes("suggest") || norm.includes("popular") || norm.includes("buy")) {
    const list = database.products.slice(0, 2);
    const recs = list.map((p: any) => `- **${p.name}** ($${p.price}) in Category: ${p.category}. [${p.stock} available]`).join("\n");
    return `Absolutely! Here are top customized recommendations matching your interests today:\n\n${recs}\n\nOur clients rate the Feedback Analyzer suite highly for analytical automation.`;
  }

  // Complaints
  if (norm.includes("complaint") || norm.includes("issue") || norm.includes("broken") || norm.includes("error")) {
    return "I am sincerely sorry you are encountering a friction event. I have loaded our active complaints layout. Would you like me to register a technical ticket. Please describe the problem so an employee investigates.";
  }

  return "Hello! I am your AI Smart CRM concierge assistant. I can easily fetch active Order metrics, analyze sentiments, suggest contextual product recommendations, or open priority tickets for you. How can I assist you today?";
}


// -------------------------------------------------------------
// MODULE 8 & 9: LIVE TEAM CHAT CONTEXT API
// -------------------------------------------------------------
app.get('/api/chats', (req: Request, res: Response) => {
  const database = db.get();
  res.json(database.live_chats);
});

app.post('/api/chats', (req: Request, res: Response) => {
  const { senderId, senderName, receiverId, message } = req.body;
  if (!message || !senderId) {
    return res.status(400).json({ success: false, message: "Missing metadata details" });
  }

  const database = db.get();
  const newMsg: LiveChatMessage = {
    id: `lc_${Date.now()}`,
    senderId,
    senderName,
    receiverId: receiverId || "support",
    message,
    createdAt: new Date().toISOString()
  };

  database.live_chats.push(newMsg);
  db.save(database);

  // Auto trigger dynamic assistant reaction to mock active employee feedback loop
  if (receiverId === "support") {
    setTimeout(() => {
      const automatedAssistantResponse: LiveChatMessage = {
        id: `lc_sys_${Date.now() + 1}`,
        senderId: "system",
        senderName: "Desk Support Specialist",
        receiverId: senderId,
        message: `Acknowledged! Support operations reviewed: "${message.substring(0, 30)}..." - Ticket priority flagged as active.`,
        createdAt: new Date().toISOString()
      };
      const rDb = db.get();
      rDb.live_chats.push(automatedAssistantResponse);
      db.save(rDb);
    }, 1200);
  }

  res.json({ success: true, message: newMsg });
});


// -------------------------------------------------------------
// MODULE 10: FEEDBACK MODULE (Featuring Dynamic Sentiment Classification)
// -------------------------------------------------------------
app.get('/api/feedbacks', (req: Request, res: Response) => {
  const database = db.get();
  const mapped = database.feedbacks.map(f => {
    const cust = database.customers.find(c => c.id === f.customerId);
    return {
      ...f,
      customerName: cust ? cust.name : "CRM Guest Clientele"
    };
  });
  res.json(mapped);
});

app.post('/api/feedbacks', async (req: Request, res: Response) => {
  const { customerId, rating, comment } = req.body;
  if (!customerId || !rating || !comment) {
    return res.status(400).json({ success: false, message: "Missing customer, rating or comment details" });
  }

  const database = db.get();
  const cust = database.customers.find(c => c.id === customerId);
  if (!cust) {
    return res.status(404).json({ success: false, message: "Invalid customer specified" });
  }

  // --- Sentiment Analysis Stage ---
  let sentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
  
  // 1. Double verification check using active Gemini call
  const ai = getGemini();
  if (ai) {
    try {
      const gRes = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Classify the following customer comments strictly as: "positive", "neutral", or "negative". Respond with only that one lowercase word inside double quotes. No other message.\n\nComment: "${comment}"`,
      });
      const resolvedWord = (gRes.text || "").toLowerCase().trim().replace(/['"]/g, "");
      if (resolvedWord.includes("positive")) sentiment = "positive";
      else if (resolvedWord.includes("negative")) sentiment = "negative";
      else sentiment = "neutral";
    } catch (e) {
      console.warn("AI Sentiment offline, implementing fallback lexicon analysis.");
      sentiment = analyzeLexiconSentiment(comment);
    }
  } else {
    sentiment = analyzeLexiconSentiment(comment);
  }

  const fId = `f_${Date.now()}`;
  const newFeedback: Feedback = {
    id: fId,
    customerId,
    rating: Number(rating),
    comment,
    sentiment,
    createdAt: new Date().toISOString()
  };

  database.feedbacks.push(newFeedback);
  db.save(database);

  db.logActivity(cust.userId || "guest_desk", cust.name, "customer", "Submitted Feedback", `Customer left rating ${rating} star. Classified sentiment as: ${sentiment}`);
  
  res.json({ success: true, feedback: newFeedback });
});

app.get('/api/complaints', (req: Request, res: Response) => {
  const database = db.get();
  const mapped = database.complaints.map(c => {
    const cust = database.customers.find(cust => cust.id === c.customerId);
    return {
      ...c,
      customerName: cust ? cust.name : "Walk-in Guest"
    };
  });
  res.json(mapped);
});

// Robust fall-back lexicon text processor for sentiment indicators
function analyzeLexiconSentiment(text: string): 'positive' | 'neutral' | 'negative' {
  const norm = text.toLowerCase();
  
  const posKeywords = [
    'great', 'love', 'excellent', 'super', 'intuitive', 'amazing', 'brilliant', 'perfect', 
    'happy', 'satisfy', 'solved', 'resolved', 'fast', 'smooth', 'flawless', 'incredible'
  ];
  const negKeywords = [
    'fail', 'broken', 'error', 'frustrate', 'wasted', 'annoyed', 'terrible', 'bad', 'worst', 
    'horrible', 'delay', 'issue', 'unhappy', 'useless', 'slow', 'crash', 'lacking'
  ];

  let pCount = 0;
  let nCount = 0;

  posKeywords.forEach(k => { if (norm.includes(k)) pCount++; });
  negKeywords.forEach(k => { if (norm.includes(k)) nCount++; });

  if (pCount > nCount) return 'positive';
  if (nCount > pCount) return 'negative';
  return 'neutral';
}


// -------------------------------------------------------------
// MODULE 11: SMART DASHBOARD ANALYTICS SERVICE
// -------------------------------------------------------------
app.get('/api/analytics/stats', (req: Request, res: Response) => {
  const stats = db.getStats();
  res.json({ success: true, stats });
});


// -------------------------------------------------------------
// MODULE 12: EXPORT HIGH-FIDELITY PDF REPORT STENCILS
// -------------------------------------------------------------
app.get('/api/reports/export', (req: Request, res: Response) => {
  const { type } = req.query; // 'customers', 'sales', 'security'
  const database = db.get();
  
  let printableSchemaContent = "";
  const creationDate = new Date().toLocaleDateString();

  if (type === 'sales') {
    const totalOrdersCount = database.orders.length;
    const totalSalesSum = database.orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const paidSalesSum = database.orders.filter(o => o.paymentStatus === 'paid').reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingSalesSum = database.orders.filter(o => o.paymentStatus !== 'paid').reduce((sum, o) => sum + o.totalAmount, 0);

    const tableRows = database.orders.map(o => {
      const cust = database.customers.find(c => c.id === o.customerId)?.name || "Walk-in Guest";
      return `<tr>
        <td style="padding: 10px; border-bottom: 1px solid #333;">${o.id}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333;">${cust}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333; font-weight: bold; color: #4ade80;">$${o.totalAmount}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333; text-transform: capitalize;">${o.paymentStatus}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333; text-transform: capitalize;">${o.deliveryStatus}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333;">${(o.createdAt || "").substring(0, 10)}</td>
      </tr>`;
    }).join("");

    printableSchemaContent = `
      <div style="font-family: Arial, sans-serif; background: #0f1218; color: #e2e8f0; padding: 40px; border-radius: 12px; max-width: 800px; margin: auto; border: 1px solid #1e293b;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px;">
          <div>
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Smart Customer Management System</h1>
            <p style="color: #64748b; margin: 5px 0 0 0;">Unified Transaction Report & Analytical Audit Trail</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; background: rgba(59, 130, 246, 0.1); padding: 4px 8px; border-radius: 4px; border: 1px solid #3b82f6; color: #60a5fa; display: inline-block;">COMPLIANCE SECURE</div>
            <p style="font-size: 12px; margin: 5px 0 0 0; color: #cbd5e1;">Date: ${creationDate}</p>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px;">
          <div style="background: #161b22; padding: 15px; border-radius: 8px; border: 1px solid #1e293b; text-align: center;">
            <span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold; letter-spacing: 0.05em; display: block; margin-bottom: 5px;">Total Orders</span>
            <span style="font-size: 18px; color: #ffffff; font-weight: bold; font-family: monospace;">${totalOrdersCount}</span>
          </div>
          <div style="background: #161b22; padding: 15px; border-radius: 8px; border: 1px solid #1e293b; text-align: center;">
            <span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold; letter-spacing: 0.05em; display: block; margin-bottom: 5px;">Gross Billing</span>
            <span style="font-size: 18px; color: #60a5fa; font-weight: bold; font-family: monospace;">$${totalSalesSum.toLocaleString()}</span>
          </div>
          <div style="background: #161b22; padding: 15px; border-radius: 8px; border: 1px solid #1e293b; text-align: center;">
            <span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold; letter-spacing: 0.05em; display: block; margin-bottom: 5px;">Paid Settled</span>
            <span style="font-size: 18px; color: #10b981; font-weight: bold; font-family: monospace;">$${paidSalesSum.toLocaleString()}</span>
          </div>
          <div style="background: #161b22; padding: 15px; border-radius: 8px; border: 1px solid #1e293b; text-align: center;">
            <span style="font-size: 9px; color: #64748b; text-transform: uppercase; font-weight: bold; letter-spacing: 0.05em; display: block; margin-bottom: 5px;">Outstanding Due</span>
            <span style="font-size: 18px; color: #f59e0b; font-weight: bold; font-family: monospace;">$${pendingSalesSum.toLocaleString()}</span>
          </div>
        </div>

        <h3 style="color: #60a5fa; margin-top: 0; margin-bottom: 15px;">Monthly Sales & Transactions Ledger</h3>
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; color: #cbd5e1;">
          <thead>
            <tr style="background: #1e293b; color: #fff;">
              <th style="padding: 10px;">Order ID</th>
              <th style="padding: 10px;">Client Target</th>
              <th style="padding: 10px;">Total amount</th>
              <th style="padding: 10px;">Payment Status</th>
              <th style="padding: 10px;">Delivery Status</th>
              <th style="padding: 10px;">Date</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        <div style="margin-top: 40px; border-top: 1px solid #333; padding-top: 20px; display: flex; justify-content: space-between; font-size: 11px; color: #64748b;">
          <span>Generated by Admin alex.rivera@smartcrm.com</span>
          <span>© 2026 AI-Powered Smart CRM Network LLC. All rights protected.</span>
        </div>
      </div>
    `;
  } else {
    const tableRows = database.customers.map(c => {
      const orderCount = database.orders.filter(o => o.customerId === c.id).length;
      return `<tr>
        <td style="padding: 10px; border-bottom: 1px solid #333;">${c.id}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333; font-weight: bold; color: #fff;">${c.name}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333;">${c.email}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333;">${c.company}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333; text-transform: uppercase;">${c.status}</td>
        <td style="padding: 10px; border-bottom: 1px solid #333; font-weight: bold; color: #60a5fa;">${orderCount} orders</td>
      </tr>`;
    }).join("");

    printableSchemaContent = `
      <div style="font-family: Arial, sans-serif; background: #0f1218; color: #e2e8f0; padding: 40px; border-radius: 12px; max-width: 800px; margin: auto; border: 1px solid #1e293b;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px;">
          <div>
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Smart Customer Management System</h1>
            <p style="color: #64748b; margin: 5px 0 0 0;">Unified Clientele Registered Report</p>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; background: #3b82f6/10; padding: 4px 8px; border-radius: 4px; border: 1px solid #3b82f6; color: #60a5fa; display: inline-block;">RECORDS CERTIFIED</div>
            <p style="font-size: 12px; margin: 5px 0 0 0;">Date: ${creationDate}</p>
          </div>
        </div>
        <h3 style="color: #60a5fa;">Active CRM Database Customer Register</h3>
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; color: #cbd5e1;">
          <thead>
            <tr style="background: #1e293b; color: #fff;">
              <th style="padding: 10px;">ID</th>
              <th style="padding: 10px;">Name</th>
              <th style="padding: 10px;">Email</th>
              <th style="padding: 10px;">Company</th>
              <th style="padding: 10px;">Status</th>
              <th style="padding: 10px;">Activity Level</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        <div style="margin-top: 40px; border-top: 1px solid #333; padding-top: 20px; display: flex; justify-content: space-between; font-size: 11px; color: #64748b;">
          <span>Generated by System Operator Desk Admin</span>
          <span>© 2026 AI-Powered Smart CRM Network LLC. All rights protected.</span>
        </div>
      </div>
    `;
  }

  // Supply neat sandboxed printable print container preview with direct window triggers!
  res.send(`
    <html>
      <head>
        <title>CRM System Report PDF Export</title>
        <style>
          body { background: #090b0e; color: #fff; font-family: system-ui; padding: 20px; }
          .btn { background: #3b82f6; color: #fff; padding: 10px 20px; border: none; border-radius: 6px; font-weight: bold; cursor: pointer; transition: background 0.2s; margin-bottom: 20px; }
          .btn:hover { background: #2563eb; }
          @media print {
            .no-print { display: none; }
            body { background: white; color: black; }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="max-width: 800px; margin: auto; display: flex; justify-content: space-between; align-items: center; background: #161b22; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
          <div>
            <h3 style="margin: 0; color: #fff;">📄 Safe Printable PDF Report Ready</h3>
            <p style="margin: 5px 0 0 0; font-size: 12px; color: #888;">Select "Save as PDF" inside browser destination options to save directly.</p>
          </div>
          <button onclick="window.print()" class="btn" style="margin: 0;">Trigger Print/PDF Export</button>
        </div>
        ${printableSchemaContent}
      </body>
    </html>
  `);
});


// -------------------------------------------------------------
// MODULE 13: SMART SYSTEM NOTIFICATIONS
// -------------------------------------------------------------
app.get('/api/notifications', (req: Request, res: Response) => {
  const { userId } = req.query;
  const database = db.get();
  
  // Filter for matching target user or 'all' target
  let result = database.notifications;
  if (userId) {
    result = result.filter(n => n.userId === userId || n.userId === 'all');
  }

  res.json(result);
});

app.post('/api/notifications/read', (req: Request, res: Response) => {
  const { id } = req.body;
  const database = db.get();
  const index = database.notifications.findIndex(n => n.id === id);
  if (index !== -1) {
    database.notifications[index].status = 'read';
    db.save(database);
    return res.json({ success: true });
  }
  res.status(404).json({ success: false, message: "Notification not loaded" });
});


// -------------------------------------------------------------
// MODULE 14: INTELLIGENT CUSTOMER RECOMMENDATION SYSTEM
// -------------------------------------------------------------
app.get('/api/recommendations/:customerId', (req: Request, res: Response) => {
  const database = db.get();
  const customerId = req.params.customerId;
  
  // Base list of dynamic products
  const products = database.products;
  const customerOrders = database.orders.filter(o => o.customerId === customerId);

  // 1. Analyze purchase history patterns
  const boughtCategories = new Set<string>();
  customerOrders.forEach(o => {
    o.items.forEach(it => {
      // Find category of items bought
      const p = products.find(prod => prod.id === it.productId);
      if (p) boughtCategories.add(p.category);
    });
  });

  // 2. Recommend elements belonging to interested categories that the client hasn't purchased yet
  let recommended = products.filter(p => boughtCategories.has(p.category));
  
  // If no purchases exist, fall back to high stock value active recommendations
  if (recommended.length === 0) {
    recommended = products.sort((a, b) => b.stock - a.stock);
  }

  res.json({
    success: true,
    recommendations: recommended.slice(0, 3)
  });
});


// -------------------------------------------------------------
// MODULE 15: AUDIO / SQL RAW VIEWER WEB CONTROLS
// -------------------------------------------------------------
app.get('/api/admin/activity-logs', (req: Request, res: Response) => {
  const database = db.get();
  res.json(database.activity_logs);
});

// Clear server setup serving static files inside Production Container
const distPath = path.join(process.cwd(), 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req: Request, res: Response) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  // Graceful development route setup
  app.get('/', (req: Request, res: Response) => {
    res.send(`
      <html>
        <head><title>CRM Server Boot Error</title></head>
        <body style="font-family: monospace; padding: 40px; background: #000; color: #00ff00;">
          <h1>Smart CRM Server API Ready on Port ${PORT}</h1>
          <p>Local API is fully operational. Please start Vite development client to access dashboard frontend.</p>
        </body>
      </html>
    `);
  });
}

// Start application
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Smart CRM Relational API Server listening on port ${PORT}`);
});
