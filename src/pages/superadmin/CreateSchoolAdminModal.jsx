import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { schoolAdminService } from '../../services/schoolAdminService';
import { IconUserCheck } from '../../components/Icons';

export const CreateSchoolAdminModal = ({ isOpen, onClose, school, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!school) return;

    setLoading(true);
    try {
      await schoolAdminService.createSchoolAdmin({
        schoolId: school.id,
        email: email,
        temporaryPassword: password,
      });
      setEmail('');
      setPassword('');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Lỗi tạo SchoolAdmin:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message || err.message || 'Không thể tạo tài khoản Admin trường.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Tạo Tài khoản Admin cho: ${school?.schoolName || school?.name || ''}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Trường áp dụng
          </label>
          <input
            type="text"
            disabled
            value={`${school?.schoolName || school?.name || ''} (${school?.schoolCode || school?.code || ''})`}
            className="w-full px-4 py-2.5 rounded-xl glass-input text-xs opacity-75 cursor-not-allowed font-medium"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Email Đăng nhập
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@school.edu.vn"
            className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Mật khẩu Tạm thời (Tối thiểu 6 ký tự)
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
          />
          <p className="text-[11px] text-amber-400 mt-1">
            * Người dùng sẽ phải đổi mật khẩu ở lần đăng nhập đầu tiên.
          </p>
        </div>

        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 flex items-center space-x-2 transition-all"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <IconUserCheck className="w-4 h-4" />
                <span>Tạo Tài Khoản</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
