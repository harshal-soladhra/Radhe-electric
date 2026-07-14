import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import {
  Package,
  Search,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  History,
  TrendingDown,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Filter
} from 'lucide-react';

const Products = () => {
  const { settings } = useSettings();
  
  // Data lists
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stockHistory, setStockHistory] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory'); // inventory, history, categories
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // New/Edit Product States
  const [editingProd, setEditingProd] = useState(null);
  const [showProdModal, setShowProdModal] = useState(false);
  const [prodForm, setProdForm] = useState({
    name: '',
    category: 'Switch',
    brand: '',
    sku: '',
    sellingPrice: '',
    purchasePrice: '',
    gstPercent: 18,
    currentStock: '',
    minStock: 5,
    supplierName: '',
    location: '',
    barcode: ''
  });

  // Stock Direct Adjustment States
  const [adjustingProd, setAdjustingProd] = useState(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState('IN'); // IN, OUT
  const [adjustNotes, setAdjustNotes] = useState('');

  // Category State
  const [newCategoryName, setNewCategoryName] = useState('');

  const fetchInventoryData = async () => {
    try {
      const [prodRes, catRes, histRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
        api.get('/products/stock-history')
      ]);
      if (prodRes.data.success) setProducts(prodRes.data.data);
      if (catRes.data.success) setCategories(catRes.data.data);
      if (histRes.data.success) setStockHistory(histRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!prodForm.name || !prodForm.category || !prodForm.sellingPrice || !prodForm.purchasePrice) {
      alert('નામ, કેટેગરી અને કિંમતો એન્ટર કરવી ફરજીયાત છે.');
      return;
    }

    try {
      const payload = {
        ...prodForm,
        sellingPrice: parseFloat(prodForm.sellingPrice) || 0,
        purchasePrice: parseFloat(prodForm.purchasePrice) || 0,
        gstPercent: parseInt(prodForm.gstPercent) || 0,
        currentStock: parseInt(prodForm.currentStock) || 0,
        minStock: parseInt(prodForm.minStock) || 0
      };

      if (editingProd) {
        // Edit product
        const res = await api.put(`/products/${editingProd._id}`, payload);
        if (res.data.success) {
          setProducts(products.map(p => p._id === editingProd._id ? res.data.data : p));
        }
      } else {
        // Create product
        const res = await api.post('/products', payload);
        if (res.data.success) {
          setProducts([res.data.data, ...products]);
        }
      }

      setShowProdModal(false);
      setEditingProd(null);
      // Reset form
      setProdForm({
        name: '',
        category: 'Switch',
        brand: '',
        sku: '',
        sellingPrice: '',
        purchasePrice: '',
        gstPercent: 18,
        currentStock: '',
        minStock: 5,
        supplierName: '',
        location: '',
        barcode: ''
      });
      fetchInventoryData();
    } catch (err) {
      alert('પ્રોડક્ટ સેવ કરવામાં ખામી આવી છે.');
    }
  };

  const handleEditClick = (p) => {
    setEditingProd(p);
    setProdForm(p);
    setShowProdModal(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm('શું તમે આ પ્રોડક્ટ ખરેખર સ્ટોકમાંથી ડિલીટ કરવા માંગો છો?')) return;
    try {
      const res = await api.delete(`/products/${id}`);
      if (res.data.success) {
        setProducts(products.filter(p => p._id !== id));
      }
    } catch (err) {
      alert('ડીલીટ કરવાની મંજૂરી ડેટાબેઝ દ્વારા નકારી કાઢવામાં આવી છે.');
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!adjustQty || isNaN(adjustQty) || adjustQty <= 0) {
      alert('કૃપા કરીને સાચી ક્વોન્ટિટી દાખલ કરો.');
      return;
    }
    try {
      const res = await api.post(`/products/${adjustingProd._id}/adjust-stock`, {
        quantity: parseInt(adjustQty),
        type: adjustType,
        notes: adjustNotes
      });
      if (res.data.success) {
        setProducts(products.map(p => p._id === adjustingProd._id ? res.data.data : p));
        setAdjustingProd(null);
        setAdjustQty('');
        setAdjustNotes('');
        // Reload history tab too
        fetchInventoryData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'સ્ટોક એડજસ્ટમેન્ટ નિષ્ફળ રહ્યું છે.');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const res = await api.post('/categories', { name: newCategoryName });
      if (res.data.success) {
        setCategories([...categories, res.data.data]);
        setNewCategoryName('');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'કેટેગરી સેવ નિષ્ફળ.');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm('કેટેગરી કાઢી નાખવા માંગો છો?')) return;
    try {
      const res = await api.delete(`/categories/${id}`);
      if (res.data.success) {
        setCategories(categories.filter(c => c._id !== id));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'કેટેગરી કાઢી નાખવામાં ભૂલ આવી.');
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      
      {/* Top Banner Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white font-display">દુકાન ઇન્વેન્ટરી સ્ટોક (Products Inventory)</h2>
          <p className="text-xs text-slate-400 mt-1">વાયર, મોટર, સ્વીચ અને તમામ સ્પેરપાર્ટ્સના ભાવ, લિસ્ટ અને સ્ટોક ટ્રેકિંગ.</p>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={() => {
              setEditingProd(null);
              setProdForm({
                name: '',
                category: categories[0]?.name || 'Switch',
                brand: '',
                sku: '',
                sellingPrice: '',
                purchasePrice: '',
                gstPercent: 18,
                currentStock: 0,
                minStock: 5,
                supplierName: '',
                location: '',
                barcode: ''
              });
              setShowProdModal(true);
            }}
            className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-glow"
          >
            <Plus className="w-4 h-4" />
            <span>નવી પ્રોડક્ટ ઉમેરો</span>
          </button>
        </div>
      </div>

      {/* Tabs panels index */}
      <div className="flex space-x-2 border-b border-[#232d42] pb-0.5">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'inventory'
              ? 'border-cyan-500 text-cyan-400 font-bold'
              : 'border-transparent text-slate-450 hover:text-slate-205'
          }`}
        >
          સ્ટોક લિસ્ટ (Inventory List)
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-cyan-500 text-cyan-400 font-bold'
              : 'border-transparent text-slate-450 hover:text-slate-205'
          }`}
        >
          સ્ટોક ઇતિહાસ (Stock History Logs)
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
            activeTab === 'categories'
              ? 'border-cyan-500 text-cyan-400 font-bold'
              : 'border-transparent text-slate-450 hover:text-slate-205'
          }`}
        >
          કેટેગરી સંચાલન
        </button>
      </div>

      {/* RENDER TAB 1: INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="glass-card rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Search */}
            <div className="relative max-w-sm w-full text-xs">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="પ્રોડક્ટ નામ, બ્રાન્ડ અથવા SKU સર્ચ..."
                className="w-full pl-10 pr-4 py-2 border border-[#1e293b] rounded-xl bg-[#080b11] text-white focus:outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Category Dropdown Filter */}
            <div className="flex items-center space-x-3 text-xs">
              <Filter className="w-4 h-4 text-slate-450" />
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCategoryFilter('All')}
                  className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                    categoryFilter === 'All'
                      ? 'border-cyan-500/50 bg-cyan-600/10 text-cyan-400'
                      : 'border-[#232d42] bg-[#0c121e]/30 hover:bg-[#131b2e] text-slate-400'
                  }`}
                >
                  તમામ (All)
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    onClick={() => setCategoryFilter(cat.name)}
                    className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                      categoryFilter === cat.name
                        ? 'border-cyan-500/50 bg-cyan-600/10 text-cyan-400'
                        : 'border-[#232d42] bg-[#0c121e]/30 hover:bg-[#131b2e] text-slate-400'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Table display */}
          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#232d42] text-slate-400 font-medium bg-[#141b2b]/50">
                    <th className="p-4 text-slate-450 font-normal">પ્રોડક્ટ નામ / બ્રાન્ડ</th>
                    <th className="p-4 text-slate-450 font-normal">કેટેગરી</th>
                    <th className="p-4 text-slate-450 font-normal">લોકેશન રેક</th>
                    <th className="p-4 text-slate-450 font-normal text-right">ખરીદ કિંમત</th>
                    <th className="p-4 text-slate-450 font-normal text-right">વેચાણ કિંમત</th>
                    <th className="p-4 text-slate-450 font-normal text-center">જીએસટી %</th>
                    <th className="p-4 text-slate-450 font-normal text-center w-28">ચાલુ સ્ટોક</th>
                    <th className="p-4 text-center w-24">ક્રિયાઓ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b]/40">
                  {filteredProducts.map((p) => {
                    const isLow = p.currentStock <= p.minStock && p.currentStock > 0;
                    const isOut = p.currentStock === 0;
                    return (
                      <tr key={p._id} className="hover:bg-[#151c2c]/30 transition-colors">
                        <td className="p-4">
                          <span className="font-bold text-white block select-text">{p.name}</span>
                          <span className="text-[10px] text-slate-500 mt-1 block">બ્રાન્ડ: {p.brand || 'N/A'} | SKU: {p.sku || 'N/A'}</span>
                        </td>
                        <td className="p-4 text-slate-350">{p.category}</td>
                        <td className="p-4 text-slate-350 font-mono">{p.location || '-'}</td>
                        <td className="p-4 text-right font-display text-slate-350">₹{p.purchasePrice}</td>
                        <td className="p-4 text-right font-display font-bold text-cyan-400">₹{p.sellingPrice}</td>
                        <td className="p-4 text-center font-display text-slate-350">{p.gstPercent}%</td>
                        <td className="p-4">
                          <div className="flex flex-col items-center">
                            <span className={`px-2 py-0.5 rounded font-extrabold text-[10px] ${
                              isOut ? 'bg-rose-500/10 text-rose-500' :
                              isLow ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'
                            }`}>
                              {p.currentStock} નંગ બાકી
                            </span>
                            {isOut && <span className="text-[8px] text-rose-400 mt-0.5 uppercase tracking-wide">Out of Stock</span>}
                            {!isOut && isLow && <span className="text-[8px] text-amber-400 mt-0.5 uppercase tracking-wide font-medium">Low Stock</span>}
                          </div>
                        </td>
                        
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center space-x-1.5">
                            {/* Stock adjustment Button */}
                            <button
                              onClick={() => {
                                setAdjustingProd(p);
                                setAdjustType('IN');
                              }}
                              className="p-1.5 bg-[#141b2b] hover:bg-cyan-500/15 border border-[#232d42] hover:border-cyan-500/20 text-cyan-400 rounded-lg transition-colors cursor-pointer"
                              title="જથ્થો એડજસ્ટ કરો"
                            >
                              +-
                            </button>
                            
                            {/* Edit Button */}
                            <button
                              onClick={() => handleEditClick(p)}
                              className="p-1.5 bg-[#141b2b] hover:bg-amber-500/15 border border-[#232d42] hover:border-amber-505/20 text-slate-400 hover:text-amber-500 rounded-lg transition-colors cursor-pointer"
                              title="પ્રોડક્ટ એડિટ કરો"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => handleDeleteProduct(p._id)}
                              className="p-1.5 bg-[#141b2b] hover:bg-rose-500/15 border border-[#232d42] text-slate-400 hover:text-rose-500 rounded-lg transition-colors"
                              title="ડીલીટ કરો"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan="8" className="text-center py-16 text-slate-500">કોઈ પ્રોડક્ટ મળી નથી.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB 2: HISTORIES */}
      {activeTab === 'history' && (
        <div className="glass-card rounded-3xl p-6">
          <h3 className="text-base font-bold text-white mb-6 flex items-center">
            <History className="w-5 h-5 mr-3 text-cyan-400" /> સ્ટોક એડજસ્ટમેન્ટનો ઇતિહાસ (Stock Movement Log)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#232d42] text-slate-450 font-medium">
                  <th className="pb-3 text-slate-450 font-normal">તારીખ</th>
                  <th className="pb-3 text-slate-450 font-normal">પ્રોડક્ટ</th>
                  <th className="pb-3 text-slate-450 font-normal">પ્રકાર</th>
                  <th className="pb-3 text-slate-450 font-normal text-center">જથ્થો</th>
                  <th className="pb-3 text-slate-450 font-normal text-center">પહેલાનો સ્ટોક</th>
                  <th className="pb-3 text-slate-450 font-normal text-center">નવો સ્ટોક</th>
                  <th className="pb-3 text-slate-450 font-normal">નોંધ / શેરો</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]/40">
                {stockHistory.map((hist) => (
                  <tr key={hist._id} className="hover:bg-[#151c2c]/20 transition-colors">
                    <td className="py-3 text-slate-450">{new Date(hist.createdAt).toLocaleString()}</td>
                    <td className="py-3 font-semibold text-white">{hist.productName}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        hist.type === 'IN' || hist.type === 'PURCHASE'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {hist.type}
                      </span>
                    </td>
                    <td className="py-3 text-center font-display font-medium text-slate-205">{hist.quantity}</td>
                    <td className="py-3 text-center text-slate-400">{hist.previousStock}</td>
                    <td className="py-3 text-center text-slate-202 font-semibold">{hist.newStock}</td>
                    <td className="py-3 text-slate-350">{hist.notes}</td>
                  </tr>
                ))}

                {stockHistory.length === 0 && (
                  <tr>
                    <td colSpan="7" className="text-center py-12 text-slate-500">અત્યાર સુધી કોઈ હિલચાલ નોંધાઈ નથી.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RENDER TAB 3: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-3xl p-6 md:col-span-1 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">નવી કેટેગરી ઉમેરો</h3>
            
            <form onSubmit={handleAddCategory} className="space-y-4 text-xs">
              <input
                type="text"
                required
                placeholder="કસ્ટમ કેટેગરી દાખલ કરો..."
                className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none focus:border-cyan-500 placeholder-slate-600"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <button
                type="submit"
                className="w-full py-2 px-4 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl transition-all"
              >
                સાચવો
              </button>
            </form>
          </div>

          <div className="glass-card rounded-3xl p-6 md:col-span-2 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">હાલની શ્રેણીઓ (Available Categories)</h3>
            
            <div className="flex flex-wrap gap-2 pb-6">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="px-3 py-1.5 bg-[#141b2b] border border-[#232d42] rounded-xl text-xs text-slate-300 flex items-center space-x-1.5"
                >
                  <span className="font-medium">{cat.name}</span>
                  <button
                    onClick={() => handleDeleteCategory(cat._id)}
                    className="text-slate-500 hover:text-rose-500 font-bold transition-colors"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT PRODUCT */}
      {showProdModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 w-full max-w-2xl border border-white/10 shadow-lg relative overflow-y-auto max-h-[85vh]">
            <h3 className="text-base font-bold text-white mb-6 border-b border-[#232d42] pb-3">
              {editingProd ? 'પ્રોડક્ટ વિગત ફેરફાર (Edit Product)' : 'નવી પ્રોડક્ટ સ્ટોક રજીસ્ટ્રેશન (Add Product)'}
            </h3>

            <form onSubmit={handleSaveProduct} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-350">
              
              <div>
                <label className="block text-slate-400 mb-1">આઇટમ નામ *</label>
                <input
                  type="text"
                  required
                  placeholder="કિર્લોસ્કર 1HP મોટર, એન્કર 6A સ્વીચ વગેરે..."
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">શ્રેણી / કેટેગરી *</label>
                <select
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                  value={prodForm.category}
                  onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                >
                  {categories.map(cat => (
                    <option key={cat._id} value={cat.name}>{cat.name}</option>
                  ))}
                  {categories.length === 0 && (
                    <option value="Switch">Switch</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">બ્રાન્ડ (Brand)</label>
                <input
                  type="text"
                  placeholder="Anchor, Finolex, Kirloskar, Havells etc."
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.brand}
                  onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">SKU અથવા મોડેલ નં</label>
                <input
                  type="text"
                  placeholder="SKU-2026-X1"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.sku}
                  onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">ખરીદ કિંમત (Purchase Price) - GST વગર *</label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.purchasePrice}
                  onChange={(e) => setProdForm({ ...prodForm, purchasePrice: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">વેચાણ કિંમત (Selling Price) *</label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.sellingPrice}
                  onChange={(e) => setProdForm({ ...prodForm, sellingPrice: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">GST ટકાવારી %</label>
                <select
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none font-mono"
                  value={prodForm.gstPercent}
                  onChange={(e) => setProdForm({ ...prodForm, gstPercent: e.target.value })}
                >
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">શરૂઆતનો સ્ટોક (Current Stock) *</label>
                <input
                  type="number"
                  required
                  disabled={!!editingProd} // Stock history tracking implies editing of quantities should go through stock adjuster buttons, not direct edit.
                  placeholder="0"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none disabled:opacity-50"
                  value={prodForm.currentStock}
                  onChange={(e) => setProdForm({ ...prodForm, currentStock: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">ન્યૂનતમ સીમા સ્ટોક (Minimum stock alert threshold)</label>
                <input
                  type="number"
                  placeholder="5"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.minStock}
                  onChange={(e) => setProdForm({ ...prodForm, minStock: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">લોકેશન શેલ્ફ નંબર</label>
                <input
                  type="text"
                  placeholder="उदा. Box-C, Rack-3"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.location}
                  onChange={(e) => setProdForm({ ...prodForm, location: e.target.value })}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-slate-400 mb-1">સપ્લાયર (Supplier Description)</label>
                <input
                  type="text"
                  placeholder="શાહ ઇલેક્ટ્રિકલ્સ અહેમદાવાદ"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={prodForm.supplierName}
                  onChange={(e) => setProdForm({ ...prodForm, supplierName: e.target.value })}
                />
              </div>

              <div className="md:col-span-2 flex justify-end space-x-3 pt-3 border-t border-[#232d42] mt-2">
                <button
                  type="button"
                  onClick={() => setShowProdModal(false)}
                  className="px-4 py-2 border border-[#232d42] hover:bg-[#131b2e] rounded-xl font-semibold"
                >
                  બંધ કરો
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-xl shadow-glow"
                >
                  સેવ કરો
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* QUICK MODAL: STOCK DIRECT ADJUSTMENT */}
      {adjustingProd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl p-6 w-full max-w-sm border border-white/10 shadow-glass relative">
            <h3 className="text-base font-bold text-white mb-2">સ્ટોક જથ્થામાં ફેરબદલ (Adjust Stock)</h3>
            <p className="text-[10px] text-slate-400 mb-4">વસ્તુ: {adjustingProd.name} (ચાલુ મોજુદ સ્ટોક: {adjustingProd.currentStock})</p>

            <form onSubmit={handleAdjustStock} className="space-y-4 text-xs text-slate-350">
              
              <div>
                <label className="block text-slate-400 mb-1.5">પ્રકાર (Adjustment Method)</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustType('IN')}
                    className={`py-2 rounded-lg font-bold border transition-colors ${
                      adjustType === 'IN'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                        : 'border-[#232d42] bg-[#0c121e] text-slate-550'
                    }`}
                  >
                    સ્ટોક વધારો (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType('OUT')}
                    className={`py-2 rounded-lg font-bold border transition-colors ${
                      adjustType === 'OUT'
                        ? 'border-rose-500 bg-rose-500/10 text-rose-500'
                        : 'border-[#232d42] bg-[#0c121e] text-slate-550'
                    }`}
                  >
                    સ્ટોક ઘટાડો (-)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">જથ્થો (Quantity) *</label>
                <input
                  type="number"
                  required
                  placeholder="નંગ"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">નોંધ / કારણ (Reason notes)</label>
                <input
                  type="text"
                  placeholder="દા.ત. નવો માલ આવ્યો, તૂટી ગયેલ વગેરે..."
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustingProd(null)}
                  className="w-1/2 py-2 border border-[#232d42] hover:bg-[#131b2e] rounded-xl font-semibold text-slate-400"
                >
                  રદ કરો
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl shadow-glow"
                >
                  કન્ફર્મ કરો
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Products;
