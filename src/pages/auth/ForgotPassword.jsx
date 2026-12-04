import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import {
  IconKey,
  IconEye,
  IconEyeOff,
  IconArrowLeft,
  IconCheckCircle,
} from '../../components/Icons';

export const ForgotPassword = () => {
  // ── State — không thay đổi ───────────────────────────────────────────
  const [step, setStep] = useState(1);
  const [emailOrCode, setEmailOrCode] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const navigate = useNavigate();

  // ── Logic — không thay đổi ───────────────────────────────────────────
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg(''); setLoading(true);
    try {
      const res = await authService.forgotPassword(emailOrCode);
      setSuccessMsg(res.message || 'Mã xác nhận 6 chữ số đã được gửi tới hòm thư điện tử.');
      setStep(2);
    } catch (err) {
      console.error('Lỗi yêu cầu OTP:', err);
      setError(err.response?.data?.message || err.message || 'Không thể gửi mã xác nhận. Vui lòng kiểm tra lại thông tin.');
    } finally { setLoading(false); }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMsg('');
    if (newPassword.length < 6)           { setError('Mật khẩu mới phải có ít nhất 6 ký tự.'); return; }
    if (newPassword !== confirmPassword)  { setError('Mật khẩu xác nhận không trùng khớp.'); return; }
    if (otp.trim().length !== 6)          { setError('Mã OTP bao gồm đúng 6 chữ số.'); return; }
    setLoading(true);
    try {
      const res = await authService.resetPassword(emailOrCode, otp.trim(), newPassword);
      setSuccessMsg(res.message || 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.');
      setResetDone(true);
    } catch (err) {
      console.error('Lỗi đặt lại mật khẩu:', err);
      setError(err.response?.data?.message || err.message || 'Đặt lại mật khẩu thất bại. Vui lòng kiểm tra mã OTP.');
    } finally { setLoading(false); }
  };
  // ────────────────────────────────────────────────────────────────────

  // Label hiển thị step
  const stepLabels = ['Xác minh tài khoản', 'Xác nhận & Đặt lại'];

  return (
    <div className="forgot-page">

      {/* Topbar — back button + breadcrumb */}
      <div className="forgot-topbar">
        <Link to="/login" className="forgot-back-btn">
          <IconArrowLeft className="w-3.5 h-3.5" />
          Trở về đăng nhập
        </Link>
        <span className="forgot-topbar-divider">/</span>
        <span className="forgot-topbar-title">Khôi phục mật khẩu</span>
      </div>

      {/* Body */}
      <div className="forgot-body">
        <div className="forgot-panel">

          {/* Stepper §01 / §02 — document section, không phải vòng tròn số */}
          <div className="forgot-stepper" aria-label="Tiến trình">
            {stepLabels.map((label, i) => {
              const n = i + 1;
              const isActive = step === n;
              const isDone   = step > n || resetDone;
              return (
                <React.Fragment key={n}>
                  <div className="forgot-step">
                    <span className={`forgot-step-num${isActive ? ' is-active' : isDone ? ' is-done' : ''}`}>
                      §0{n}
                    </span>
                    <div className={`forgot-step-bar${isActive ? ' is-active' : isDone ? ' is-done' : ''}`} />
                    <span className={`forgot-step-label${isActive ? ' is-active' : isDone ? ' is-done' : ''}`}>
                      {label}
                    </span>
                  </div>
                  {i < stepLabels.length - 1 && (
                    <div className="forgot-step-connector" />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Heading — thay đổi theo step */}
          <div>
            {resetDone ? (
              <>
                <h1 className="forgot-heading">Mật khẩu đã được cập nhật</h1>
                <p className="forgot-subheading">
                  Các phiên đăng nhập cũ đã được thu hồi. Bạn có thể đăng nhập ngay với mật khẩu mới.
                </p>
              </>
            ) : step === 1 ? (
              <>
                <h1 className="forgot-heading">Xác minh tài khoản</h1>
                <p className="forgot-subheading">
                  Nhập Email hoặc MSSV đã đăng ký — hệ thống sẽ gửi mã bảo mật 6 số đến hòm thư của bạn.
                </p>
              </>
            ) : (
              <>
                <h1 className="forgot-heading">Xác nhận &amp; Đặt lại</h1>
                <p className="forgot-subheading">
                  Nhập mã 6 chữ số từ email và thiết lập mật khẩu mới.
                </p>
              </>
            )}
          </div>

          {/* Nội dung theo trạng thái */}
          {resetDone ? (
            /* Trạng thái hoàn thành — không phải chỉ đổi text */
            <div className="forgot-done-panel auth-done-enter">
              <div className="forgot-done-check">
                <IconCheckCircle className="w-6 h-6" />
              </div>
              <h2 className="forgot-done-title">Mật Khẩu Đã Được Cập Nhật Thành Công</h2>
              <p className="forgot-done-body">
                Các phiên đăng nhập trước đây đã được thu hồi bảo mật. Sử dụng mật khẩu mới để đăng nhập ngay bây giờ.
              </p>
              {successMsg && (
                <p style={{ fontSize: '12px', color: 'var(--notary-teal)' }}>{successMsg}</p>
              )}
              <button
                onClick={() => navigate('/login')}
                className="auth-btn-primary"
                style={{ marginTop: '4px' }}
              >
                Đăng nhập với mật khẩu mới
              </button>
            </div>

          ) : step === 1 ? (
            /* STEP 1: Gửi OTP */
            <form onSubmit={handleRequestOtp} className="forgot-content auth-step-enter" noValidate>

              {/* Lỗi */}
              {error && (
                <p className="field-error-msg" role="alert">{error}</p>
              )}

              <div>
                <label htmlFor="fp-email" className="field-label">
                  Địa chỉ Email hoặc MSSV liên kết
                </label>
                <input
                  id="fp-email"
                  type="text"
                  required
                  value={emailOrCode}
                  onChange={(e) => setEmailOrCode(e.target.value)}
                  placeholder="Nhập email học vụ hoặc MSSV..."
                  className="field-line academic-tabular"
                  autoComplete="username"
                />
                <p style={{ fontSize: '11.5px', color: 'var(--ink-subtle)', marginTop: '5px' }}>
                  Hệ thống sẽ tra cứu và gửi mã bảo mật 6 số đến hòm thư đã đăng ký.
                </p>
              </div>

              <div className="forgot-form-actions">
                <Link to="/login" className="auth-btn-ghost">
                  <IconArrowLeft className="w-3.5 h-3.5" />
                  Quay lại
                </Link>
                <button type="submit" disabled={loading} className="auth-btn-primary">
                  {loading ? (
                    <>
                      <span className="btn-loading-bar" />
                      Đang gửi...
                    </>
                  ) : 'Gửi mã xác thực OTP'}
                </button>
              </div>
            </form>

          ) : (
            /* STEP 2: Nhập OTP + mật khẩu mới */
            <form onSubmit={handleResetPassword} className="forgot-content auth-step-enter" noValidate>

              {/* Thông báo đã gửi — không chỉ là text đổi */}
              {successMsg && (
                <div className="forgot-acknowledged">
                  <div className="forgot-ack-icon">✓</div>
                  <div>
                    <div className="forgot-ack-label">Yêu cầu đã được ghi nhận</div>
                    <div className="forgot-ack-body">
                      Mã xác thực 6 chữ số đã gửi tới:{' '}
                      <span className="forgot-ack-email">{emailOrCode}</span>
                      <br />
                      Mã có hiệu lực trong 15 phút.
                    </div>
                  </div>
                </div>
              )}

              {/* Lỗi */}
              {error && (
                <p className="field-error-msg" role="alert">{error}</p>
              )}

              {/* Tài khoản */}
              <div>
                <label htmlFor="fp-account" className="field-label">Tài khoản đang khôi phục</label>
                <input
                  id="fp-account"
                  type="text"
                  required
                  value={emailOrCode}
                  onChange={(e) => setEmailOrCode(e.target.value)}
                  className="field-line academic-tabular"
                  style={{ color: 'var(--ink-subtle)' }}
                />
              </div>

              {/* OTP input — lớn, tập trung */}
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label htmlFor="fp-otp" className="field-label">
                    Mã xác thực OTP (6 chữ số)
                  </label>
                  <button
                    type="button"
                    onClick={() => { setStep(1); setError(''); setSuccessMsg(''); }}
                    style={{ fontSize: '11px', fontWeight: 600, color: 'var(--heritage-navy)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    Gửi lại mã?
                  </button>
                </div>
                <input
                  id="fp-otp"
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="otp-input"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                />
              </div>

              {/* Mật khẩu mới */}
              <div>
                <label htmlFor="fp-new-pw" className="field-label">Mật khẩu mới</label>
                <div className="field-wrap">
                  <input
                    id="fp-new-pw"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự..."
                    className="field-line"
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
              </div>

              {/* Xác nhận mật khẩu */}
              <div>
                <label htmlFor="fp-confirm-pw" className="field-label">Xác nhận mật khẩu mới</label>
                <div className="field-wrap">
                  <input
                    id="fp-confirm-pw"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại chính xác mật khẩu mới..."
                    className={`field-line${confirmPassword && newPassword !== confirmPassword ? ' is-error' : confirmPassword && newPassword === confirmPassword ? ' is-ok' : ''}`}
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

              <div className="forgot-form-actions">
                <button
                  type="button"
                  onClick={() => { setStep(1); setError(''); }}
                  className="auth-btn-ghost"
                >
                  <IconArrowLeft className="w-3.5 h-3.5" />
                  Bước trước
                </button>
                <button type="submit" disabled={loading} className="auth-btn-primary">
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
          )}

          {/* Footer note */}
          {!resetDone && (
            <div className="forgot-footer-note">
              Đã nhớ mật khẩu?{' '}
              <Link to="/login">Đăng nhập ngay</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
