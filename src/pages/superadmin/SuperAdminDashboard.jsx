import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { schoolAdminService } from '../../services/schoolAdminService';
import { schoolService } from '../../services/schoolService';
import { StatCard } from '../../components/StatCard';
import { Modal } from '../../components/Modal';
import { ActiveBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../utils/formatters';
import {
  IconBuilding,
  IconUsers,
  IconUserCheck,
  IconShield,
  IconRefresh,
  IconSearch,
  IconKey,
  IconPlus,
  IconChevronRight,
} from '../../components/Icons';
import { Link, useNavigate } from 'react-router-dom';

export const SuperAdminDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals for StatCards
  const [isAdminListModalOpen, setIsAdminListModalOpen] = useState(false);
  const [adminList, setAdminList] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');

  const [isSchoolListModalOpen, setIsSchoolListModalOpen] = useState(false);
  const [schoolList, setSchoolList] = useState([]);
  const [schoolLoading, setSchoolLoading] = useState(false);
  const [schoolFilterActiveOnly, setSchoolFilterActiveOnly] = useState(false);

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await dashboardService.getSuperAdminDashboard();
      setData(result);
    } catch (err) {
      console.error('Lỗi tải Dashboard SuperAdmin:', err);
      setError(err.response?.data?.message || 'Không thể lấy dữ liệu thống kê hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const openAdminListModal = async () => {
    setIsAdminListModalOpen(true);
    setAdminLoading(true);
    try {
      const admins = await schoolAdminService.getAllSchoolAdmins();
      setAdminList(admins || []);
    } catch (err) {
      console.error('Lỗi lấy danh sách Quản trị viên:', err);
    } finally {
      setAdminLoading(false);
    }
  };

  const openSchoolListModal = async (activeOnly = false) => {
    setSchoolFilterActiveOnly(activeOnly);
    setIsSchoolListModalOpen(true);
    setSchoolLoading(true);
    try {
      const schools = await schoolService.getAllSchools();
      setSchoolList(schools || []);
    } catch (err) {
      console.error('Lỗi lấy danh sách trường:', err);
    } finally {
      setSchoolLoading(false);
    }
  };

  const filteredAdmins = adminList.filter(
    (a) =>
      (a.email || '').toLowerCase().includes(adminSearch.toLowerCase()) ||
      (a.schoolName || '').toLowerCase().includes(adminSearch.toLowerCase())
  );

  const filteredSchools = schoolList.filter((s) => {
    const isActive = s.isActive ?? s.isSystemActive ?? false;
    return schoolFilterActiveOnly ? isActive : true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* VÙNG 1: HEADER & CTA */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Trung Tâm Điều Hành Hệ Thống Đa Trường (Multi-Tenant)
            </span>
            <h1 className="header-title">Tổng Quan Hạ Tầng &amp; Đơn Vị Đào Tạo</h1>
            <p className="header-subtitle">
              Giám sát trạng thái hoạt động, số lượng trường trực thuộc, tài khoản quản trị viên và nhật ký bảo mật toàn hệ thống.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchDashboard}
              disabled={loading}
              className="btn-sys-secondary"
            >
              <IconRefresh className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới số liệu</span>
            </button>
            <Link to="/superadmin/schools" className="btn-sys-primary">
              <IconPlus className="w-4 h-4" />
              <span>Quản lý Trường học</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* VÙNG 2: KPI STAT CARDS (INITIAL VIEWPORT) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => openSchoolListModal(false)}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <StatCard
              title="Tổng số Trường"
              value={data?.totalSchools ?? 0}
              icon={IconBuilding}
              subtitle="Nhấp để xem danh sách toàn bộ trường →"
              accentColor="border-l-[#1E3A8A]"
              iconBg="bg-blue-50 text-[#1E3A8A] border-blue-200"
            />
          </div>

          <div
            onClick={() => openSchoolListModal(true)}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <StatCard
              title="Trường Đang Hoạt Động"
              value={data?.activeSchools ?? 0}
              icon={IconShield}
              subtitle="Nhấp để lọc các trường đang mở →"
              accentColor="border-l-emerald-600"
              iconBg="bg-emerald-50 text-emerald-700 border-emerald-200"
            />
          </div>

          <div
            onClick={() => navigate('/superadmin/schools')}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <StatCard
              title="Tổng Sinh Viên Hệ Thống"
              value={data?.totalStudents ?? 0}
              icon={IconUsers}
              subtitle="Sinh viên đang theo học tại các trường"
              accentColor="border-l-indigo-600"
              iconBg="bg-indigo-50 text-indigo-700 border-indigo-200"
            />
          </div>

          <div
            onClick={openAdminListModal}
            className="cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <StatCard
              title="Quản Trị Viên Trường"
              value={data?.totalSchoolAdmins ?? 0}
              icon={IconUserCheck}
              subtitle="Nhấp để tra cứu tài khoản SchoolAdmin →"
              accentColor="border-l-amber-500"
              iconBg="bg-amber-50 text-amber-700 border-amber-200"
            />
          </div>
        </div>

        {/* VÙNG 3: PHÂN HỆ ĐIỀU KHIỂN NHANH */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Phân Hệ Vận Hành Trọng Tâm
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link
              to="/superadmin/schools"
              className="p-5 rounded-xl bg-slate-50/80 hover:bg-white border border-slate-200 hover:border-[#2563EB] hover:shadow-md transition-all flex items-center justify-between group"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-blue-50 text-[#1E3A8A] border border-blue-200 shrink-0 group-hover:scale-105 transition-transform">
                  <IconBuilding className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#2563EB] transition-colors">
                    Quản Lý Danh Sách Trường Học &amp; Cấp Quyền Admin
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Khởi tạo trường thành viên mới, cập nhật logo nhận diện, cấp tài khoản SchoolAdmin và khóa/mở quyền truy cập trường.
                  </p>
                </div>
              </div>
              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 group-hover:bg-[#2563EB] group-hover:text-white group-hover:border-[#2563EB] transition-colors shrink-0 ml-3">
                <IconChevronRight className="w-4 h-4" />
              </div>
            </Link>

            <Link
              to="/superadmin/audit-logs"
              className="p-5 rounded-xl bg-slate-50/80 hover:bg-white border border-slate-200 hover:border-[#2563EB] hover:shadow-md transition-all flex items-center justify-between group"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 group-hover:scale-105 transition-transform">
                  <IconShield className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#2563EB] transition-colors">
                    Nhật Ký Kiểm Toán Hệ Thống (System Audit Logs)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Theo dõi lịch sử truy cập, thao tác tạo trường, cấp quyền quản trị và kiểm soát an toàn thông tin đa trường.
                  </p>
                </div>
              </div>
              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 group-hover:bg-[#2563EB] group-hover:text-white group-hover:border-[#2563EB] transition-colors shrink-0 ml-3">
                <IconChevronRight className="w-4 h-4" />
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Modal: School Admins List */}
      <Modal
        isOpen={isAdminListModalOpen}
        onClose={() => setIsAdminListModalOpen(false)}
        title="Danh Sách Quản Trị Viên Trường (SchoolAdmin)"
        subtitle="Tra cứu nhanh các tài khoản quản trị đang vận hành tại từng trường"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Tìm theo Email đăng nhập hoặc Tên trường..."
              className="w-full pl-10 pr-4 py-2 rounded-lg glass-input text-xs"
            />
          </div>

          {adminLoading ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              <span className="inline-block w-5 h-5 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
              <p>Đang tải danh sách Quản trị viên...</p>
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
              Không tìm thấy tài khoản SchoolAdmin nào phù hợp.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Email Đăng Nhập</th>
                    <th>Trường Phụ Trách</th>
                    <th>Trạng Thái</th>
                    <th>Ngày Khởi Tạo</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAdmins.map((adm) => (
                    <tr key={adm.id}>
                      <td className="font-semibold text-slate-900">
                        <div className="flex items-center space-x-2">
                          <IconKey className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{adm.email}</span>
                        </div>
                      </td>
                      <td className="font-semibold text-[#1E3A8A]">{adm.schoolName}</td>
                      <td>
                        <ActiveBadge isActive={adm.isActive} />
                      </td>
                      <td className="text-slate-500 font-mono text-xs">{formatDateTime(adm.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

      {/* Modal: Schools List */}
      <Modal
        isOpen={isSchoolListModalOpen}
        onClose={() => setIsSchoolListModalOpen(false)}
        title={schoolFilterActiveOnly ? 'Danh Sách Trường Đang Hoạt Động' : 'Danh Sách Tất Cả Các Trường'}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          {schoolLoading ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              <span className="inline-block w-5 h-5 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
              <p>Đang tải danh sách trường...</p>
            </div>
          ) : filteredSchools.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
              Không tìm thấy trường học nào.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã Trường</th>
                    <th>Tên Trường Đào Tạo</th>
                    <th>Email Liên Hệ</th>
                    <th>Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchools.map((sch) => {
                    const isActive = sch.isActive ?? sch.isSystemActive ?? false;
                    return (
                      <tr key={sch.id}>
                        <td className="font-mono text-[#1E3A8A] font-bold">{sch.schoolCode || sch.code}</td>
                        <td className="font-semibold text-slate-900">{sch.schoolName || sch.name}</td>
                        <td className="text-slate-500">{sch.email || '—'}</td>
                        <td>
                          <ActiveBadge isActive={isActive} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIsSchoolListModalOpen(false);
                navigate('/superadmin/schools');
              }}
              className="btn-sys-primary"
            >
              <span>Chuyển đến trang Quản lý Trường học →</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
