import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { IconKey, IconShield } from '../../components/Icons';

export const ChangePassword = () => {
  const { user, changePassword } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp với mật khẩu mới.');
      return;
    }

    setLoading(true);
    try {
      await changePassword(oldPassword, newPassword);
      setSuccessMsg('Đổi mật khẩu thành công! Đang chuyển hướng...');
      
      setTimeout(() => {
        if (user?.role === 'SuperAdmin') {
          navigate('/superadmin');
        } else if (user?.role === 'SchoolAdmin') {
          navigate('/schooladmin');
        } else if (user?.role === 'Student') {
          navigate('/student');
        } else {
          navigate('/');
        }
      }, 1500);
    } catch (err) {
      console.error('Lỗi đổi mật khẩu:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message || err.message || 'Đổi mật khẩu không thành công.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-bold text-white">Đổi Mật Khẩu</h2>
        {user?.isFirstLogin ? (
          <p className="text-xs text-amber-400 mt-1.5 font-medium bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
            ⚠️ Đây là lần đầu bạn đăng nhập. Hệ thống bắt buộc phải thay đổi mật khẩu mặc định để bảo mật tài khoản!
          </p>
        ) : (
          <p className="text-xs text-slate-400 mt-1">Cập nhật mật khẩu để bảo vệ tài khoản của bạn</p>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs animate-fade-in">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs animate-fade-in">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Mật khẩu hiện tại
          </label>
          <input
            type="password"
            required
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-3 rounded-xl glass-input text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Mật khẩu mới
          </label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-3 rounded-xl glass-input text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Xác nhận mật khẩu mới
          </label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-3 rounded-xl glass-input text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/30 hover:opacity-95 transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
        >
          {loading ? (
            <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <IconKey className="w-4 h-4" />
              <span>Xác nhận đổi mật khẩu</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
