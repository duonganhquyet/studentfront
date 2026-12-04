import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import {
  IconEye,
  IconEyeOff,
  IconGraduationCap,
  IconCheckCircle,
  IconUser,
  IconMail,
  IconBookOpen,
  IconShield,
  IconLock,
  IconArrowLeft,
} from '../../components/Icons';

export const Register = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    studentCode: '',
    email: '',
    password: '',
    confirmPassword: '',
    facultyName: 'Công nghệ Thông tin',
    className: 'CNTT-K22',
    schoolId: '',
  });

  const [schools, setSchools] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        const list = await authService.getPublicSchools();
        if (Array.isArray(list) && list.length > 0) {
          setSchools(list);
          setFormData((prev) => ({ ...prev, schoolId: list[0].id }));
        }
      } catch (err) {
        console.warn('Không thể tải danh sách trường:', err);
      }
    };
    fetchSchools();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (formData.password.length < 6) {
      setError('Mật khẩu phải chứa ít nhất 6 ký tự.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        studentCode: formData.studentCode.trim().toUpperCase(),
        email: formData.email.trim(),
        password: formData.password,
        facultyName: formData.facultyName.trim(),
        className: formData.className.trim(),
        schoolId: formData.schoolId ? parseInt(formData.schoolId, 10) : undefined,
      };

      const res = await authService.register(payload);
      setSuccessMsg(res.message || 'Đăng ký hồ sơ sinh viên thành công! Đang chuyển hướng...');

      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      console.error('Lỗi đăng ký:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message ||
          err.message ||
          'Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-page">
      {/* Topbar — back button + breadcrumb */}
      <div className="forgot-topbar justify-between">
        <div className="flex items-center gap-3.5">
          <Link to="/login" className="forgot-back-btn">
            <IconArrowLeft className="w-3.5 h-3.5" />
            Trở về đăng nhập
          </Link>
          <span className="forgot-topbar-divider">/</span>
          <span className="forgot-topbar-title">Đăng ký Hồ sơ Tân Sinh viên</span>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
          <IconLock className="w-3 h-3" />
          <span>Cổng Tiếp Nhận Hồ Sơ Bảo Mật</span>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="forgot-body">
        <div className="forgot-panel max-w-xl">
          {/* Title & Docket Header */}
          <div className="border-b border-slate-200 pb-4 mb-5">
            <span className="inline-block px-2.5 py-0.5 rounded bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[10px] font-bold uppercase tracking-wider mb-2">
              Thủ Tục Nhập Học Trực Tuyến
            </span>
            <h1 className="forgot-heading">Đăng Ký Hồ Sơ Sinh Viên</h1>
            <p className="forgot-subheading">
              Khai báo thông tin định danh tân sinh viên để khởi tạo hồ sơ học vụ điện tử chính thức.
            </p>
          </div>

          {/* Error and Success Alerts */}
          {error && (
            <div className="mb-4 p-3.5 rounded-lg bg-rose-50 border-l-4 border-rose-600 border border-rose-200 text-rose-800 text-xs leading-relaxed flex items-start space-x-2.5">
              <span className="font-bold text-rose-600 text-sm">!</span>
              <span className="flex-1 font-medium">{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-lg bg-emerald-50 border-l-4 border-emerald-600 border border-emerald-200 text-emerald-800 text-xs leading-relaxed flex items-start space-x-2.5">
              <IconCheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="flex-1 font-medium">{successMsg}</span>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* SECTION 1: IDENTITY */}
            <div className="space-y-3.5">
              <div className="text-[11px] font-bold text-[#1E3A8A] uppercase tracking-wider flex items-center space-x-2 pb-1.5 border-b border-slate-200">
                <span className="w-5 h-5 rounded-full bg-[#1E3A8A] text-white inline-flex items-center justify-center text-[10px]">
                  1
                </span>
                <span>Thông Tin Định Danh &amp; Đơn Vị Đào Tạo</span>
              </div>

              <div>
                <label className="field-label">
                  Họ và tên đầy đủ <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <IconUser className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="NGUYỄN VĂN AN"
                    className="input-academic w-full pl-10 uppercase font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="field-label">
                    Mã số sinh viên (MSSV) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <IconShield className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      name="studentCode"
                      value={formData.studentCode}
                      onChange={handleChange}
                      placeholder="SV2026001"
                      className="input-academic w-full pl-10 academic-tabular uppercase font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label">
                    Email học vụ liên hệ <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <IconMail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      required
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="sinhvien@academic.edu.vn"
                      className="input-academic w-full pl-10 academic-tabular"
                    />
                  </div>
                </div>
              </div>

              {schools.length > 1 && (
                <div>
                  <label className="field-label">Cơ sở Trường trực thuộc</label>
                  <select
                    name="schoolId"
                    value={formData.schoolId}
                    onChange={handleChange}
                    className="input-academic w-full text-xs font-medium"
                  >
                    {schools.map((sch) => (
                      <option key={sch.id} value={sch.id}>
                        {sch.schoolName} ({sch.schoolCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="field-label">Khoa / Ngành đào tạo</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <IconBookOpen className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      name="facultyName"
                      value={formData.facultyName}
                      onChange={handleChange}
                      placeholder="Công nghệ Thông tin"
                      className="input-academic w-full pl-10 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label">Lớp sinh hoạt</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <IconGraduationCap className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      name="className"
                      value={formData.className}
                      onChange={handleChange}
                      placeholder="CNTT-K22"
                      className="input-academic w-full pl-10 academic-tabular text-xs font-semibold"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: PASSWORD */}
            <div className="space-y-3.5 pt-1">
              <div className="text-[11px] font-bold text-[#1E3A8A] uppercase tracking-wider flex items-center space-x-2 pb-1.5 border-b border-slate-200">
                <span className="w-5 h-5 rounded-full bg-[#1E3A8A] text-white inline-flex items-center justify-center text-[10px]">
                  2
                </span>
                <span>Thiết Lập Mật Khẩu Bảo Mật</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="field-label">
                    Mật khẩu <span className="text-rose-500">*</span>
                  </label>
                  <div className="field-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Tối thiểu 6 ký tự"
                      className="field-line"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="field-eye"
                      title={showPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
                    >
                      {showPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="field-label">
                    Xác nhận mật khẩu <span className="text-rose-500">*</span>
                  </label>
                  <div className="field-wrap">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Nhập lại mật khẩu"
                      className="field-line"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="field-eye"
                      title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
                    >
                      {showConfirmPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="forgot-form-actions pt-2">
              <Link to="/login" className="auth-btn-ghost">
                <IconArrowLeft className="w-3.5 h-3.5" />
                Hủy &amp; Quay lại
              </Link>
              <button type="submit" disabled={loading} className="auth-btn-primary">
                {loading ? (
                  <>
                    <span className="btn-loading-bar" />
                    Đang khởi tạo hồ sơ...
                  </>
                ) : (
                  <>
                    <IconGraduationCap className="w-4 h-4" />
                    Xác nhận đăng ký hồ sơ
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Footer Return to Login */}
          <div className="forgot-footer-note">
            Đã có tài khoản học vụ chính thức?{' '}
            <Link to="/login" className="font-bold text-[#1E3A8A] hover:underline">
              Đăng nhập ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
