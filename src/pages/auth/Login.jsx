import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { IconKey } from '../../components/Icons';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email, password);
      
      if (user.isFirstLogin) {
        navigate('/change-password');
        return;
      }

      if (user.role === 'SuperAdmin') {
        navigate('/superadmin');
      } else if (user.role === 'SchoolAdmin') {
        navigate('/schooladmin');
      } else if (user.role === 'Student') {
        navigate('/student');
      } else {
        navigate('/');
      }
    } catch (err) {
      console.error('Lỗi đăng nhập:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message || err.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại Tên đăng nhập và Mật khẩu.';
      setError(serverMsg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-bold text-white">Đăng nhập Hệ thống</h2>
        <p className="text-xs text-slate-400 mt-1">
          SuperAdmin/Admin đăng nhập bằng Email • Sinh viên đăng nhập bằng <span className="text-teal-400 font-semibold">MSSV</span>
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs leading-relaxed animate-fade-in">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Tên đăng nhập *
          </label>
          <input
            type="text"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Nhập tên đăng nhập của bạn..."
            className="w-full px-4 py-3 rounded-xl glass-input text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Mật khẩu *
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-3 rounded-xl glass-input text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-teal-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/30 hover:opacity-95 transition-all disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
        >
          {loading ? (
            <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <IconKey className="w-4 h-4" />
              <span>Đăng nhập</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
