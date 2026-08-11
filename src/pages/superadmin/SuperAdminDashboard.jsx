import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { schoolAdminService } from '../../services/schoolAdminService';
import { schoolService } from '../../services/schoolService';
import { StatCard } from '../../components/StatCard';
import { Modal } from '../../components/Modal';
import { ActiveBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../utils/formatters';
import { IconBuilding, IconUsers, IconUserCheck, IconShield, IconRefresh, IconSearch, IconKey } from '../../components/Icons';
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
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-indigo-500/20 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-indigo-400">SuperAdmin Control Hub</span>
          <h1 className="text-2xl font-bold text-white mt-1">Tổng Quan Hệ Thống Quản Lý Đa Trường</h1>
          <p className="text-xs text-slate-400 mt-1">Giám sát và quản trị hạ tầng toàn bộ các Trường thuộc hệ thống</p>
        </div>
        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-colors cursor-pointer"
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

      {/* Stat Cards Grid - Clickable */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div onClick={() => openSchoolListModal(false)} className="cursor-pointer transition-transform hover:-translate-y-1">
          <StatCard
            title="Tổng số Trường"
            value={data?.totalSchools ?? 0}
            icon={IconBuilding}
            subtitle="Nhấp để xem tất cả các trường 🔍"
            gradient="from-indigo-500/20 to-blue-500/20"
            borderColor="border-indigo-500/30"
          />
        </div>

        <div onClick={() => openSchoolListModal(true)} className="cursor-pointer transition-transform hover:-translate-y-1">
          <StatCard
            title="Trường đang Hoạt động"
            value={data?.activeSchools ?? 0}
            icon={IconShield}
            subtitle="Nhấp để lọc các trường Active ⚡"
            gradient="from-emerald-500/20 to-teal-500/20"
            borderColor="border-emerald-500/30"
          />
        </div>

        <div onClick={() => navigate('/superadmin/schools')} className="cursor-pointer transition-transform hover:-translate-y-1">
          <StatCard
            title="Tổng số Sinh viên"
            value={data?.totalStudents ?? 0}
            icon={IconUsers}
            subtitle="Sinh viên trên toàn hệ thống"
            gradient="from-purple-500/20 to-pink-500/20"
            borderColor="border-purple-500/30"
          />
        </div>

        <div onClick={openAdminListModal} className="cursor-pointer transition-transform hover:-translate-y-1">
          <StatCard
            title="Quản trị viên Trường"
            value={data?.totalSchoolAdmins ?? 0}
            icon={IconUserCheck}
            subtitle="Nhấp xem Email & Danh sách Admin 🔑"
            gradient="from-amber-500/20 to-orange-500/20"
            borderColor="border-amber-500/30"
          />
        </div>
      </div>

      {/* Quick Action Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          to="/superadmin/schools"
          className="glass-card p-6 rounded-3xl border border-slate-800 hover:border-indigo-500/40 transition-all flex items-center justify-between group"
        >
          <div>
            <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-400 w-fit mb-4 group-hover:scale-110 transition-transform">
              <IconBuilding className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Quản lý Trường học</h3>
            <p className="text-xs text-slate-400 mt-1">Thêm mới trường, sửa logo, thông tin, kích hoạt/khóa trường</p>
          </div>
          <span className="p-3 rounded-full bg-slate-800 text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
            ➔
          </span>
        </Link>

        <Link
          to="/superadmin/audit-logs"
          className="glass-card p-6 rounded-3xl border border-slate-800 hover:border-teal-500/40 transition-all flex items-center justify-between group"
        >
          <div>
            <div className="p-3 rounded-2xl bg-teal-500/10 text-teal-400 w-fit mb-4 group-hover:scale-110 transition-transform">
              <IconShield className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Nhật ký Hệ thống (Audit Logs)</h3>
            <p className="text-xs text-slate-400 mt-1">Theo dõi hành động tạo trường, phân quyền admin, đổi mã bảo mật</p>
          </div>
          <span className="p-3 rounded-full bg-slate-800 text-slate-300 group-hover:bg-teal-600 group-hover:text-white transition-colors">
            ➔
          </span>
        </Link>
      </div>

      {/* Modal: School Admins List */}
      <Modal
        isOpen={isAdminListModalOpen}
        onClose={() => setIsAdminListModalOpen(false)}
        title="Danh Sách Quản Trị Viên Trường (SchoolAdmin)"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Tìm theo Email hoặc Tên trường..."
              className="w-full pl-10 pr-4 py-2 rounded-xl glass-input text-xs"
            />
          </div>

          {adminLoading ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <span className="inline-block w-5 h-5 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mb-2" />
              <p>Đang tải danh sách Admin...</p>
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              Chưa có tài khoản SchoolAdmin nào.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/90 text-slate-400 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Email Đăng Nhập</th>
                    <th className="px-4 py-3">Trường Phụ Trách</th>
                    <th className="px-4 py-3">Trạng Thái</th>
                    <th className="px-4 py-3">Ngày Tạo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredAdmins.map((adm) => (
                    <tr key={adm.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold text-white flex items-center space-x-2">
                        <IconKey className="w-3.5 h-3.5 text-amber-400" />
                        <span>{adm.email}</span>
                      </td>
                      <td className="px-4 py-3 font-medium text-indigo-300">{adm.schoolName}</td>
                      <td className="px-4 py-3">
                        <ActiveBadge isActive={adm.isActive} />
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-[11px]">{formatDateTime(adm.createdAt)}</td>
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
            <div className="p-8 text-center text-slate-400 text-xs">
              <span className="inline-block w-5 h-5 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-2" />
              <p>Đang tải danh sách trường...</p>
            </div>
          ) : filteredSchools.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              Không tìm thấy trường nào.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/90 text-slate-400 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Mã Trường</th>
                    <th className="px-4 py-3">Tên Trường</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredSchools.map((sch) => {
                    const isActive = sch.isActive ?? sch.isSystemActive ?? false;
                    return (
                      <tr key={sch.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-mono text-indigo-400 font-bold">{sch.schoolCode || sch.code}</td>
                        <td className="px-4 py-3 font-semibold text-white">{sch.schoolName || sch.name}</td>
                        <td className="px-4 py-3 text-slate-400">{sch.email || '-'}</td>
                        <td className="px-4 py-3">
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
              onClick={() => {
                setIsSchoolListModalOpen(false);
                navigate('/superadmin/schools');
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              Chuyển đến trang Quản lý Trường học ➔
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
