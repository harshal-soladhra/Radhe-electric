import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useSettings } from '../contexts/SettingsContext';
import {
  Settings as SettingsIcon,
  Lock,
  Download,
  Upload,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

const Settings = () => {
  const { settings, updateSettings, reloadSettings } = useSettings();

  // Shop Details State
  const [shopForm, setShopForm] = useState({
    shopName: '',
    address: '',
    phone: '',
    services: '',
    invoiceFooter: '',
    invoicePrefix: '#BILL-2026-',
    gst: '',
    taxPercent: '18'
  });

  // Password State
  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [shopSuccess, setShopSuccess] = useState('');
  const [shopError, setShopError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');
  const [passError, setPassError] = useState('');
  const [dbStatus, setDbStatus] = useState('');

  useEffect(() => {
    if (settings) {
      setShopForm({
        shopName: settings.shopName || '',
        address: settings.address || '',
        phone: settings.phone || '',
        services: settings.services || '',
        invoiceFooter: settings.invoiceFooter || '',
        invoicePrefix: settings.invoicePrefix || '',
        gst: settings.gst || '',
        taxPercent: settings.taxPercent || '18'
      });
    }
  }, [settings]);

  const handleShopSubmit = async (e) => {
    e.preventDefault();
    setShopSuccess('');
    setShopError('');
    const res = await updateSettings(shopForm);
    if (res.success) {
      setShopSuccess('દુકાનની વિગતો બોર્ડ પર સેવ થઇ ગઈ છે!');
      reloadSettings();
    } else {
      setShopError('સેવ કરવામાં પરેશાની આવી છે.');
    }
  };

  const handlePassSubmit = async (e) => {
    e.preventDefault();
    setPassSuccess('');
    setPassError('');

    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassError('નવો પાસવર્ડ અને કન્ફર્મેશન મેચ થતા નથી.');
      return;
    }

    try {
      const res = await api.put('/auth/password', {
        currentPassword: passForm.currentPassword,
        newPassword: passForm.newPassword
      });
      if (res.data.success) {
        setPassSuccess('મુખ્ય પાસવર્ડ સફળતાપૂર્વક અપડેટ થયો!');
        setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      setPassError(err.response?.data?.message || 'પાસવર્ડ બદલવામાં અસમર્થ.');
    }
  };

  // DB Backup Handler
  const handleBackup = async () => {
    setDbStatus('બેકઅપ ફાઈલ પેકેજિંગ ચાલુ છે...');
    try {
      const res = await api.get('/settings/backup');
      if (res.data.success && res.data.backup) {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(res.data.backup, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `Radhe_Electric_DB_Backup_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        setDbStatus('સિસ્ટમ ડેટાબેઝ બેકઅપ ફાઈલ ડાઉનલોડ સફળ!');
      } else {
        setDbStatus('બેકઅપ સરનામું પ્રતિસાદ આપતું નથી.');
      }
    } catch (err) {
      setDbStatus('સર્વર સાથે કનેક્ટ થવામાં ફેલિયર.');
    }
  };

  // DB Restore Handler
  const handleRestore = (e) => {
    const fileReader = new FileReader();
    const targetFile = e.target.files[0];
    if (!targetFile) return;

    setDbStatus('બેકઅપ ફાઈલ પ્રક્રિયા ચાલુ છે...');
    fileReader.readAsText(targetFile, "UTF-8");
    fileReader.onload = async (event) => {
      try {
        const parsedBackup = JSON.parse(event.target.result);
        if (!confirm('ચેતવણી: શું તમે આ બેકઅપ ફાઈલનો ડેટા ખરેખર ડેટાબેઝ પર ઓવરરાઈટ કરવા માંગો છો? આનાથી હાલની બધી જ વિગતો બદલાઈ જશે.')) {
          setDbStatus('');
          return;
        }

        const res = await api.post('/settings/restore', { backup: parsedBackup });
        if (res.data.success) {
          setDbStatus('ડેટા રિસ્ટોર પ્રક્રિયા સફળ! પૃષ્ઠ રીલોડ કરો.');
          alert('ડેટાબેઝ સફળતાપૂર્વક રિસ્ટોર કરવામાં આવ્યો છે. મહેરબાની કરીને ડેશબોર્ડ ચેક કરવા સિસ્ટમ રીલોડ કરો.');
          window.location.reload();
        }
      } catch (err) {
        setDbStatus('રિસ્ટોર કરવામાં કનડગત થઈ છે. ફાઈલ ખોટી હોઈ શકે છે.');
      }
    };
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-white font-display">કંટ્રોલ પેનલ સેટિંગ્સ (System Settings & Maintenance)</h2>
        <p className="text-xs text-slate-400 mt-1">બિલ પ્રિન્ટિંગ હેડર વિગતો, પાસવર્ડ સિક્યોરિટી અને ડેટાબેઝ સંભાળ.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Col 1 & 2: Shop details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-3xl p-6 border border-white/5 relative">
            <h3 className="text-base font-bold text-white mb-4 flex items-center">
              <SettingsIcon className="w-4 h-4 mr-2 text-cyan-400" />
              દુકાન પ્રિન્ટિંગ વિગતો (Shop Profile Header)
            </h3>

            {shopSuccess && (
              <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-555/20 text-emerald-450 rounded-xl flex items-center text-xs">
                <CheckCircle className="w-4 h-4 mr-2" />
                {shopSuccess}
              </div>
            )}
            {shopError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-455 rounded-xl flex items-center text-xs">
                <AlertCircle className="w-4 h-4 mr-2" />
                {shopError}
              </div>
            )}

            <form onSubmit={handleShopSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-350">
              <div>
                <label className="block mb-1.5 text-slate-400 font-semibold">દુકાનનું નામ (Shop Name)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={shopForm.shopName}
                  onChange={(e) => setShopForm({ ...shopForm, shopName: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-1.5 text-slate-400 font-semibold">મોબાઈલ નંબર (Phone Numbers)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={shopForm.phone}
                  onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block mb-1.5 text-slate-400 font-semibold">સરનામું (Saubhagya Complex Address)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                  value={shopForm.address}
                  onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block mb-1.5 text-slate-405 font-semibold">ડિસ્ક્રિપ્શન સર્વિસીસ (Services Description)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                  value={shopForm.services}
                  onChange={(e) => setShopForm({ ...shopForm, services: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-1.5 text-slate-400 font-semibold">બિલ પ્રીફિક્સ (Invoice Prefix)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={shopForm.invoicePrefix}
                  onChange={(e) => setShopForm({ ...shopForm, invoicePrefix: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-1.5 text-slate-400 font-semibold">જીએસટી નંબર (GSTIN Option Area)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-[#cbd5e1] rounded-lg focus:outline-none"
                  value={shopForm.gst}
                  onChange={(e) => setShopForm({ ...shopForm, gst: e.target.value })}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block mb-1.5 text-slate-400 font-semibold">બિલ નીચેનો સંદેશો (Invoice Footnote Message)</label>
                <input
                  type="text"
                  className="w-full p-2.5 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={shopForm.invoiceFooter}
                  onChange={(e) => setShopForm({ ...shopForm, invoiceFooter: e.target.value })}
                />
              </div>

              <div className="md:col-span-2 flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 font-bold text-white rounded-xl shadow-glow"
                >
                  માહિતી સેવ કરો
                </button>
              </div>

            </form>
          </div>
        </div>

        {/* Col 3: Password & Backup modules */}
        <div className="space-y-6">
          
          {/* Change Password */}
          <div className="glass-card rounded-3xl p-6 border border-white/5 relative">
            <h3 className="text-base font-bold text-white mb-4 flex items-center">
              <Lock className="w-4 h-4 mr-2 text-cyan-455 animate-pulse" />
              સિક્યોરિટી પાસવર્ડ (Change Password)
            </h3>

            {passSuccess && (
              <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-450 rounded-xl flex items-center text-xs">
                <CheckCircle className="w-4 h-4 mr-2" />
                {passSuccess}
              </div>
            )}
            {passError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-455 rounded-xl flex items-center text-xs">
                <AlertCircle className="w-4 h-4 mr-2" />
                {passError}
              </div>
            )}

            <form onSubmit={handlePassSubmit} className="space-y-3.5 text-xs text-slate-350">
              <div>
                <label className="block mb-1 text-slate-400">વર્તમાન ગુપ્ત પાસવર્ડ</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  className="w-full p-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={passForm.currentPassword}
                  onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-1 text-slate-400">નવો ગુપ્ત પાસવર્ડ</label>
                <input
                  type="password"
                  required
                  placeholder="નવો પાસવર્ડ સેટ કરો..."
                  className="w-full p-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={passForm.newPassword}
                  onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                />
              </div>

              <div>
                <label className="block mb-1 text-slate-400">નવો પાસવર્ડ કન્ફર્મ કરો</label>
                <input
                  type="password"
                  required
                  placeholder="ફરી ટાઈપ કરો..."
                  className="w-full p-2 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-lg focus:outline-none"
                  value={passForm.confirmPassword}
                  onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-[#141b2b] hover:bg-[#1f2e4b] border border-[#232d42] hover:border-cyan-500/30 text-cyan-400 font-bold rounded-xl transition-all"
              >
                અપડેટ પાસવર્ડ
              </button>

            </form>
          </div>

          {/* Database Backup & Restore */}
          <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-4">
            <h3 className="text-base font-bold text-white mb-2 flex items-center">
              <Download className="w-4 h-4 mr-2 text-cyan-400" />
              ડેટાબેઝ સંભાળ (Backup & Restore)
            </h3>
            <p className="text-[10px] text-slate-450 leading-relaxed">તમારો તમામ રેકોર્ડ (ગ્રાહકો, પ્રોડક્ટ્સ, હિસાબ અને બિલ્સ) એક સિંગલ JSON ફાઇલમાં ઓફલાઇન બેકઅપ તરીકે ઇન્સ્ટન્ટ સેવ કરો.</p>
            
            {dbStatus && (
              <div className="p-3 bg-cyan-600/10 border border-cyan-500/20 text-cyan-400 rounded-xl text-[10px] font-semibold">
                {dbStatus}
              </div>
            )}

            <div className="space-y-3 pt-2 text-xs">
              
              {/* Backup trigger */}
              <button
                onClick={handleBackup}
                className="w-full py-2.5 bg-gradient-to-r from-cyan-600 to-blue-650 hover:from-cyan-555 hover:to-blue-600 text-white font-bold rounded-xl flex items-center justify-center space-x-1.5 transition-all shadow-glow"
              >
                <Download className="w-4 h-4" />
                <span>બેકઅપ ફાઈલ મેળવો (BACKUP JSON)</span>
              </button>

              {/* Restore trigger */}
              <div className="relative">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleRestore}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <button
                  type="button"
                  className="w-full py-2.5 bg-[#141b2b] hover:bg-[#1a2c49] border border-[#232d42] text-slate-350 hover:text-white font-bold rounded-xl flex items-center justify-center space-x-1.5 transition-all"
                >
                  <Upload className="w-4 h-4" />
                  <span>ફાઈલ દ્વારા રિસ્ટોર (RESTORE JSON)</span>
                </button>
              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
};

export default Settings;
