import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { IconEye, IconEyeOff, IconShield, IconLock } from '../../components/Icons';
import school from '../../assets/school.jpg';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      if (user.role === 'SuperAdmin') navigate('/superadmin');
      else if (user.role === 'SchoolAdmin') navigate('/schooladmin');
      else if (user.role === 'Teacher') navigate('/teacher');
      else if (user.role === 'Student') navigate('/student');
      else navigate('/');
    } catch (err) {
      console.error('Lỗi đăng nhập:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message ||
          err.message ||
          'Đăng nhập không thành công. Vui lòng kiểm tra lại Tên đăng nhập và Mật khẩu.';
      setError(serverMsg);
    }
  };

  return (
    <div className="login-page">
      {/* Topbar — brand + SSL indicator */}
      <div className="login-topbar">
        <div className="login-topbar-brand">
          <div className="login-topbar-dot">
            <IconShield className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <div className="login-topbar-name">Hệ Thống Quản Lý Học Vụ</div>
            <div className="login-topbar-sub">Cổng xác thực tập trung Sinh viên &amp; Cán bộ</div>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
          <IconLock className="w-3.5 h-3.5 text-emerald-600" />
          <span>Kết nối SSL/TLS 256-bit Bảo mật</span>
        </div>
      </div>

      {/* Body — form trái, identity mark phải */}
      <div className="login-body">
        {/* Cột form */}
        <div className="login-form-col">
          {/* Heading */}
          <div className="login-heading-group">
            <span className="inline-block px-2.5 py-0.5 rounded bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[10px] font-bold uppercase tracking-wider mb-2">
              Xác Thực Đa Vai Trò (RBAC)
            </span>
            <h1 className="login-title">Đăng nhập hệ thống</h1>
            <p className="login-subtitle">
              Hệ thống tự động nhận diện phân quyền Sinh viên, Giảng viên, Quản trị Trường hoặc SuperAdmin.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="login-form" noValidate>
            {/* Tài khoản */}
            <div className="login-field">
              <label htmlFor="login-email" className="field-label">
                Tài khoản đăng nhập
              </label>
              <input
                id="login-email"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Nhập MSSV, Mã GV hoặc Email..."
                className={`field-line academic-tabular${error ? ' is-error' : ''}`}
                autoComplete="username"
              />
            </div>

            {/* Mật khẩu */}
            <div className="login-field">
              <div className="login-field-label-row">
                <label htmlFor="login-password" className="field-label">
                  Mật khẩu truy cập
                </label>
                <Link to="/forgot-password" className="login-forgot-link">
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="field-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`field-line${error ? ' is-error' : ''}`}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="field-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
                >
                  {showPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                </button>
              </div>

              {error && (
                <p className="field-error-msg" role="alert">
                  {error}
                </p>
              )}
            </div>

            {/* Submit */}
            <div className="login-submit-area">
              <button type="submit" disabled={loading} className="auth-btn-primary">
                {loading ? (
                  <>
                    <span className="btn-loading-bar" />
                    Đang xác thực phân quyền...
                  </>
                ) : (
                  'Đăng nhập học vụ'
                )}
              </button>
            </div>
          </form>

          {/* Footer link to Register */}
          <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Tân sinh viên chưa có hồ sơ?</span>
            <Link to="/register" className="font-bold text-[#1E3A8A] hover:underline">
              Khai báo hồ sơ mới →
            </Link>
          </div>
        </div>

        {/* Cột nhận diện — chỉ hiện desktop */}
        <div className="image-container">
          <img src={school} alt="Khuôn viên trường học" className="w-full h-full object-cover" />
          <div className="image-overlay-caption">
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200 mb-1">
              Cổng Thông Tin Đào Tạo &amp; Hồ Sơ Lưu Chiểu
            </p>
            <h2 className="text-lg font-bold text-white leading-snug">
              Tra cứu kết quả học tập, quản lý hồ sơ sinh viên, xác thực CCCD OCR và giải quyết thủ tục hành chính trực tuyến.
            </h2>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="login-footer">
        <span>Hệ thống Quản lý Hồ sơ &amp; Học vụ Sinh viên © 2026</span>
        <span className="login-footer-mono">ISO 27001 · AES-256 · RBAC Protected</span>
      </div>
    </div>
  );
};

export default Login;
