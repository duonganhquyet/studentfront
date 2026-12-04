import React, { useState, useEffect, useCallback } from 'react';
import { statisticsService } from '../../services/statisticsService';
import { StatCard } from '../../components/StatCard';
import { DonutChartCard, BarChartCard, TrendChartCard } from '../../components/StatisticsCharts';
import { formatDateTime } from '../../utils/formatters';
import {
  IconUsers,
  IconUserCheck,
  IconBookOpen,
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

export const SchoolAdminStatistics = () => {
  const [period, setPeriod] = useState('month');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async (selectedPeriod = period) => {
    setLoading(true);
    setError('');
    try {
      const data = await statisticsService.getSchoolAdminStatistics(selectedPeriod);
      setStats(data);
    } catch (err) {
      console.error('Lỗi tải thống kê trường:', err);
      setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê của trường.');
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
      ]
    : [];

  const academicStatusChart = (stats?.studentAcademicStatusBreakdown || []).map((item, idx) => {
    const colors = ['#059669', '#D97706', '#DC2626', '#64748B', '#2563EB'];
    return { label: item.name, value: item.count, color: colors[idx % colors.length] };
  });

  const gradeDistChart = (stats?.gradeDistribution || []).map((g) => ({
    label: g.code || g.name,
    value: g.count,
    color: g.code === 'F' ? '#DC2626' : g.code === 'A' ? '#059669' : '#1E3A8A',
  }));

  const majorDistChart = (stats?.studentsByMajor || []).map((m) => ({
    label: m.name,
    value: m.count,
    color: '#2563EB',
  }));

  const passRate =
    stats && stats.totalGrades > 0
      ? Math.round((stats.passedGrades / stats.totalGrades) * 100)
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* Header & Period Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Thống Kê Quản Trị Đào Tạo {stats?.schoolCode ? `· ${stats.schoolCode}` : ''}
            </span>
            <h1 className="header-title">
              Thống Kê Tổng Quan {stats?.schoolName ? `— ${stats.schoolName}` : ''}
            </h1>
            <p className="header-subtitle">
              Tổng hợp toàn diện tình hình tài khoản, sinh viên, giảng viên, kết quả học tập và tiến độ xử lý các module hành chính tại trường.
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
            <p>Đang tổng hợp dữ liệu thống kê của trường...</p>
          </div>
        ) : stats ? (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Tài Khoản Trong Trường"
                value={(stats.users?.totalUsers || 0).toLocaleString('vi-VN')}
                icon={IconUsers}
                accentColor="border-l-[#1E3A8A]"
                iconBg="bg-blue-50 text-[#1E3A8A] border-blue-200"
                subtitle={`Hoạt động: ${stats.users?.activeUsers || 0} · Bị khóa: ${stats.users?.lockedUsers || 0}`}
              />
              <StatCard
                title="Sinh Viên & Cơ Cấu Đào Tạo"
                value={(stats.totalStudents || 0).toLocaleString('vi-VN')}
                icon={IconBookOpen}
                accentColor="border-l-emerald-600"
                iconBg="bg-emerald-50 text-emerald-700 border-emerald-200"
                subtitle={`Ngành: ${stats.totalMajors} · Lớp: ${stats.totalClasses} (${stats.classesWithMonitor} có LT) · Môn: ${stats.totalSubjects}`}
              />
              <StatCard
                title="Giảng Viên & Phân Công"
                value={(stats.totalTeachers || 0).toLocaleString('vi-VN')}
                icon={IconUserCheck}
                accentColor="border-l-indigo-600"
                iconBg="bg-indigo-50 text-indigo-700 border-indigo-200"
                subtitle={`Phân công: ${stats.totalAssignments} (Mở: ${stats.openAssignments} · Hoàn tất chấm: ${stats.completedGradingAssignments})`}
              />
              <StatCard
                title="Kết Quả Học Tập (Điểm TB)"
                value={stats.totalGrades > 0 ? `${stats.averageScore.toFixed(2)}` : '—'}
                icon={IconChartBar}
                accentColor="border-l-amber-500"
                iconBg="bg-amber-50 text-amber-700 border-amber-200"
                subtitle={`Tổng lượt điểm: ${stats.totalGrades.toLocaleString('vi-VN')} · Tỷ lệ Đạt: ${passRate}%`}
              />
            </div>

            {/* Activity Windows */}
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
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Đơn từ &amp; yêu cầu mới</p>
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
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Hoạt động trường (Audit Log)</p>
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
                title="Trạng Thái Học Vụ Sinh Viên"
                subtitle="Phân bổ theo tình trạng học tập hiện tại"
                data={academicStatusChart}
                centerLabel="Sinh viên"
              />
              <BarChartCard
                title="Phân Bố Điểm Chữ Toàn Trường"
                subtitle={`Đạt: ${stats.passedGrades} · Không đạt: ${stats.failedGrades} · Điểm TB: ${stats.averageScore.toFixed(2)}`}
                data={gradeDistChart}
                orientation="vertical"
              />
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <BarChartCard
                title="Sinh Viên Theo Chuyên Ngành (Top 8)"
                subtitle="Số lượng sinh viên đang quản lý theo từng chuyên ngành"
                data={majorDistChart}
                orientation="horizontal"
                valueSuffix=" SV"
              />
              <DonutChartCard
                title="Cơ Cấu Tài Khoản Người Dùng Tại Trường"
                subtitle={`Chờ đổi mật khẩu lần đầu: ${stats.users?.firstLoginPending || 0} tài khoản`}
                data={userRoleChart}
                centerLabel="Tài khoản"
              />
            </div>

            {/* Trend Chart */}
            <TrendChartCard
              title="Xu Hướng Phát Sinh Dữ Liệu & Hoạt Động Tại Trường"
              subtitle={`Thống kê theo mốc thời gian: ${PERIODS.find((p) => p.key === period)?.label || ''}`}
              data={stats.timeSeries || []}
              seriesConfig={[
                { key: 'series1', label: 'Sinh viên mới', color: '#1E3A8A' },
                { key: 'series2', label: 'Yêu cầu mới', color: '#D97706' },
                { key: 'series3', label: 'Nhật ký hoạt động', color: '#059669' },
              ]}
            />

            {/* Module Workflow Table & Recent Activity */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                  <h3 className="text-sm font-bold text-slate-900">Tình Hình Xử Lý Các Module Hành Chính &amp; Học Vụ</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Tổng hợp trạng thái hồ sơ, giấy tờ, chính sách và phúc khảo</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                        <th className="py-3 px-4">Module</th>
                        <th className="py-3 px-4 text-center">Tổng</th>
                        <th className="py-3 px-4 text-center">Chờ duyệt</th>
                        <th className="py-3 px-4 text-center">Đã duyệt</th>
                        <th className="py-3 px-4 text-center">Từ chối</th>
                        <th className="py-3 px-4 text-right">Hoàn thành</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(stats.moduleSummaries || []).map((m) => {
                        const rate = m.total > 0 ? Math.round(((m.approved + m.rejected) / m.total) * 100) : 0;
                        return (
                          <tr key={m.moduleKey} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-semibold text-slate-900">{m.moduleName}</td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-slate-800">{m.total}</td>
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

              <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                  <h3 className="text-sm font-bold text-slate-900">Hoạt Động Gần Đây Tại Trường</h3>
                  <p className="text-xs text-slate-500 mt-0.5">10 thao tác gần nhất ghi nhận trong phạm vi trường</p>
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
                          <div className="text-[11px] text-slate-500 truncate mt-1">{act.userEmail}</div>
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

export default SchoolAdminStatistics;
