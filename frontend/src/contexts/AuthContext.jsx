import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('radhe_token');
      const savedUser = localStorage.getItem('radhe_user');
      
      if (token && savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch (e) {
          localStorage.removeItem('radhe_token');
          localStorage.removeItem('radhe_user');
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (username, password) => {
    try {
      const res = await api.post('/auth/login', { username, password });
      if (res.data.success) {
        localStorage.setItem('radhe_token', res.data.token);
        localStorage.setItem('radhe_user', JSON.stringify(res.data.admin));
        setUser(res.data.admin);
        return { success: true };
      } else {
        return { success: false, message: res.data.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'કનેક્શન નિષ્ફળ થયું. મહેરબાની કરીને ડેટાબેઝ ચેક કરો.'
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('radhe_token');
    localStorage.removeItem('radhe_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
