import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { schoolAdminService } from '../../services/schoolAdminService';
import { IconUserCheck, IconRefresh, IconEye, IconEyeOff } from '../../components/Icons';

export const CreateSchoolAdminModal = ({ isOpen, onClose, school, onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Admin@123456!');
  const [showPassword, setShowPassword] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const rand = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    setPassword(`Adm@${rand}!`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!school) return;

    setLoading(true);
    try {
      await schoolAdminService.createSchoolAdmin({
        schoolId: school.id,
        email: email.trim(),
        temporaryPassword: password,
      });
      setEmail('');
      setPassword('Admin@123456!');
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
      title={`Cấp Tài Khoản Quản Trị Trường (SchoolAdmin)`}
      subtitle={`Đơn vị: ${school?.schoolName || school?.name || ''}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Trường Áp Dụng Phân Quyền
          </label>
          <input
            type="text"
            disabled
            value={`${school?.schoolName || school?.name || ''} (${school?.schoolCode || school?.code || ''})`}
            className="glass-input bg-slate-100 text-slate-600 cursor-not-allowed font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Email Đăng Nhập Quản Trị <span className="text-rose-500">*</span>
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@school.edu.vn"
            className="glass-input"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Mật Khẩu Tạm Thời <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={generatePassword}
              className="text-xs font-semibold text-[#1E3A8A] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <IconRefresh className="w-3 h-3" />
              <span>Sinh ngẫu nhiên</span>
            </button>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="glass-input pr-10 font-mono"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              {showPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mt-2">
            Hệ thống sẽ bắt buộc Quản trị viên đổi mật khẩu bảo mật ở lần đăng nhập đầu tiên.
          </p>
        </div>

        <div className="flex items-center justify-end space-x-2.5 pt-4 border-t border-slate-200">
          <button type="button" onClick={onClose} className="btn-sys-secondary">
            Hủy
          </button>
          <button type="submit" disabled={loading} className="btn-sys-primary">
            <IconUserCheck className="w-4 h-4" />
            <span>{loading ? 'Đang khởi tạo...' : 'Cấp Tài Khoản Admin'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
