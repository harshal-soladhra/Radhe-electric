import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import {
  TrendingUp,
  Wrench,
  AlertTriangle,
  Receipt,
  Users,
  Package,
  ArrowRight,
  Plus,
  AlertCircle
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';

const Dashboard = () => {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/reports/dashboard');
      if (res.data.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('ડેટા કનેક્ટ થતો નથી. કૃપા કરીને નોડ સર્વર અને મોન્ગોડીબી તપાસો.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-3xl flex flex-col items-center justify-center space-y-3 py-16 text-center max-w-xl mx-auto mt-10">
        <AlertCircle className="w-14 h-14 text-rose-500 animate-bounce" />
        <h3 className="text-xl font-bold text-slate-100">કનેક્શન ત્રુટિ (Connection Failed)</h3>
        <p className="text-sm text-slate-400 max-w-xs">{error}</p>
        <button
          onClick={() => {
            setLoading(true);
            setError('');
            fetchDashboardData();
          }}
          className="mt-4 px-6 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold uppercase tracking-wider"
        >
          ફરીથી પ્રયાસ કરો
        </button>
      </div>
    );
  }

  const {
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
  } = stats;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white font-display">મોજીલું ડેશબોર્ડ (Dashboard Overview)</h2>
          <p className="text-xs text-slate-400 mt-1">આજના વ્યવહારો અને મોટર રીવાઇન્ડિંગ સ્થિતિ.</p>
        </div>
        <div className="flex items-center space-x-2 bg-[#141b2b] border border-[#232d42] px-4 py-2.5 rounded-xl text-xs text-slate-300">
          <span>આજની તારીખ: </span>
          <span className="font-semibold text-cyan-400">{new Date().toLocaleDateString('gu-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Floating Action Quick buttons */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => navigate('/billing')}
          className="flex items-center justify-between p-5 bg-gradient-to-tr from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-650 rounded-2xl shadow-glow text-white font-semibold transition-all group"
        >
          <div className="text-left">
            <span className="text-xs text-cyan-200 block font-normal">નવું બિલ બનાવો</span>
            <span className="text-sm md:text-base font-bold font-display mt-0.5 block">New Invoice</span>
          </div>
          <div className="p-3 bg-white/10 rounded-xl group-hover:scale-110 transition-transform">
            <Plus className="w-5 h-5 text-white" />
          </div>
        </button>

        <button
          onClick={() => navigate('/repairs')}
          className="flex items-center justify-between p-5 bg-gradient-to-tr from-amber-500 to-amber-600 hover:from-amber-450 hover:to-amber-550 rounded-2xl text-white font-semibold transition-all group"
        >
          <div className="text-left">
            <span className="text-xs text-amber-200 block font-normal">રીપેરીંગ જોબ ઉમેરો</span>
            <span className="text-sm md:text-base font-bold font-display mt-0.5 block">Add Repair Job</span>
          </div>
          <div className="p-3 bg-white/10 rounded-xl group-hover:scale-110 transition-transform">
            <Wrench className="w-5 h-5 text-white" />
          </div>
        </button>

        <button
          onClick={() => navigate('/products')}
          className="flex items-center justify-between p-5 bg-[#151c2c] hover:bg-[#1a2337] border border-[#232d42] rounded-2xl text-slate-100 font-semibold transition-all group"
        >
          <div className="text-left">
            <span className="text-xs text-slate-400 block font-normal">નવી પ્રોડક્ટ સ્ટોકમાં ઉમેરો</span>
            <span className="text-sm md:text-base font-bold font-display mt-0.5 block">Add Product</span>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl group-hover:scale-110 transition-transform">
            <Plus className="w-5 h-5 text-slate-355" />
          </div>
        </button>

        <button
          onClick={() => navigate('/customers')}
          className="flex items-center justify-between p-5 bg-[#151c2c] hover:bg-[#1a2337] border border-[#232d42] rounded-2xl text-slate-100 font-semibold transition-all group"
        >
          <div className="text-left">
            <span className="text-xs text-slate-400 block font-normal">નવો ગ્રાહક રજીસ્ટર કરો</span>
            <span className="text-sm md:text-base font-bold font-display mt-0.5 block">Add Customer</span>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl group-hover:scale-110 transition-transform">
            <Users className="w-5 h-5 text-slate-355" />
          </div>
        </button>
      </div>

      {/* Main Stats Counters Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Stat 1 */}
        <div className="glass-card hover:border-cyan-500/20 transition-all rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-600/10 rounded-full blur-2xl group-hover:bg-cyan-600/20 transition-all"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-cyan-400 bg-cyan-400/10 px-2.5 py-1 rounded-lg uppercase tracking-wide">
              આજનું વેચાણ
            </span>
            <TrendingUp className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="text-2xl md:text-3xl font-bold text-white font-display">
            {settings.currency}{todaySales.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">આજનું કુલ ઇન્વોઇસ વેચાણ</p>
        </div>

        {/* Stat 2 */}
        <div className="glass-card hover:border-amber-500/20 transition-all rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-lg uppercase tracking-wide">
              આજના નવા જોબ
            </span>
            <Wrench className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-2xl md:text-3xl font-bold text-white font-display">
            {repairsToday}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">આજે આવેલ રીપેરીંગ મોટર્સ/પંખા</p>
        </div>

        {/* Stat 3 */}
        <div className="glass-card hover:border-rose-500/20 transition-all rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl group-hover:bg-rose-500/20 transition-all"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-rose-500 bg-rose-500/10 px-2.5 py-1 rounded-lg uppercase tracking-wide">
              કુલ બાકી ઉધારી
            </span>
            <TrendingUp className="w-5 h-5 text-rose-500" />
          </div>
          <div className="text-2xl md:text-3xl font-bold text-white font-display">
            {settings.currency}{pendingPayments.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">ગ્રાહકો પાસે બાકી લેણાં</p>
        </div>

        {/* Stat 4 */}
        <div className="glass-card hover:border-violet-500/20 transition-all rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-600/10 rounded-full blur-2xl group-hover:bg-violet-600/20 transition-all"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-violet-400 bg-violet-400/10 px-2.5 py-1 rounded-lg uppercase tracking-wide">
              પેન્ડિંગ રીપેરીંગ
            </span>
            <AlertTriangle className="w-5 h-5 text-violet-400" />
          </div>
          <div className="text-2xl md:text-3xl font-bold text-white font-display">
            {pendingRepairsCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">હવે જેનું કામ ચાલુ કે બાકી છે</p>
        </div>
      </div>

      {/* Main Charts & Alerts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart - Area */}
        <div className="glass-card rounded-3xl p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-white mb-6">વેચાણ અને રીપેરીંગ આવક (Sales Analysis)</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySales} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRepairs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="month" stroke="#6b7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6b7280" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#131b2e', borderColor: '#1f2c45', color: '#fff' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area type="monotone" name="સ્પેરપાર્ટ વેચાણ (Sales)" dataKey="Sales" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                <Area type="monotone" name="રીવાઇન્ડિંગ ચાર્જ (Repair Income)" dataKey="RepairIncome" stroke="#fbbf24" strokeWidth={3} fillOpacity={1} fill="url(#colorRepairs)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alerts Box */}
        <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
              <span>સ્ટોક ચેતવણીઓ (Stock Alerts)</span>
              {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
                <span className="px-2 py-0.5 bg-rose-500/10 text-rose-500 rounded text-[10px] font-bold">
                  {lowStockProducts.length + outOfStockProducts.length} વસ્તુઓ
                </span>
              )}
            </h3>
            
            <div className="space-y-3 overflow-y-auto max-h-60 pr-1 select-none">
              {outOfStockProducts.map(p => (
                <div key={p._id} className="p-3 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-between transition-colors">
                  <div className="overflow-hidden pr-2">
                    <h4 className="text-xs font-semibold text-slate-250 truncate">{p.name}</h4>
                    <p className="text-[10px] text-rose-400 mt-0.5">આઉટ ઓફ સ્ટોક</p>
                  </div>
                  <span className="px-2 py-0.5 bg-rose-500/25 text-rose-455 text-[10px] font-extrabold rounded-md uppercase">0 બાકી</span>
                </div>
              ))}

              {lowStockProducts.map(p => (
                <div key={p._id} className="p-3 bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/2 transition-colors border-l-4 border-l-amber-500 rounded-xl flex items-center justify-between">
                  <div className="overflow-hidden pr-2">
                    <h4 className="text-xs font-semibold text-slate-250 truncate">{p.name}</h4>
                    <p className="text-[10px] text-amber-400 mt-0.5">લો મિનિમમ સ્ટોક એલર્ટ</p>
                  </div>
                  <span className="px-2 py-0.5 bg-amber-500/20 text-beer text-[10px] font-bold rounded-md">{p.currentStock} બાકી</span>
                </div>
              ))}

              {lowStockProducts.length === 0 && outOfStockProducts.length === 0 && (
                <div className="text-center py-12 text-xs text-slate-500 flex flex-col items-center">
                  <Package className="w-10 h-10 mb-2 text-slate-650" />
                  <span>તમામ પ્રોડક્ટ્સ પૂરતા પ્રમાણમાં સ્ટોકમાં છે.</span>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={() => navigate('/products')}
            className="w-full mt-6 py-2.5 bg-[#141b2b] hover:bg-[#18233d] border border-[#232d42] hover:border-cyan-500/30 text-xs font-medium text-cyan-400 rounded-xl transition-all flex items-center justify-center space-x-1"
          >
            <span>પ્રોડક્ટ્સ સ્ટોક લિસ્ટ રિવ્યુ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tables Row: Recent Bills, Repairs, Top Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bills */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-base font-bold text-white">તાજેતરના બિલ્સ (Recent Invoices)</h3>
            <button
              onClick={() => navigate('/history')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center space-x-0.5"
            >
              <span>બધા જુઓ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#232d42] text-slate-400 font-medium pb-2">
                  <th className="pb-3 text-slate-400 font-normal">બિલ નંબર</th>
                  <th className="pb-3 text-slate-400 font-normal">ગ્રાહક</th>
                  <th className="pb-3 text-slate-400 font-normal">પ્રકાર</th>
                  <th className="pb-3 text-slate-400 font-normal text-right">આવક અમાઉન્ટ</th>
                  <th className="pb-3 text-slate-400 font-normal text-right">સ્થિતિ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]/30">
                {recentBills.map(b => (
                  <tr key={b._id} className="hover:bg-[#151c2c]/40 transition-colors">
                    <td className="py-3 font-semibold text-white font-display">{b.billNumber}</td>
                    <td className="py-3 text-slate-350">{b.customerName}</td>
                    <td className="py-3"><span className="text-[10px] px-2 py-0.5 bg-slate-800 text-slate-400 rounded-md capitalize">{b.paymentMethod}</span></td>
                    <td className="py-3 text-right text-slate-200 font-semibold">{settings.currency}{b.grandTotal}</td>
                    <td className="py-3 text-right">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        b.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500' :
                        b.paymentStatus === 'Partial' ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {b.paymentStatus === 'Paid' ? 'મળેલ' : b.paymentStatus === 'Partial' ? 'બાકી' : 'ઉધાર'}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentBills.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-6 text-slate-500">કોઈ બિલ મળ્યું નથી.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Repairs Tickets */}
        <div className="glass-card rounded-3xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-base font-bold text-white">રીપેરીંગ સ્ટેટ્સ (Recent Repairs)</h3>
            <button
              onClick={() => navigate('/repairs')}
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center space-x-0.5"
            >
              <span>બધા ટિકિટો</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#232d42] text-slate-400 font-medium pb-2">
                  <th className="pb-3 text-slate-400 font-normal">જોબ આઈડી</th>
                  <th className="pb-3 text-slate-400 font-normal">આઈટમ</th>
                  <th className="pb-3 text-slate-400 font-normal">ગ્રાહક</th>
                  <th className="pb-3 text-slate-400 font-normal text-right">કિંમત</th>
                  <th className="pb-3 text-slate-400 font-normal text-right">સ્થિતિ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]/30">
                {recentRepairs.map(r => (
                  <tr key={r._id} className="hover:bg-[#151c2c]/40 transition-colors">
                    <td className="py-3 font-semibold text-white font-display">{r.jobId}</td>
                    <td className="py-3 text-slate-200 font-medium">{r.itemName}</td>
                    <td className="py-3 text-slate-350">{r.customerName}</td>
                    <td className="py-3 text-right text-slate-250">{settings.currency}{r.estimatedCost}</td>
                    <td className="py-3 text-right">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        r.status === 'Completed' || r.status === 'Delivered' ? 'bg-emerald-500/10 text-emerald-500' :
                        r.status === 'Checking' || r.status === 'Repairing' ? 'bg-cyan-500/10 text-cyan-400' :
                        r.status === 'Cancelled' ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentRepairs.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-6 text-slate-500">કોઈ રીપેરીંગ ટિકિટ મળેલ નથી.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
