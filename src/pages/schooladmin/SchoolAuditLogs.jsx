import React, { useState, useEffect } from 'react';
import { auditLogService } from '../../services/auditLogService';
import { formatDateTime } from '../../utils/formatters';
import { Pagination } from '../../components/Pagination';
import { IconFileText, IconSearch, IconRefresh, IconClock } from '../../components/Icons';

export const SchoolAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = async (currentPage = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await auditLogService.getSchoolAuditLogs({
        action: actionFilter,
        pageNumber: currentPage,
        pageSize: 10,
      });
      setLogs(data.items || data.data || data || []);
      setTotalPages(data.totalPages || 1);
      setPage(currentPage);
    } catch (err) {
      console.error('Lỗi tải nhật ký trường:', err);
      setError(err.response?.data?.message || 'Không thể lấy dữ liệu nhật ký hoạt động trường.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [actionFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-teal-500/20">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-3">
            <IconFileText className="w-6 h-6 text-teal-400" />
            <span>Nhật Ký Hoạt Động Trường Học (School Audit Logs)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Theo dõi nhật ký đổi trạng thái sinh viên, phê duyệt tài liệu và thay đổi thông tin nội bộ trường</p>
        </div>

        <button
          onClick={() => fetchLogs(page)}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-colors"
        >
          <IconRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center space-x-4">
        <div className="relative w-full sm:w-72">
          <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Lọc theo tên hành động..."
            className="w-full pl-10 pr-4 py-2 rounded-xl glass-input text-xs"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Logs Table */}
      <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <span className="inline-block w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin mb-2" />
            <p>Đang tải nhật ký trường...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Chưa có ghi nhận nhật ký nào cho trường này.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3.5">Thời gian</th>
                  <th className="px-6 py-3.5">Người thực hiện</th>
                  <th className="px-6 py-3.5">Hành động</th>
                  <th className="px-6 py-3.5">Chi tiết</th>
                  <th className="px-6 py-3.5">Địa chỉ IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4 font-mono text-slate-400 flex items-center space-x-2">
                      <IconClock className="w-3.5 h-3.5 text-teal-400" />
                      <span>{formatDateTime(log.createdAt || log.timestamp)}</span>
                    </td>
                    <td className="px-6 py-4 font-medium text-white">{log.performedBy || log.userEmail || 'Admin trường'}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-500/10 text-teal-300 border border-teal-500/30">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-300 max-w-xs truncate">{log.details || log.description || '-'}</td>
                    <td className="px-6 py-4 font-mono text-slate-500">{log.ipAddress || '127.0.0.1'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination currentPage={page} totalPages={totalPages} onPageChange={(p) => fetchLogs(p)} />
      </div>
    </div>
  );
};
