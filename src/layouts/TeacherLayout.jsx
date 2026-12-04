import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSchool } from '../hooks/useSchool';
import { getImageUrl } from '../utils/formatters';
import {
  IconBookOpen,
  IconChartBar,
  IconKey,
  IconLogOut,
  IconMenu,
  IconX,
  IconGraduationCap,
  IconChevronRight,
} from '../components/Icons';

export const TeacherLayout = () => {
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

  const navItems = [
    { label: 'Phân công & Lớp phụ trách', path: '/teacher', icon: IconBookOpen },
    { label: 'Thống kê', path: '/teacher/statistics', icon: IconChartBar },
    { label: 'Nhập điểm theo Lớp', path: '/teacher/grades', icon: IconGraduationCap },
    { label: 'Đổi mật khẩu', path: '/change-password', icon: IconKey },
  ];

  const teacherName = user?.fullName || user?.email || 'Giảng viên';
  const teacherCode = user?.teacherCode ? `${user.teacherCode}` : 'GV';
  const activeItem = navItems.find((i) => i.path === location.pathname) || navItems[0];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A] font-sans">
      {/* Mobile Menu Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-30 lg:hidden backdrop-blur-xs"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0F172A] border-r border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Logo & School Header */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <Link to="/teacher" className="flex items-center space-x-3 min-w-0">
              {currentSchool?.logoUrl && !imgError ? (
                <img
                  src={getImageUrl(currentSchool.logoUrl)}
                  alt={currentSchool.schoolName}
                  className="w-9 h-9 rounded-xl object-cover border border-blue-400/30 bg-slate-900 shrink-0"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-[#1E3A8A] border border-blue-400/30 flex items-center justify-center font-bold text-white text-sm shadow-md shrink-0">
                  <IconGraduationCap className="w-5 h-5 text-white" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-xs font-bold text-white truncate leading-tight">
                  {schoolLoading ? 'Đang tải...' : (currentSchool?.schoolName || 'Cổng Giảng Viên')}
                </h2>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-semibold text-blue-300 uppercase tracking-wider">
                    Phân Hệ Giảng Viên
                  </span>
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <IconX className="w-5 h-5" />
            </button>
          </div>

          {/* Teacher Quick Profile */}
          <div className="mx-3 mt-4 p-3 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Cán bộ Giảng dạy
            </div>
            <div className="text-xs font-bold text-white truncate mt-1" title={teacherName}>
              {teacherName}
            </div>
            <div className="inline-block px-2 py-0.5 rounded bg-blue-500/15 border border-blue-400/30 text-[10px] font-mono font-bold text-blue-300 mt-1.5">
              Mã GV: {teacherCode}
            </div>
          </div>

          {/* Nav Items List */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 custom-scrollbar">
            <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              NGHIỆP VỤ GIẢNG DẠY
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-[#2563EB] text-white font-semibold shadow-md shadow-blue-600/25'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* User Info & Logout Footer */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/50">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-semibold text-white truncate">{user?.email}</p>
                <p className="text-[10px] text-blue-300 font-medium">Giảng viên Chuyên môn</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors shrink-0 cursor-pointer"
                title="Đăng xuất khỏi hệ thống"
              >
                <IconLogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#F8FAFC]">
        {/* Top Bar with Dynamic Breadcrumbs */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              title="Mở menu"
            >
              <IconMenu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-xs min-w-0">
              <Link to="/teacher" className="font-semibold text-slate-500 hover:text-[#1E3A8A] hidden sm:inline">
                Cổng Giảng Viên
              </Link>
              <IconChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
              <span className="font-bold text-[#1E3A8A] truncate">
                {activeItem?.label || 'Phân công & Lớp phụ trách'}
              </span>
            </nav>
          </div>

          <div className="flex items-center space-x-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>SSL Bảo mật</span>
            </span>
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-blue-50 text-[#1E3A8A] border border-blue-200 font-mono">
              GV: {teacherCode}
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default TeacherLayout;
