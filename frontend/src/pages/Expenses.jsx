import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import {
  DollarSign,
  Plus,
  Trash2,
  TrendingDown,
  Calendar,
  Filter,
  AlertTriangle
} from 'lucide-react';

const Expenses = () => {
  const { settings } = useSettings();
  
  // Data lists
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form input states
  const [category, setCategory] = useState('Tea');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Filter states
  const [filterCategory, setFilterCategory] = useState('All');

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/expenses');
      if (res.data.success) {
        setExpenses(res.data.data);
      }
    } catch (err) {
      setError('ખર્ચ ડેટા લોડ ન કરી શકાયો.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      alert('કૃપા કરીને સાચી અમાઉન્ટ દાખલ કરો.');
      return;
    }
    try {
      const res = await api.post('/expenses', {
        category,
        amount: parseFloat(amount),
        date,
        description
      });
      if (res.data.success) {
        setExpenses([res.data.data, ...expenses]);
        setShowAddForm(false);
        setAmount('');
        setDescription('');
      }
    } catch (err) {
      alert('ખર્ચ સેવ કરવામાં મુશ્કેલી પડી.');
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!confirm('શું તમે ખરેખર આ ખર્ચનો રેકોર્ડ કાઢી નાખવા માંગો છો?')) return;
    try {
      const res = await api.delete(`/expenses/${id}`);
      if (res.data.success) {
        setExpenses(expenses.filter(e => e._id !== id));
      }
    } catch (err) {
      alert('પરવાનગી નકારી કાઢી.');
    }
  };

  const expenseCategories = ['Electricity Bill', 'Rent', 'Transport', 'Tea', 'Repair Tools', 'Salary', 'Miscellaneous'];

  const filteredExpenses = expenses.filter(e =>
    filterCategory === 'All' || e.category === filterCategory
  );

  const totalExpenseSum = filteredExpenses.reduce((acc, e) => acc + e.amount, 0);

  const translateCategory = (cat) => {
    switch (cat) {
      case 'Electricity Bill': return 'લાઈટ બિલ (Electricity)';
      case 'Rent': return 'દુકાન ભાડું (Rent)';
      case 'Transport': return 'વાહન વ્યવહાર ભાડું';
      case 'Tea': return 'ચા-પાણી ખર્ચ (Tea)';
      case 'Repair Tools': return 'રીપેરીંગ સાધનો ખર્ચ';
      case 'Salary': return 'પગાર (Salary)';
      case 'Miscellaneous': return 'પરચુરણ ખર્ચ';
      default: return cat;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white font-display">દુકાન ખર્ચ રજીસ્ટર (Expenses Management)</h2>
          <p className="text-xs text-slate-400 mt-1">લાઈટ બિલ, દુકાન ભાડું, ચા-નાસ્તો અને પરચુરણ ખર્ચ નોંધણી.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-650 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-glow"
        >
          <Plus className="w-4 h-4" />
          <span>ખર્ચ નોંધો</span>
        </button>
      </div>

      {showAddForm && (
        <div className="glass-card rounded-3xl p-6 border border-white/5 relative">
          <h3 className="text-base font-bold text-white mb-4">નવો ખર્ચ રજીસ્ટર કરો (Log Expense)</h3>
          
          <form onSubmit={handleCreateExpense} className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs text-slate-350">
            <div>
              <label className="block mb-1.5 text-slate-400">ખર્ચનો પ્રકાર (Category) *</label>
              <select
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none cursor-pointer"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {expenseCategories.map(cat => (
                  <option key={cat} value={cat}>{translateCategory(cat)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-1.5 text-slate-400">ખર્ચ અમાઉન્ટ (Amount) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-500 font-bold">₹</span>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block mb-1.5 text-slate-400">ખર્ચની તારીખ *</label>
              <input
                type="date"
                required
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block mb-1.5 text-slate-400">વિગત / જનરલ નોંઘ</label>
              <input
                type="text"
                placeholder="उदा. ઓફિસ માટે દૂધ-ચા પાવડર..."
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="md:col-span-4 flex justify-end space-x-3 pt-2 text-xs">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 border border-[#232d42] hover:bg-[#131b2e] rounded-xl font-semibold text-slate-400"
              >
                રદ કરો
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-cyan-600 hover:bg-cyan-705 text-white font-bold rounded-xl shadow-glow"
              >
                ખર્ચ સાચવો
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid columns split for filter summary & list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column filter summary */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">ખર્ચ સમરી (Summary)</h3>
            
            <div className="p-4 bg-[#141b2b] border border-[#232d42] rounded-2xl">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">કુલ ખર્ચ અમાઉન્ટ</span>
              <span className="text-3xl font-display font-extrabold text-rose-500 block mt-2">
                {settings.currency}{totalExpenseSum.toLocaleString()}
              </span>
              <span className="text-[9px] text-slate-400 mt-1 block">પસંદ કરેલી કેટેગરી ફિલ્ટરમાં કુલ ખર્ચ.</span>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">કેટેગરી ફિલ્ટર :</span>
              <div className="flex flex-col space-y-1 text-xs">
                <button
                  onClick={() => setFilterCategory('All')}
                  className={`w-full text-left py-2 px-3.5 rounded-lg border font-semibold transition-colors ${
                    filterCategory === 'All'
                      ? 'border-cyan-550/40 bg-cyan-600/10 text-cyan-400'
                      : 'border-[#232d42] hover:bg-[#131b2e] text-slate-400'
                  }`}
                >
                  તમામ ખર્ચ (All)
                </button>
                {expenseCategories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setFilterCategory(cat)}
                    className={`w-full text-left py-2 px-3.5 rounded-lg border font-semibold transition-colors ${
                      filterCategory === cat
                        ? 'border-cyan-550/40 bg-cyan-600/10 text-cyan-400'
                        : 'border-[#232d42] hover:bg-[#131b2e] text-slate-400'
                    }`}
                  >
                    {translateCategory(cat)}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Right column: list of logged expenses */}
        <div className="lg:col-span-2">
          <div className="glass-card rounded-3xl p-6">
            <h3 className="text-base font-bold text-white mb-6">નોંધાયેલ ખર્ચ લિસ્ટ (Expense Entries)</h3>
            
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#232d42] text-slate-400 font-medium">
                    <th className="pb-3 font-normal">તારીખ</th>
                    <th className="pb-3 font-normal">કેટેગરી</th>
                    <th className="pb-3 font-normal">પ્રકાર વિગત</th>
                    <th className="pb-3 font-normal text-right">ખર્ચ કિંમત</th>
                    <th className="pb-3 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/40">
                  {filteredExpenses.map((exp) => (
                    <tr key={exp._id} className="hover:bg-[#151c2c]/20 transition-colors">
                      <td className="py-3 text-slate-450 font-mono">{new Date(exp.date).toLocaleDateString()}</td>
                      <td className="py-3 font-semibold text-slate-202">{translateCategory(exp.category)}</td>
                      <td className="py-3 text-slate-350">{exp.description || '-'}</td>
                      <td className="py-3 text-right font-display font-bold text-rose-500">₹{exp.amount}</td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => handleDeleteExpense(exp._id)}
                          className="p-1.5 hover:bg-rose-500/10 text-slate-450 hover:text-rose-500 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredExpenses.length === 0 && (
                    <tr>
                      <td colSpan="5" className="text-center py-12 text-slate-500">કોઈ ખર્ચ નોંધાયેલ નથી.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Expenses;
