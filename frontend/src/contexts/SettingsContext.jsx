import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const SettingsContext = createContext();

export const SettingsProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [settings, setSettings] = useState({
    shopName: 'રાધે ઇલેક્ટ્રિક & મોટર રીવાઇન્ડિંગ',
    address: 'સૌભાગ્ય કોમ્પ્લેક્સ, શ્રી હરીકૃષ્ણ મોટર નજીકથી આવેલું',
    phone: '94288 63100, 97246 99081',
    services: 'મોટર રીવાઇન્ડિંગ, સબમર્સિબલ મોટર, કિર્લોસ્કર મોટર, લાઈટ ફિટિંગ, પંખા (ફેન), પાણીની મોટર (શાર્પ)',
    invoiceFooter: 'અમારી મુલાકાત લેવા બદલ આભાર! થેન્ક યુ!',
    invoicePrefix: 'BILL-2026-',
    currency: '₹',
    taxPercent: 18,
    gst: '',
    email: '',
  });
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data.success && res.data.data) {
        setSettings(res.data.data);
      }
    } catch (error) {
      console.error('Failed to load settings from server, using default settings:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchSettings();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const updateSettings = async (newSettings) => {
    try {
      const res = await api.put('/settings', newSettings);
      if (res.data.success) {
        setSettings(res.data.data);
        return { success: true };
      }
      return { success: false, message: 'Failed to update settings' };
    } catch (error) {
      console.error(error);
      return { success: false, message: error.response?.data?.message || 'Database error occurred' };
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, loading, updateSettings, reloadSettings: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
