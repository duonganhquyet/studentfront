import React from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { IconBuilding, IconShield, IconKey, IconLogOut, IconFileText, IconUsers } from '../components/Icons';

export const SuperAdminLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Tổng quan Hệ thống', path: '/superadmin', icon: IconShield },
    { label: 'Quản lý Trường học', path: '/superadmin/schools', icon: IconBuilding },
    { label: 'Nhật ký Hệ thống', path: '/superadmin/audit-logs', icon: IconFileText },
    { label: 'Đổi mật khẩu', path: '/change-password', icon: IconKey },
  ];

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100 font-sans">
      {/* Sidebar */}
      <aside className="w-64 glass-panel border-r border-slate-800 flex flex-col justify-between p-4 z-20">
        <div>
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 px-3 py-4 mb-6 border-b border-slate-800">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 shadow-lg shadow-indigo-500/30">
              <IconShield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">MultiSchool Core</h2>
              <span className="text-[10px] font-semibold text-indigo-400 uppercase tracking-widest">SuperAdmin</span>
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
                      ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-600/30 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Info & Logout */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <p className="text-xs font-semibold text-white truncate">{user?.email}</p>
            <span className="text-[10px] text-slate-400">Quyền: Quản trị Hệ thống</span>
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
        {/* Top Header */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md px-8 flex items-center justify-between z-10">
          <div className="flex items-center space-x-3">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h1 className="text-sm font-medium text-slate-300">Hệ thống Đa trường - Quyền Tối cao (SuperAdmin)</h1>
          </div>
          <div className="text-xs font-mono text-slate-500">
            Node: Master-Server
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
