import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Lock, User, AlertCircle, ArrowRight } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('કૃપા કરીને યુઝરનેમ અને પાસવર્ડ દાખલ કરો.');
      return;
    }

    setLoading(true);
    setError('');

    const res = await login(username, password);
    setLoading(false);

    if (res.success) {
      navigate('/');
    } else {
      setError(res.message || 'પાસવર્ડ અથવા યુઝરનેમ ખોટો છે.');
    }
  };

  return (
    <div className="min-h-screen bg-[#060913] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glowing elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-[100px] animate-pulse-glow"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] animate-pulse-glow" style={{ animationDelay: '2s' }}></div>

      <div className="w-full max-w-md z-15">
        {/* Logo and Shop Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-3xl bg-gradient-to-tr from-cyan-500 to-blue-600 items-center justify-center shadow-glow mb-4">
            <Lock className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-display font-extrabold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
            રાધે ઇલેક્ટ્રિક
          </h1>
          <p className="text-sm text-slate-400 mt-2 font-medium">
            મોટર રીવાઇન્ડિંગ & ઇલેક્ટ્રિકલ મેનેજમેન્ટ સિસ્ટમ
          </p>
        </div>

        {/* Login Panel */}
        <div className="glass-card rounded-3xl p-8 border border-white/5 shadow-glass relative">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent"></div>

          <h2 className="text-lg font-semibold text-slate-200 mb-6 text-center">
            એડમિન લૉગિન (Admin Login)
          </h2>

          {error && (
            <div className="p-4 mb-6 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-2xl flex items-start space-x-3 text-sm">
              <AlertCircle className="w-5 h-5 mr-1 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username field */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                યુઝરનેમ (Username)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="admin"
                  className="w-full pl-11 pr-4 py-3 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-2xl focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-600 transition-all text-sm"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password field */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                પાસવર્ડ (Password)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 bg-[#0a0f1d] border border-[#1e293b] text-white rounded-2xl focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 placeholder-slate-600 transition-all text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold rounded-2xl transition-all duration-300 shadow-glow flex items-center justify-center group disabled:opacity-50"
            >
              {loading ? (
                <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>લૉગિન કરો</span>
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Credentials Tip */}
        <div className="text-center mt-6">
          <p className="text-xs text-slate-500">
            તમારું ડિફોલ્ટ ગુપ્ત યુઝરનેમ: <span className="font-semibold text-slate-400">admin</span> અને પાસવર્ડ: <span className="font-semibold text-slate-400">admin123</span> છે.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
