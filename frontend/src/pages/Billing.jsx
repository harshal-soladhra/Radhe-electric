import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import { jsPDF } from 'jspdf';
import {
  Search,
  Plus,
  Trash2,
  Receipt,
  UserPlus,
  Printer,
  ChevronDown,
  Sparkles,
  ShoppingBag,
  Wrench,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

const Billing = () => {
  const { settings } = useSettings();
  
  // Master lists
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [repairs, setRepairs] = useState([]);
  
  // Selection/Input states
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustDropdown, setShowCustDropdown] = useState(false);
  
  // New Customer Form State
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustGst, setNewCustGst] = useState('');
  const [showCustModal, setShowCustModal] = useState(false);

  // Billing items list representing Cartesian state
  const [cart, setCart] = useState([]);
  
  // Product autocomplete
  const [prodSearch, setProdSearch] = useState('');
  const [showProdDropdown, setShowProdDropdown] = useState(false);

  // Payment details
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paidAmount, setPaidAmount] = useState(0);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successBill, setSuccessBill] = useState(null);

  // Fetch initial autocomplete context
  const fetchData = async () => {
    try {
      const [prodRes, custRes, repRes] = await Promise.all([
        api.get('/products'),
        api.get('/customers'),
        api.get('/repairs'),
      ]);
      if (prodRes.data.success) setProducts(prodRes.data.data);
      if (custRes.data.success) setCustomers(custRes.data.data);
      if (repRes.data.success) {
        // filter database repairs which are not delivered
        setRepairs(repRes.data.data.filter(r => r.status !== 'Delivered'));
      }
    } catch (err) {
      console.error(err);
      setError('ગ્રાહકો કે સમાન વિગતો લોડ કરવામાં ક્ષતિ થઈ છે.');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Update paid amount based on status & subtotal
  const totals = cart.reduce(
    (acc, idx) => {
      acc.subTotal += idx.rate * idx.quantity;
      acc.gstTotal += idx.gstAmount;
      acc.discountTotal += idx.discount;
      acc.grandTotal += idx.total;
      return acc;
    },
    { subTotal: 0, gstTotal: 0, discountTotal: 0, grandTotal: 0 }
  );

  useEffect(() => {
    if (paymentStatus === 'Paid') {
      setPaidAmount(totals.grandTotal);
    } else if (paymentStatus === 'Pending') {
      setPaidAmount(0);
    }
  }, [paymentStatus, totals.grandTotal]);

  const handleAddProductToCart = (prod) => {
    // Check if product is already in cart
    const existing = cart.find(item => item.itemId === prod._id && item.itemType === 'product');
    
    if (existing) {
      if (existing.quantity >= prod.currentStock) {
        alert('સ્ટોક કરતા વધારે ક્વોન્ટિટી ઉમેરી શકાય નહિ.');
        return;
      }
      handleUpdateQty(existing.itemId, 'product', existing.quantity + 1);
    } else {
      if (prod.currentStock === 0) {
        alert('આ પ્રોડક્ટ આઉટ ઓફ સ્ટોક છે.');
        return;
      }
      const rate = prod.sellingPrice;
      const qty = 1;
      const gstPercent = prod.gstPercent || 0;
      const gstAmount = (rate * qty * gstPercent) / 100;
      const discount = 0;
      const total = (rate * qty) + gstAmount - discount;

      const newItem = {
        itemType: 'product',
        itemId: prod._id,
        name: prod.name,
        quantity: qty,
        rate: rate,
        gstPercent: gstPercent,
        gstAmount: gstAmount,
        discount: discount,
        total: total,
        maxStock: prod.currentStock
      };
      setCart([...cart, newItem]);
    }
    
    setProdSearch('');
    setShowProdDropdown(false);
  };

  const handleAddRepairToCart = (repair) => {
    const existing = cart.find(item => item.itemId === repair._id && item.itemType === 'repair');
    if (existing) return;

    // Remaining due on repair is estimated - advance
    const rate = repair.remainingAmount; 
    const qty = 1;
    const gstPercent = 0;
    const gstAmount = 0;
    const discount = 0;
    const total = rate;

    const newItem = {
      itemType: 'repair',
      itemId: repair._id,
      name: `Repair: Job #${repair.jobId} (${repair.itemName})`,
      quantity: qty,
      rate: rate,
      gstPercent: gstPercent,
      gstAmount: gstAmount,
      discount: discount,
      total: total
    };

    // Auto set customer if not chosen
    if (!selectedCustomer) {
      const matchCust = customers.find(c => c._id === repair.customer);
      if (matchCust) {
        setSelectedCustomer(matchCust);
        setCustomerSearch(matchCust.name);
      }
    }

    setCart([...cart, newItem]);
  };

  const handleUpdateQty = (itemId, itemType, newQty) => {
    const qtyInt = parseInt(newQty) || 1;
    setCart(cart.map(item => {
      if (item.itemId === itemId && item.itemType === itemType) {
        if (item.itemType === 'product' && qtyInt > item.maxStock) {
          alert('ફિઝિકલ સ્ટોક લિમિટ વટાવી ગયા છો.');
          return item;
        }
        const gstAmount = (item.rate * qtyInt * item.gstPercent) / 100;
        const total = (item.rate * qtyInt) + gstAmount - item.discount;
        return { ...item, quantity: qtyInt, gstAmount, total };
      }
      return item;
    }));
  };

  const handleUpdateDiscount = (itemId, itemType, val) => {
    const discountVal = parseFloat(val) || 0;
    setCart(cart.map(item => {
      if (item.itemId === itemId && item.itemType === itemType) {
        const total = (item.rate * item.quantity) + item.gstAmount - discountVal;
        return { ...item, discount: discountVal, total };
      }
      return item;
    }));
  };

  const handleRemoveFromCart = (itemId, itemType) => {
    setCart(cart.filter(item => !(item.itemId === itemId && item.itemType === itemType)));
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!newCustName.trim() || !newCustPhone.trim()) {
      alert('ગ્રાહકનું નામ અને ફોન નંબર જરૂરી છે.');
      return;
    }
    try {
      const res = await api.post('/customers', {
        name: newCustName,
        phone: newCustPhone,
        address: newCustAddress,
        gst: newCustGst
      });
      if (res.data.success) {
        setCustomers([res.data.data, ...customers]);
        setSelectedCustomer(res.data.data);
        setCustomerSearch(res.data.data.name);
        setShowCustModal(false);
        setNewCustName('');
        setNewCustPhone('');
        setNewCustAddress('');
        setNewCustGst('');
      }
    } catch (err) {
      alert('ગ્રાહક ઉમેરવામાં નિષ્ફળતા.');
    }
  };

  const handleSaveBill = async () => {
    if (!selectedCustomer) {
      setError('કૃપા કરીને ગ્રાહક પસંદ કરો.');
      return;
    }
    if (cart.length === 0) {
      setError('બિલમાં ઓછો માં ઓછી એક આઈટમ ઉમેરો.');
      return;
    }
    if (paymentStatus === 'Partial' && (paidAmount <= 0 || paidAmount >= totals.grandTotal)) {
      setError('પાર્શિયલ પેમેન્ટ અમાઉન્ટ અયોગ્ય છે.');
      return;
    }

    setLoading(true);
    setError('');

    const invoicePayload = {
      customerId: selectedCustomer._id,
      customerName: selectedCustomer.name,
      customerPhone: selectedCustomer.phone,
      customerAddress: selectedCustomer.address,
      customerGst: selectedCustomer.gst,
      items: cart,
      subTotal: totals.subTotal,
      gstTotal: totals.gstTotal,
      discountTotal: totals.discountTotal,
      grandTotal: totals.grandTotal,
      paymentMethod,
      paymentStatus,
      paidAmount: parseFloat(paidAmount) || 0
    };

    try {
      const res = await api.post('/bills', invoicePayload);
      if (res.data.success) {
        setSuccessBill(res.data.data);
        generateInvoicePDF(res.data.data);
        // Clear state
        setCart([]);
        setSelectedCustomer(null);
        setCustomerSearch('');
        setPaymentStatus('Paid');
        setPaymentMethod('Cash');
        // reload stats
        fetchData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'બિલ સેવ કરવામાં ક્ષતિ થઈ છે.');
    } finally {
      setLoading(false);
    }
  };

  // Generate jsPDF printable invoice
  const generateInvoicePDF = (bill) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = '#06b6d4';
    const textColor = '#334155';

    // Invoice Header Banner
    doc.setFillColor(21, 28, 44);
    doc.rect(0, 0, 210, 40, 'F');

    // Shop Name (Transliterated for jsPDF core styling)
    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "Bold");
    doc.setFontSize(22);
    doc.text("RADHE ELECTRIC", 15, 17);
    
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(10);
    doc.text("Motor Rewinding & House Wiring Solutions", 15, 23);
    doc.text("Saubhagya Complex, Near Shri Harikrishna Motor", 15, 28);
    doc.text("Phone: 94288 63100, 97246 99081", 15, 33);

    // Invoice Tag
    doc.setFontSize(18);
    doc.setFont("Helvetica", "Bold");
    doc.text("TAX INVOICE", 150, 20);
    
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(10);
    doc.text(`Bill No: ${bill.billNumber}`, 150, 27);
    doc.text(`Date: ${new Date(bill.createdAt).toLocaleDateString()}`, 150, 32);

    // Customer specifications
    doc.setTextColor(textColor);
    doc.setFont("Helvetica", "Bold");
    doc.setFontSize(11);
    doc.text("BILL TO (CUSTOMER):", 15, 52);
    
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(10);
    doc.text(`Name: ${bill.customerName}`, 15, 58);
    doc.text(`Phone: ${bill.customerPhone}`, 15, 63);
    if (bill.customerAddress) doc.text(`Address: ${bill.customerAddress}`, 15, 68);
    if (bill.customerGst) doc.text(`GSTIN: ${bill.customerGst}`, 15, 73);

    // Shop specifications right-hand side
    doc.setFont("Helvetica", "Bold");
    doc.text("SUPPLIER DETAILS:", 125, 52);
    doc.setFont("Helvetica", "Normal");

    const storeNameClean = settings.shopName && !/[\u0a80-\u0aff]/.test(settings.shopName)
      ? settings.shopName
      : "SHREE RADHE ELECTRIC";

    doc.text(`Store: ${storeNameClean}`, 125, 58);
    doc.text(`Phone: ${settings.phone}`, 125, 63);
    if (settings.gst) doc.text(`GSTIN: ${settings.gst}`, 125, 68);

    // Table Headers
    const startY = 82;
    doc.setFillColor(241, 245, 249);
    doc.rect(15, startY, 180, 8, 'F');
    doc.setFont("Helvetica", "Bold");
    doc.text("Description", 18, startY + 5);
    doc.text("Qty", 108, startY + 5);
    doc.text("Rate", 128, startY + 5);
    doc.text("Tax %", 148, startY + 5);
    doc.text("Discount", 165, startY + 5);
    doc.text("Total", 183, startY + 5, { align: 'right' });

    // Table Row Content
    doc.setFont("Helvetica", "Normal");
    let currentY = startY + 8;

    bill.items.forEach((item) => {
      // Draw border
      doc.setDrawColor(241, 245, 249);
      doc.line(15, currentY, 195, currentY);

      doc.text(item.name.substring(0, 48), 18, currentY + 5);
      doc.text(item.quantity.toString(), 110, currentY + 5);
      doc.text(`Rs.${item.rate}`, 128, currentY + 5);
      doc.text(`${item.gstPercent}%`, 150, currentY + 5);
      doc.text(`Rs.${item.discount}`, 166, currentY + 5);
      doc.text(`Rs.${item.total.toFixed(2)}`, 193, currentY + 5, { align: 'right' });

      currentY += 8;
    });

    currentY += 4;
    doc.setDrawColor(200, 200, 200);
    doc.line(15, currentY, 195, currentY);
    currentY += 6;

    // Totals Box Right Side
    doc.setFont("Helvetica", "Normal");
    doc.text("Sub Total:", 135, currentY);
    doc.text(`Rs.${bill.subTotal.toFixed(2)}`, 193, currentY, { align: 'right' });
    
    currentY += 5;
    doc.text("GST Amount (+):", 135, currentY);
    doc.text(`Rs.${bill.gstTotal.toFixed(2)}`, 193, currentY, { align: 'right' });

    currentY += 5;
    doc.text("Discount (-):", 135, currentY);
    doc.text(`Rs.${bill.discountTotal.toFixed(2)}`, 193, currentY, { align: 'right' });

    currentY += 6;
    doc.setFont("Helvetica", "Bold");
    doc.setFontSize(12);
    doc.setFillColor(241, 245, 249);
    doc.rect(130, currentY - 4, 65, 8, 'F');
    doc.text("Grand Total:", 132, currentY + 1.5);
    doc.text(`Rs.${bill.grandTotal.toFixed(2)}`, 193, currentY + 1.5, { align: 'right' });

    // Payment Info Left-hand side
    doc.setFontSize(10);
    doc.setFont("Helvetica", "Bold");
    doc.text("PAYMENT INFORMATION:", 15, currentY - 5);
    doc.setFont("Helvetica", "Normal");
    doc.text(`Method: ${bill.paymentMethod}`, 15, currentY);
    doc.text(`Status: ${bill.paymentStatus}`, 15, currentY + 5);
    doc.text(`Paid Amount: Rs.${bill.paidAmount}`, 15, currentY + 10);
    doc.text(`Due Amount: Rs.${bill.remainingAmount}`, 15, currentY + 15);

    // Terms or Footer Note
    currentY += 28;
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(8);

    const footerClean = settings.invoiceFooter && !/[\u0a80-\u0aff]/.test(settings.invoiceFooter)
      ? settings.invoiceFooter
      : "Goods once sold will not be taken back. Subject to local jurisdiction.";

    doc.text(footerClean, 15, currentY);

    // Signature Area
    doc.line(145, currentY + 8, 190, currentY + 8);
    doc.text("Authorized Signature", 152, currentY + 12);

    // Save
    doc.save(`${bill.billNumber}_Invoice.pdf`);
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
    p.sku.toLowerCase().includes(prodSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(prodSearch.toLowerCase())
  );

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.phone.includes(customerSearch)
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-white font-display">નવું બિલ કાઉન્ટર (Quick Invoice Panel)</h2>
        <p className="text-xs text-slate-400 mt-1">સ્પેરપાર્ટ વેચાણ અને મોટર વાયરિંગ રીપેરીંગ બિલિંગ એકસાથે કરો.</p>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-455 rounded-2xl flex items-center space-x-2 text-sm">
          <AlertCircle className="w-5 h-5 mr-1" />
          <span>{error}</span>
        </div>
      )}

      {successBill && (
        <div className="p-5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-450 rounded-2xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckCircle className="w-6 h-6 text-emerald-500" />
            <div>
              <p className="text-sm font-bold text-white">બિલ સફળતાપૂર્વક પબ્લિશ થયું!</p>
              <p className="text-xs text-slate-400">ઇન્વોઇસ નંબર: {successBill.billNumber} | પીડીએફ ડાઉનલોડ શરૂ થઈ ગઈ છે.</p>
            </div>
          </div>
          <button
            onClick={() => generateInvoicePDF(successBill)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1"
          >
            <Printer className="w-4 h-4" />
            <span>ફરી પ્રિન્ટ કરો</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Cart items & Search */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-6">
            
            {/* Search Products input */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">પ્રોડક્ટ અથવા સર્વિસ શોધો</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-450 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="કિર્લોસ્કર મોટર, એન્કર ના સ્વીચ, પંખો, કેપેસીટર વગેરે..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-xl text-sm focus:outline-none focus:border-cyan-500 placeholder-slate-650"
                  value={prodSearch}
                  onChange={(e) => {
                    setProdSearch(e.target.value);
                    setShowProdDropdown(true);
                  }}
                  onFocus={() => setShowProdDropdown(true)}
                />
                
                {/* Autocomplete Products list results */}
                {showProdDropdown && prodSearch.trim() && (
                  <div className="absolute top-12 left-0 right-0 max-h-60 overflow-y-auto glass-card shadow-2xl rounded-2xl border border-[#232d42] z-50 p-2 space-y-1">
                    {filteredProducts.map(p => (
                      <div
                        key={p._id}
                        onClick={() => handleAddProductToCart(p)}
                        className={`p-2.5 rounded-lg flex items-center justify-between cursor-pointer hover:bg-[#131b2e] ${p.currentStock === 0 ? 'opacity-40' : ''}`}
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-200">{p.name}</div>
                          <div className="text-[10px] text-slate-500">સાથે: {p.brand} | કેટગરી: {p.category} | રેક: {p.location || 'N/A'}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-cyan-400">₹{p.sellingPrice}</div>
                          <div className="text-[9px] text-slate-400">સ્ટોક: {p.currentStock}</div>
                        </div>
                      </div>
                    ))}

                    {filteredProducts.length === 0 && (
                      <div className="text-center py-6 text-xs text-slate-500">કોઈ મળતું નથી.</div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Cart Table list items */}
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">બિલ આઈટમો (Invoice Items)</div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#232d42] text-slate-400 font-medium">
                      <th className="pb-3 text-slate-400 font-normal">આઇટમ નામ / જોબ</th>
                      <th className="pb-3 text-slate-405 font-normal w-20">દર (Rate)</th>
                      <th className="pb-3 text-slate-405 font-normal w-16 text-center">નંગ (Qty)</th>
                      <th className="pb-3 text-slate-405 font-normal w-12 text-center">Tax%</th>
                      <th className="pb-3 text-slate-405 font-normal w-24 text-center">ડિસ્કાઉન્ટ</th>
                      <th className="pb-3 text-slate-405 font-normal text-right w-24">કુલ કિંમત</th>
                      <th className="pb-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e293b]/40">
                    {cart.map(item => (
                      <tr key={`${item.itemId}-${item.itemType}`} className="hover:bg-[#151c2c]/20 transition-colors">
                        <td className="py-3 pr-2">
                          <span className="font-semibold text-white block select-text">{item.name}</span>
                          <span className="text-[9px] uppercase px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded mt-1 inline-block">
                            {item.itemType === 'product' ? 'પ્રોડક્ટ' : 'રીપેરીંગ જોબ'}
                          </span>
                        </td>
                        <td className="py-3">
                          <span className="font-semibold text-slate-350">₹{item.rate}</span>
                        </td>
                        <td className="py-3 text-center">
                          <input
                            type="number"
                            min="1"
                            max={item.maxStock}
                            className="w-12 py-1 text-center bg-[#090e18] border border-[#232d42] text-white rounded focus:outline-none"
                            value={item.quantity}
                            onChange={(e) => handleUpdateQty(item.itemId, item.itemType, e.target.value)}
                          />
                        </td>
                        <td className="py-3 text-center text-slate-350 font-display">
                          {item.gstPercent}%
                        </td>
                        <td className="py-3 text-center px-1">
                          <div className="relative">
                            <span className="absolute left-1.5 top-1/2 transform -translate-y-1/2 text-slate-650 text-[10px]">₹</span>
                            <input
                              type="number"
                              className="w-20 pl-4 py-1 text-center bg-[#090e18] border border-[#232d42] text-white rounded focus:outline-none text-xs"
                              value={item.discount}
                              onChange={(e) => handleUpdateDiscount(item.itemId, item.itemType, e.target.value)}
                            />
                          </div>
                        </td>
                        <td className="py-3 text-right font-display font-bold text-white">
                          ₹{item.total.toFixed(2)}
                        </td>
                        <td className="py-3 text-center">
                          <button
                            onClick={() => handleRemoveFromCart(item.itemId, item.itemType)}
                            className="p-1 hover:bg-rose-500/10 text-slate-450 hover:text-rose-500 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {cart.length === 0 && (
                      <tr>
                        <td colSpan="7" className="text-center py-12 text-slate-500 select-none">
                          <ShoppingBag className="w-12 h-12 text-slate-700 mx-auto mb-2" />
                          <span>ચેકઆઉટ બિલમાં કોઈ વસ્તુ ઉમેરી નથી. ઉપર પ્રોડક્ટ સર્ચ કરો.</span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Repair Job List Quick Attachment Panel */}
            {repairs.length > 0 && (
              <div className="pt-4 border-t border-[#1e293b]/70">
                <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">રીપેરીંગ જોબ બિલમાં જોડો (Available Repairs)</span>
                <div className="flex gap-2.5 overflow-x-auto pb-2 pr-1">
                  {repairs.map(rep => {
                    const alreadyInCart = cart.some(item => item.itemId === rep._id && item.itemType === 'repair');
                    return (
                      <div
                        key={rep._id}
                        className={`p-3 rounded-2xl border bg-[#111726]/60 text-xs shrink-0 w-56 flex flex-col justify-between ${
                          alreadyInCart ? 'border-cyan-500/50 opacity-40 shadow-glow' : 'border-[#223048] hover:border-cyan-500/30'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-white flex items-center justify-between">
                            <span>#{rep.jobId}</span>
                            <span className="px-1.5 py-0.5 rounded text-[8px] bg-amber-500/10 text-amber-500 font-bold uppercase">{rep.status}</span>
                          </div>
                          <p className="text-slate-205 font-medium mt-1">{rep.customerName} - {rep.itemName}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 mt-2">બાકી રકમ: ₹{rep.remainingAmount}</p>
                        </div>
                        <button
                          onClick={() => handleAddRepairToCart(rep)}
                          disabled={alreadyInCart}
                          className="mt-3 w-full py-1 bg-cyan-600/15 hover:bg-cyan-500/30 text-[10px] text-cyan-400 font-bold rounded-lg transition-colors flex items-center justify-center space-x-1"
                        >
                          <Plus className="w-3 h-3" />
                          <span>બિલમાં જોડો</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Right Side: Customer panel / payments / math */}
        <div className="space-y-6">
          
          {/* Customer profiles selector */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">ગ્રાહકની માહિતી (Customer Profile)</h3>
            
            <div className="space-y-3">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-widest">ગ્રાહક શોધો (Search customer name/phone)</label>
              
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ગ્રાહકનું નામ અથવા મોબાઈલ નં..."
                  className="w-full pl-10 pr-4 py-2 border border-[#1e293b] rounded-xl text-xs bg-[#0a0f1d] text-white focus:outline-none focus:border-cyan-500"
                  value={customerSearch}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    setShowCustDropdown(true);
                  }}
                  onFocus={() => setShowCustDropdown(true)}
                />
                
                {/* Autocomplete Customer selection list */}
                {showCustDropdown && customerSearch.trim() && (
                  <div className="absolute top-11 left-0 right-0 max-h-48 overflow-y-auto glass-card shadow-2xl rounded-2xl border border-[#232d42] z-50 p-2">
                    {filteredCustomers.map(cust => (
                      <div
                        key={cust._id}
                        onClick={() => {
                          setSelectedCustomer(cust);
                          setCustomerSearch(cust.name);
                          setShowCustDropdown(false);
                        }}
                        className="p-2 hover:bg-[#131b2e] rounded-lg cursor-pointer text-xs flex justify-between"
                      >
                        <span className="font-semibold text-slate-205">{cust.name}</span>
                        <span className="text-slate-500">{cust.phone}</span>
                      </div>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <div className="text-center py-4 text-xs text-slate-500">ગ્રાહક મળેલ નથી.</div>
                    )}
                  </div>
                )}
              </div>

              {selectedCustomer ? (
                <div className="p-4 bg-[#141b2b] border border-[#232d42] rounded-2xl space-y-2 text-xs relative">
                  <div className="flex justify-between items-center pb-2 border-b border-[#232d42]/60">
                    <span className="font-bold text-white">{selectedCustomer.name}</span>
                    <button 
                      onClick={() => {
                        setSelectedCustomer(null);
                        setCustomerSearch('');
                      }}
                      className="text-[10px] text-rose-500 hover:underline"
                    >
                      રીસેટ
                    </button>
                  </div>
                  <div>ફોન: {selectedCustomer.phone}</div>
                  {selectedCustomer.address && <div>સરનામું: {selectedCustomer.address}</div>}
                  {selectedCustomer.gst && <div>GSTIN: {selectedCustomer.gst}</div>}
                  {selectedCustomer.totalDueLog > 0 && <div className="text-rose-400 font-semibold uppercase">બાકી ઉધાર રકમ: ₹{selectedCustomer.totalDueLog}</div>}
                </div>
              ) : (
                <div className="text-center py-4 border border-dashed border-[#232d42] rounded-2xl">
                  <p className="text-xs text-slate-500 mb-3">નવા ગ્રાહકની રજીસ્ટ્રેશન કરવાની લિંક</p>
                  <button
                    onClick={() => setShowCustModal(true)}
                    className="inline-flex items-center px-4 py-2 bg-cyan-600/10 hover:bg-cyan-500/20 text-cyan-400 font-bold rounded-xl text-xs transition-colors space-x-1.5"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>નવો ગ્રાહક ઉમેરો</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Math details, discounts & GST */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">ચુકવણીની હિસાબ (Bill Summary)</h3>
            
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>સબ ટોટલ (Sub Total)</span>
                <span className="font-semibold text-slate-200">₹{totals.subTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>જીએસટી (+ GST Total)</span>
                <span className="font-semibold text-slate-200">₹{totals.gstTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>સ્પેશ્યલ ડિસ્કાઉન્ટ (- Discount)</span>
                <span className="font-semibold text-slate-200">₹{totals.discountTotal.toFixed(2)}</span>
              </div>
              
              <div className="h-[1px] bg-[#232d42] my-3"></div>

              <div className="flex justify-between text-sm font-bold text-white">
                <span>કુલ ગ્રાન્ડ ટોટલ (Grand Total)</span>
                <span className="text-cyan-400">₹{totals.grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Payment adjustments */}
            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-2">પેમેન્ટ મોડ (Payment Mode)</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {['Cash', 'UPI', 'Card', 'Credit'].map(mode => (
                    <button
                      key={mode}
                      onClick={() => setPaymentMethod(mode)}
                      className={`py-2 rounded-xl border font-semibold transition-colors ${
                        paymentMethod === mode
                          ? 'border-cyan-500 bg-cyan-600/10 text-cyan-400'
                          : 'border-[#232d42] bg-[#0c121e]/40 hover:bg-[#131b2e] text-slate-400'
                      }`}
                    >
                      {mode === 'Cash' ? 'રોકડા (Cash)' : mode === 'UPI' ? 'UPI / ઓનલાઇન' : mode === 'Card' ? 'કાર્ડ (Card)' : 'ઉધાર (Credit)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-2">પેમેન્ટ સ્ટેટ્સ (Payment Status)</label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {['Paid', 'Partial', 'Pending'].map(status => (
                    <button
                      key={status}
                      onClick={() => setPaymentStatus(status)}
                      className={`py-2 rounded-xl border font-semibold transition-colors ${
                        paymentStatus === status
                          ? 'border-cyan-500 bg-cyan-600/10 text-cyan-400'
                          : 'border-[#232d42] bg-[#0c121e]/40 hover:bg-[#131b2e] text-slate-400'
                      }`}
                    >
                      {status === 'Paid' ? 'પૂરા ચૂકવેલ' : status === 'Partial' ? 'અંશતઃ બાકી' : 'પૂરેપૂરું બાકી'}
                    </button>
                  ))}
                </div>
              </div>

              {paymentStatus === 'Partial' && (
                <div className="pt-2">
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-2">જુમા કરેલ રકમ (Paid Amount)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 text-xs">₹</span>
                    <input
                      type="number"
                      placeholder="0.00"
                      className="w-full pl-8 pr-4 py-2 border border-[#1e293b] rounded-xl text-xs bg-[#0a0f1d] text-white focus:outline-none"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                    />
                  </div>
                  <div className="text-[10px] text-amber-500 mt-1 font-semibold">ગ્રાહકનું બાકી દેવું ₹{(totals.grandTotal - paidAmount).toFixed(2)} નો નોંધાશે.</div>
                </div>
              )}
            </div>

            {/* Print & Generate check */}
            <button
              onClick={handleSaveBill}
              disabled={loading}
              className="w-full mt-6 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-650 hover:to-blue-700 text-white font-bold rounded-2xl flex items-center justify-center space-x-2 shadow-glow disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  <span>પ્રિન્ટ અને સબમિટ કરો (BILL & PRINT)</span>
                </>
              )}
            </button>

          </div>

        </div>

      </div>

      {/* Add Custom Customer Overlay Modal */}
      {showCustModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 w-full max-w-md border border-white/10 shadow-glass relative">
            <h3 className="text-base font-bold text-white mb-4">નવો ગ્રાહક રજીસ્ટર કરો (Register Customer)</h3>
            <form onSubmit={handleCreateCustomer} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">ગ્રાહકનું નામ *</label>
                <input
                  type="text"
                  required
                  placeholder="કિશનભાઈ વાઘેલા"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-slate-400 mb-1">મોબાઈલ નંબર *</label>
                <input
                  type="text"
                  required
                  placeholder="9876543210"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">સરનામું</label>
                <input
                  type="text"
                  placeholder="ગ્રાહકનું રહેઠાણ અથવા વિલેજ નામ"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={newCustAddress}
                  onChange={(e) => setNewCustAddress(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">GSTIN (ઓપ્શનલ)</label>
                <input
                  type="text"
                  placeholder="24AAAAA0000A1Z5"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={newCustGst}
                  onChange={(e) => setNewCustGst(e.target.value)}
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustModal(false)}
                  className="w-1/2 py-2 px-4 border border-[#232d42] hover:bg-[#131b2e] rounded-xl font-semibold text-slate-400"
                >
                  બંધ કરો
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 px-4 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl font-bold"
                >
                  સેવ કરો
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Billing;
