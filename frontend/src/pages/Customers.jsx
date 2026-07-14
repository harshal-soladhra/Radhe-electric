import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import { jsPDF } from 'jspdf';
import {
  Users,
  Search,
  Plus,
  Compass,
  DollarSign,
  Calendar,
  Wrench,
  Receipt,
  ArrowRight,
  TrendingDown,
  Trash2,
  Edit2,
  CheckCircle,
  FileText,
  Eye,
  Printer
} from 'lucide-react';

const Customers = () => {
  const { settings } = useSettings();
  const navigate = useNavigate();
  
  // Data lists
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Profile drilldown sub-view
  const [activeProfile, setActiveProfile] = useState(null); // stores { customer, bills, repairs }
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCust, setNewCust] = useState({
    name: '',
    phone: '',
    address: '',
    gst: '',
    email: '',
    notes: ''
  });

  // Active inspect/view past invoice popup modal
  const [activeBill, setActiveBill] = useState(null);

  // Pay Dues Modal popup state
  const [payingBill, setPayingBill] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [payRemarks, setPayRemarks] = useState('');

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers');
      if (res.data.success) {
        setCustomers(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!newCust.name || !newCust.phone) {
      alert('નામ અને ફોન નંબર જરૂરી છે.');
      return;
    }
    try {
      const res = await api.post('/customers', newCust);
      if (res.data.success) {
        setCustomers([res.data.data, ...customers]);
        setShowAddForm(false);
        setNewCust({ name: '', phone: '', address: '', gst: '', email: '', notes: '' });
      }
    } catch (err) {
      alert('ગ્રાહક સેવ નિષ્ફળ થયો છે.');
    }
  };

  const handleProfileClick = async (cust) => {
    try {
      const res = await api.get(`/customers/${cust._id}/history`);
      if (res.data.success) {
        setActiveProfile(res.data.data);
      }
    } catch (err) {
      alert('ગ્રાહકનો હિસાબ લોડ ન કરી શકાયો.');
    }
  };

  const handlePayDueSubmit = async (e) => {
    e.preventDefault();
    if (!payAmount || isNaN(payAmount) || parseFloat(payAmount) <= 0) {
      alert('કૃપા કરીને સાચી અમાઉન્ટ દાખલ કરો.');
      return;
    }
    try {
      const res = await api.post(`/bills/${payingBill._id}/pay`, {
        amount: parseFloat(payAmount),
        paymentMode: payMode,
        remarks: payRemarks
      });

      if (res.data.success) {
        setPayingBill(null);
        setPayAmount('');
        setPayRemarks('');
        
        // Refresh local data & profile view
        if (activeProfile) {
          handleProfileClick(activeProfile.customer);
        }
        fetchCustomers();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'ચુકવણી જમા કરવામાં નિષ્ફળતા.');
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`શું તમે ખરેખર ${name} નું ખાતું કેન્સલ કરવા માંગો છો?`)) return;
    try {
      const res = await api.delete(`/customers/${id}`);
      if (res.data.success) {
        setCustomers(customers.filter(c => c._id !== id));
        if (activeProfile && activeProfile.customer._id === id) {
          setActiveProfile(null);
        }
      }
    } catch (err) {
      alert('રેકોર્ડ અન્ય આઈટમો સાથે જોડાયેલ છે, કાઢી શકાશે નહીં.');
    }
  };

  const handleDeleteBillFromProfile = async (id, billNumber) => {
    if (!confirm(`શું તમે ખરેખર બિલ ${billNumber} ડિલીટ કરવા માંગો છો?\nઆનાથી ઈન્વેન્ટરી સ્ટોક અને ગ્રાહક ખાતાનું બેલેન્સ આપોઆપ સુધરી જશે.`)) {
      return;
    }
    try {
      const res = await api.delete(`/bills/${id}`);
      if (res.data.success) {
        // Refetch/reload the fresh customer profile view which updates totalBillsLog and totalDueLog automatically
        if (activeProfile && activeProfile.customer) {
          await handleProfileClick(activeProfile.customer);
        }
        await fetchCustomers();
        alert(`બિલ ${billNumber} સફળતાપૂર્વક ડિલીટ કરાયું છે.`);
      }
    } catch (err) {
      alert('બિલ ડિલીટ કરવામાં મુશ્કેલી પડી છે: ' + (err.response?.data?.message || err.message));
    }
  };

  const handlePrintPastInvoice = (bill) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = '#06b6d4';
    const textColor = '#334155';

    // Header Panel
    doc.setFillColor(21, 28, 44);
    doc.rect(0, 0, 210, 40, 'F');

    // Title
    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "Bold");
    doc.setFontSize(22);
    doc.text("RADHE ELECTRIC", 15, 17);
    
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(10);
    doc.text("Motor Rewinding & House Wiring Solutions", 15, 23);
    doc.text("Saubhagya Complex, Near Shri Harikrishna Motor", 15, 28);
    doc.text(`Phone: ${settings.phone}`, 15, 33);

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

    // Shop settings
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

    doc.save(`${bill.billNumber}_Invoice.pdf`);
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white font-display">ગ્રાહક ખાતાવહી (Customer Registry)</h2>
          <p className="text-xs text-slate-400 mt-1">ગ્રાહકોનું ખાતું, બાકી ઉધારી પેમેન્ટ અને ખરીદી-રીપેરીંગનો ઇતિહાસ.</p>
        </div>
        
        {!activeProfile && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-650 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-glow"
          >
            <Plus className="w-4 h-4" />
            <span>નવો ગ્રાહક ઉમેરો</span>
          </button>
        )}
      </div>

      {showAddForm && !activeProfile && (
        <div className="glass-card rounded-3xl p-6 border border-white/5 relative">
          <h3 className="text-base font-bold text-white mb-4">ગ્રાહક ખાતું બનાવો (New Customer)</h3>
          
          <form onSubmit={handleCreateCustomer} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-350">
            <div>
              <label className="block mb-1.5 text-slate-400">નામ (Customer Name) *</label>
              <input
                type="text"
                required
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none placeholder-slate-655"
                placeholder="લખો ગ્રાહકનું નામ..."
                value={newCust.name}
                onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
              />
            </div>
            
            <div>
              <label className="block mb-1.5 text-slate-400">મોબાઈલ નંબર *</label>
              <input
                type="text"
                required
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                placeholder="ગ્રાહકનો ફોન નંબર..."
                value={newCust.phone}
                onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
              />
            </div>

            <div>
              <label className="block mb-1.5 text-slate-400">સરનામું (Address)</label>
              <input
                type="text"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                placeholder="સિટી, વિલેજ અથવા રહેઠાણ..."
                value={newCust.address}
                onChange={(e) => setNewCust({ ...newCust, address: e.target.value })}
              />
            </div>

            <div>
              <label className="block mb-1.5 text-slate-400">GST નંબર (ઓપ્શનલ)</label>
              <input
                type="text"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                placeholder="GSTIN લખો..."
                value={newCust.gst}
                onChange={(e) => setNewCust({ ...newCust, gst: e.target.value })}
              />
            </div>

            <div>
              <label className="block mb-1.5 text-slate-405">ઇમેઇલ (Email)</label>
              <input
                type="email"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                placeholder="ગ્રાહકનો ઇમેઇલ..."
                value={newCust.email}
                onChange={(e) => setNewCust({ ...newCust, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block mb-1.5 text-slate-405">રિમાર્ક્સ (Notes)</label>
              <input
                type="text"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                placeholder="ખાસ કોઈ નોંધ..."
                value={newCust.notes}
                onChange={(e) => setNewCust({ ...newCust, notes: e.target.value })}
              />
            </div>

            <div className="md:col-span-3 flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 border border-[#232d42] hover:bg-[#131b2e] rounded-xl font-semibold text-slate-400"
              >
                બંધ કરો
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-gradient-to-r from-cyan-550 to-cyan-700 text-white font-bold rounded-xl"
              >
                ખાતું બનાવો
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RENDER PROFILE VIEW DRILLDOWN IF OPENED */}
      {activeProfile ? (
        <div className="space-y-6">
          
          {/* Back button */}
          <button
            onClick={() => setActiveProfile(null)}
            className="px-4 py-2 bg-[#141b2b] hover:bg-[#1a253d] border border-[#232d42] text-xs font-semibold rounded-xl text-slate-300 flex items-center space-x-2"
          >
            <span>← લિસ્ટમાં પાછા જાઓ (Back to registry)</span>
          </button>

          {/* Top Panel card info */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            <div className="glass-card rounded-3xl p-6 lg:col-span-2 space-y-4">
              <h3 className="text-lg font-bold text-white mb-2">ગ્રાહક પ્રોફાઇલ વિગતો</h3>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs text-slate-350">
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">નામ:</span>
                  <span className="font-bold text-white text-sm">{activeProfile.customer.name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">ફોન:</span>
                  <span className="font-mono font-medium text-white">{activeProfile.customer.phone}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">ખાસ રિમાર્ક્સ:</span>
                  <span>{activeProfile.customer.notes || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">સરનામું:</span>
                  <span>{activeProfile.customer.address || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">GSTIN:</span>
                  <span>{activeProfile.customer.gst || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px]">છેલ્લી મુલાકાત:</span>
                  <span>{new Date(activeProfile.customer.lastVisit || activeProfile.customer.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl"></div>
              <div>
                <span className="text-[10px] font-bold text-rose-500 bg-rose-500/10 px-2 rounded uppercase tracking-wider">ઉધારી હિસાબ (Pending Balance)</span>
                <div className="text-3xl font-display font-extrabold text-white mt-4">
                  {settings.currency}{activeProfile.customer.totalDueLog}
                </div>
                <p className="text-[10px] text-slate-400 mt-1">કુલ બાકી ઉધારી ખાતા બેલેન્સ</p>
              </div>

              <div className="text-xs text-slate-400">
                કુલ ખરીદી બિલિંગ: ₹{activeProfile.customer.totalBillsLog || 0}
              </div>
            </div>

          </div>

          {/* Dues billing table list & repairs logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Bills List / pay dues */}
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-[#232d42]/60 gap-4">
                <h4 className="text-base font-bold text-white flex items-center select-none">
                  <Receipt className="w-4 h-4 mr-2 text-cyan-400" />
                  ગ્રાહક ઇન્વોઇસ બિલ્સ (Billing History)
                </h4>
                <button
                  onClick={() => navigate('/simple-billing', { state: { customer: activeProfile.customer } })}
                  className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-650 hover:from-amber-600 hover:to-amber-700 text-white font-bold rounded-xl text-[10px] flex items-center space-x-1 transition-all shadow-glow cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>સાદું બિલ બનાવો</span>
                </button>
              </div>
              
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {activeProfile.bills.map((bill) => (
                  <div
                    key={bill._id}
                    className="p-3 bg-[#111726]/60 border border-[#232d42] rounded-xl flex items-center justify-between transition-colors"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{bill.billNumber}</div>
                      <div className="text-[10px] text-slate-405 mt-1 font-mono">{new Date(bill.createdAt).toLocaleDateString()} | કુલ: ₹{bill.grandTotal}</div>
                      
                      {bill.remainingAmount > 0 && (
                        <div className="text-[9px] text-rose-455 font-bold uppercase mt-1">બાકી ચુકવણી: ₹{bill.remainingAmount}</div>
                      )}
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        bill.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500' :
                        bill.paymentStatus === 'Partial' ? 'bg-amber-500/10 text-amber-505 font-semibold text-amber-400' : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {bill.paymentStatus}
                      </span>
                      {bill.remainingAmount > 0 && (
                        <button
                          onClick={() => setPayingBill(bill)}
                          className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-705 text-white hover:text-white rounded-lg text-[10px] font-bold transition-all shadow-glow"
                        >
                          જમા કરો
                        </button>
                      )}
                      
                      <button
                        onClick={() => setActiveBill(bill)}
                        className="p-1 hover:bg-[#14233c] text-slate-400 hover:text-white rounded-lg transition-colors border border-[#232d42]"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handlePrintPastInvoice(bill)}
                        className="p-1 hover:bg-[#162744] text-slate-400 hover:text-cyan-405 rounded-lg transition-colors border border-[#232d42]"
                        title="Print PDF"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDeleteBillFromProfile(bill._id, bill.billNumber)}
                        className="p-1.5 hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 rounded-lg transition-colors"
                        title="Delete Bill"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {activeProfile.bills.length === 0 && (
                  <p className="text-center py-8 text-xs text-slate-500">હજી સુધી કોઈ ખરીદી રેકોર્ડ થયેલ નથી.</p>
                )}
              </div>

              {activeProfile.bills.length > 0 && (
                <div className="p-3 bg-[#0a0f1d] border border-[#232d42] rounded-xl space-y-1.5 text-[11px] font-semibold text-slate-350 mt-4 select-none">
                  <div className="flex justify-between">
                    <span>કુલ બિલ સંખ્યા (Total Invoices):</span>
                    <span className="font-bold text-white">{activeProfile.bills.length} bills</span>
                  </div>
                  <div className="flex justify-between border-t border-[#232d42]/30 pt-1.5">
                    <span>કુલ બિલ અમાઉન્ટ (Total Charged):</span>
                    <span className="font-bold text-cyan-400">₹{activeProfile.bills.reduce((sum, b) => sum + b.grandTotal, 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-rose-400">કુલ બાકી ઉધારી (Total Balance Due):</span>
                    <span className="font-bold text-rose-500">₹{activeProfile.bills.reduce((sum, b) => sum + b.remainingAmount, 0)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Repairs List */}
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <h4 className="text-base font-bold text-white flex items-center"><Wrench className="w-4 h-4 mr-2" /> મોટર વાયરિંગ અને રીપેરીંગ રજીસ્ટર (Repair History)</h4>
              
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {activeProfile.repairs.map((rep) => (
                  <div
                    key={rep._id}
                    className="p-3 bg-[#111726]/60 border border-[#232d42] rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{rep.jobId} - {rep.itemName}</div>
                      <div className="text-[10px] text-slate-500 mt-1">{rep.problem}</div>
                      <div className="text-[9px] text-slate-400 mt-0.5 font-mono">આવેલ: {new Date(rep.receivedDate).toLocaleDateString()} | કિંમત: ₹{rep.estimatedCost}</div>
                    </div>
                    
                    <span className="px-2 py-0.5 bg-slate-800 text-[10px] text-slate-400 rounded-md font-bold">
                      {rep.status}
                    </span>
                  </div>
                ))}

                {activeProfile.repairs.length === 0 && (
                  <p className="text-center py-8 text-xs text-slate-500">ગ્રાહકનો મોટર રીપેરીંગ ઇતિહાસ ખાલી છે.</p>
                )}
              </div>
            </div>

          </div>

        </div>
      ) : (
        /* RENDER LIST OF CUSTOMERS STANDARD SEARCH view */
        <div className="space-y-6">
          
          <div className="glass-card rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search */}
            <div className="relative max-w-sm w-full text-xs">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="ગ્રાહકનું નામ અથવા મોબાઈલ નંબરથી સર્ચ..."
                className="w-full pl-10 pr-4 py-2 border border-[#1e293b] rounded-xl bg-[#080b11] text-white focus:outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="text-xs text-slate-450 font-medium">
              કુલ ગ્રાહકો: <span className="text-white font-bold">{filteredCustomers.length}</span>
            </div>
          </div>

          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#232d42] text-slate-400 font-medium bg-[#141b2b]/50">
                    <th className="p-4 font-normal">નામ</th>
                    <th className="p-4 font-normal">મોબાઈલ નંબર</th>
                    <th className="p-4 font-normal">સરનામું</th>
                    <th className="p-4 font-normal text-right">ખરીદી વૉલ્યુમ</th>
                    <th className="p-4 font-normal text-right">બાકી ઉધારી રકમ</th>
                    <th className="p-4 text-center w-24">ક્રિયાઓ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/40">
                  {filteredCustomers.map((cust) => (
                    <tr key={cust._id} className="hover:bg-[#151c2c]/30 transition-colors">
                      <td className="p-4 font-semibold text-white select-text">{cust.name}</td>
                      <td className="p-4 font-mono text-slate-205 select-text">{cust.phone}</td>
                      <td className="p-4 text-slate-350">{cust.address || '-'}</td>
                      <td className="p-4 text-right font-display text-slate-200">₹{cust.totalBillsLog || 0}</td>
                      <td className="p-4 text-right font-display font-bold text-rose-455">
                        {cust.totalDueLog > 0 ? `₹${cust.totalDueLog}` : '-'}
                      </td>
                      
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => handleProfileClick(cust)}
                            className="p-1 px-2.5 bg-cyan-600/10 hover:bg-cyan-600/30 text-cyan-400 font-bold rounded-lg transition-colors cursor-pointer"
                            title="ખાતાવહી વિગતો"
                          >
                            પ્રોફાઇલ
                          </button>
                          
                          <button
                            onClick={() => handleDelete(cust._id, cust.name)}
                            className="p-1.5 hover:bg-rose-500/10 text-slate-450 hover:text-rose-500 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-16 text-slate-500">કોઈ ગ્રાહક ખાતું મળ્યું નથી.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* POPUP DUE PAYOUT RECEIPT MODAL */}
      {payingBill && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 w-full max-w-sm border border-white/10 shadow-glass relative text-xs text-slate-350">
            <h3 className="text-base font-bold text-white mb-2">બાકી પેમેન્ટ જમા કરો</h3>
            <p className="text-[10px] text-slate-400 mb-4">ઇન્વોઇસ: {payingBill.billNumber} (કુલ બાકી ઉધારી: ₹{payingBill.remainingAmount})</p>

            <form onSubmit={handlePayDueSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-405 mb-1">ભરેલી જમા રકમ *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500">₹</span>
                  <input
                    type="number"
                    required
                    className="w-full pl-8 pr-4 py-2 border border-[#1e293b] rounded-lg bg-[#0a0f1d] text-white focus:outline-none"
                    placeholder="દાખલ કરો અમાઉન્ટ..."
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-405 mb-1.5">પેમેન્ટ પદ્ધતિ (Mode)</label>
                <select
                  className="w-full p-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none cursor-pointer"
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value)}
                >
                  <option value="Cash">રોકડા (Cash)</option>
                  <option value="UPI">UPI / ઓનલાઇન</option>
                  <option value="Card">કાર્ડ (Card)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-405 mb-1">આંતરિક નોંધ (Remarks)</label>
                <input
                  type="text"
                  className="w-full p-2 border border-[#1e293b] rounded-lg bg-[#0a0f1d] text-white focus:outline-none"
                  placeholder="કોણે પેમેન્ટ કર્યું, ચેક વિગત વગેરે..."
                  value={payRemarks}
                  onChange={(e) => setPayRemarks(e.target.value)}
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingBill(null)}
                  className="w-1/2 py-2 border border-[#232d42] hover:bg-[#131b2e] rounded-xl font-semibold text-slate-400"
                >
                  રદ કરો
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 font-bold text-white rounded-xl shadow-glow"
                >
                  જમા કરો
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BILL DETAILS POPUP INSPECT MODAL */}
      {activeBill && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 w-full max-w-2xl border border-white/10 shadow-lg relative overflow-y-auto max-h-[85vh] text-xs">
            
            {/* Header info */}
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-[#232d42]">
              <div>
                <h3 className="text-base font-bold text-white uppercase">ઇન્વોઇસ બિલ વિગતો (Invoice Details)</h3>
                <span className="text-[10px] text-cyan-405 font-mono">નંબર: {activeBill.billNumber}</span>
              </div>
              <button
                onClick={() => setActiveBill(null)}
                className="px-3 py-1.5 border border-[#232d42] hover:bg-[#131b2e] rounded-xl text-slate-400 hover:text-white font-semibold transition-colors cursor-pointer text-[10px]"
              >
                બંધ કરો
              </button>
            </div>

            {/* Bill Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-350 mb-6">
              <div className="p-3 bg-[#0a0f1d] border border-[#1e293b] rounded-xl space-y-1">
                <span className="text-[10px] text-[#475569] block font-bold uppercase">ગ્રાહકની વિગત</span>
                <div>નામ: {activeBill.customerName}</div>
                <div>ફોન: {activeBill.customerPhone}</div>
                {activeBill.customerAddress && <div>સરનામું: {activeBill.customerAddress}</div>}
              </div>

              <div className="p-3 bg-[#0a0f1d] border border-[#1e293b] rounded-xl space-y-1">
                <span className="text-[10px] text-[#475569] block font-bold uppercase">પેમેન્ટ સ્થિતિ</span>
                <div>બિલ પ્રવાહ: {activeBill.paymentMethod}</div>
                <div>પેમેન્ટ ટિકિટ સ્ટેટ્સ: {activeBill.paymentStatus}</div>
                <div>તારીખ: {new Date(activeBill.createdAt).toLocaleString()}</div>
              </div>
            </div>

            {/* Items inside bill table */}
            <div className="space-y-4">
              <span className="text-xs font-bold text-white block uppercase">ખરીદેલ આઈટમો લિસ્ટ</span>
              
              <div className="overflow-x-auto text-[11px]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#223048] text-slate-450 font-semibold">
                      <th className="pb-2">આઇટમ નામ / સેવા</th>
                      <th className="pb-2 text-center w-20">દર (Rate)</th>
                      <th className="pb-2 text-center w-16">જથ્થો (Qty)</th>
                      <th className="pb-2 text-center w-16">જીએસટી %</th>
                      <th className="pb-2 text-right w-24">કુલ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#223048]/55">
                    {activeBill.items.map((itm, idx) => (
                      <tr key={idx} className="text-slate-300">
                        <td className="py-2.5 font-medium text-white">{itm.name}</td>
                        <td className="py-2.5 text-center font-mono">₹{itm.rate}</td>
                        <td className="py-2.5 text-center font-mono">{itm.quantity}</td>
                        <td className="py-2.5 text-center font-mono">{itm.gstPercent}%</td>
                        <td className="py-2.5 text-right font-bold text-slate-200 font-mono">₹{itm.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals split */}
              <div className="pt-4 border-t border-[#232d42] flex justify-between items-center text-xs">
                <div className="space-y-1">
                  <div>ચૂકવેલ અમાઉન્ટ: <span className="font-semibold text-emerald-450">₹{activeBill.paidAmount}</span></div>
                  <div>બાકી ઉધારી: <span className="font-semibold text-rose-500">₹{activeBill.remainingAmount}</span></div>
                </div>

                <div className="text-right space-y-1">
                  <div>સબટોટલ: ₹{activeBill.subTotal}</div>
                  <div>જીએસટી: ₹{activeBill.gstTotal}</div>
                  <div className="text-sm font-bold text-cyan-400 font-display">ટોટલ અમાઉન્ટ: ₹{activeBill.grandTotal}</div>
                </div>
              </div>

              {/* Modal footer Print / Delete action */}
              <div className="pt-4 border-t border-[#232d42] flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteBillFromProfile(activeBill._id, activeBill.billNumber);
                    setActiveBill(null);
                  }}
                  className="px-4 py-2 border border-rose-500/25 hover:bg-rose-600 hover:text-white text-rose-505 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ડીલીટ બિલ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handlePrintPastInvoice(activeBill)}
                  className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-cyan-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-glow cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>પ્રિન્ટ પીડીએફ</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Customers;
