import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import {
  TrendingUp,
  BarChart3,
  TrendingDown,
  Calendar,
  AlertCircle,
  PiggyBank,
  ShoppingBag
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

const Reports = () => {
  const { settings } = useSettings();
  
  // States
  const [period, setPeriod] = useState('month'); // today, month, year, all
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReportData = async () => {
    try {
      const res = await api.get(`/reports/profit-loss?period=${period}`);
      if (res.data.success) {
        setReport(res.data.data);
      }
    } catch (err) {
      setError('રિપોર્ટ લોડ કરવામાં ક્ષતિ થઇ છે.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [period]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="p-6 bg-rose-500/10 text-rose-455 text-center mt-10 rounded-2xl">
        <AlertCircle className="w-10 h-10 mx-auto mb-2 text-rose-500" />
        <span>કનેક્શન નિષ્ફળ થયું છે. સર્વર ચાલુ કરો.</span>
      </div>
    );
  }

  // Extract variables
  const {
    salesTotal,
    repairTotal,
    expenseTotal,
    purchaseTotal,
    grossRevenue,
    netProfit,
    expenseShare,
    monthlyTrend
  } = report;

  const COLORS = ['#06b6d4', '#fbbf24', '#f43f5e', '#a855f7', '#10b981', '#64748b', '#3b82f6'];

  const translatedPeriod = () => {
    if (period === 'today') return 'આજનો હિસાબ';
    if (period === 'month') return 'આ મહિનાનો હિસાબ';
    if (period === 'year') return 'આ આખા વર્ષનો હિસાબ';
    return 'કુલ સમયનો હિસાબ';
  };

  return (
    <div className="space-y-6">
      
      {/* Target Period Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white font-display">નાણાકીય વિશ્લેષણ રીપોર્ટ (Business Reports)</h2>
          <p className="text-xs text-slate-400 mt-1">વેચાણ નફા-નુકસાન ટેલી અને કેટેગરી વાઈઝ ખર્ચ રિપોર્ટ્સ.</p>
        </div>
        
        {/* Buttons Grid */}
        <div className="flex bg-[#0c121e] border border-[#232d42] p-1 rounded-xl text-xs font-semibold">
          {[
            { id: 'today', val: 'આજે (Today)' },
            { id: 'month', val: 'આ મહિને (Month)' },
            { id: 'year', val: 'આ વર્ષે (Year)' },
            { id: 'all', val: 'કુલ સમય (All)' }
          ].map((itm) => (
            <button
              key={itm.id}
              onClick={() => {
                setLoading(true);
                setPeriod(itm.id);
              }}
              className={`px-4 py-2 rounded-lg transition-colors ${
                period === itm.id
                  ? 'bg-cyan-600 text-white font-bold'
                  : 'text-slate-400 hover:text-slate-205'
              }`}
            >
              {itm.val}
            </button>
          ))}
        </div>
      </div>

      {/* Highlights Financial parameters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        <div className="glass-card rounded-3xl p-5 space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-2xl"></div>
          <span className="text-[10px] uppercase font-bold text-cyan-400">સ્પેરપાર્ટ કુલ વેચાણ</span>
          <div className="text-2xl font-bold text-white font-display">{settings.currency}{salesTotal.toLocaleString()}</div>
          <p className="text-[10px] text-slate-500">{translatedPeriod()} માં થતી ઇન્વોઇસ ગ્રોસ અમાઉન્ટ</p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl"></div>
          <span className="text-[10px] uppercase font-bold text-amber-500">મોટર વાયરિંગ રીપેરીંગ આવક</span>
          <div className="text-2xl font-bold text-white font-display">{settings.currency}{repairTotal.toLocaleString()}</div>
          <p className="text-[10px] text-slate-500">{translatedPeriod()} માંથી મેળવેલ રીપેરીંગ રેવન્યુ</p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl"></div>
          <span className="text-[10px] uppercase font-bold text-rose-500">રોજિંદા ખર્ચાઓ</span>
          <div className="text-2xl font-bold text-white font-display">{settings.currency}{expenseTotal.toLocaleString()}</div>
          <p className="text-[10px] text-slate-500">ભાડું, લાઈટ બિલ, ચા-પાણી વગેરે સહ બિલ્સ</p>
        </div>

        {/* NET PROFIT/LOSS PANEL */}
        <div className={`glass-card rounded-3xl p-5 border relative overflow-hidden flex flex-col justify-between ${
          netProfit >= 0 ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-rose-500/25 bg-rose-500/5'
        }`}>
          <div>
            <span className={`text-[10px] uppercase font-extrabold ${netProfit >= 0 ? 'text-emerald-450' : 'text-rose-455'}`}>
              {netProfit >= 0 ? 'ચોખ્ખો નફો (Net Profit)' : 'ચોખ્ખું નુકસાન (Net Loss)'}
            </span>
            <div className="text-2xl font-display font-black mt-2 text-white">
              {netProfit >= 0 ? '+' : ''}{settings.currency}{netProfit.toLocaleString()}
            </div>
          </div>
          <p className="text-[9px] text-slate-400 mt-2">નફો = (વેચાણ + રીપેરીંગ) - (ખર્ચ + સ્ટોક ખરીદી)</p>
        </div>

      </div>

      {/* Graphs splits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend analysis line graph */}
        <div className="glass-card rounded-3xl p-6 lg:col-span-2 space-y-4">
          <h3 className="text-base font-bold text-white">માસિક ટ્રેન્ડ આલેખ (Sales Trends)</h3>
          
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232d42" vertical={false} />
                <XAxis dataKey="month" stroke="#6b7280" fontSize={11} />
                <YAxis stroke="#6b7280" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#131b2e', borderColor: '#1f2c45' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                <Line name="નફો (Profit)" type="monotone" dataKey="Profit" stroke="#10b981" strokeWidth={3} activeDot={{ r: 8 }} />
                <Line name="કુલ વેચાણ (Revenue)" type="monotone" dataKey="Revenue" stroke="#00bcd4" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category share Pie */}
        <div className="glass-card rounded-3xl p-6 flex flex-col justify-between">
          <h3 className="text-base font-bold text-white">ખર્ચ કેટેગરી હિસ્સો (Expense share)</h3>
          
          {expenseShare.length === 0 ? (
            <div className="text-center py-20 text-xs text-slate-500 flex-1 flex flex-col items-center justify-center">
              <ShoppingBag className="w-10 h-10 mb-2 text-slate-700" />
              <span>આ સમયગાળામાં કોઈ ખર્ચ નથી.</span>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseShare}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {expenseShare.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#131b2e', borderColor: '#1f2c45' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legends labels list */}
              <div className="space-y-1 w-full text-[10px] mt-2 max-h-24 overflow-y-auto pr-1">
                {expenseShare.map((itm, idx) => (
                  <div key={itm.name} className="flex justify-between items-center py-0.5">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                      <span className="text-slate-400 truncate pr-2">{itm.name}</span>
                    </div>
                    <span className="font-semibold text-slate-205 font-mono">₹{itm.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};

export default Reports;
