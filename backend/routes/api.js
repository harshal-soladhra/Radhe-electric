const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Models
const Admin = require('../models/Admin');
const Settings = require('../models/Settings');
const Category = require('../models/Category');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const StockHistory = require('../models/StockHistory');
const Bill = require('../models/Bill');
const Repair = require('../models/Repair');
const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const Expense = require('../models/Expense');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

// Authentication Middleware
const { protect } = require('../middleware/auth');

// Helper to log activities
const logActivity = async (action, details) => {
  try {
    await ActivityLog.create({ action, details });
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
};

// Helper to generate notifications
const triggerNotification = async (type, title, message, relatedId = null) => {
  try {
    await Notification.create({ type, title, message, relatedId });
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
};

// ==========================================
// 1. AUTH ROUTES
// ==========================================

// Login
router.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Please provide username and password' });
  }
  try {
    const admin = await Admin.findOne({ username });
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Generate Token
    const token = jwt.sign(
      { id: admin._id },
      process.env.JWT_SECRET || 'radhe_electric_jwt_secret_key_12345',
      { expiresIn: '30d' }
    );

    await logActivity('LOGIN', `Admin logged in successfully from ${req.ip}`);

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        name: admin.name
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Change Password
router.put('/auth/change-password', protect, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Please provide current and new passwords' });
  }
  try {
    const admin = await Admin.findById(req.admin.id);
    const isMatch = await admin.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Incorrect current password' });
    }

    admin.password = newPassword;
    await admin.save();

    await logActivity('PASSWORD_CHANGE', 'Admin changed password');
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Profile
router.get('/auth/profile', protect, async (req, res) => {
  res.json({ success: true, admin: req.admin });
});


// ==========================================
// 2. CATEGORIES ROUTES
// ==========================================
router.get('/categories', protect, async (req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/categories', protect, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'Category name is required' });
  try {
    const exists = await Category.findOne({ name });
    if (exists) return res.status(400).json({ success: false, message: 'Category already exists' });

    const newCategory = await Category.create({ name });
    await logActivity('CATEGORY_CREATE', `Created category: ${name}`);
    res.status(201).json({ success: true, data: newCategory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/categories/:id', protect, async (req, res) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found' });

    await Category.findByIdAndDelete(req.params.id);
    await logActivity('CATEGORY_DELETE', `Deleted category: ${cat.name}`);
    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 3. CUSTOMER ROUTES
// ==========================================
router.get('/customers', protect, async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    res.json({ success: true, data: customers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/customers', protect, async (req, res) => {
  try {
    const customer = await Customer.create(req.body);
    await logActivity('CUSTOMER_CREATE', `Added customer: ${customer.name} (${customer.phone})`);
    res.status(201).json({ success: true, data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/customers/:id', protect, async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    await logActivity('CUSTOMER_UPDATE', `Updated customer: ${customer.name}`);
    res.json({ success: true, data: customer });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/customers/:id', protect, async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    await Customer.findByIdAndDelete(req.params.id);
    await logActivity('CUSTOMER_DELETE', `Deleted customer: ${customer.name}`);
    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/customers/:id/history', protect, async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    const bills = await Bill.find({ customer: customer._id }).sort({ createdAt: -1 });
    const repairs = await Repair.find({ customer: customer._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        customer,
        bills,
        repairs
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 4. PRODUCT / INVENTORY ROUTES
// ==========================================
router.get('/products', protect, async (req, res) => {
  try {
    const products = await Product.find().sort({ name: 1 });
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/products', protect, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    await logActivity('PRODUCT_CREATE', `Added product: ${product.name} (Qty: ${product.currentStock})`);
    
    // Log stock history
    await StockHistory.create({
      product: product._id,
      productName: product.name,
      type: 'IN',
      quantity: product.currentStock,
      previousStock: 0,
      newStock: product.currentStock,
      notes: 'Initial inventory load'
    });

    // Check low stock trigger
    if (product.currentStock <= product.minStock) {
      await triggerNotification(
        product.currentStock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
        product.currentStock === 0 ? 'આઉટ ઓફ સ્ટોક એલર્ટ!' : 'લો સ્ટોક એલર્ટ!',
        `પ્રોડક્ટ '${product.name}' નો સ્ટોક ઓછો છે (${product.currentStock} બાકી છે).`,
        product._id
      );
    }

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/products/:id', protect, async (req, res) => {
  try {
    const oldProduct = await Product.findById(req.params.id);
    if (!oldProduct) return res.status(404).json({ success: false, message: 'Product not found' });

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    // Log history if stock changed directly in edit
    if (oldProduct.currentStock !== product.currentStock) {
      const stockDiff = product.currentStock - oldProduct.currentStock;
      await StockHistory.create({
        product: product._id,
        productName: product.name,
        type: stockDiff > 0 ? 'IN' : 'OUT',
        quantity: Math.abs(stockDiff),
        previousStock: oldProduct.currentStock,
        newStock: product.currentStock,
        notes: 'Manual inventory edit'
      });

      // Clear low stock notification or update
      if (product.currentStock <= product.minStock) {
        await triggerNotification(
          product.currentStock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
          product.currentStock === 0 ? 'આઉટ ઓફ સ્ટોક એલર્ટ!' : 'લો સ્ટોક એલર્ટ!',
          `પ્રોડક્ટ '${product.name}' નો સ્ટોક ઓછો છે (${product.currentStock} બાકી છે).`,
          product._id
        );
      }
    }

    await logActivity('PRODUCT_UPDATE', `Updated product: ${product.name}`);
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/products/:id/adjust-stock', protect, async (req, res) => {
  const { quantity, type, notes } = req.body; // type = 'IN' or 'OUT'
  if (!quantity || !type) {
    return res.status(400).json({ success: false, message: 'Quantity and adjustment type are required' });
  }
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const prevStock = product.currentStock;
    const qtyVal = Number(quantity);
    let newStock = prevStock;

    if (type === 'IN') {
      newStock += qtyVal;
    } else if (type === 'OUT') {
      newStock -= qtyVal;
    } else {
      return res.status(400).json({ success: false, message: 'Invalid adjust type' });
    }

    if (newStock < 0) {
      return res.status(400).json({ success: false, message: 'Inventory stock cannot drop below zero' });
    }

    product.currentStock = newStock;
    await product.save();

    await StockHistory.create({
      product: product._id,
      productName: product.name,
      type: type === 'IN' ? 'IN' : 'OUT',
      quantity: qtyVal,
      previousStock: prevStock,
      newStock,
      notes: notes || 'Manual adjustment'
    });

    if (product.currentStock <= product.minStock) {
      await triggerNotification(
        product.currentStock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
        product.currentStock === 0 ? 'આઉટ ઓફ સ્ટોક એલર્ટ!' : 'લો સ્ટોક એલર્ટ!',
        `પ્રોડક્ટ '${product.name}' નો સ્ટોક ઓછો છે (${product.currentStock} બાકી છે).`,
        product._id
      );
    }
    
    await logActivity('STOCK_ADJUST', `Adjusted stock of ${product.name}: ${type === 'IN' ? '+' : '-'}${qtyVal} (Current: ${newStock})`);
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/products/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    
    await Product.findByIdAndDelete(req.params.id);
    await logActivity('PRODUCT_DELETE', `Deleted product: ${product.name}`);
    res.json({ success: true, message: 'Product deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/products/stock-history', protect, async (req, res) => {
  try {
    const history = await StockHistory.find().sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 5. REPAIR MANAGEMENT ROUTES
// ==========================================
router.get('/repairs', protect, async (req, res) => {
  try {
    const repairs = await Repair.find().sort({ createdAt: -1 });
    res.json({ success: true, data: repairs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/repairs', protect, async (req, res) => {
  try {
    // Generate Repair Job ID
    const count = await Repair.countDocuments();
    const prefix = 'REP-2026-';
    const jobId = `${prefix}${String(count + 1).padStart(4, '0')}`;

    const repairData = {
      ...req.body,
      jobId,
      remainingAmount: Number(req.body.estimatedCost || 0) - Number(req.body.advancePaid || 0)
    };

    const repair = await Repair.create(repairData);
    await logActivity('REPAIR_CREATE', `Created repair ticket: ${jobId} for ${repair.customerName} (${repair.itemName})`);
    
    if (repair.status === 'Completed') {
      await triggerNotification(
        'REPAIR_READY',
        'રીપેર કમ્પ્લીટ!',
        `જોબ ID ${repair.jobId} (${repair.itemName}) ડિલિવરી માટે તૈયાર છે.`,
        repair._id
      );
    }
    
    res.status(201).json({ success: true, data: repair });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/repairs/:id', protect, async (req, res) => {
  try {
    const oldRepair = await Repair.findById(req.params.id);
    if (!oldRepair) return res.status(404).json({ success: false, message: 'Repair ticket not found' });

    const repairData = {
      ...req.body,
      remainingAmount: Number(req.body.estimatedCost || 0) - Number(req.body.advancePaid || 0)
    };

    const repair = await Repair.findByIdAndUpdate(req.params.id, repairData, { new: true });
    
    // Status change actions
    if (oldRepair.status !== repair.status) {
      await logActivity('REPAIR_STATUS_UPDATE', `Updated Repair #${repair.jobId} status to '${repair.status}'`);
      
      if (repair.status === 'Completed') {
        await triggerNotification(
          'REPAIR_READY',
          'રીપેર કમ્પ્લીટ!',
          `જોબ ID ${repair.jobId} (${repair.itemName}) ડિલિવરી માટે તૈયાર છે.`,
          repair._id
        );
      }
      if (repair.status === 'Delivered' && repair.remainingAmount > 0) {
        await triggerNotification(
          'PENDING_PAYMENT',
          'રીપેર પેન્ડિંગ પેમેન્ટ!',
          `${repair.customerName} - જોબ ID ${repair.jobId} બાકી રકમ ₹${repair.remainingAmount}`,
          repair._id
        );
      }
    }

    res.json({ success: true, data: repair });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/repairs/:id', protect, async (req, res) => {
  try {
    const repair = await Repair.findById(req.params.id);
    if (!repair) return res.status(404).json({ success: false, message: 'Repair ticket not found' });

    await Repair.findByIdAndDelete(req.params.id);
    await logActivity('REPAIR_DELETE', `Deleted repair ticket: ${repair.jobId}`);
    res.json({ success: true, message: 'Repair ticket deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 6. BILLING SYSTEM ROUTES
// ==========================================
router.get('/bills', protect, async (req, res) => {
  try {
    const bills = await Bill.find().sort({ createdAt: -1 });
    res.json({ success: true, data: bills });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create New Bill
router.post('/bills', protect, async (req, res) => {
  const {
    customerId,
    customerName,
    customerPhone,
    customerAddress,
    customerGst,
    items, // array of { itemType, itemId, name, quantity, rate, gstPercent, gstAmount, discount, total }
    subTotal,
    gstTotal,
    discountTotal,
    grandTotal,
    paymentMethod,
    paymentStatus,
    paidAmount
  } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Invoice items are required' });
  }

  try {
    // 1. Resolve Customer profile
    let customerObj;
    if (customerId) {
      customerObj = await Customer.findById(customerId);
    }
    
    if (!customerObj) {
      // Find by phone or create new profile
      customerObj = await Customer.findOne({ phone: customerPhone });
      if (!customerObj) {
        customerObj = await Customer.create({
          name: customerName,
          phone: customerPhone,
          address: customerAddress || '',
          gst: customerGst || ''
        });
        await logActivity('CUSTOMER_CREATE', `Auto-created customer ${customerName} during billing.`);
      }
    }

    // 2. Generate Next Bill Number
    const settings = await Settings.findOne() || { invoicePrefix: 'BILL-2026-' };
    const billCount = await Bill.countDocuments();
    const billNumber = `${settings.invoicePrefix}${String(billCount + 1).padStart(4, '0')}`;

    // 3. Process products inventory stock deduction
    for (const item of items) {
      if (item.itemType === 'product' && item.itemId) {
        const product = await Product.findById(item.itemId);
        if (product) {
          const prevStock = product.currentStock;
          const boughtQty = Number(item.quantity);
          const newStock = Math.max(0, prevStock - boughtQty);

          product.currentStock = newStock;
          await product.save();

          // Log Stock History
          await StockHistory.create({
            product: product._id,
            productName: product.name,
            type: 'SALE',
            quantity: boughtQty,
            previousStock: prevStock,
            newStock,
            notes: `Debit invoice ${billNumber}`
          });

          // Stock alerts
          if (product.currentStock <= product.minStock) {
            await triggerNotification(
              product.currentStock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
              product.currentStock === 0 ? 'આઉટ ઓફ સ્ટોક એલર્ટ!' : 'લો સ્ટોક એલર્ટ!',
              `પ્રોડક્ટ '${product.name}' નો સ્ટોક ઓછો છે (${product.currentStock} બાકી છે).`,
              product._id
            );
          }
        }
      } else if (item.itemType === 'repair' && item.itemId) {
        // If it's a repair ticket job item, mark it as Delivered!
        const repair = await Repair.findById(item.itemId);
        if (repair) {
          repair.status = 'Delivered';
          repair.billing = {
            partsCost: 0,
            laborCost: item.rate,
            gstPercent: item.gstPercent,
            totalAmount: item.total
          };
          repair.remainingAmount = 0; // Cleared in this bill
          await repair.save();
        }
      }
    }

    // 4. Calculate Paid & Remaining Dues
    const amtPaid = Number(paidAmount || 0);
    const amtDues = Number(grandTotal) - amtPaid;
    let computedStatus = paymentStatus;

    if (amtDues <= 0) {
      computedStatus = 'Paid';
    } else if (amtPaid > 0) {
      computedStatus = 'Partial';
    } else {
      computedStatus = 'Pending';
    }

    // Create Initial Payment Log
    const paymentsLog = [];
    if (amtPaid > 0) {
      paymentsLog.push({
        amount: amtPaid,
        paymentMode: paymentMethod,
        remarks: 'Down payment during billing'
      });
    }

    // 5. Create the Bill
    const newBill = await Bill.create({
      billNumber,
      customer: customerObj._id,
      customerName: customerObj.name,
      customerPhone: customerObj.phone,
      items,
      subTotal,
      gstTotal,
      discountTotal,
      grandTotal,
      paymentMethod,
      paymentStatus: computedStatus,
      paidAmount: amtPaid,
      remainingAmount: amtDues,
      paymentsLog
    });

    // 6. Update Customer Dues/Visits Logs
    customerObj.lastVisit = new Date();
    customerObj.totalBillsLog = (customerObj.totalBillsLog || 0) + Number(grandTotal);
    customerObj.totalDueLog = (customerObj.totalDueLog || 0) + amtDues;
    await customerObj.save();

    await logActivity('BILL_CREATE', `Generated invoice ${billNumber} for ${customerObj.name} (Total: ₹${grandTotal}, Paid: ₹${amtPaid})`);

    // Dues payment trigger notifications
    if (amtDues > 0) {
      await triggerNotification(
        'PENDING_PAYMENT',
        'ઉધાર બિલ પેન્ડિંગ પેમેન્ટ!',
        `${customerObj.name} - બિલ નં. ${billNumber} બાકી રકમ ₹${amtDues}`,
        newBill._id
      );
    }

    res.status(201).json({ success: true, data: newBill });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update Payments Log (Receive Due Payment)
router.post('/bills/:id/pay', protect, async (req, res) => {
  const { amount, paymentMode, remarks } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ success: false, message: 'Please enter a valid payment amount' });
  }
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ success: false, message: 'Invoice not found' });

    const payVal = Number(amount);
    const newPaidAmt = bill.paidAmount + payVal;
    const newRemaining = Math.max(0, bill.grandTotal - newPaidAmt);

    let newStatus = 'Partial';
    if (newRemaining <= 0) {
      newStatus = 'Paid';
    }

    // Add logging
    bill.paymentsLog.push({
      amount: payVal,
      paymentMode: paymentMode || 'Cash',
      remarks: remarks || 'Partial credit clearance payout'
    });

    bill.paidAmount = newPaidAmt;
    bill.remainingAmount = newRemaining;
    bill.paymentStatus = newStatus;
    
    await bill.save();

    // Update Customer Profile total dues
    const customer = await Customer.findById(bill.customer);
    if (customer) {
      customer.totalDueLog = Math.max(0, (customer.totalDueLog || 0) - payVal);
      await customer.save();
    }

    await logActivity('BILL_PAYMENT_RECEIVE', `Received ₹${payVal} on Bill ${bill.billNumber}. Remaining: ₹${newRemaining}`);
    res.json({ success: true, data: bill });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/bills/:id', protect, async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found' });

    // Reverse customer balances
    const customer = await Customer.findById(bill.customer);
    if (customer) {
      customer.totalBillsLog = Math.max(0, (customer.totalBillsLog || 0) - bill.grandTotal);
      customer.totalDueLog = Math.max(0, (customer.totalDueLog || 0) - bill.remainingAmount);
      await customer.save();
    }

    // Re-adjust stock
    for (const item of bill.items) {
      if (item.itemType === 'product' && item.itemId) {
        const product = await Product.findById(item.itemId);
        if (product) {
          product.currentStock += item.quantity;
          await product.save();
          await StockHistory.create({
            product: product._id,
            productName: product.name,
            type: 'IN',
            quantity: item.quantity,
            previousStock: product.currentStock - item.quantity,
            newStock: product.currentStock,
            notes: `Returned due to deletion of invoice ${bill.billNumber}`
          });
        }
      }
    }

    await Bill.findByIdAndDelete(req.params.id);
    await logActivity('BILL_DELETE', `Deleted bill ${bill.billNumber}`);
    res.json({ success: true, message: 'Invoice deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 7. SUPPLIER ROUTES
// ==========================================
router.get('/suppliers', protect, async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 });
    res.json({ success: true, data: suppliers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/suppliers', protect, async (req, res) => {
  try {
    const supplier = await Supplier.create(req.body);
    await logActivity('SUPPLIER_CREATE', `Added supplier: ${supplier.name}`);
    res.status(201).json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/suppliers/:id', protect, async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    await logActivity('SUPPLIER_UPDATE', `Updated supplier: ${supplier.name}`);
    res.json({ success: true, data: supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/suppliers/:id', protect, async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });
    
    await Supplier.findByIdAndDelete(req.params.id);
    await logActivity('SUPPLIER_DELETE', `Deleted supplier: ${supplier.name}`);
    res.json({ success: true, message: 'Supplier deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 8. PURCHASE ENTRY ROUTES
// ==========================================
router.get('/purchases', protect, async (req, res) => {
  try {
    const purchases = await Purchase.find().sort({ date: -1 });
    res.json({ success: true, data: purchases });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/purchases', protect, async (req, res) => {
  const { supplierId, supplierName, items, grandTotal, remarks } = req.body;
  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Purchase items are required' });
  }
  try {
    const purchase = await Purchase.create({
      supplier: supplierId,
      supplierName,
      items,
      grandTotal,
      remarks,
    });

    // 1. Add Stock for each product purchased
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (product) {
        const prevStock = product.currentStock;
        product.currentStock += item.quantity;
        // update purchase price too
        product.purchasePrice = item.purchasePrice;
        await product.save();

        await StockHistory.create({
          product: product._id,
          productName: product.name,
          type: 'PURCHASE',
          quantity: item.quantity,
          previousStock: prevStock,
          newStock: product.currentStock,
          notes: `Purchase voucher entry from ${supplierName}`
        });
      }
    }

    // 2. Add to Supplier dues/outstanding balance if any unpaid credit
    const supplier = await Supplier.findById(supplierId);
    if (supplier) {
      supplier.outstandingPayment = (supplier.outstandingPayment || 0) + Number(grandTotal);
      await supplier.save();
    }

    await logActivity('PURCHASE_ENTRY', `Recorded purchasing from supplier: ${supplierName} (Total: ₹${grandTotal})`);
    res.status(201).json({ success: true, data: purchase });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 9. EXPENSE MANAGEMENT ROUTES
// ==========================================
router.get('/expenses', protect, async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1 });
    res.json({ success: true, data: expenses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/expenses', protect, async (req, res) => {
  try {
    const expense = await Expense.create(req.body);
    await logActivity('EXPENSE_CREATE', `Added expense: ${expense.category} - ₹${expense.amount}`);
    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/expenses/:id', protect, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense record not found' });
    await logActivity('EXPENSE_UPDATE', `Updated expense log of category ${expense.category}`);
    res.json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/expenses/:id', protect, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense record not found' });
    await Expense.findByIdAndDelete(req.params.id);
    await logActivity('EXPENSE_DELETE', `Deleted expense: ${expense.category} - ₹${expense.amount}`);
    res.json({ success: true, message: 'Expense deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 10. NOTIFICATION ALERTS ROUTES
// ==========================================
router.get('/notifications', protect, async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ date: -1 });
    res.json({ success: true, data: notifications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/notifications/:id/read', protect, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
    res.json({ success: true, data: notification });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/notifications/clear-all', protect, async (req, res) => {
  try {
    await Notification.deleteMany();
    res.json({ success: true, message: 'Notifications cleared' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 11. GENERAL ACTIVITY LOGS
// ==========================================
router.get('/logs', protect, async (req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ timestamp: -1 }).limit(200);
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 12. SHOP CONFIG / SETTINGS ROUTES
// ==========================================
router.get('/settings', protect, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/settings', protect, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create(req.body);
    } else {
      settings = await Settings.findByIdAndUpdate(settings._id, req.body, { new: true });
    }
    await logActivity('SETTINGS_UPDATE', 'Updated shop configurations');
    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// JSON DB Backup Endpoint
router.get('/settings/backup', protect, async (req, res) => {
  try {
    const backupData = {
      admins: await Admin.find(),
      settings: await Settings.find(),
      categories: await Category.find(),
      customers: await Customer.find(),
      products: await Product.find(),
      stockHistory: await StockHistory.find(),
      bills: await Bill.find(),
      repairs: await Repair.find(),
      suppliers: await Supplier.find(),
      purchases: await Purchase.find(),
      expenses: await Expense.find(),
      notifications: await Notification.find(),
      activityLogs: await ActivityLog.find(),
    };
    
    await logActivity('BACKUP_DATABASE', 'Admin downloaded database backup');
    res.json({ success: true, backup: backupData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// JSON DB Restore Endpoint
router.post('/settings/restore', protect, async (req, res) => {
  const { backup } = req.body;
  if (!backup) {
    return res.status(400).json({ success: false, message: 'Please provide valid JSON backup data' });
  }
  try {
    // Basic restore confirmation by checking critical collections in keys
    if (!backup.products || !backup.customers || !backup.bills) {
      return res.status(400).json({ success: false, message: 'Invalid backup format' });
    }

    // Clear old data and overwrite
    if (backup.admins && backup.admins.length > 0) {
      await Admin.deleteMany({});
      await Admin.insertMany(backup.admins);
    }
    if (backup.settings && backup.settings.length > 0) {
      await Settings.deleteMany({});
      await Settings.insertMany(backup.settings);
    }
    if (backup.categories && backup.categories.length > 0) {
      await Category.deleteMany({});
      await Category.insertMany(backup.categories);
    }
    if (backup.customers && backup.customers.length > 0) {
      await Customer.deleteMany({});
      await Customer.insertMany(backup.customers);
    }
    if (backup.products && backup.products.length > 0) {
      await Product.deleteMany({});
      await Product.insertMany(backup.products);
    }
    if (backup.stockHistory && backup.stockHistory.length > 0) {
      await StockHistory.deleteMany({});
      await StockHistory.insertMany(backup.stockHistory);
    }
    if (backup.bills && backup.bills.length > 0) {
      await Bill.deleteMany({});
      await Bill.insertMany(backup.bills);
    }
    if (backup.repairs && backup.repairs.length > 0) {
      await Repair.deleteMany({});
      await Repair.insertMany(backup.repairs);
    }
    if (backup.suppliers && backup.suppliers.length > 0) {
      await Supplier.deleteMany({});
      await Supplier.insertMany(backup.suppliers);
    }
    if (backup.purchases && backup.purchases.length > 0) {
      await Purchase.deleteMany({});
      await Purchase.insertMany(backup.purchases);
    }
    if (backup.expenses && backup.expenses.length > 0) {
      await Expense.deleteMany({});
      await Expense.insertMany(backup.expenses);
    }
    if (backup.notifications && backup.notifications.length > 0) {
      await Notification.deleteMany({});
      await Notification.insertMany(backup.notifications);
    }
    if (backup.activityLogs && backup.activityLogs.length > 0) {
      await ActivityLog.deleteMany({});
      await ActivityLog.insertMany(backup.activityLogs);
    }

    await logActivity('RESTORE_DATABASE', 'Admin restored database from backup');
    res.json({ success: true, message: 'Database restored successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


// ==========================================
// 13. DASHBOARD & REPORTS MODULE
// ==========================================
router.get('/reports/dashboard', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Sales Today
    const billsToday = await Bill.find({ createdAt: { $gte: today } });
    const todaySales = billsToday.reduce((acc, b) => acc + b.grandTotal, 0);

    // Repairs Today created
    const repairsToday = await Repair.countDocuments({ createdAt: { $gte: today } });

    // Pending Payments Dues
    const billsWithDues = await Bill.find({ paymentStatus: { $in: ['Pending', 'Partial'] } });
    const pendingPayments = billsWithDues.reduce((acc, b) => acc + b.remainingAmount, 0);

    // Pending Repairs count
    const pendingRepairsCount = await Repair.countDocuments({ status: { $nin: ['Completed', 'Delivered', 'Cancelled'] } });

    // Low stock / Out of stock count
    const products = await Product.find({});
    const lowStockProducts = products.filter(p => p.currentStock <= p.minStock && p.currentStock > 0);
    const outOfStockProducts = products.filter(p => p.currentStock === 0);

    // Recent items lists
    const recentBills = await Bill.find().sort({ createdAt: -1 }).limit(5);
    const recentCustomers = await Customer.find().sort({ createdAt: -1 }).limit(5);
    const recentRepairs = await Repair.find().sort({ createdAt: -1 }).limit(5);

    // Top Selling Products (Calculated by invoice billing items)
    const allBills = await Bill.find();
    const productQuantities = {};
    allBills.forEach(b => {
      b.items.forEach(itm => {
        if (itm.itemType === 'product') {
          productQuantities[itm.name] = (productQuantities[itm.name] || 0) + itm.quantity;
        }
      });
    });

    const topSelling = Object.keys(productQuantities)
      .map(name => ({ name, quantity: productQuantities[name] }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    // Monthly Sales Chart Data
    // Group sales by month (last 6 months)
    const monthlySales = [];
    for (let i = 5; i >= 0; i--) {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() - i + 1, 0, 23, 59, 59, 999);
      
      const bills = await Bill.find({ createdAt: { $gte: startOfMonth, $lte: endOfMonth } });
      const salesSum = bills.reduce((acc, b) => acc + b.grandTotal, 0);
      const repairsCompleted = await Repair.find({ 
        status: 'Delivered', 
        updatedAt: { $gte: startOfMonth, $lte: endOfMonth } 
      });
      const repairSum = repairsCompleted.reduce((acc, r) => acc + (r.billing.totalAmount || r.estimatedCost), 0);

      const monthName = startOfMonth.toLocaleString('default', { month: 'short' });
      monthlySales.push({
        month: monthName,
        Sales: salesSum,
        RepairIncome: repairSum
      });
    }

    res.json({
      success: true,
      data: {
        todaySales,
        repairsToday,
        pendingPayments,
        pendingRepairsCount,
        lowStockProducts,
        outOfStockProducts,
        recentBills,
        recentCustomers,
        recentRepairs,
        topSelling,
        monthlySales
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Detailed Reports
router.get('/reports', protect, async (req, res) => {
  const { startDate, endDate } = req.query;
  try {
    let filter = {};
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Bills
    const bills = await Bill.find(filter);
    const totalSales = bills.reduce((acc, b) => acc + b.grandTotal, 0);
    const totalTax = bills.reduce((acc, b) => acc + b.gstTotal, 0);
    const totalDiscount = bills.reduce((acc, b) => acc + b.discountTotal, 0);

    // Repairs Delivered/Completed
    const repairsCompleted = await Repair.find({
      ...filter,
      status: { $in: ['Completed', 'Delivered'] }
    });
    const repairIncome = repairsCompleted.reduce((acc, r) => acc + (r.billing?.totalAmount || r.estimatedCost || 0), 0);

    // Expenses
    const expenses = await Expense.find(filter);
    const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);

    // Purchases
    const purchases = await Purchase.find(filter);
    const totalPurchases = purchases.reduce((acc, p) => acc + p.grandTotal, 0);

    // Estimate Profit: Sales revenue + Repair Income - Product purchase values (of items sold) - Expenses
    // Product cost calculation
    let totalCostOfSales = 0;
    for (const b of bills) {
      for (const itm of b.items) {
        if (itm.itemType === 'product' && itm.itemId) {
          const product = await Product.findById(itm.itemId);
          if (product) {
            totalCostOfSales += product.purchasePrice * itm.quantity;
          }
        }
      }
    }

    const netProfit = (totalSales + repairIncome) - (totalCostOfSales + totalExpenses);

    res.json({
      success: true,
      data: {
        totalSales,
        totalTax,
        totalDiscount,
        repairIncome,
        totalExpenses,
        totalPurchases,
        totalCostOfSales,
        netProfit,
        billsCount: bills.length,
        repairsCount: repairsCompleted.length
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
