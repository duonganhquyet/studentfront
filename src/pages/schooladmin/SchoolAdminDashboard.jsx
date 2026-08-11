import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { useSchool } from '../../hooks/useSchool';
import { StatCard } from '../../components/StatCard';
import { IconBuilding, IconUsers, IconScan, IconTag, IconRefresh, IconFileText } from '../../components/Icons';
import { Link } from 'react-router-dom';

export const SchoolAdminDashboard = () => {
  const { currentSchool } = useSchool();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await dashboardService.getSchoolAdminDashboard();
      setData(result);
    } catch (err) {
      console.error('Lỗi tải Dashboard SchoolAdmin:', err);
      setError(err.response?.data?.message || 'Không thể lấy thông tin thống kê trường học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-teal-500/20 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl" />
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-teal-400">School Governance Portal</span>
          <h1 className="text-2xl font-bold text-white mt-1">
            Bảng Quản Trị: {currentSchool?.name || 'Đang tải...'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">Quản lý toàn bộ thông tin sinh viên, hồ sơ CCCD, duyệt yêu cầu và nhật ký</p>
        </div>
        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-colors"
        >
          <IconRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Tổng Sinh viên"
          value={data?.totalStudents ?? 0}
          icon={IconUsers}
          subtitle="Sinh viên đăng ký thuộc trường"
          gradient="from-teal-500/20 to-emerald-500/20"
          borderColor="border-teal-500/30"
        />
        <StatCard
          title="Sinh viên Đang học"
          value={data?.studyingStudents ?? 0}
          icon={IconBuilding}
          subtitle="Trạng thái Studying"
          gradient="from-indigo-500/20 to-blue-500/20"
          borderColor="border-indigo-500/30"
        />
        <StatCard
          title="Duyệt Sửa CCCD Chờ xử lý"
          value={data?.pendingEditRequests ?? 0}
          icon={IconScan}
          subtitle="Yêu cầu mở khóa chỉnh sửa"
          gradient="from-amber-500/20 to-orange-500/20"
          borderColor="border-amber-500/30"
        />
        <StatCard
          title="Minh chứng Chờ duyệt"
          value={data?.pendingSpecialRegistrations ?? 0}
          icon={IconTag}
          subtitle="Đối tượng ưu đãi đặc biệt"
          gradient="from-purple-500/20 to-pink-500/20"
          borderColor="border-purple-500/30"
        />
      </div>

      {/* Quick Access Modules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/schooladmin/students"
          className="glass-card p-6 rounded-3xl border border-slate-800 hover:border-teal-500/40 transition-all flex flex-col justify-between group"
        >
          <div>
            <div className="p-3 rounded-2xl bg-teal-500/10 text-teal-400 w-fit mb-4 group-hover:scale-110 transition-transform">
              <IconUsers className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Quản lý Sinh viên</h3>
            <p className="text-xs text-slate-400 mt-1">Thêm mới sinh viên, đổi trạng thái (Thôi học, Tạm dừng), sửa Hồ sơ & Liên hệ</p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 text-xs font-semibold text-teal-400 flex items-center justify-between">
            <span>Truy cập Quản lý</span>
            <span>➔</span>
          </div>
        </Link>

        <Link
          to="/schooladmin/edit-requests"
          className="glass-card p-6 rounded-3xl border border-slate-800 hover:border-amber-500/40 transition-all flex flex-col justify-between group"
        >
          <div>
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-400 w-fit mb-4 group-hover:scale-110 transition-transform">
              <IconScan className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Duyệt Yêu Cầu Sửa CCCD</h3>
            <p className="text-xs text-slate-400 mt-1">Xem và duyệt các yêu cầu thay đổi dữ liệu nhân khẩu học đã khóa sau OCR</p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 text-xs font-semibold text-amber-400 flex items-center justify-between">
            <span>Duyệt Yêu Cầu</span>
            <span>➔</span>
          </div>
        </Link>

        <Link
          to="/schooladmin/special-categories"
          className="glass-card p-6 rounded-3xl border border-slate-800 hover:border-purple-500/40 transition-all flex flex-col justify-between group"
        >
          <div>
            <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400 w-fit mb-4 group-hover:scale-110 transition-transform">
              <IconTag className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Cấu hình & Duyệt Ưu đãi</h3>
            <p className="text-xs text-slate-400 mt-1">Thiết lập danh mục đối tượng đặc biệt (Hộ nghèo, Khuyết tật...) và duyệt minh chứng</p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 text-xs font-semibold text-purple-400 flex items-center justify-between">
            <span>Quản lý Ưu đãi</span>
            <span>➔</span>
          </div>
        </Link>
      </div>
    </div>
  );
};
