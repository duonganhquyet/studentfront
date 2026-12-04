import React, { useState, useEffect, useCallback } from 'react';
import { statisticsService } from '../../services/statisticsService';
import { StatCard } from '../../components/StatCard';
import { ActiveBadge } from '../../components/StatusBadge';
import { DonutChartCard, TrendChartCard } from '../../components/StatisticsCharts';
import { formatDateTime } from '../../utils/formatters';
import {
  IconUsers,
  IconBuilding,
  IconGraduationCap,
  IconChartBar,
  IconRefresh,
  IconClock,
  IconAlertTriangle,
} from '../../components/Icons';

const PERIODS = [
  { key: 'day', label: '7 ngày qua' },
  { key: 'week', label: '8 tuần qua' },
  { key: 'month', label: '6 tháng qua' },
  { key: 'year', label: 'Theo năm' },
];

export const SuperAdminStatistics = () => {
  const [period, setPeriod] = useState('month');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async (selectedPeriod = period) => {
    setLoading(true);
    setError('');
    try {
      const data = await statisticsService.getSuperAdminStatistics(selectedPeriod);
      setStats(data);
    } catch (err) {
      console.error('Lỗi tải thống kê toàn hệ thống:', err);
      setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê hệ thống.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchStats(period);
  }, [period, fetchStats]);

  const userRoleChart = stats
    ? [
        { label: 'Sinh viên', value: stats.users?.studentCount || 0, color: '#1E3A8A' },
        { label: 'Giảng viên', value: stats.users?.teacherCount || 0, color: '#059669' },
        { label: 'Quản trị trường', value: stats.users?.schoolAdminCount || 0, color: '#D97706' },
        { label: 'SuperAdmin', value: stats.users?.superAdminCount || 0, color: '#7C3AED' },
      ]
    : [];

  const academicStatusChart = (stats?.studentAcademicStatusBreakdown || []).map((item, idx) => {
    const colors = ['#059669', '#D97706', '#DC2626', '#64748B', '#2563EB'];
    return {
      label: item.name,
      value: item.count,
      color: colors[idx % colors.length],
    };
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Period Switcher */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Báo Cáo &amp; Phân Tích Toàn Hệ Thống
            </span>
            <h1 className="header-title">Thống Kê Tổng Quan Hệ Thống</h1>
            <p className="header-subtitle">
              Theo dõi số liệu người dùng, đơn vị thành viên, trạng thái các module nghiệp vụ và xu hướng hoạt động từ cơ sở dữ liệu thực tế.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    period === p.key
                      ? 'bg-[#1E3A8A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => fetchStats(period)}
              disabled={loading}
              className="btn-sys-secondary"
            >
              <IconRefresh className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <IconAlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && !stats ? (
          <div className="py-16 text-center text-xs text-slate-500">
            <span className="inline-block w-7 h-7 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-3" />
            <p>Đang tổng hợp số liệu thống kê toàn hệ thống...</p>
          </div>
        ) : stats ? (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Tổng Tài Khoản"
                value={(stats.users?.totalUsers || 0).toLocaleString('vi-VN')}
                icon={IconUsers}
                accentColor="border-l-[#1E3A8A]"
                iconBg="bg-blue-50 text-[#1E3A8A] border-blue-200"
                subtitle={`Hoạt động: ${stats.users?.activeUsers || 0} · Bị khóa: ${stats.users?.lockedUsers || 0}`}
              />
              <StatCard
                title="Trường Học Thành Viên"
                value={(stats.totalSchools || 0).toLocaleString('vi-VN')}
                icon={IconBuilding}
                accentColor="border-l-emerald-600"
                iconBg="bg-emerald-50 text-emerald-700 border-emerald-200"
                subtitle={`Hoạt động: ${stats.activeSchools || 0} · Tạm khóa: ${stats.lockedSchools || 0}`}
              />
              <StatCard
                title="Sinh Viên & Giảng Viên"
                value={(stats.totalStudents || 0).toLocaleString('vi-VN')}
                icon={IconGraduationCap}
                accentColor="border-l-indigo-600"
                iconBg="bg-indigo-50 text-indigo-700 border-indigo-200"
                subtitle={`Giảng viên: ${stats.totalTeachers || 0} · Lớp: ${stats.totalClasses || 0}`}
              />
              <StatCard
                title="Bản Ghi Học Vụ & Nhật Ký"
                value={(stats.totalGrades || 0).toLocaleString('vi-VN')}
                icon={IconChartBar}
                accentColor="border-l-amber-500"
                iconBg="bg-amber-50 text-amber-700 border-amber-200"
                subtitle={`Ngành: ${stats.totalMajors || 0} · Môn: ${stats.totalSubjects || 0} · Log: ${stats.totalAuditLogs || 0}`}
              />
            </div>

            {/* Activity Window Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Sinh viên tạo mới</p>
                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-[#1E3A8A] academic-tabular">{stats.activity?.newStudentsToday || 0}</div>
                    <div className="text-[10px] text-slate-500">Hôm nay</div>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-[#1E3A8A] academic-tabular">{stats.activity?.newStudentsThisWeek || 0}</div>
                    <div className="text-[10px] text-slate-500">7 ngày qua</div>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-[#1E3A8A] academic-tabular">{stats.activity?.newStudentsThisMonth || 0}</div>
                    <div className="text-[10px] text-slate-500">Tháng này</div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Yêu cầu hành chính &amp; học vụ mới</p>
                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-amber-600 academic-tabular">{stats.activity?.newRequestsToday || 0}</div>
                    <div className="text-[10px] text-slate-500">Hôm nay</div>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-amber-600 academic-tabular">{stats.activity?.newRequestsThisWeek || 0}</div>
                    <div className="text-[10px] text-slate-500">7 ngày qua</div>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-amber-600 academic-tabular">{stats.activity?.newRequestsThisMonth || 0}</div>
                    <div className="text-[10px] text-slate-500">Tháng này</div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Hoạt động ghi nhận (Audit Logs)</p>
                <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-emerald-700 academic-tabular">{stats.activity?.auditLogsToday || 0}</div>
                    <div className="text-[10px] text-slate-500">Hôm nay</div>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-emerald-700 academic-tabular">{stats.activity?.auditLogsThisWeek || 0}</div>
                    <div className="text-[10px] text-slate-500">7 ngày qua</div>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-200">
                    <div className="text-lg font-extrabold text-emerald-700 academic-tabular">{stats.activity?.auditLogsThisMonth || 0}</div>
                    <div className="text-[10px] text-slate-500">Tháng này</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <DonutChartCard
                title="Phân Bổ Tài Khoản Theo Vai Trò"
                subtitle={`Chờ đổi mật khẩu lần đầu: ${stats.users?.firstLoginPending || 0} tài khoản`}
                data={userRoleChart}
                centerLabel="Tài khoản"
              />
              <DonutChartCard
                title="Trạng Thái Học Vụ Sinh Viên Toàn Hệ Thống"
                subtitle="Tổng hợp theo tình trạng học tập hiện hành"
                data={academicStatusChart}
                centerLabel="Sinh viên"
              />
            </div>

            {/* Trend Chart */}
            <TrendChartCard
              title="Xu Hướng Phát Sinh Dữ Liệu & Hoạt Động Hệ Thống"
              subtitle={`Thống kê theo mốc thời gian: ${PERIODS.find((p) => p.key === period)?.label || ''}`}
              data={stats.timeSeries || []}
              seriesConfig={[
                { key: 'series1', label: 'Sinh viên mới', color: '#1E3A8A' },
                { key: 'series2', label: 'Yêu cầu mới', color: '#D97706' },
                { key: 'series3', label: 'Nhật ký hoạt động', color: '#059669' },
              ]}
            />

            {/* Module Status Summary Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                <h3 className="text-sm font-bold text-slate-900">Thống Kê Chi Tiết Các Module Nghiệp Vụ</h3>
                <p className="text-xs text-slate-500 mt-0.5">Số lượng bản ghi theo từng trạng thái xử lý trên toàn hệ thống</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                      <th className="py-3 px-4">Module</th>
                      <th className="py-3 px-4 text-center">Tổng bản ghi</th>
                      <th className="py-3 px-4 text-center">Chờ xử lý</th>
                      <th className="py-3 px-4 text-center">Đã duyệt / Hoàn thành</th>
                      <th className="py-3 px-4 text-center">Từ chối</th>
                      <th className="py-3 px-4 text-right">Tỷ lệ đã xử lý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(stats.moduleSummaries || []).map((m) => {
                      const processed = m.approved + m.rejected;
                      const rate = m.total > 0 ? Math.round((processed / m.total) * 100) : 0;
                      return (
                        <tr key={m.moduleKey} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-semibold text-slate-900">{m.moduleName}</td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-800">{m.total.toLocaleString('vi-VN')}</td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-mono font-bold">
                              {m.pending}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold">
                              {m.approved}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-mono font-bold">
                              {m.rejected}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-[#1E3A8A]">
                            {m.total > 0 ? `${rate}%` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Schools Breakdown & Recent Activities */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                  <h3 className="text-sm font-bold text-slate-900">Phân Bổ Dữ Liệu Theo Trường Học</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Quy mô sinh viên, giảng viên và yêu cầu tồn đọng từng đơn vị</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                        <th className="py-3 px-4">Trường học</th>
                        <th className="py-3 px-4 text-center">Trạng thái</th>
                        <th className="py-3 px-4 text-center">Sinh viên</th>
                        <th className="py-3 px-4 text-center">Giảng viên</th>
                        <th className="py-3 px-4 text-center">Admin</th>
                        <th className="py-3 px-4 text-center">Chờ duyệt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(stats.schoolsBreakdown || []).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">Chưa có trường học nào.</td>
                        </tr>
                      ) : (
                        stats.schoolsBreakdown.map((sc) => (
                          <tr key={sc.schoolId} className="hover:bg-slate-50">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{sc.schoolName}</div>
                              <div className="text-[11px] font-mono text-slate-500">{sc.schoolCode}</div>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <ActiveBadge isActive={sc.isActive} />
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-slate-800">{sc.studentsCount}</td>
                            <td className="py-3 px-4 text-center font-mono text-slate-700">{sc.teachersCount}</td>
                            <td className="py-3 px-4 text-center font-mono text-slate-700">{sc.adminsCount}</td>
                            <td className="py-3 px-4 text-center">
                              <span className={`px-2 py-0.5 rounded-full font-mono font-bold ${sc.pendingRequestsCount > 0 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'text-slate-400'}`}>
                                {sc.pendingRequestsCount}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                  <h3 className="text-sm font-bold text-slate-900">Hoạt Động Gần Đây</h3>
                  <p className="text-xs text-slate-500 mt-0.5">10 thao tác mới nhất ghi nhận trong Audit Log</p>
                </div>
                <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto custom-scrollbar">
                  {(stats.recentActivities || []).length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">Chưa có hoạt động nào được ghi nhận.</div>
                  ) : (
                    stats.recentActivities.map((act) => (
                      <div key={act.id} className="px-4 py-3 hover:bg-slate-50 flex items-start justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1E3A8A] border border-blue-200 font-mono text-[10px] font-bold">
                              {act.action}
                            </span>
                            <span className="font-semibold text-slate-800 truncate">{act.entityName}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-1">
                            {act.userEmail} {act.schoolName ? `· ${act.schoolName}` : ''}
                          </div>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 whitespace-nowrap flex items-center gap-1 shrink-0">
                          <IconClock className="w-3 h-3" />
                          <span>{formatDateTime(act.createdAt)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default SuperAdminStatistics;
