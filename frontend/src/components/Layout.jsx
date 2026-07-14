import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import api from '../utils/api';
import {
  LayoutDashboard,
  Receipt,
  FileText,
  Users,
  Package,
  Wrench,
  DollarSign,
  BarChart3,
  History,
  Settings as SettingsIcon,
  LogOut,
  Bell,
  Search,
  Menu,
  X,
  AlertTriangle
} from 'lucide-react';

const Layout = ({ children }) => {
  const { logout, user } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [allItemsData, setAllItemsData] = useState({
    products: [],
    customers: [],
    bills: [],
    repairs: [],
  });

  const menuItems = [
    { name: 'ડેશબોર્ડ (Dashboard)', path: '/', icon: LayoutDashboard },
    { name: 'નવું બિલ (Billing)', path: '/billing', icon: Receipt },
    { name: 'સરળ બિલ કાઉન્ટર', path: '/simple-billing', icon: FileText },
    { name: 'ગ્રાહકો (Customers)', path: '/customers', icon: Users },
    { name: 'સ્ટોક (Products)', path: '/products', icon: Package },
    { name: 'રીપેરીંગ જોબ (Repairs)', path: '/repairs', icon: Wrench },
    { name: 'ખર્ચ પત્રક (Expenses)', path: '/expenses', icon: DollarSign },
    { name: 'રિપોર્ટ્સ (Reports)', path: '/reports', icon: BarChart3 },
    { name: 'ઇતિહાસ (History)', path: '/history', icon: History },
    { name: 'સેટિંગ્સ (Settings)', path: '/settings', icon: SettingsIcon },
  ];

  // Fetch alerts/notifications
  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data.success) {
        setNotifications(res.data.data.filter(n => !n.isRead));
      }
    } catch (err) {
      console.warn("Couldn't retrieve alerts");
    }
  };

  // Fetch all search context data
  const fetchSearchContext = async () => {
    try {
      const [prods, custs, invoices, reps] = await Promise.all([
        api.get('/products'),
        api.get('/customers'),
        api.get('/bills'),
        api.get('/repairs'),
      ]);
      setAllItemsData({
        products: prods.data.success ? prods.data.data : [],
        customers: custs.data.success ? custs.data.data : [],
        bills: invoices.data.success ? invoices.data.data : [],
        repairs: reps.data.success ? reps.data.data : [],
      });
    } catch (err) {
      console.warn("Couldn't cache search context data");
    }
  };

  useEffect(() => {
    fetchNotifications();
    fetchSearchContext();
    const interval = setInterval(fetchNotifications, 30000); // 30s reload alerts
    return () => clearInterval(interval);
  }, [location.pathname]);

  const handleNotificationRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger search logic
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }

    const query = searchQuery.toLowerCase();
    
    // Search Products
    const matchedProducts = allItemsData.products.filter(
      p => p.name.toLowerCase().includes(query) || 
           (p.category && p.category.toLowerCase().includes(query)) || 
           (p.sku && p.sku.toLowerCase().includes(query))
    );

    // Search Customers
    const matchedCustomers = allItemsData.customers.filter(
      c => c.name.toLowerCase().includes(query) || 
           (c.phone && c.phone.includes(query))
    );

    // Search Bills
    const matchedBills = allItemsData.bills.filter(
      b => b.billNumber.toLowerCase().includes(query) || 
           b.customerName.toLowerCase().includes(query) || 
           b.customerPhone.includes(query)
    );

    // Search Repairs
    const matchedRepairs = allItemsData.repairs.filter(
      r => r.jobId.toLowerCase().includes(query) || 
           r.customerName.toLowerCase().includes(query) || 
           r.itemName.toLowerCase().includes(query) || 
           r.customerPhone.includes(query)
    );

    setSearchResults({
      products: matchedProducts.slice(0, 4),
      customers: matchedCustomers.slice(0, 4),
      bills: matchedBills.slice(0, 4),
      repairs: matchedRepairs.slice(0, 4),
    });

  }, [searchQuery, allItemsData]);

  const handleSearchResultClick = (path) => {
    setSearchQuery('');
    setShowSearchResults(false);
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-[#080b11] text-slate-200 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-72 bg-[#0c121e] border-r border-[#192235] h-screen sticky top-0 shrink-0">
        {/* Brand Header */}
        <div className="p-6 border-b border-[#192235] bg-[#0c121e] flex flex-col justify-center items-center text-center">
          <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-glow mb-3">
            <span className="text-xl font-bold text-white font-display">R</span>
          </div>
          <h1 className="font-display font-bold text-lg text-white leading-tight">
            {settings.shopName}
          </h1>
          <p className="text-xs text-cyan-400 mt-1 font-medium tracking-wide">
            રીવાઇન્ડિંગ એન્ડ પાવર સોલ્યુશન્સ
          </p>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-4 py-3.5 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-600/20 to-blue-600/10 text-cyan-400 border-l-4 border-cyan-500 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#131b2e]'
                }`}
              >
                <Icon className={`w-5 h-5 mr-3 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-cyan-500'}`} />
                <span className="text-[14px]">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer Admin Node */}
        <div className="p-4 border-t border-[#192235] bg-[#090e18] flex items-center justify-between">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-10 h-10 rounded-lg bg-[#141b2b] border border-[#232d42] flex items-center justify-center font-bold text-cyan-400">
              A
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">{user?.name || 'એડમિન'}</p>
              <p className="text-[11px] text-slate-500 truncate">લૉગિન થયેલ છે</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Log Out"
            className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Navigation */}
        <header className="h-20 bg-[#0c121e] border-b border-[#192235] px-6 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center space-x-4 flex-1">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-400 hover:text-slate-200 hover:bg-[#131b2e] rounded-lg"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Global Search Bar */}
            <div className="relative max-w-md w-full hidden md:block">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="સર્ચ કરો: ગ્રાહકો, પ્રોડક્ટ્સ, રીપેર ટિકિટ કે બિલ..."
                className="w-full pl-10 pr-4 py-2 border border-[#1e293b] rounded-xl text-sm bg-[#080b11] text-slate-200 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-500"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSearchResults(true);
                }}
                onFocus={() => setShowSearchResults(true)}
              />

              {/* Global search results overlay dropdown */}
              {showSearchResults && searchResults && (
                <div className="absolute top-12 left-0 right-0 max-h-96 overflow-y-auto glass-card shadow-2xl rounded-2xl p-4 border border-[#1e2d4a] z-50">
                  <div className="flex justify-between items-center pb-2 mb-2 border-b border-[#223048]">
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">સર્ચ પરિણામો</span>
                    <button 
                      onClick={() => setShowSearchResults(false)}
                      className="p-1 hover:bg-[#1e2d4a] text-slate-400 hover:text-slate-200 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  
                  {/* Products */}
                  {searchResults.products?.length > 0 && (
                    <div className="mb-3">
                      <div className="text-[11px] font-semibold text-cyan-400 uppercase mb-1">પ્રોડક્ટ્સ</div>
                      {searchResults.products.map(p => (
                        <div 
                          key={p._id}
                          onClick={() => handleSearchResultClick('/products')} 
                          className="px-2 py-1.5 rounded hover:bg-[#131d2e] cursor-pointer text-xs flex justify-between"
                        >
                          <span className="text-slate-200 line-clamp-1">{p.name}</span>
                          <span className="text-slate-500">₹{p.sellingPrice} | સ્ટોક: {p.currentStock}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Customers */}
                  {searchResults.customers?.length > 0 && (
                    <div className="mb-3">
                      <div className="text-[11px] font-semibold text-violet-400 uppercase mb-1">ગ્રાહકો</div>
                      {searchResults.customers.map(c => (
                        <div 
                          key={c._id}
                          onClick={() => handleSearchResultClick('/customers')} 
                          className="px-2 py-1.5 rounded hover:bg-[#131d2e] cursor-pointer text-xs flex justify-between"
                        >
                          <span className="text-slate-200">{c.name}</span>
                          <span className="text-slate-500">{c.phone}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Repairs */}
                  {searchResults.repairs?.length > 0 && (
                    <div className="mb-3">
                      <div className="text-[11px] font-semibold text-amber-500 uppercase mb-1">રીપેરીંગ જોબ્સ</div>
                      {searchResults.repairs.map(r => (
                        <div 
                          key={r._id}
                          onClick={() => handleSearchResultClick('/repairs')} 
                          className="px-2 py-1.5 rounded hover:bg-[#131d2e] cursor-pointer text-xs flex justify-between"
                        >
                          <span className="text-slate-200">{r.jobId} - {r.itemName}</span>
                          <span className="text-slate-500 font-medium">{r.status}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Bills */}
                  {searchResults.bills?.length > 0 && (
                    <div className="mb-1">
                      <div className="text-[11px] font-semibold text-green-400 uppercase mb-1">બિલ્સ</div>
                      {searchResults.bills.map(b => (
                        <div 
                          key={b._id}
                          onClick={() => handleSearchResultClick('/history')} 
                          className="px-2 py-1.5 rounded hover:bg-[#131d2e] cursor-pointer text-xs flex justify-between"
                        >
                          <span className="text-slate-200">{b.billNumber}</span>
                          <span className="text-slate-500">₹{b.grandTotal} ({b.paymentStatus})</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {Object.values(searchResults).every(arr => arr.length === 0) && (
                    <div className="text-center py-4 text-xs text-slate-500">
                      કોઈ પરિણામ મળ્યું નથી.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Notifications Alert Dropdown Button */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 bg-[#141b2b] border border-[#232d42] text-slate-400 hover:text-slate-100 rounded-xl hover:bg-[#18233d] transition-all relative"
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-600 rounded-full text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                    {notifications.length}
                  </span>
                )}
              </button>

              {/* Alerts Draw Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 max-h-96 overflow-y-auto glass-card shadow-2xl rounded-2xl p-4 border border-[#223351] z-50">
                  <div className="flex justify-between items-center pb-2 mb-3 border-b border-[#223048]">
                    <h4 className="text-sm font-semibold text-white flex items-center">
                      <AlertTriangle className="w-4 h-4 mr-2 text-amber-500" />
                      ચેતવણીઓ (Notifications)
                    </h4>
                    {notifications.length > 0 && (
                      <button 
                        onClick={async () => {
                          try {
                            await api.delete('/notifications/clear-all');
                            setNotifications([]);
                          } catch (err) {}
                        }}
                        className="text-[10px] hover:text-cyan-400 text-slate-500"
                      >
                        બધા ક્લિયર
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-center py-6 text-xs text-slate-500">બધું ઓકે છે! કોઈ નવી એલર્ટ નથી.</p>
                  ) : (
                    <div className="space-y-2">
                      {notifications.map((n) => (
                        <div
                          key={n._id}
                          className="p-3 bg-[#111726]/80 hover:bg-[#17223b] rounded-xl border border-[#1f2c45] transition-colors relative group"
                        >
                          <h5 className="text-xs font-semibold text-slate-200">{n.title}</h5>
                          <p className="text-[11px] text-slate-400 mt-1 pr-6">{n.message}</p>
                          <button
                            onClick={() => handleNotificationRead(n._id)}
                            className="absolute top-2 right-2 text-slate-600 hover:text-cyan-400 transition-colors"
                            title="માર્ક એઝ રીડ"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Info Capsule */}
            <div className="hidden sm:flex items-center space-x-3 bg-[#141b2b] border border-[#232d42] px-4 py-2 rounded-xl">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
              <span className="text-xs font-medium text-slate-350">{settings.shopName.split(' ')[0]} (ચાલુ છે)</span>
            </div>
          </div>
        </header>

        {/* Page Inner Container */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Drawer Navigation overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop overlay */}
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          ></div>

          {/* Drawer menu */}
          <div className="relative flex flex-col w-72 bg-[#0c121e] border-r border-[#192235] h-full p-6 text-slate-200 justify-between">
            <div>
              <div className="flex justify-between items-center mb-6 border-b border-[#232d42] pb-4">
                <h1 className="font-display font-bold text-lg text-white leading-tight">
                  {settings.shopName.split(' ')[0]}
                </h1>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 hover:bg-[#131b2e] rounded-lg"
                >
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              {/* Navigation Items */}
              <nav className="space-y-1">
                {menuItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center px-4 py-3.5 rounded-xl transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-600/20 to-blue-600/10 text-cyan-400 border-l-4 border-cyan-500 font-semibold'
                          : 'text-slate-400 hover:text-slate-250 hover:bg-[#131b2e]'
                      }`}
                    >
                      <Icon className="w-5 h-5 mr-3 text-slate-450" />
                      <span className="text-[14px]">{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[#232d42] pt-4 mt-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">{user?.name || 'એડમિન'}</p>
                <p className="text-[11px] text-slate-500">ગ્રાહક પોર્ટલ</p>
              </div>
              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors"
                title="લૉગઆઉટ"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
