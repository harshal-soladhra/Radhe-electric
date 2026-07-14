import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import { jsPDF } from 'jspdf';
import {
  Wrench,
  Search,
  Plus,
  Clock,
  CheckCircle,
  Truck,
  AlertTriangle,
  FolderLock,
  Printer,
  Calendar,
  Layers,
  ChevronDown,
  Trash2
} from 'lucide-react';

const Repairs = () => {
  const { settings } = useSettings();
  
  // States
  const [repairs, setRepairs] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search / Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // New Repair Form State
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustDropdown, setShowCustDropdown] = useState(false);

  const [itemName, setItemName] = useState('');
  const [problem, setProblem] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [technicianNotes, setTechnicianNotes] = useState('');
  const [status, setStatus] = useState('Received');

  // Edit / Detail state
  const [editingRepair, setEditingRepair] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const fetchRepairsData = async () => {
    try {
      const [repRes, custRes] = await Promise.all([
        api.get('/repairs'),
        api.get('/customers')
      ]);
      if (repRes.data.success) setRepairs(repRes.data.data);
      if (custRes.data.success) setCustomers(custRes.data.data);
    } catch (err) {
      setError('ડેટા લોડ કરવામાં મુશ્કેલી પડી રહી છે.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepairsData();
  }, []);

  const handleCreateRepair = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) {
      alert('કૃપા કરીને ગ્રાહક પસંદ કરો.');
      return;
    }
    if (!itemName || !problem) {
      alert('વસ્તુનું નામ અને પ્રોબ્લેમ વિગતો જરૂરી છે.');
      return;
    }

    try {
      const ticketPayload = {
        customer: selectedCustomer._id,
        customerName: selectedCustomer.name,
        customerPhone: selectedCustomer.phone,
        itemName,
        problem,
        estimatedCost: parseFloat(estimatedCost) || 0,
        advancePaid: parseFloat(advancePaid) || 0,
        expectedDelivery,
        technicianNotes,
        status
      };

      const res = await api.post('/repairs', ticketPayload);
      if (res.data.success) {
        setRepairs([res.data.data, ...repairs]);
        setShowAddForm(false);
        // Reset inputs
        setSelectedCustomer(null);
        setCustomerSearch('');
        setItemName('');
        setProblem('');
        setEstimatedCost('');
        setAdvancePaid('');
        setExpectedDelivery('');
        setTechnicianNotes('');
        setStatus('Received');
        
        // Print Slip
        printRepairSlip(res.data.data);
      }
    } catch (err) {
      alert('જોબ રેકોર્ડ કરવામાં મુશ્કેલી થઈ.');
    }
  };

  const handleUpdateRepair = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/repairs/${editingRepair._id}`, editingRepair);
      if (res.data.success) {
        setRepairs(repairs.map(r => r._id === editingRepair._id ? res.data.data : r));
        setEditingRepair(null);
      }
    } catch (err) {
      alert('અપડેટ કરવામાં ત્રુટિ પકડાયેલ છે.');
    }
  };

  const handleQuickStatusChange = async (id, newStatus) => {
    try {
      const match = repairs.find(r => r._id === id);
      const res = await api.put(`/repairs/${id}`, { ...match, status: newStatus });
      if (res.data.success) {
        setRepairs(repairs.map(r => r._id === id ? res.data.data : r));
      }
    } catch (err) {
      alert('સ્ટેટ્સ બદલવામાં ક્ષતિ પકડાયેલ છે.');
    }
  };

  const printRepairSlip = (rep) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [148, 210] // A5 paper size is perfect for receipts
    });

    const primaryColor = '#d97706';
    const textColor = '#334155';

    // Header Panel
    doc.setFillColor(21, 28, 44);
    doc.rect(0, 0, 148, 30, 'F');

    // Title
    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "Bold");
    doc.setFontSize(14);
    doc.text("RADHE ELECTRIC - REPAIR RECEIPT", 10, 12);
    doc.setFont("Helvetica", "Normal");
    doc.setFontSize(8);
    doc.text("Saubhagya Complex, Near Shri Harikrishna Motor", 10, 18);
    doc.text("Phone: 94288 63100, 97246 99081", 10, 23);

    // Job label right-hand A5 slip
    doc.setFontSize(11);
    doc.setFont("Helvetica", "Bold");
    doc.text(`Job ID: ${rep.jobId}`, 105, 12);
    doc.text(`Status: ${rep.status}`, 105, 18);

    doc.setTextColor(textColor);
    doc.setFontSize(9);
    // Customer profile info
    doc.text("CUSTOMER DETAILS:", 10, 42);
    doc.setFont("Helvetica", "Normal");
    doc.text(`Name: ${rep.customerName}`, 10, 48);
    doc.text(`Phone: ${rep.customerPhone}`, 10, 53);

    // Repair diagnostics info
    doc.setFont("Helvetica", "Bold");
    doc.text("APPLIANCE & DESCRIPTION:", 10, 65);
    doc.setFont("Helvetica", "Normal");
    doc.text(`Item: ${rep.itemName}`, 10, 71);
    doc.text(`Reported Problem: ${rep.problem}`, 10, 76);
    if (rep.expectedDelivery) {
      doc.text(`Expected Handover: ${new Date(rep.expectedDelivery).toLocaleDateString('gu-IN')}`, 10, 81);
    }

    // Financial pricing breakdown
    doc.setFont("Helvetica", "Bold");
    doc.text("CHARGES & ESTIMATION:", 10, 94);
    doc.setFont("Helvetica", "Normal");
    doc.text(`Estimated Cost: Rs.${rep.estimatedCost.toFixed(2)}`, 10, 100);
    doc.text(`Advance Paid (-): Rs.${rep.advancePaid.toFixed(2)}`, 10, 105);
    
    doc.setDrawColor(200, 200, 200);
    doc.line(10, 110, 138, 110);
    
    doc.setFont("Helvetica", "Bold");
    doc.text(`Remaining Dues: Rs.${rep.remainingAmount.toFixed(2)}`, 10, 116);

    // Remarks
    if (rep.technicianNotes) {
      doc.setFont("Helvetica", "Normal");
      doc.setFontSize(8);
      doc.text(`Notes: ${rep.technicianNotes}`, 10, 126);
    }

    // Footnotes signature
    doc.setFontSize(8);
    doc.setFont("Helvetica", "Normal");
    doc.text("Please bring this slip for picking up your motor. Thank you!", 10, 160);
    
    doc.line(95, 175, 138, 175);
    doc.text("Authorized Signature", 100, 179);

    doc.save(`${rep.jobId}_Slip.pdf`);
  };

  const handleDeleteRepair = async (id, jobId) => {
    if (!confirm(`શું તમે ખરેખર રીપેરીંગ ટિકિટ ${jobId} ડિલીટ કરવા માંગો છો?`)) {
      return;
    }
    try {
      const res = await api.delete(`/repairs/${id}`);
      if (res.data.success) {
        setRepairs(repairs.filter(r => r._id !== id));
        alert(`ટિકિટ ${jobId} સફળતાપૂર્વક ડિલીટ કરાઈ છે.`);
      }
    } catch (err) {
      alert('ડિલીટ કરવામાં પરેશાની થઈ છે: ' + (err.response?.data?.message || err.message));
    }
  };

  const filteredRepairs = repairs.filter(r => {
    const matchesSearch = 
      r.jobId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.customerPhone.includes(searchTerm) ||
      r.itemName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (st) => {
    switch (st) {
      case 'Received': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'Checking': return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      case 'Repairing': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Waiting Parts': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'Completed': return 'bg-emerald-500/10 text-emerald-450 border-emerald-500/20';
      case 'Delivered': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      case 'Cancelled': return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white font-display">મોટર રીવાઇન્ડિંગ & લાઈટ ફિટિંગ જોબ્સ (Repairs Panel)</h2>
          <p className="text-xs text-slate-400 mt-1">રીપેરીંગ સાધનો રજીસ્ટ્રેશન, ચાર્જ અને ડીલેવરી સ્ટેટ્સ ટ્રેકિંગ.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-glow"
        >
          <Plus className="w-4 h-4" />
          <span>નવી રીપેર ટિકિટ બનાવો</span>
        </button>
      </div>

      {showAddForm && (
        <div className="glass-card rounded-3xl p-6 border border-amber-500/20 relative">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-500/40 to-transparent"></div>
          <h3 className="text-base font-bold text-white mb-4 flex items-center"><Wrench className="w-4 h-4 mr-2 text-amber-500" /> જોબ શીટ એન્ટ્રી (New Repair Ticket)</h3>
          
          <form onSubmit={handleCreateRepair} className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-slate-350">
            {/* Customer select box dynamic dropdown */}
            <div className="md:col-span-3 space-y-2">
              <label className="block text-slate-400">ગ્રાહક શોધો અથવા રજીસ્ટર કરો *</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="ગ્રાહકનું નામ અથવા મોબાઈલ ટાઇપ કરો..."
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={customerSearch}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    setShowCustDropdown(true);
                  }}
                  onFocus={() => setShowCustDropdown(true)}
                />
                {showCustDropdown && customerSearch.trim() && (
                  <div className="absolute top-11 left-0 right-0 max-h-48 overflow-y-auto glass-card shadow-lg rounded-xl border border-[#232d42] z-50 p-2">
                    {customers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone.includes(customerSearch)).map(cust => (
                      <div
                        key={cust._id}
                        onClick={() => {
                          setSelectedCustomer(cust);
                          setCustomerSearch(cust.name);
                          setShowCustDropdown(false);
                        }}
                        className="p-2.5 hover:bg-[#131b2e] rounded-lg cursor-pointer text-xs flex justify-between"
                      >
                        <span className="font-semibold text-slate-205">{cust.name}</span>
                        <span className="text-slate-500">{cust.phone}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {selectedCustomer && (
                <div className="text-[10px] text-cyan-400 font-semibold mt-1">પસંદ કરેલ ગ્રાહક: {selectedCustomer.name} (ફોન: {selectedCustomer.phone})</div>
              )}
            </div>

            <div>
              <label className="block text-slate-405 mb-1.5">મોટર કે સાધનનું નામ (Item Name) *</label>
              <input
                type="text"
                required
                placeholder="उदा. 1.5HP સબમર્સિબલ, ટેબલ ફેન, ઇસ્ત્રી વગેરે..."
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-405 mb-1.5">પ્રોબ્લેમ / ફરિયાદ (Problem Description) *</label>
              <input
                type="text"
                required
                placeholder="કોઇલ બળી ગયેલ છે, વાયર તૂટી ગયેલ છે, કેપેસીટર ખરાબ છે"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-405 mb-1.5">અંદાજિત ખર્ચ (Estimated Cost)</label>
              <input
                type="number"
                placeholder="0.00"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-405 mb-1.5">એડવાન્સ જમા કરાવેલ રકમ (Advance Deposit)</label>
              <input
                type="number"
                placeholder="0.00"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                value={advancePaid}
                onChange={(e) => setAdvancePaid(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-405 mb-1.5">અંદાજિત ડિલિવરી તારીખ (Expected Handover)</label>
              <input
                type="date"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-slate-405 mb-1.5">ચાલુ જોબ સ્ટેટ્સ (Diagnostics Status)</label>
              <select
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="Received">રીસીવ કરાયેલ (Received)</option>
                <option value="Checking">તપાસ ચાલુ (Checking)</option>
                <option value="Repairing">વાયરિંગ ચાલુ (Repairing)</option>
                <option value="Waiting Parts">પાર્ટ્સ બજારો બાકી (Waiting Parts)</option>
                <option value="Completed">હવે તૈયાર છે (Completed)</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-slate-405 mb-1.5">નોંધ / શેરો (Technician notes)</label>
              <textarea
                placeholder="ખાસ રિકવાયરમેન્ટ, વાયર ગેજ સાઇઝ, કોઇલ ટર્ન વિગત વગેરે..."
                rows="2"
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                value={technicianNotes}
                onChange={(e) => setTechnicianNotes(e.target.value)}
              ></textarea>
            </div>

            <div className="md:col-span-3 flex justify-end space-x-3 pt-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 border border-[#232d42] hover:bg-[#131b2e] rounded-xl font-semibold"
              >
                રદ કરો
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-amber-500 hover:bg-amber-600 font-bold text-white rounded-xl"
              >
                સેવ કરો & પ્રિન્ટ રીસીપ્ટ
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Search and Columns Filters toolbar */}
      <div className="glass-card rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative max-w-sm w-full text-xs">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
          <input
            type="text"
            placeholder="જોબ આઈડી, સાધન નામ અથવા ગ્રાહક શોધો..."
            className="w-full pl-10 pr-4 py-2 border border-[#1e293b] rounded-xl bg-[#080b11] text-white focus:outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Status Dropdowns Filter */}
        <div className="flex items-center space-x-3 text-xs">
          <span className="text-slate-400 font-medium">સ્ટેટ્સ ફિલ્ટર:</span>
          <div className="flex flex-wrap gap-1">
            {['All', 'Received', 'Checking', 'Repairing', 'Waiting Parts', 'Completed', 'Delivered', 'Cancelled'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                  statusFilter === st
                    ? 'border-amber-550 bg-amber-500/10 text-amber-500'
                    : 'border-[#232d42] bg-[#0c121e]/30 hover:bg-[#131b2e] text-slate-450'
                }`}
              >
                {st === 'All' ? 'બધું (All)' : st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Repairs Master List grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRepairs.map((rep) => (
          <div
            key={rep._id}
            className="glass-card hover:border-[#223555] transition-all rounded-3xl p-5 flex flex-col justify-between"
          >
            <div>
              {/* Header card tags */}
              <div className="flex justify-between items-start pb-3 border-b border-[#232d42]/70">
                <div>
                  <span className="text-sm font-bold text-white block font-display">{rep.jobId}</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 block">આવેલ: {new Date(rep.receivedDate).toLocaleDateString()}</span>
                </div>
                <span className={`text-[10px] px-2.5 py-0.5 rounded-lg border font-bold ${getStatusColor(rep.status)}`}>
                  {rep.status}
                </span>
              </div>

              {/* Client and Problem Description */}
              <div className="py-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-450">ગ્રાહક:</span>
                  <span className="font-semibold text-slate-200">{rep.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-450">સાધન:</span>
                  <span className="font-semibold text-white">{rep.itemName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-450">પ્રોબ્લેમ:</span>
                  <span className="text-amber-500 font-medium text-right max-w-[150px] truncate" title={rep.problem}>{rep.problem}</span>
                </div>
                {rep.technicianNotes && (
                  <div className="p-2.5 bg-[#090f1a] rounded-lg border border-[#232d42]/40 text-slate-400 mt-1 select-text">
                    <span className="font-semibold block text-[10px] text-slate-500 uppercase">વાયરિંગ નોંધો :</span>
                    {rep.technicianNotes}
                  </div>
                )}
              </div>
            </div>

            {/* Calculations and Actions footer */}
            <div className="pt-3 border-t border-[#232d42] mt-2">
              <div className="flex justify-between items-center text-xs pb-3">
                <div>
                  <span className="text-[10px] text-slate-500 block">બાકી રકમ</span>
                  <span className="font-bold text-white font-display">₹{rep.remainingAmount}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-505 block">અંદાજિત ખર્ચ</span>
                  <span className="font-semibold text-slate-350 font-display">₹{rep.estimatedCost}</span>
                </div>
              </div>

              {/* Status Update & Print buttons */}
              <div className="flex gap-2">
                {rep.status !== 'Delivered' && rep.status !== 'Cancelled' ? (
                  <div className="relative flex-1 text-xs">
                    <select
                      className="w-full bg-[#131a28] border border-[#232d42] hover:border-slate-600 py-1.5 px-2 rounded-lg text-slate-205 focus:outline-none transition-colors appearance-none cursor-pointer"
                      value={rep.status}
                      onChange={(e) => handleQuickStatusChange(rep._id, e.target.value)}
                    >
                      <option value="Received">Received</option>
                      <option value="Checking">Checking</option>
                      <option value="Repairing">Repairing</option>
                      <option value="Waiting Parts">Waiting Parts</option>
                      <option value="Completed">Completed</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                ) : (
                  <div className="flex-1 py-1 px-3 text-center text-slate-500 font-bold bg-[#141b2b] rounded-lg">
                    {rep.status === 'Delivered' ? 'ડિલિવર કરાયેલ' : 'કેન્સલ કરેલ'}
                  </div>
                )}
                
                <button
                  onClick={() => printRepairSlip(rep)}
                  className="p-1 px-2.5 bg-[#141b2b] hover:bg-[#1f2c45] border border-[#232d42] text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                  title="પ્રિન્ટ રીસીપ્ટ"
                >
                  <Printer className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleDeleteRepair(rep._id, rep.jobId)}
                  className="p-1 px-2.5 bg-[#141b2b] hover:bg-rose-500/10 border border-[#232d42] text-slate-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
                  title="ડિલીટ કરો"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        ))}

        {filteredRepairs.length === 0 && (
          <div className="col-span-full text-center py-20 text-slate-500">
            <Wrench className="w-14 h-14 text-slate-700 mx-auto mb-2" />
            <span>કોઈ રીપેરીંગ જોબ ટિકિટો મળેલ નથી.</span>
          </div>
        )}
      </div>

    </div>
  );
};

export default Repairs;
