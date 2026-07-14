import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import { jsPDF } from 'jspdf';
import {
  FileText,
  Search,
  Calendar,
  Filter,
  Eye,
  Printer,
  Compass,
  ArrowRight,
  ShieldCheck,
  Trash2
} from 'lucide-react';

const History = () => {
  const { settings } = useSettings();
  
  // Data State
  const [bills, setBills] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab State: bills (Invoices), audit (System Logs)
  const [activeTab, setActiveTab] = useState('bills');

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Bill Detail Modal popup
  const [activeBill, setActiveBill] = useState(null);

  const fetchHistoryData = async () => {
    try {
      const [billRes, actRes] = await Promise.all([
        api.get('/bills'),
        api.get('/auth/activity-log')
      ]);
      if (billRes.data.success) setBills(billRes.data.data);
      if (actRes.data.success) setActivities(actRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryData();
  }, []);

  const handleDeleteBill = async (id, billNumber) => {
    if (!confirm(`શું તમે ખરેખર બિલ ${billNumber} ડિલીટ કરવા માંગો છો?\nઆનાથી ઈન્વેન્ટરી સ્ટોક અને ગ્રાહક ખાતાનું બેલેન્સ આપોઆપ સુધરી જશે.`)) {
      return;
    }
    try {
      const res = await api.delete(`/bills/${id}`);
      if (res.data.success) {
        setBills(bills.filter(b => b._id !== id));
        if (activeBill && activeBill._id === id) {
          setActiveBill(null);
        }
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

  const filteredBills = bills.filter((b) => {
    const matchesSearch =
      b.billNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.customerPhone.includes(searchTerm);

    const matchesStatus = paymentStatusFilter === 'All' || b.paymentStatus === paymentStatusFilter;
    const matchesMethod = paymentMethodFilter === 'All' || b.paymentMethod === paymentMethodFilter;

    // Date calculations
    let matchesDate = true;
    if (startDate) {
      matchesDate = matchesDate && new Date(b.createdAt) >= new Date(startDate);
    }
    if (endDate) {
      // Set end date to end of day
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);
      matchesDate = matchesDate && new Date(b.createdAt) <= endOfDay;
    }

    return matchesSearch && matchesStatus && matchesMethod && matchesDate;
  });

  return (
    <div className="space-y-6">
      
      {/* Top Banner Title */}
      <div>
        <h2 className="text-2xl font-bold text-white font-display">હિસ્ટ્રી & ડેટા લોગ્સ (History Ledger)</h2>
        <p className="text-xs text-slate-400 mt-1">સેવ થયેલા જુના બિલ્સ રિપ્રિન્ટ અને સિસ્ટમના એડમિન લોગ ઓડીટ ચેક કરો.</p>
      </div>

      {/* Tabs panels */}
      <div className="flex space-x-2 border-b border-[#232d42] pb-0.5">
        <button
          onClick={() => setActiveTab('bills')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'bills'
              ? 'border-cyan-500 text-cyan-400 font-bold'
              : 'border-transparent text-slate-450 hover:text-slate-205'
          }`}
        >
          વેચાણ બિલ્સ (Billing History)
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'audit'
              ? 'border-cyan-500 text-cyan-400 font-bold'
              : 'border-transparent text-slate-450 hover:text-slate-205'
          }`}
        >
          એક્ટિવિટી લોગ્સ (Security Audit Logs)
        </button>
      </div>

      {/* TAB 1: PAST BILLS VIEW */}
      {activeTab === 'bills' && (
        <div className="space-y-6">
          
          {/* Advanced filter panels */}
          <div className="glass-card rounded-3xl p-5 grid grid-cols-1 md:grid-cols-5 gap-4 text-xs select-none">
            
            {/* Customer Search */}
            <div className="space-y-1.5Col">
              <label className="block text-slate-400 font-medium mb-1">ગ્રાહક અથવા બિલ શોધો</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="બિલ નં, ગ્રાહક ફોન..."
                  className="w-full pl-9 pr-3 py-2 bg-[#080b11] border border-[#1e293b] text-white rounded-xl focus:outline-none placeholder-slate-650"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Payment Method filter */}
            <div className="space-y-1.5">
              <label className="block text-slate-400 font-medium mb-1">બિલ પ્રકાર (Method)</label>
              <select
                className="w-full p-2 bg-[#080b11] border border-[#1e293b] text-[#cbd5e1] rounded-xl focus:outline-none cursor-pointer"
                value={paymentMethodFilter}
                onChange={(e) => setPaymentMethodFilter(e.target.value)}
              >
                <option value="All">બધા પદ્ધતિ (Method)</option>
                <option value="Cash">ሮકડા (Cash)</option>
                <option value="UPI">UPI / ઓનલાઇન</option>
                <option value="Card">કાર્ડ (Card)</option>
                <option value="Credit">ઉધાર (Credit)</option>
              </select>
            </div>

            {/* Payment Status filter */}
            <div className="space-y-1.5">
              <label className="block text-slate-400 font-medium mb-1">ચુકવણી સ્થિતિ (Status)</label>
              <select
                className="w-full p-2 bg-[#080b11] border border-[#1e293b] text-[#cbd5e1] rounded-xl focus:outline-none cursor-pointer"
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
              >
                <option value="All">બધા ચૂકવણી (Status)</option>
                <option value="Paid">મળેલ (Paid)</option>
                <option value="Partial">બાકી (Partial)</option>
                <option value="Pending">બાકી (Pending)</option>
              </select>
            </div>

            {/* Start Date */}
            <div className="space-y-1.5">
              <label className="block text-slate-400 font-medium mb-1">આ તારીખથી શરૂ</label>
              <input
                type="date"
                className="w-full p-2 bg-[#080b11] border border-[#1e293b] text-white rounded-xl focus:outline-none"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            {/* End Date */}
            <div className="space-y-1.5">
              <label className="block text-slate-400 font-medium mb-1">આ તારીખ સુધી અંત</label>
              <input
                type="date"
                className="w-full p-2 bg-[#080b11] border border-[#1e293b] text-white rounded-xl focus:outline-none"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

          </div>

          {/* Bills Grid Excel lists */}
          <div className="glass-card rounded-3xl overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#232d42] text-slate-400 font-medium bg-[#141b2b]/40">
                    <th className="p-4 font-normal">તારીખ / સમય</th>
                    <th className="p-4 font-normal">બિલ નંબર</th>
                    <th className="p-4 font-normal">ગ્રાહક વિગત</th>
                    <th className="p-4 font-normal">મોડ (Method)</th>
                    <th className="p-4 font-normal text-right">કુલ બિલ અમાઉન્ટ</th>
                    <th className="p-4 font-normal text-right">બાકી રકમ</th>
                    <th className="p-4 font-normal text-center">પેમેન્ટ સ્ટેટ્સ</th>
                    <th className="p-4 text-center w-24">ક્રિયાઓ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/40">
                  {filteredBills.map((bill) => (
                    <tr key={bill._id} className="hover:bg-[#151c2c]/30 transition-colors">
                      <td className="p-4 text-slate-450 font-mono">{new Date(bill.createdAt).toLocaleString()}</td>
                      <td className="p-4 font-bold text-white font-display">{bill.billNumber}</td>
                      <td className="p-4">
                        <span className="font-semibold text-slate-205 block select-text">{bill.customerName}</span>
                        <span className="text-[10px] text-slate-500 mt-0.5 block font-mono">{bill.customerPhone}</span>
                      </td>
                      <td className="p-4"><span className="px-1.5 py-0.5 bg-[#090f1d] border border-[#232d42] rounded text-[10px] uppercase font-mono">{bill.paymentMethod}</span></td>
                      <td className="p-4 text-right font-display font-bold text-cyan-400">₹{bill.grandTotal}</td>
                      <td className="p-4 text-right font-display text-rose-455">
                        {bill.remainingAmount > 0 ? `₹${bill.remainingAmount}` : '-'}
                      </td>
                      
                      <td className="p-4 text-center">
                        <span className={`text-[10px] px-2.5 py-0.5 rounded font-bold ${
                          bill.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                          bill.paymentStatus === 'Partial' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' :
                          'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                        }`}>
                          {bill.paymentStatus === 'Paid' ? 'મળેલ' : bill.paymentStatus === 'Partial' ? 'અંશતઃ' : 'બાકી'}
                        </span>
                      </td>

                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => setActiveBill(bill)}
                            className="p-1.5 bg-[#141b2b] hover:bg-[#1e2f4f] text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                            title="જુઓ વિગતો"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          
                          <button
                            onClick={() => handlePrintPastInvoice(bill)}
                            className="p-1.5 bg-[#141b2b] hover:bg-[#1a2d52] border border-[#232d42] text-slate-400 hover:text-cyan-400 rounded-lg transition-colors cursor-pointer"
                            title="પ્રિન્ટ પીડીએફ"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteBill(bill._id, bill.billNumber)}
                            className="p-1.5 bg-[#141b2b] hover:bg-rose-500/10 text-slate-450 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
                            title="ડિલીટ કરો"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}

                  {filteredBills.length === 0 && (
                    <tr>
                      <td colSpan="8" className="text-center py-16 text-slate-500">કોઈ બિલ હિસ્ટ્રી મળી નથી.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: AUDIT LOGS DISPLAY */}
      {activeTab === 'audit' && (
        <div className="glass-card rounded-3xl p-6">
          <h3 className="text-base font-bold text-white mb-6 flex items-center">
            <ShieldCheck className="w-5 h-5 mr-3 text-cyan-400" /> એડમિન એક્ટિવિટી લોગ્સ ઓડીટ (Audit Trail Logs)
          </h3>

          <div className="overflow-y-auto max-h-[500px] space-y-3.5 pr-2">
            {activities.map((log) => (
              <div 
                key={log._id} 
                className="p-3.5 bg-[#111726]/60 border border-[#223048] rounded-2xl text-[11px] flex justify-between items-start hover:border-cyan-500/10 transition-all select-none"
              >
                <div>
                  <span className="font-semibold text-white block select-text">{log.description}</span>
                  <span className="text-[10px] text-slate-500 mt-1 block">આઈપી: {log.ipAddress || 'સર્વર નોડ'} | ઓરિજિન એક્શન</span>
                </div>
                <div className="text-right">
                  <span className="font-mono text-slate-400 block">{new Date(log.createdAt).toLocaleString()}</span>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded mt-1.5 inline-block">
                    {log.action}
                  </span>
                </div>
              </div>
            ))}

            {activities.length === 0 && (
              <p className="text-center py-12 text-slate-500">સિસ્ટમ એક્ટિવિટી હાલ ખાલી છે.</p>
            )}
          </div>
        </div>
      )}

      {/* BILL DETAILS POPUP INSPECT MODAL */}
      {activeBill && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 w-full max-w-2xl border border-white/10 shadow-lg relative overflow-y-auto max-h-[85vh]">
            
            {/* Header info */}
            <div className="flex justify-between items-center pb-4 mb-4 border-b border-[#232d42]">
              <div>
                <h3 className="text-base font-bold text-white uppercase">ઇન્વોઇસ બિલ વિગતો</h3>
                <span className="text-[10px] text-cyan-400 font-mono">નંબર: {activeBill.billNumber}</span>
              </div>
              <button
                onClick={() => setActiveBill(null)}
                className="p-1 hover:bg-[#131b2e] rounded text-slate-400 hover:text-white"
              >
                બંધ કરો
              </button>
            </div>

            {/* Bill Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-350 mb-6">
              <div className="p-3 bg-[#0a0f1d] border border-[#1e293b] rounded-xl space-y-1">
                <span className="text-[10px] text-slate-550 block font-bold uppercase">ગ્રાહકની વિગત</span>
                <div>નામ: {activeBill.customerName}</div>
                <div>ફોન: {activeBill.customerPhone}</div>
                {activeBill.customerAddress && <div>સરનામું: {activeBill.customerAddress}</div>}
              </div>

              <div className="p-3 bg-[#0a0f1d] border border-[#1e293b] rounded-xl space-y-1">
                <span className="text-[10px] text-slate-550 block font-bold uppercase">પેમેન્ટ સ્થિતિ</span>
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
                    <tr className="border-b border-[#223048] text-slate-400 font-semibold">
                      <th className="pb-2">આઇટમ નામ / સેવા</th>
                      <th className="pb-2 text-center w-20">દર (Rate)</th>
                      <th className="pb-2 text-center w-16">જથ્થો (Qty)</th>
                      <th className="pb-2 text-center w-16">જીએસટી %</th>
                      <th className="pb-2 text-right w-24">કુલ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#223048]/55">
                    {activeBill.items.map((itm) => (
                      <tr key={itm.itemId} className="text-slate-300">
                        <td className="py-2.5 font-medium text-white">{itm.name}</td>
                        <td className="py-2.5 text-center font-mono">₹{itm.rate}</td>
                        <td className="py-2.5 text-center font-mono">{itm.quantity}</td>
                        <td className="py-2.5 text-center font-mono">{itm.gstPercent}%</td>
                        <td className="py-2.5 text-right font-bold text-slate-205 font-mono">₹{itm.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals split */}
              <div className="pt-4 border-t border-[#232d42] flex justify-between items-center text-xs">
                <div className="space-y-1">
                  <div>ચૂકવેલ અમાઉન્ટ: <span className="font-semibold text-emerald-450">₹{activeBill.paidAmount}</span></div>
                  <div>બાકી ઉધારી: <span className="font-semibold text-rose-455">₹{activeBill.remainingAmount}</span></div>
                </div>

                <div className="text-right space-y-1">
                  <div>સબટોટલ: ₹{activeBill.subTotal}</div>
                  <div>જીએસટી: ₹{activeBill.gstTotal}</div>
                  <div className="text-sm font-bold text-cyan-400">ટોટલ અમાઉન્ટ: ₹{activeBill.grandTotal}</div>
                </div>
              </div>

              {/* Modal footer Print trigger */}
              <div className="pt-4 border-t border-[#232d42] flex justify-end space-x-3">
                <button
                  onClick={() => handleDeleteBill(activeBill._id, activeBill.billNumber)}
                  className="px-5 py-2 bg-rose-600/10 hover:bg-rose-600 hover:text-white text-rose-500 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>ડીલીટ બિલ</span>
                </button>

                <button
                  onClick={() => handlePrintPastInvoice(activeBill)}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>પ્રિન્ટ ઇન્વોઇસ બિલ પીડીએફ</span>
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default History;
