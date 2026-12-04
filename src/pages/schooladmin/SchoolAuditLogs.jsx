import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { auditLogService } from '../../services/auditLogService';
import { openInAnPreview } from '../../utils/inAnSetup';
import { Toast } from '../../components/Toast';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { formatDateTime } from '../../utils/formatters';
import { IconDownload, IconRefresh } from '../../components/Icons';

const DEFAULT_FILTERS = {
  searchTerm: '',
  action: '',
  entityName: '',
  userEmail: '',
  fromDate: '',
  toDate: '',
};

const SchoolAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchLogs = useCallback(
    async (currentPage = page, currentSize = pageSize, activeFilters = filters, activeSort = sortValue) => {
      setLoading(true);
      try {
        const [sortBy, sortDir] = (activeSort || 'createdAt:desc').split(':');
        const params = {
          pageNumber: currentPage,
          pageSize: currentSize,
          sortBy,
          sortDir,
        };
        if (activeFilters.searchTerm) params.searchTerm = activeFilters.searchTerm;
        if (activeFilters.action) params.action = activeFilters.action;
        if (activeFilters.entityName) params.entityName = activeFilters.entityName;
        if (activeFilters.userEmail) params.userEmail = activeFilters.userEmail;
        if (activeFilters.fromDate) params.fromDate = activeFilters.fromDate;
        if (activeFilters.toDate) params.toDate = activeFilters.toDate;

        const data = await auditLogService.getSchoolAuditLogs(params);

        if (data && Array.isArray(data.items)) {
          setLogs(data.items);
          setTotalPages(data.totalPages || Math.ceil((data.totalCount || 0) / currentSize) || 1);
          setTotalCount(data.totalCount || data.items.length);
        } else if (Array.isArray(data)) {
          setLogs(data);
          setTotalPages(1);
          setTotalCount(data.length);
        } else {
          setLogs([]);
          setTotalCount(0);
        }
      } catch (err) {
        setToast({ message: 'Không thể tải nhật ký hoạt động của trường.', type: 'error' });
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, filters, sortValue]
  );

  useEffect(() => {
    fetchLogs(page, pageSize, filters, sortValue);
  }, [page, pageSize, filters, sortValue]);

  const filterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa tổng hợp',
        type: 'text',
        placeholder: 'Hành động, đối tượng, chi tiết thay đổi...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'action',
        label: 'Hành động',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả hành động' },
          { value: 'Create', label: 'Tạo mới (Create)' },
          { value: 'Update', label: 'Cập nhật (Update)' },
          { value: 'Delete', label: 'Xóa (Delete)' },
          { value: 'Approve', label: 'Phê duyệt (Approve)' },
          { value: 'Reject', label: 'Từ chối (Reject)' },
          { value: 'Grade', label: 'Chấm điểm / Phúc khảo (Grade)' },
          { value: 'Status', label: 'Đổi trạng thái (Status)' },
          { value: 'Login', label: 'Đăng nhập (Login)' },
        ],
      },
      {
        key: 'entityName',
        label: 'Đối tượng (Module)',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả đối tượng' },
          { value: 'Student', label: 'Sinh viên (Student)' },
          { value: 'StudentGrade', label: 'Điểm học phần (StudentGrade)' },
          { value: 'GradeAppeal', label: 'Phúc khảo điểm (GradeAppeal)' },
          { value: 'StudentDocument', label: 'Hồ sơ tài liệu (StudentDocument)' },
          { value: 'StudentPaperRequest', label: 'Cấp giấy tờ (PaperRequest)' },
          { value: 'Teacher', label: 'Giảng viên (Teacher)' },
          { value: 'AcademicClass', label: 'Lớp hành chính (AcademicClass)' },
        ],
      },
      {
        key: 'userEmail',
        label: 'Tài khoản thực hiện',
        type: 'text',
        placeholder: 'Nhập email tài khoản...',
        advanced: true,
      },
      {
        key: 'fromDate',
        label: 'Từ ngày',
        type: 'date',
        advanced: true,
      },
      {
        key: 'toDate',
        label: 'Đến ngày',
        type: 'date',
        advanced: true,
      },
    ],
    []
  );

  const sortOptions = [
    { value: 'createdAt:desc', label: 'Mới nhất trước' },
    { value: 'createdAt:asc', label: 'Cũ nhất trước' },
    { value: 'action:asc', label: 'Hành động (A → Z)' },
    { value: 'entityName:asc', label: 'Đối tượng (A → Z)' },
  ];

  const handleExportExcel = async () => {
    try {
      const descParts = [
        filters.searchTerm ? `Từ khóa: "${filters.searchTerm}"` : '',
        filters.action ? `Hành động: ${filters.action}` : '',
        filters.entityName ? `Đối tượng: ${filters.entityName}` : '',
        filters.fromDate || filters.toDate ? `Thời gian: ${filters.fromDate || '...'} → ${filters.toDate || '...'}` : '',
      ].filter(Boolean);

      await openInAnPreview('SAM/NhatKyHeThong', {
        items: logs,
        boLoc: descParts.length > 0 ? descParts.join(' | ') : 'Toàn bộ nhật ký hiển thị',
      });
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở cửa sổ In / Xuất Excel nhật ký.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Giám sát An toàn &amp; Minh bạch Học vụ
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Nhật Ký Hoạt Động Hệ Thống (Audit Logs)
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Lưu vết toàn bộ lịch sử chấm điểm, điều chỉnh điểm số, thay đổi trạng thái hồ sơ và thao tác quản trị tại trường.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={logs.length === 0}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>Xuất Excel Nhật Ký (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={() => fetchLogs(page, pageSize, filters, sortValue)}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconRefresh className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        <FilterBar
          fields={filterFields}
          values={filters}
          onApply={(next) => {
            setFilters(next);
            setPage(1);
          }}
          onReset={() => {
            setFilters(DEFAULT_FILTERS);
            setPage(1);
          }}
          sortOptions={sortOptions}
          sortValue={sortValue}
          onSortChange={(val) => {
            setSortValue(val);
            setPage(1);
          }}
          resultCount={totalCount}
          itemLabel="bản ghi nhật ký"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Thời Gian</th>
                <th className="py-3.5 px-4">Tài Khoản Thực Hiện</th>
                <th className="py-3.5 px-4">Hành Động</th>
                <th className="py-3.5 px-4">Đối Tượng</th>
                <th className="py-3.5 px-4">Chi Tiết Thay Đổi (Cũ → Mới)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Đang tải nhật ký hoạt động...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Không tìm thấy bản ghi nhật ký nào phù hợp với điều kiện lọc.
                  </td>
                </tr>
              ) : (
                logs.map((log, index) => (
                  <tr key={log.id || index} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.timestamp || log.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {log.userEmail || log.userName || `User #${log.userId || 'System'}`}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[11px] font-bold">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">
                      {log.entityName || '—'}{' '}
                      {log.entityId && (
                        <span className="font-mono text-[11px] text-slate-400">#{log.entityId}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      {log.oldValue || log.newValue ? (
                        <div className="space-y-1 text-[11px]">
                          {log.oldValue && (
                            <div className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200/60 truncate">
                              <strong>Cũ:</strong> {log.oldValue}
                            </div>
                          )}
                          {log.newValue && (
                            <div className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60 truncate">
                              <strong>Mới:</strong> {log.newValue}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500">{log.details || log.description || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={pageSize}
          pageSizeOptions={[15, 30, 50, 100]}
          onPageChange={(newPage) => setPage(newPage)}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(1);
          }}
          itemLabel="bản ghi"
        />
      </div>
    </div>
  );
};

export default SchoolAuditLogs;
