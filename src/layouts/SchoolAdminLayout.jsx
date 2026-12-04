import React, { useState, useEffect } from 'react';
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
  IconBookOpen,
  IconUserCheck,
  IconChartBar,
  IconMenu,
  IconX,
  IconChevronRight,
} from '../components/Icons';

export const SchoolAdminLayout = () => {
  const { user, logout } = useAuth();
  const { currentSchool, loading: schoolLoading } = useSchool();
  const location = useLocation();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [currentSchool?.logoUrl]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navGroups = [
    {
      groupName: 'TỔNG QUAN',
      items: [
        { label: 'Bảng điều khiển', path: '/schooladmin', icon: IconBuilding },
        { label: 'Thống kê', path: '/schooladmin/statistics', icon: IconChartBar },
      ],
    },
    {
      groupName: 'ĐÀO TẠO & GIẢNG VIÊN',
      items: [
        { label: 'Ngành & Môn học', path: '/schooladmin/subjects', icon: IconBookOpen },
        { label: 'Giảng viên & Phân công', path: '/schooladmin/teachers', icon: IconUserCheck },
        { label: 'Quản lý Điểm & Đợt học kỳ', path: '/schooladmin/grades', icon: IconChartBar },
        { label: 'Duyệt Phúc khảo Điểm', path: '/schooladmin/grade-appeals', icon: IconFileText },
      ],
    },
    {
      groupName: 'QUẢN LÝ SINH VIÊN',
      items: [
        { label: 'Hồ sơ Sinh viên', path: '/schooladmin/students', icon: IconUsers },
        { label: 'Quản lý Lớp trưởng', path: '/schooladmin/class-monitors', icon: IconUserCheck },
        { label: 'Duyệt sửa CCCD & Hồ sơ', path: '/schooladmin/edit-requests', icon: IconScan },
        { label: 'Đối tượng Chính sách', path: '/schooladmin/special-categories', icon: IconTag },
      ],
    },
    {
      groupName: 'DỊCH VỤ HÀNH CHÍNH',
      items: [
        { label: 'Xử lý Cấp giấy tờ', path: '/schooladmin/paper-requests', icon: IconFileText },
      ],
    },
    {
      groupName: 'HỆ THỐNG & BẢO MẬT',
      items: [
        { label: 'Nhật ký Hoạt động', path: '/schooladmin/audit-logs', icon: IconFileText },
        { label: 'Đổi mật khẩu', path: '/change-password', icon: IconKey },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const activeItem = allItems.find((i) => i.path === location.pathname) || allItems[0];
  const activeGroup = navGroups.find((g) => g.items.some((i) => i.path === location.pathname));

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
            <Link to="/schooladmin" className="flex items-center space-x-3 min-w-0">
              {currentSchool?.logoUrl && !imgError ? (
                <img
                  src={getImageUrl(currentSchool.logoUrl)}
                  alt={currentSchool.schoolName}
                  className="w-9 h-9 rounded-xl object-cover border border-blue-400/30 bg-slate-900 shrink-0"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-[#1E3A8A] border border-blue-400/30 flex items-center justify-center font-bold text-white text-sm shadow-md shrink-0">
                  {currentSchool?.schoolCode ? currentSchool.schoolCode.substring(0, 2).toUpperCase() : 'QL'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-xs font-bold text-white truncate leading-tight">
                  {schoolLoading ? 'Đang tải...' : (currentSchool?.schoolName || 'Cổng Quản Trị')}
                </h2>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                  <span className="text-[10px] font-semibold text-blue-300 uppercase tracking-wider">
                    Quản Trị Đào Tạo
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

          {/* Nav Items List */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-scrollbar">
            {navGroups.map((group) => (
              <div key={group.groupName} className="space-y-1">
                <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {group.groupName}
                </p>
                {group.items.map((item) => {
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
            ))}
          </div>

          {/* User Info & Logout Footer */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/50">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-semibold text-white truncate">{user?.email}</p>
                <p className="text-[10px] text-blue-300 font-medium">Phòng Đào Tạo & CTSV</p>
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
        {/* Top Bar with Dynamic Breadcrumbs & Role Security Status */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              title="Mở menu điều hướng"
            >
              <IconMenu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 text-xs min-w-0">
              <Link
                to="/schooladmin"
                className="font-semibold text-slate-500 hover:text-[#1E3A8A] hidden sm:inline truncate max-w-[180px]"
              >
                {currentSchool?.schoolName || 'Quản Trị Trường'}
              </Link>
              {activeGroup && (
                <>
                  <IconChevronRight className="w-3.5 h-3.5 text-slate-400 hidden md:inline shrink-0" />
                  <span className="text-slate-500 hidden md:inline truncate">
                    {activeGroup.groupName}
                  </span>
                </>
              )}
              <IconChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
              <span className="font-bold text-[#1E3A8A] truncate">
                {activeItem?.label || 'Bảng điều khiển'}
              </span>
            </nav>
          </div>

          <div className="flex items-center space-x-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>SSL Bảo mật</span>
            </span>
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-blue-50 text-[#1E3A8A] border border-blue-200">
              SchoolAdmin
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
export default SchoolAdminLayout;
