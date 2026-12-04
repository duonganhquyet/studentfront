import React, { useState, useEffect, useCallback } from 'react';
import { statisticsService } from '../../services/statisticsService';
import { StatCard } from '../../components/StatCard';
import { DonutChartCard, BarChartCard, TrendChartCard } from '../../components/StatisticsCharts';
import { formatDateTime } from '../../utils/formatters';
import {
  IconBookOpen,
  IconUsers,
  IconChartBar,
  IconFileText,
  IconRefresh,
  IconLock,
  IconUnlock,
  IconAlertTriangle,
} from '../../components/Icons';

const PERIODS = [
  { key: 'day', label: '7 ngày qua' },
  { key: 'week', label: '8 tuần qua' },
  { key: 'month', label: '6 tháng qua' },
  { key: 'year', label: 'Theo năm' },
];

export const TeacherStatistics = () => {
  const [period, setPeriod] = useState('month');
  const [semester, setSemester] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async (selectedPeriod = period, selectedSemester = semester) => {
    setLoading(true);
    setError('');
    try {
      const data = await statisticsService.getTeacherStatistics(selectedPeriod, selectedSemester);
      setStats(data);
    } catch (err) {
      console.error('Lỗi tải thống kê giảng viên:', err);
      setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê giảng dạy.');
    } finally {
      setLoading(false);
    }
  }, [period, semester]);

  useEffect(() => {
    fetchStats(period, semester);
  }, [period, semester, fetchStats]);

  const gradeDistChart = (stats?.gradeDistribution || []).map((g) => ({
    label: g.code || g.name,
    value: g.count,
    color: g.code === 'F' ? '#DC2626' : g.code === 'A' ? '#059669' : '#1E3A8A',
  }));

  const outcomeChart = stats
    ? [
        { label: 'Đạt', value: stats.passedCount || 0, color: '#059669' },
        { label: 'Không đạt', value: stats.failedCount || 0, color: '#DC2626' },
        { label: 'Chưa nhập điểm', value: stats.totalUngradedStudents || 0, color: '#94A3B8' },
      ]
    : [];

  const classAvgChart = (stats?.classPerformance || [])
    .filter((c) => c.gradedStudents > 0)
    .slice(0, 8)
    .map((c) => ({
      label: `${c.className} (${c.subjectCode})`,
      value: c.averageScore,
      color: c.averageScore >= 7 ? '#059669' : c.averageScore >= 5 ? '#1E3A8A' : '#D97706',
    }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* Header & Filters (Read-only Teacher scope) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Thống Kê Giảng Dạy · Phạm Vi Phân Quyền Giảng Viên
            </span>
            <h1 className="header-title">
              Thống Kê Lớp &amp; Học Phần Phụ Trách
            </h1>
            <p className="header-subtitle">
              Theo dõi tiến độ nhập điểm, phân bố điểm số, tỷ lệ đạt và tình hình phúc khảo thuộc các lớp học phần được phân công (chế độ chỉ xem).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1E3A8A] cursor-pointer"
            >
              <option value="">Tất cả học kỳ được phân công</option>
              {(stats?.availableSemesters || []).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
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
              onClick={() => fetchStats(period, semester)}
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
            <p>Đang tổng hợp số liệu giảng dạy của thầy/cô...</p>
          </div>
        ) : stats ? (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Phân Công Giảng Dạy"
                value={stats.totalAssignments || 0}
                icon={IconBookOpen}
                accentColor="border-l-[#1E3A8A]"
                iconBg="bg-blue-50 text-[#1E3A8A] border-blue-200"
                subtitle={`${stats.distinctClassesCount} lớp · ${stats.distinctSubjectsCount} môn (Mở: ${stats.openAssignments} · Khóa: ${stats.lockedAssignments})`}
              />
              <StatCard
                title="Tiến Độ Nhập Điểm"
                value={`${stats.gradingCompletionRate || 0}%`}
                icon={IconUsers}
                accentColor="border-l-emerald-600"
                iconBg="bg-emerald-50 text-emerald-700 border-emerald-200"
                subtitle={`Đã nhập: ${stats.totalGradedStudents}/${stats.totalStudentsManaged} SV (Chưa nhập: ${stats.totalUngradedStudents})`}
              />
              <StatCard
                title="Điểm TB & Tỷ Lệ Đạt"
                value={stats.totalGradedStudents > 0 ? `${stats.averageScore.toFixed(2)}` : '—'}
                icon={IconChartBar}
                accentColor="border-l-indigo-600"
                iconBg="bg-indigo-50 text-indigo-700 border-indigo-200"
                subtitle={`Tỷ lệ Đạt: ${stats.passRate}% (${stats.passedCount} Đạt · ${stats.failedCount} Không đạt)`}
              />
              <StatCard
                title="Phúc Khảo Thuộc Lớp"
                value={stats.appealsSummary?.total || 0}
                icon={IconFileText}
                accentColor="border-l-amber-500"
                iconBg="bg-amber-50 text-amber-700 border-amber-200"
                subtitle={`Chờ duyệt: ${stats.appealsSummary?.pending || 0} · Đã duyệt: ${stats.appealsSummary?.approved || 0} · Từ chối: ${stats.appealsSummary?.rejected || 0}`}
              />
            </div>

            {/* Grading Activity Window */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Điểm nhập / cập nhật hôm nay</p>
                  <p className="text-2xl font-extrabold text-[#1E3A8A] academic-tabular mt-1">{stats.gradedToday || 0}</p>
                </div>
                <span className="text-xs text-slate-500">lượt SV</span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Trong 7 ngày qua</p>
                  <p className="text-2xl font-extrabold text-emerald-700 academic-tabular mt-1">{stats.gradedThisWeek || 0}</p>
                </div>
                <span className="text-xs text-slate-500">lượt SV</span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Trong tháng này</p>
                  <p className="text-2xl font-extrabold text-indigo-700 academic-tabular mt-1">{stats.gradedThisMonth || 0}</p>
                </div>
                <span className="text-xs text-slate-500">lượt SV</span>
              </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <BarChartCard
                title="Phân Bố Điểm Chữ Các Lớp Phụ Trách"
                subtitle="Thống kê số lượng sinh viên theo thang điểm chữ A → F"
                data={gradeDistChart}
                orientation="vertical"
              />
              <DonutChartCard
                title="Tỷ Lệ Kết Quả Học Tập & Tiến Độ Chấm"
                subtitle="Phân bổ sinh viên đạt, không đạt và chưa có điểm"
                data={outcomeChart}
                centerLabel="Lượt SV"
              />
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <BarChartCard
                title="So Sánh Điểm Trung Bình Theo Lớp Học Phần"
                subtitle="Điểm trung bình thang 10 của các lớp đã có điểm"
                data={classAvgChart}
                orientation="horizontal"
                valueSuffix=" đ"
              />
              <TrendChartCard
                title="Tiến Độ Nhập & Cập Nhật Điểm Theo Thời Gian"
                subtitle={`Mốc thời gian: ${PERIODS.find((p) => p.key === period)?.label || ''}`}
                data={stats.timeSeries || []}
                seriesConfig={[
                  { key: 'series1', label: 'Điểm nhập mới', color: '#1E3A8A' },
                  { key: 'series2', label: 'Điểm cập nhật', color: '#D97706' },
                  { key: 'series3', label: 'Đạt chuẩn', color: '#059669' },
                ]}
              />
            </div>

            {/* Detailed Assignment Performance Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                <h3 className="text-sm font-bold text-slate-900">Bảng Thống Kê Chi Tiết Từng Lớp Học Phần</h3>
                <p className="text-xs text-slate-500 mt-0.5">Chỉ hiển thị các phân công thuộc quyền giảng dạy của thầy/cô</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                      <th className="py-3 px-4">Học kỳ</th>
                      <th className="py-3 px-4">Lớp / Môn học</th>
                      <th className="py-3 px-4 text-center">Tiến độ chấm</th>
                      <th className="py-3 px-4 text-center">Đạt / Không đạt</th>
                      <th className="py-3 px-4 text-center">Điểm TB</th>
                      <th className="py-3 px-4 text-center">Đợt chấm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(stats.classPerformance || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400">
                          Chưa có phân công giảng dạy nào trong phạm vi lọc.
                        </td>
                      </tr>
                    ) : (
                      stats.classPerformance.map((c) => {
                        const pct = c.totalStudents > 0 ? Math.round((c.gradedStudents / c.totalStudents) * 100) : 0;
                        return (
                          <tr key={c.assignmentId} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-semibold text-slate-700 whitespace-nowrap">{c.semester}</td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-[#1E3A8A]">{c.className} · {c.subjectCode}</div>
                              <div className="text-[11px] text-slate-500">{c.subjectName} ({c.credits} TC)</div>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="font-mono font-bold text-slate-800">{c.gradedStudents}/{c.totalStudents} ({pct}%)</div>
                              <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden mx-auto mt-1">
                                <div
                                  className={`h-full ${pct >= 100 ? 'bg-emerald-600' : 'bg-[#2563EB]'}`}
                                  style={{ width: `${Math.min(pct, 100)}%` }}
                                />
                              </div>
                            </td>
                            <td className="py-3 px-4 text-center font-mono">
                              <span className="text-emerald-700 font-bold">{c.passedCount}</span>
                              {' / '}
                              <span className="text-rose-600 font-bold">{c.failedCount}</span>
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                              {c.gradedStudents > 0 ? c.averageScore.toFixed(2) : '—'}
                            </td>
                            <td className="py-3 px-4 text-center">
                              {c.isLocked ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-300">
                                  <IconLock className="w-3 h-3" /> Đã khóa
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <IconUnlock className="w-3 h-3" /> Đang mở
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Grade Activities */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                <h3 className="text-sm font-bold text-slate-900">Lịch Sử Chấm Điểm Gần Đây</h3>
                <p className="text-xs text-slate-500 mt-0.5">10 bản ghi điểm mới nhập hoặc cập nhật gần nhất thuộc các lớp phụ trách</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                      <th className="py-3 px-4">Sinh viên</th>
                      <th className="py-3 px-4">Lớp / Học phần</th>
                      <th className="py-3 px-4 text-center">Điểm tổng kết</th>
                      <th className="py-3 px-4 text-center">Điểm chữ</th>
                      <th className="py-3 px-4 text-center">Kết quả</th>
                      <th className="py-3 px-4 text-right">Cập nhật lúc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(stats.recentGradeActivities || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">Chưa có bản ghi điểm nào gần đây.</td>
                      </tr>
                    ) : (
                      stats.recentGradeActivities.map((item) => (
                        <tr key={item.gradeId} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{item.studentName}</div>
                            <div className="text-[11px] font-mono text-slate-500">{item.studentCode}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{item.className} · {item.subjectCode}</div>
                            <div className="text-[11px] text-slate-500">{item.subjectName} ({item.semester})</div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">{Number(item.score).toFixed(1)}</td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-[#1E3A8A]">{item.grade || '—'}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              item.status === 'Đạt'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {formatDateTime(item.activityAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default TeacherStatistics;
