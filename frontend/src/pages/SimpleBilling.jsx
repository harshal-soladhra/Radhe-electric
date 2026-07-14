import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import { jsPDF } from 'jspdf';
import { useLocation } from 'react-router-dom';
import {
  FileText,
  Printer,
  Plus,
  Trash2,
  Receipt,
  User,
  Calendar,
  CheckCircle2,
  Search
} from 'lucide-react';

const SimpleBilling = () => {
  const { settings } = useSettings();
  const location = useLocation();

  // Helper: Get today's date in YYYY-MM-DD
  const getTodayDate = () => new Date().toISOString().split('T')[0];

  // Helper: Format YYYY-MM-DD to DD/MM/YYYY
  const formatDateString = (dateStr) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  // Customers data list & Autocomplete lookup state
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustDropdown, setShowCustDropdown] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  // Basic Information
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [billDate, setBillDate] = useState(getTodayDate());
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  // Handle prefilled customer state from Router navigation
  useEffect(() => {
    if (location.state && location.state.customer) {
      const { _id, name, phone, address } = location.state.customer;
      setSelectedCustomerId(_id);
      setCustomerName(name);
      setCustomerPhone(phone);
      setCustomerAddress(address || '');
      setCustomerSearch(name);
    }
  }, [location.state]);

  // Load existing customers list on load
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await api.get('/customers');
        if (res.data.success) {
          setCustomers(res.data.data);
        }
      } catch (err) {
        console.warn("Couldn't retrieve customer profiles list");
      }
    };
    fetchCustomers();
  }, []);

  const handleResetCustomer = () => {
    setSelectedCustomerId(null);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setCustomerSearch('');
  };

  // Hardcoded 5 rows as default featuring individual dates
  const initialRows = [
    { id: 1, date: getTodayDate(), description: '', rate: '', quantity: '1', total: 0 },
    { id: 2, date: getTodayDate(), description: '', rate: '', quantity: '1', total: 0 },
    { id: 3, date: getTodayDate(), description: '', rate: '', quantity: '1', total: 0 },
    { id: 4, date: getTodayDate(), description: '', rate: '', quantity: '1', total: 0 },
    { id: 5, date: getTodayDate(), description: '', rate: '', quantity: '1', total: 0 }
  ];
  
  const [items, setItems] = useState(initialRows);
  const [paidAmount, setPaidAmount] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [savedBillNo, setSavedBillNo] = useState('');

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
    c.phone.includes(customerSearch)
  );

  // Update specific cell values
  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;

    // Auto-calculate Row Total
    const rateVal = parseFloat(updated[index].rate) || 0;
    const qtyVal = parseFloat(updated[index].quantity) || 0;
    updated[index].total = Math.round(rateVal * qtyVal);

    setItems(updated);
  };

  // Add more rows to scratchpad
  const handleAddRow = () => {
    setItems([
      ...items,
      { id: items.length + 1, date: getTodayDate(), description: '', rate: '', quantity: '1', total: 0 }
    ]);
  };

  // Delete row
  const handleDeleteRow = (index) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, idx) => idx !== index));
  };

  // Computations
  const getGrandTotal = () => {
    return items.reduce((sum, item) => sum + (parseFloat(item.total) || 0), 0);
  };

  const getPaidAmount = () => {
    return parseFloat(paidAmount) || 0;
  };

  const getRemainingAmount = () => {
    return Math.max(0, getGrandTotal() - getPaidAmount());
  };

  // PDF Generator for Estimates
  const printBillPDF = (finalBillNumber) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5' // A5 size receipt format
    });

    const textColor = '#1e293b';

    // Top Header Board
    doc.setFillColor(28, 35, 49);
    doc.rect(0, 0, 148, 25, 'F');

    // Shop Name (Fallback to English if settings is in Gujarati)
    const shopNameClean = settings.shopName && !/[\u0a80-\u0aff]/.test(settings.shopName) 
      ? settings.shopName 
      : "SHREE RADHE ELECTRIC";

    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "Bold");
    doc.setFontSize(14);
    doc.text(shopNameClean, 8, 10);
    
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(7.5);
    doc.text("Motor Rewinding & House Wiring Solutions", 8, 15);
    doc.text(`Phone: ${settings.phone}`, 8, 20);

    // Document Subtitle
    doc.setFontSize(11);
    doc.setFont("Helvetica", "Bold");
    doc.text("ESTIMATE BILL", 98, 10);
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(7.5);
    doc.text(`Date: ${formatDateString(billDate)}`, 98, 15);
    doc.text(`Bill No: ${finalBillNumber || 'N/A'}`, 98, 20);

    // Client/Customer Block
    doc.setTextColor(textColor);
    doc.setFontSize(8.5);
    doc.setFont("Helvetica", "Bold");
    doc.text("CUSTOMER DETAILS:", 8, 32);
    
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(8);
    doc.text(`Name: ${customerName || 'Cash Customer'}`, 8, 37);
    doc.text(`Phone: ${customerPhone || '-'}`, 8, 42);
    if (customerAddress) doc.text(`Address: ${customerAddress}`, 8, 47);

    // Table Headers
    const startY = 53;
    doc.setFillColor(241, 245, 249);
    doc.rect(8, startY, 132, 7, 'F');
    doc.setFont("Helvetica", "Bold");
    doc.setFontSize(7.5);
    doc.text("No.", 9, startY + 4.5);
    doc.text("Date", 16, startY + 4.5);
    doc.text("Item / Job Description", 33, startY + 4.5);
    doc.text("Qty", 88, startY + 4.5);
    doc.text("Rate", 105, startY + 4.5);
    doc.text("Total", 125, startY + 4.5);

    // Active Row Listings
    doc.setFont("Helvetica", "Normal");
    let currentY = startY + 7;
    let srNo = 1;

    items.forEach((item) => {
      // Skip empty description lines
      if (!item.description.trim()) return;

      doc.setDrawColor(226, 232, 240);
      doc.line(8, currentY, 140, currentY);

      doc.text(srNo.toString(), 9, currentY + 4.5);
      doc.text(formatDateString(item.date), 16, currentY + 4.5);
      doc.text(item.description.substring(0, 32), 33, currentY + 4.5);
      doc.text(item.quantity.toString(), 91, currentY + 4.5);
      doc.text(`Rs.${parseFloat(item.rate) || 0}`, 105, currentY + 4.5);
      doc.text(`Rs.${item.total}`, 125, currentY + 4.5);

      currentY += 6.5;
      srNo++;
    });

    currentY += 2;
    doc.setDrawColor(148, 163, 184);
    doc.line(8, currentY, 140, currentY);
    currentY += 5;

    // Combined financial counts
    const grandTotal = getGrandTotal();
    const paidAmt = getPaidAmount();
    const remains = getRemainingAmount();

    doc.setFont("Helvetica", "Normal");
    doc.text("Payment Mode:", 10, currentY);
    doc.setFont("Helvetica", "Bold");
    doc.text(paymentMethod, 32, currentY);

    doc.setFont("Helvetica", "Normal");
    doc.text("Total Amount:", 85, currentY);
    doc.text(`Rs.${grandTotal}.00`, 118, currentY);

    currentY += 5;
    doc.text("Received Amount:", 85, currentY);
    doc.text(`Rs.${paidAmt}.00`, 118, currentY);

    currentY += 5;
    doc.setFont("Helvetica", "Bold");
    doc.text("Remaining Balance:", 85, currentY);
    doc.text(`Rs.${remains}.00`, 118, currentY);

    // Signatures
    currentY += 12;
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(7);

    const footerClean = settings.invoiceFooter && !/[\u0a80-\u0aff]/.test(settings.invoiceFooter)
      ? settings.invoiceFooter
      : "Goods once sold will not be taken back. Subject to local jurisdiction.";

    doc.text(footerClean, 8, currentY);
    
    doc.line(95, currentY + 4, 135, currentY + 4);
    doc.text("Authorized Signature", 102, currentY + 7.5);

    doc.save(`Estimate_${finalBillNumber || 'draft'}.pdf`);
  };

  // Save bill details online
  const handleSaveAndPrint = async (e) => {
    e.preventDefault();

    const filteredItems = items
      .filter(item => item.description.trim() !== '')
      .map(item => ({
        itemType: 'product', // Satisfy backend Mongoose Schema enum ['product', 'repair']
        name: `[${formatDateString(item.date)}] ${item.description}`,
        quantity: parseInt(item.quantity) || 1,
        rate: parseFloat(item.rate) || 0,
        gstPercent: 0,
        gstAmount: 0,
        discount: 0,
        total: item.total
      }));

    if (filteredItems.length === 0) {
      alert('કૃપા કરીને બિલમાં ઓછામાં ઓછી એક વિગત દાખલ કરો.');
      return;
    }

    const billPayload = {
      customerId: selectedCustomerId,
      customerName: customerName || 'Cash Customer',
      customerPhone: customerPhone || '9999999999',
      customerAddress: customerAddress,
      items: filteredItems,
      subTotal: getGrandTotal(),
      gstTotal: 0,
      discountTotal: 0,
      grandTotal: getGrandTotal(),
      paymentMethod,
      paymentStatus: getRemainingAmount() === 0 ? 'Paid' : getPaidAmount() > 0 ? 'Partial' : 'Pending',
      paidAmount: getPaidAmount()
    };

    try {
      const res = await api.post('/bills', billPayload);
      if (res.data.success) {
        const generatedNo = res.data.data.billNumber;
        setSavedBillNo(generatedNo);
        setSaveSuccess(true);

        // Generate PDF download
        printBillPDF(generatedNo);

        // Reset state
        setCustomerName('');
        setCustomerPhone('');
        setCustomerAddress('');
        setSelectedCustomerId(null);
        setCustomerSearch('');
        setItems(initialRows);
        setPaidAmount('');
        
        setTimeout(() => setSaveSuccess(false), 5000);
      }
    } catch (err) {
      alert('બિલ સેવ કરવામાં મુશ્કેલી થઈ: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white font-display">સરળ બિલ કાઉન્ટર (Simple Bill Writer)</h2>
          <p className="text-xs text-slate-400 mt-1">મોટર વાઇન્ડિંગ અને સાદા ઓર્ડર માટે ડાયરેક્ટ હાથે લખી બિલ પ્રિન્ટ કરવાની બુક.</p>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-450 rounded-2xl flex items-center text-xs justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <span>બિલ સફળતાપૂર્વક સાચવવામાં આવ્યું છે! <strong>ઇન્વોઇસ નંબર: {savedBillNo}</strong></span>
          </div>
          <p className="text-[10px] text-emerald-500">PDF ફાઇલ ડાઉનલોડ પ્રક્રિયા પૂરી થઈ છે.</p>
        </div>
      )}

      {/* Grid container */}
      <form onSubmit={handleSaveAndPrint} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: Customer Metadata details block */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex justify-between items-center pb-1">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">ગ્રાહક વિગતો</h3>
              {selectedCustomerId && (
                <button
                  type="button"
                  onClick={handleResetCustomer}
                  className="text-[10px] text-rose-500 hover:underline"
                >
                  રીસેટ (Reset)
                </button>
              )}
            </div>
            
            <div className="space-y-3.5 text-xs text-slate-350">
              
              {/* Autocomplete Customer Search Profile */}
              <div>
                <label className="block text-slate-405 mb-1 text-[10px] uppercase font-bold text-slate-500">ગ્રાહક શોધો (Search Existing Patient/Customer)</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    className="w-full pl-9 pr-3 py-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none placeholder-slate-655"
                    placeholder="નામ અથવા ફોન નંબરથી સર્ચ..."
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setShowCustDropdown(true);
                    }}
                    onFocus={() => setShowCustDropdown(true)}
                  />
                  {showCustDropdown && customerSearch.trim() && (
                    <div className="absolute top-9 left-0 right-0 max-h-40 overflow-y-auto bg-[#0c121e] border border-[#232d42] rounded-xl z-50 p-2 space-y-1 shadow-2xl">
                      {filteredCustomers.map(cust => (
                        <div
                          key={cust._id}
                          onClick={() => {
                            setSelectedCustomerId(cust._id);
                            setCustomerName(cust.name);
                            setCustomerPhone(cust.phone);
                            setCustomerAddress(cust.address || '');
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
                        <div className="text-center py-2 text-slate-505 text-[10px]">કોઈ ગ્રાહક મળેલ નથી.</div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">ગ્રાહકનું નામ (Customer Name)</label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    className="w-full pl-9 pr-3 py-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none placeholder-slate-655"
                    placeholder="ગ્રાહકનું નામ લખો..."
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-405 mb-1">મોબાઈલ નંબર (Phone)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  placeholder="મોબાઈલ નંબર..."
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-405 mb-1">સરનામું (Address)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  placeholder="સિટી કે વિલેજ..."
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-405 mb-1">બિલ તારીખ</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="date"
                    required
                    className="w-full pl-9 pr-3 py-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                    value={billDate}
                    onChange={(e) => setBillDate(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-405 mb-1">પદ્ધતિ (Payment Mode)</label>
                <select
                  className="w-full p-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none cursor-pointer"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="Cash">રોકડા (Cash)</option>
                  <option value="UPI">UPI / ઓનલાઇન</option>
                  <option value="Credit">ઉધાર (Credit)</option>
                </select>
              </div>

            </div>
          </div>

          {/* CALCULATED DUES BLOCK CARD */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">ચૂકવણી વિગત</h3>
            
            <div className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold">જમા રકમ (Amount Received) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 font-bold">₹</span>
                  <input
                    type="number"
                    placeholder="0.00"
                    className="w-full pl-8 pr-3 py-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-xl focus:outline-none text-sm font-bold"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                  />
                </div>
              </div>

              <div className="p-3 bg-[#111726]/60 border border-[#232d42] rounded-xl space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-450">કુલ ખર્ચ બિલ:</span>
                  <span className="font-bold text-white">₹{getGrandTotal()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-450">જમા રકમ:</span>
                  <span className="font-bold text-emerald-500">₹{getPaidAmount()}</span>
                </div>
                <div className="flex justify-between border-t border-[#232d42] pt-2">
                  <span className="text-slate-400 font-semibold">બાકી ઉધારી:</span>
                  <span className="font-bold text-rose-500">₹{getRemainingAmount()}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold rounded-2xl flex items-center justify-center space-x-2 shadow-glow text-xs"
              >
                <Printer className="w-4 h-4" />
                <span>બિલ સાચવો અને પ્રિન્ટ કરો (ESTIMATE PRINT)</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Scratchpad table containing text box rows */}
        <div className="lg:col-span-2">
          <div className="glass-card rounded-3xl p-5 border border-white/5 space-y-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-[#232d42]/70">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center">
                <Receipt className="w-4 h-4 mr-2 text-amber-500" />
                બિલ વિગત યાદી (Handwritten Items List)
              </h3>
              <button
                type="button"
                onClick={handleAddRow}
                className="px-3 py-1.5 bg-[#141b2b] hover:bg-[#1f2c45] border border-[#232d42] text-[10px] text-slate-300 font-bold rounded-lg flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>લાઇન ઉમેરો</span>
              </button>
            </div>

            {/* Table layout */}
            <div className="space-y-3.5 max-h-[520px] overflow-y-auto pr-1">
              
              {items.map((row, index) => (
                <div
                  key={row.id}
                  className="p-3.5 bg-[#0a0f1d]/50 border border-[#232d42]/50 hover:border-amber-500/20 rounded-2xl flex flex-row items-center space-x-3 text-xs"
                >
                  {/* Row Serial Count */}
                  <div className="w-5 text-center font-bold text-slate-500 shrink-0">
                    {index + 1}
                  </div>

                  {/* Individual Row Date Selection */}
                  <div className="w-32 shrink-0">
                    <input
                      type="date"
                      className="w-full p-2 bg-[#080c14] border border-[#1e293b] text-white rounded-lg focus:outline-none text-[11px]"
                      value={row.date}
                      onChange={(e) => handleItemChange(index, 'date', e.target.value)}
                    />
                  </div>

                  {/* Free-text Description Vigat */}
                  <div className="flex-1 min-w-[120px]">
                    <input
                      type="text"
                      className="w-full p-2 bg-[#080c14] border border-[#1e293b] text-white rounded-lg focus:outline-none placeholder-slate-655"
                      placeholder="વિગત (उदा. પંખો વાઈન્ડિંગ સામાન...)"
                      value={row.description}
                      onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                    />
                  </div>

                  {/* Quantity nung */}
                  <div className="w-16 shrink-0">
                    <input
                      type="number"
                      className="w-full p-2 bg-[#080c14] border border-[#1e293b] text-white rounded-lg focus:outline-none text-center"
                      placeholder="નંગ"
                      value={row.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                    />
                  </div>

                  {/* Bhav Rate */}
                  <div className="w-24 shrink-0">
                    <input
                      type="number"
                      className="w-full p-2 bg-[#080c14] border border-[#1e293b] text-white rounded-lg focus:outline-none text-right font-mono"
                      placeholder="ભાવ"
                      value={row.rate}
                      onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                    />
                  </div>

                  {/* Calculated Rakam amount */}
                  <div className="w-16 shrink-0 text-right font-bold text-slate-205 font-mono">
                    ₹{row.total}
                  </div>

                  {/* Action Delete */}
                  <div className="w-8 shrink-0 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(index)}
                      className="p-1 hover:bg-[#1a0c14] text-slate-500 hover:text-rose-500 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                </div>
              ))}

            </div>

            {/* Prompt warning */}
            <div className="text-[10px] text-slate-500 leading-relaxed pt-2">
              સલાહ: ખાલી રાખેલ લાઇનો પ્રિન્ટમાં કે ડેટાબેઝમાં સાચવવામાં આવશે નહીં. ગ્રાહકનું નામ અને કિંમતો ભરીને પ્રિન્ટ બટન દબાવો.
            </div>

          </div>
        </div>

      </form>
      
    </div>
  );
};

export default SimpleBilling;
