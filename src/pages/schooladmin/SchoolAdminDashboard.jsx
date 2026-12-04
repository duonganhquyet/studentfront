import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { useSchool } from '../../hooks/useSchool';
import {
  IconUsers,
  IconScan,
  IconTag,
  IconRefresh,
  IconFileText,
  IconBookOpen,
  IconUserCheck,
  IconChartBar,
  IconShield,
  IconChevronRight,
} from '../../components/Icons';
import { Link, useNavigate } from 'react-router-dom';

export const SchoolAdminDashboard = () => {
  const { currentSchool } = useSchool();
  const navigate = useNavigate();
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

  const pendingCccd = data?.pendingCccdRequests ?? data?.pendingEditRequests ?? 0;
  const pendingSpecial = data?.pendingSpecialCategories ?? data?.pendingSpecialRegistrations ?? 0;

  const quickModules = [
    {
      title: 'Hồ sơ Sinh viên',
      desc: 'Tạo mới, dán từ Excel (BangDanExcel), in/xuất Excel chuẩn NĐ 30 và quản lý trạng thái học vụ.',
      path: '/schooladmin/students',
      cta: 'Quản lý sinh viên',
      icon: IconUsers,
      iconStyle: 'bg-blue-50 text-[#1E3A8A] border-blue-200',
    },
    {
      title: 'Quản lý Lớp trưởng',
      desc: 'Bổ nhiệm lớp trưởng từng lớp hoặc dán hàng loạt từ bảng dán Excel (Ctrl+V) và in/xuất danh sách.',
      path: '/schooladmin/class-monitors',
      cta: 'Quản lý lớp trưởng',
      icon: IconUserCheck,
      iconStyle: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      title: 'Ngành, Lớp & Môn học',
      desc: 'Thiết lập chuyên ngành, mở lớp hành chính niên khóa và xây dựng khung chương trình đào tạo.',
      path: '/schooladmin/subjects',
      cta: 'Cấu hình đào tạo',
      icon: IconBookOpen,
      iconStyle: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      title: 'Giảng viên & Phân công',
      desc: 'Quản lý danh sách cán bộ giảng viên, phân công môn học - lớp học và điều phối đợt chấm.',
      path: '/schooladmin/teachers',
      cta: 'Phân công giảng dạy',
      icon: IconUserCheck,
      iconStyle: 'bg-teal-50 text-teal-700 border-teal-200',
    },
    {
      title: 'Quản lý Điểm & Đợt Học Kỳ',
      desc: 'Mở/khóa sổ điểm theo học kỳ, nhập điểm trực tiếp hoặc từ file Excel cho từng lớp học phần.',
      path: '/schooladmin/grades',
      cta: 'Quản lý bảng điểm',
      icon: IconChartBar,
      iconStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      title: 'Duyệt Sửa CCCD & Hồ Sơ',
      desc: 'Phê duyệt đơn xin chỉnh sửa thông tin định danh đã khóa OCR và đôn đốc tiến độ nộp hồ sơ.',
      path: '/schooladmin/edit-requests',
      cta: 'Xét duyệt yêu cầu',
      icon: IconScan,
      iconStyle: 'bg-amber-50 text-amber-700 border-amber-200',
      badge: pendingCccd > 0 ? `${pendingCccd} chờ duyệt` : null,
    },
    {
      title: 'Đối tượng Chính sách',
      desc: 'Cấu hình danh mục miễn giảm học phí, trợ cấp xã hội và xét duyệt minh chứng ưu tiên.',
      path: '/schooladmin/special-categories',
      cta: 'Quản lý chính sách',
      icon: IconTag,
      iconStyle: 'bg-purple-50 text-purple-700 border-purple-200',
      badge: pendingSpecial > 0 ? `${pendingSpecial} chờ duyệt` : null,
    },
    {
      title: 'Xử lý Cấp Giấy Tờ',
      desc: 'Tiếp nhận, phê duyệt và hẹn lịch trả kết quả giấy xác nhận sinh viên, hoãn nghĩa vụ quân sự.',
      path: '/schooladmin/paper-requests',
      cta: 'Giải quyết thủ tục',
      icon: IconFileText,
      iconStyle: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      title: 'Nhật ký Hoạt động (Audit)',
      desc: 'Tra cứu lịch sử thay đổi điểm số, hồ sơ sinh viên và xuất báo cáo kiểm toán an toàn.',
      path: '/schooladmin/audit-logs',
      cta: 'Xem nhật ký trường',
      icon: IconShield,
      iconStyle: 'bg-slate-100 text-slate-700 border-slate-300',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* VÙNG 1: HEADER & PRIMARY CTA */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Trung Tâm Điều Hành Đào Tạo &amp; Công Tác Sinh Viên
            </span>
            <h1 className="header-title">
              Bảng Quản Trị: {currentSchool?.schoolName || currentSchool?.name || 'Đang tải...'}
            </h1>
            <p className="header-subtitle">
              Giám sát chỉ số KPI học vụ thời gian thực, xử lý hàng đợi phê duyệt hồ sơ và điều phối phân công giảng dạy.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchDashboard}
              disabled={loading}
              className="btn-sys-secondary"
            >
              <IconRefresh className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới dữ liệu</span>
            </button>
            <Link to="/schooladmin/students" className="btn-sys-primary">
              <IconUsers className="w-4 h-4" />
              <span>Danh sách Sinh viên</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* VÙNG 2: THẺ CHỈ SỐ KPI TRỌNG TÂM (INITIAL VIEWPORT - CLICKABLE) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Thẻ 1: Tổng Sinh viên */}
          <div
            onClick={() => navigate('/schooladmin/students')}
            className="stat-card border-l-4 border-l-[#1E3A8A] flex flex-col justify-between cursor-pointer hover:border-blue-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Tổng Sinh Viên</p>
              <span className="p-2 rounded-lg bg-blue-50 text-[#1E3A8A]">
                <IconUsers className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 academic-tabular leading-tight mt-2">
              {data?.totalStudents ? data.totalStudents.toLocaleString() : '0'}
            </p>
            <p className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
              Toàn bộ hồ sơ sinh viên của trường →
            </p>
          </div>

          {/* Thẻ 2: Sinh viên Đang học */}
          <div
            onClick={() => navigate('/schooladmin/students')}
            className="stat-card border-l-4 border-l-emerald-600 flex flex-col justify-between cursor-pointer hover:border-emerald-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Đang Theo Học</p>
              <span className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <IconUserCheck className="w-4 h-4" />
              </span>
            </div>
            <p className="text-3xl font-extrabold text-emerald-700 academic-tabular leading-tight mt-2">
              {data?.studyingStudents ? data.studyingStudents.toLocaleString() : '0'}
            </p>
            <p className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
              Trạng thái học vụ Studying
            </p>
          </div>

          {/* Thẻ 3: Duyệt Sửa CCCD Chờ xử lý */}
          <div
            onClick={() => navigate('/schooladmin/edit-requests')}
            className="stat-card border-l-4 border-l-amber-500 flex flex-col justify-between cursor-pointer hover:border-amber-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Đơn Sửa CCCD Chờ Duyệt
              </p>
              <span className="p-2 rounded-lg bg-amber-50 text-amber-700">
                <IconScan className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-2">
              <p className="text-3xl font-extrabold text-amber-600 academic-tabular leading-tight">
                {pendingCccd}
              </p>
              {pendingCccd > 0 && (
                <span className="text-[11px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded-full">
                  Cần xử lý ngay
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
              Yêu cầu mở khóa chỉnh sửa định danh →
            </p>
          </div>

          {/* Thẻ 4: Minh chứng Ưu đãi Chờ duyệt */}
          <div
            onClick={() => navigate('/schooladmin/special-categories')}
            className="stat-card border-l-4 border-l-purple-600 flex flex-col justify-between cursor-pointer hover:border-purple-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Hồ Sơ Chính Sách Chờ Duyệt
              </p>
              <span className="p-2 rounded-lg bg-purple-50 text-purple-700">
                <IconTag className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-2">
              <p className="text-3xl font-extrabold text-purple-700 academic-tabular leading-tight">
                {pendingSpecial}
              </p>
              {pendingSpecial > 0 && (
                <span className="text-[11px] font-bold text-purple-800 bg-purple-100 border border-purple-200 px-2.5 py-0.5 rounded-full">
                  Đang chờ duyệt
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
              Xét duyệt miễn giảm học phí →
            </p>
          </div>
        </div>

        {/* VÙNG 3: TRUY CẬP NHANH 8 PHÂN HỆ NGHIỆP VỤ */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Danh Mục Phân Hệ Quản Trị Nghiệp Vụ (8 Module)
            </h2>
            <span className="text-xs text-slate-400 hidden sm:inline">
              Chọn phân hệ để bắt đầu thao tác
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.path}
                  to={mod.path}
                  className="bg-slate-50/70 hover:bg-white p-5 rounded-xl border border-slate-200 hover:border-[#2563EB] hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center group-hover:scale-105 transition-transform ${mod.iconStyle}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      {mod.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold">
                          {mod.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#2563EB] transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                      {mod.desc}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200/80 text-xs font-semibold text-[#1E3A8A] group-hover:text-[#2563EB] flex items-center justify-between">
                    <span>{mod.cta}</span>
                    <IconChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
