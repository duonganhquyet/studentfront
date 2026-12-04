import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  IconKey,
  IconEye,
  IconEyeOff,
  IconArrowLeft,
  IconCheckCircle,
  IconShield,
} from '../../components/Icons';

// Tính độ mạnh mật khẩu — 1~5 segment (display only, không ảnh hưởng validation)
function calcStrength(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 6)  score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) || /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 5);
}

const strengthLabels = ['', 'Rất yếu', 'Yếu', 'Trung bình', 'Tốt', 'Mạnh'];
const strengthHints   = ['', '< 6 ký tự', 'Chỉ 1 loại ký tự', 'Thêm số hoặc ký tự đặc biệt', 'Thêm ký tự đặc biệt', 'Đạt tiêu chuẩn bảo mật'];

export const ChangePassword = () => {
  // ── State — không thay đổi ───────────────────────────────────────────
  const { user, changePassword, logout } = useAuth();
  const [oldPassword, setOldPassword]         = useState('');
  const [newPassword, setNewPassword]         = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword]         = useState(false);
  const [showNewPassword, setShowNewPassword]         = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  // ── Logic — không thay đổi ───────────────────────────────────────────
  const handleBack = () => {
    if (window.history.length > 2) { navigate(-1); return; }
    if (user?.role === 'SuperAdmin')  navigate('/superadmin');
    else if (user?.role === 'SchoolAdmin') navigate('/schooladmin');
    else if (user?.role === 'Teacher')    navigate('/teacher');
    else if (user?.role === 'Student')    navigate('/student');
    else navigate('/login');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg('');
    if (newPassword.length < 6)             { setError('Mật khẩu mới phải có ít nhất 6 ký tự.'); return; }
    if (newPassword !== confirmPassword)    { setError('Mật khẩu xác nhận không trùng khớp với mật khẩu mới.'); return; }
    if (oldPassword === newPassword)        { setError('Mật khẩu mới không được trùng với mật khẩu hiện tại.'); return; }
    setLoading(true);
    try {
      await changePassword(oldPassword, newPassword);
      setSuccessMsg('Đổi mật khẩu thành công! Đang chuyển hướng về trang làm việc...');
      setTimeout(() => {
        if (user?.role === 'SuperAdmin')  navigate('/superadmin');
        else if (user?.role === 'SchoolAdmin') navigate('/schooladmin');
        else if (user?.role === 'Teacher')    navigate('/teacher');
        else if (user?.role === 'Student')    navigate('/student');
        else navigate('/');
      }, 1500);
    } catch (err) {
      console.error('Lỗi đổi mật khẩu:', err);
      setError(
        err.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(' | ')
          : err.response?.data?.message || err.message || 'Đổi mật khẩu không thành công. Vui lòng kiểm tra lại mật khẩu hiện tại.'
      );
    } finally { setLoading(false); }
  };
  // ────────────────────────────────────────────────────────────────────

  // Validation display
  const isMinLength     = newPassword.length >= 6;
  const isMatching      = newPassword && confirmPassword && newPassword === confirmPassword;
  const isDifferentFromOld = newPassword && oldPassword && newPassword !== oldPassword;

  // Độ mạnh — cập nhật live theo từng ký tự
  const strength = useMemo(() => calcStrength(newPassword), [newPassword]);

  // Role label cho sidebar
  const roleLabel = { SuperAdmin: 'Quản trị viên', SchoolAdmin: 'Quản lý trường', Teacher: 'Giảng viên', Student: 'Sinh viên' };

  return (
    <div className="chpw-page">

      {/* Breadcrumb — thể hiện ngữ cảnh "đang ở trong hệ thống" */}
      <nav className="chpw-breadcrumb" aria-label="Vị trí trong hệ thống">
        <span className="chpw-breadcrumb-item">Tài khoản</span>
        <span className="chpw-breadcrumb-sep">›</span>
        <span className="chpw-breadcrumb-item">Bảo mật</span>
        <span className="chpw-breadcrumb-sep">›</span>
        <span className="chpw-breadcrumb-current">Đổi mật khẩu</span>

        <button
          type="button"
          onClick={handleBack}
          className="chpw-back-btn"
          title="Quay lại trang trước"
        >
          <IconArrowLeft className="w-3.5 h-3.5" />
          Quay lại
        </button>
      </nav>

      {/* Body — sidebar + form panel */}
      <div className="chpw-body">

        {/* Sidebar: thông tin ngữ cảnh tài khoản */}
        <aside className="chpw-sidebar">
          <p className="chpw-sidebar-title">Bảo mật tài khoản</p>

          {user && (
            <>
              <div className="chpw-sidebar-section">
                <span className="chpw-sidebar-label">Tài khoản</span>
                <span className="chpw-sidebar-value">{user.email || user.username || '—'}</span>
              </div>

              <div className="chpw-sidebar-section">
                <span className="chpw-sidebar-label">Vai trò</span>
                <span className="chpw-sidebar-badge">
                  <IconShield className="w-3 h-3" />
                  {roleLabel[user.role] || user.role || 'Người dùng'}
                </span>
              </div>
            </>
          )}

          <hr className="chpw-sidebar-rule" />

          <div className="chpw-sidebar-note">
            Sau khi đổi mật khẩu, tất cả phiên đăng nhập cũ sẽ bị thu hồi để bảo vệ tài khoản.
          </div>
        </aside>

        {/* Main panel — form đổi mật khẩu */}
        <main className="chpw-main">
          <h1 className="chpw-main-title">Đổi mật khẩu truy cập</h1>
          <p className="chpw-main-sub">Cập nhật thông tin bảo mật cho tài khoản học vụ.</p>
          <hr className="chpw-main-rule" />

          {/* First-login notice */}
          {user?.isFirstLogin && (
            <div className="chpw-firstlogin-alert" style={{ marginBottom: '20px' }}>
              <div style={{ flex: 1 }}>
                <strong>Yêu cầu bắt buộc khi đăng nhập lần đầu</strong>
                Để bảo vệ hồ sơ sinh viên và bảng điểm, hệ thống yêu cầu thay đổi mật khẩu mặc định trước khi thực hiện các tác vụ học vụ.
              </div>
            </div>
          )}

          {/* Alerts */}
          {error && (
            <div className="chpw-error-alert" style={{ marginBottom: '16px' }} role="alert">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="chpw-success-alert" style={{ marginBottom: '16px' }}>
              <IconCheckCircle className="w-4 h-4 flex-shrink-0" />
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="chpw-form" noValidate>

            {/* Mật khẩu hiện tại */}
            <div>
              <label htmlFor="cpw-old" className="field-label">Mật khẩu hiện tại</label>
              <div className="field-wrap">
                <input
                  id="cpw-old"
                  type={showOldPassword ? 'text' : 'password'}
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Nhập mật khẩu đang sử dụng..."
                  className="field-line"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="field-eye"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  aria-label={showOldPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
                >
                  {showOldPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Mật khẩu mới */}
            <div>
              <label htmlFor="cpw-new" className="field-label">Mật khẩu mới</label>
              <div className="field-wrap">
                <input
                  id="cpw-new"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự..."
                  className="field-line"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="field-eye"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
                >
                  {showNewPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                </button>
              </div>

              {/* Chỉ báo độ mạnh — 5 segment bespoke, không phải bar 3 màu thông thường */}
              {newPassword && (
                <div className={`pw-strength-wrap pw-strength-${strength}`}>
                  <div className="pw-strength-segments" aria-hidden="true">
                    {[1,2,3,4,5].map(i => (
                      <div key={i} className="pw-seg" />
                    ))}
                  </div>
                  <div className="pw-strength-meta">
                    <span className="pw-strength-label" aria-live="polite">
                      {strengthLabels[strength]}
                    </span>
                    <span className="pw-strength-hint">
                      {strengthHints[strength]}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Xác nhận mật khẩu mới */}
            <div>
              <label htmlFor="cpw-confirm" className="field-label">Xác nhận mật khẩu mới</label>
              <div className="field-wrap">
                <input
                  id="cpw-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại chính xác mật khẩu mới..."
                  className={`field-line${confirmPassword && !isMatching ? ' is-error' : isMatching ? ' is-ok' : ''}`}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="field-eye"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
                >
                  {showConfirmPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Checklist điều kiện — không phải block tĩnh, cập nhật live */}
            <div className="pw-checklist" aria-label="Tiêu chuẩn an toàn mật khẩu">
              <div className={`pw-check-item${isMinLength ? ' is-met' : ''}`}>
                <span className="pw-check-dot" />
                Độ dài từ 6 ký tự trở lên
              </div>
              <div className={`pw-check-item${isMatching ? ' is-met' : ''}`}>
                <span className="pw-check-dot" />
                Hai trường mật khẩu mới khớp hoàn toàn
              </div>
              <div className={`pw-check-item${isDifferentFromOld ? ' is-met' : ''}`}>
                <span className="pw-check-dot" />
                Khác với mật khẩu hiện tại
              </div>
            </div>

            {/* Actions */}
            <div className="chpw-form-actions">
              <button
                type="button"
                onClick={handleBack}
                className="auth-btn-ghost"
              >
                <IconArrowLeft className="w-3.5 h-3.5" />
                Quay lại
              </button>
              <button
                type="submit"
                disabled={loading}
                className="auth-btn-primary"
              >
                {loading ? (
                  <>
                    <span className="btn-loading-bar" />
                    Đang cập nhật...
                  </>
                ) : (
                  <>
                    <IconKey className="w-4 h-4" />
                    Cập nhật mật khẩu
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Đăng xuất nếu bị kẹt first-login */}
          {user?.isFirstLogin && (
            <div className="chpw-logout-row">
              Muốn chuyển sang tài khoản khác?
              <button
                type="button"
                className="chpw-logout-btn"
                onClick={() => { logout(); navigate('/login'); }}
              >
                Đăng xuất ngay
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ChangePassword;
