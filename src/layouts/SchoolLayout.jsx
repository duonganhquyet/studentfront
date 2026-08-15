import React from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSchool } from '../hooks/useSchool';
import { getImageUrl } from '../utils/formatters';
import {
  IconBuilding,
  IconUsers,
  IconFileText,
  IconKey,
  IconLogOut,
  IconScan,
  IconTag,
  IconUserCheck,
  IconUpload,
} from '../components/Icons';

export const SchoolLayout = () => {
  const { user, logout } = useAuth();
  const { currentSchool, loading: schoolLoading } = useSchool();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isSchoolAdmin = user?.role === 'SchoolAdmin';

  const schoolAdminNav = [
    { label: 'Tổng quan Trường', path: '/schooladmin', icon: IconBuilding },
    { label: 'Quản lý Sinh viên', path: '/schooladmin/students', icon: IconUsers },
    { label: 'Duyệt sửa thông tin hồ sơ sinh viên', path: '/schooladmin/edit-requests', icon: IconScan },
    { label: 'Đối tượng Đặc biệt', path: '/schooladmin/special-categories', icon: IconTag },
    { label: 'Quản lý Cấp giấy tờ', path: '/schooladmin/paper-requests', icon: IconFileText },
    { label: 'Nhật ký Hoạt động', path: '/schooladmin/audit-logs', icon: IconFileText },
    { label: 'Đổi mật khẩu', path: '/change-password', icon: IconKey },
  ];

  const studentNav = [
    { label: 'Trang cá nhân Sinh viên', path: '/student', icon: IconUserCheck },
    { label: 'Hồ sơ Cá nhân & Biểu mẫu', path: '/student/profile', icon: IconUsers },
    { label: 'Tài liệu Vật lý Upload', path: '/student/documents', icon: IconUpload },
    { label: 'Đăng ký Ưu đãi', path: '/student/special-categories', icon: IconTag },
    { label: 'Yêu cầu Cấp giấy tờ', path: '/student/paper-requests', icon: IconFileText },
    { label: 'Đổi mật khẩu', path: '/change-password', icon: IconKey },
  ];

  const navItems = isSchoolAdmin ? schoolAdminNav : studentNav;

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100 font-sans">
      {/* Sidebar */}
      <aside className="w-64 glass-panel border-r border-slate-800 flex flex-col justify-between p-4 z-20">
        <div>
          {/* School Brand / Logo */}
          <div className="flex items-center space-x-3 px-3 py-4 mb-6 border-b border-slate-800">
            {currentSchool?.logoUrl ? (
              <img
                src={getImageUrl(currentSchool.logoUrl)}
                alt={currentSchool.name}
                className="w-10 h-10 rounded-xl object-cover border border-slate-700 bg-slate-800 shadow-md"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            ) : (
              <div className="p-2.5 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 shadow-lg shadow-teal-500/20">
                <IconBuilding className="w-6 h-6 text-white" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-white tracking-wide truncate">
                {schoolLoading ? 'Đang tải...' : currentSchool?.name || 'Trường học'}
              </h2>
              <span className="text-[10px] font-semibold text-teal-400 uppercase tracking-widest block truncate">
                {isSchoolAdmin ? 'Quản trị Trường' : 'Portal Sinh viên'}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-lg shadow-teal-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Profile Info & Logout */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="px-3.5 py-2.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
            <p className="text-xs font-medium text-slate-200 truncate" title={user?.email}>
              <span className="text-slate-400">Email:</span> {user?.email}
            </p>
            {!isSchoolAdmin && (
              <p className="text-xs font-mono font-bold text-teal-400 truncate">
                <span>MSSV:</span> {user?.studentCode || 'Đang tải...'}
              </p>
            )}
            <div className="text-[10px] text-purple-400 font-semibold pt-0.5">
              Role: {user?.role}
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
          >
            <IconLogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Dynamic Top Header with School Name */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md px-8 flex items-center justify-between z-10">
          <div className="flex items-center space-x-3">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse" />
            <h1 className="text-sm font-semibold text-slate-200">
              {currentSchool?.name ? `${currentSchool.name} (${currentSchool.code || ''})` : 'Hệ thống Quản lý Học vụ'}
            </h1>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-xs px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-300 border border-teal-500/20">
              Multi-Tenant Mode
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
