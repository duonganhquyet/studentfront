import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSchool } from '../hooks/useSchool';
import { getImageUrl } from '../utils/formatters';
import {
  IconUserCheck,
  IconUsers,
  IconUpload,
  IconTag,
  IconFileText,
  IconKey,
  IconLogOut,
  IconChartBar,
  IconScan,
  IconMenu,
  IconX,
  IconGraduationCap,
  IconChevronRight,
  IconShield,
} from '../components/Icons';

export const StudentLayout = () => {
  const { user, logout } = useAuth();
  const { currentSchool, loading: schoolLoading } = useSchool();
  const location = useLocation();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const studentNav = [
    { label: 'Tổng quan Học tập', path: '/student', icon: IconUserCheck },
    { label: 'Bảng điểm & GPA', path: '/student/grades', icon: IconChartBar },
    { label: 'Hồ sơ Cá nhân', path: '/student/profile', icon: IconUsers },
    { label: 'Xác thực CCCD (OCR)', path: '/student/ocr-identity', icon: IconScan },
    { label: 'Hồ sơ & Tài liệu', path: '/student/documents', icon: IconUpload },
    { label: 'Yêu cầu Cấp giấy tờ', path: '/student/paper-requests', icon: IconFileText },
    { label: 'Đăng ký Ưu đãi', path: '/student/special-categories', icon: IconTag },
    { label: 'Đổi mật khẩu', path: '/change-password', icon: IconKey },
  ];

  const studentCode = user?.studentCode || 'Sinh viên';
  const activeNav = studentNav.find((n) => n.path === location.pathname) || studentNav[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: School Logo & Portal Title */}
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                title="Mở menu điều hướng"
              >
                <IconMenu className="w-5 h-5" />
              </button>

              <Link to="/student" className="flex items-center space-x-3 group">
                {currentSchool?.logoUrl && !imgError ? (
                  <img
                    src={getImageUrl(currentSchool.logoUrl)}
                    alt={currentSchool.schoolName}
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-50"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#1E3A8A] flex items-center justify-center font-bold text-white text-base shadow-xs">
                    <IconGraduationCap className="w-6 h-6 text-white" />
                  </div>
                )}
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[11px] font-bold tracking-wider text-[#1E3A8A] uppercase">
                      Cổng Thông Tin Học Vụ
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#1E3A8A] border border-blue-200">
                      Sinh Viên
                    </span>
                  </div>
                  <h1 className="text-sm font-bold text-slate-900 group-hover:text-[#1E3A8A] transition-colors truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                    {schoolLoading ? 'Đang tải...' : (currentSchool?.schoolName || 'Đại học Quốc gia')}
                  </h1>
                </div>
              </Link>
            </div>

            {/* Right: Student Profile badge & Logout */}
            <div className="flex items-center space-x-3">
              <div className="hidden sm:flex flex-col text-right">
                <div className="flex items-center space-x-1.5 justify-end">
                  <span className="text-xs font-bold academic-tabular bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200 text-slate-900">
                    MSSV: {studentCode}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 truncate max-w-[180px] mt-0.5">
                  {user?.email}
                </span>
              </div>

              <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1E3A8A] font-bold text-xs shadow-2xs academic-tabular">
                {studentCode.substring(0, 2).toUpperCase()}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                title="Đăng xuất khỏi hệ thống"
              >
                <IconLogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Menu chức năng sinh viên"
            className="hidden lg:flex items-center space-x-1 py-1.5 overflow-x-auto border-t border-slate-100"
          >
            {studentNav.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#1E3A8A] text-white font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Context Breadcrumb & Security Bar */}
        <div className="bg-slate-50 border-t border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-xs">
            <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 min-w-0">
              <Link to="/student" className="text-slate-500 hover:text-[#1E3A8A] font-medium">
                Cổng Sinh Viên
              </Link>
              <IconChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-bold text-[#1E3A8A] truncate">
                {activeNav?.label || 'Tổng quan Học tập'}
              </span>
            </nav>

            <div className="hidden sm:flex items-center space-x-2 text-[11px] text-slate-500">
              <IconShield className="w-3.5 h-3.5 text-emerald-600" />
              <span>Kết nối bảo mật SSL/TLS · Dữ liệu lưu chiểu chính thức</span>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-200 p-5 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
                <div className="flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#1E3A8A] flex items-center justify-center font-bold text-white text-sm">
                    <IconGraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Menu Học Vụ</h3>
                    <p className="text-[10px] text-[#1E3A8A] academic-tabular font-semibold">
                      MSSV: {studentCode}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <IconX className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1">
                {studentNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-[#1E3A8A] text-white font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors border border-rose-200 cursor-pointer"
              >
                <IconLogOut className="w-4 h-4" />
                <span>Đăng xuất khỏi hệ thống</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-3.5 text-center text-xs text-slate-500">
        <p>
          © {new Date().getFullYear()} {currentSchool?.schoolName || 'Hệ thống Quản lý Học vụ'} — Cổng Thông Tin Sinh Viên Chuẩn Hóa
        </p>
      </footer>
    </div>
  );
};
export default StudentLayout;
