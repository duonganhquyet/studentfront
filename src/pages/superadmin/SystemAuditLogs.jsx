import React, { useState, useEffect, useMemo } from 'react';
import { auditLogService } from '../../services/auditLogService';
import { schoolService } from '../../services/schoolService';
import { formatDateTime } from '../../utils/formatters';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { IconRefresh, IconClock } from '../../components/Icons';

const DEFAULT_FILTERS = {
  searchTerm: '',
  action: '',
  entityName: '',
  schoolId: '',
  userEmail: '',
  fromDate: '',
  toDate: '',
};

export const SystemAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [totalCount, setTotalCount] = useState(0);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortValue, setSortValue] = useState('createdAt:desc');

  useEffect(() => {
    schoolService
      .getAllSchools()
      .then((data) => setSchools(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const fetchLogs = async (
    currentPage = 1,
    currentPageSize = pageSize,
    activeFilters = filters,
    activeSort = sortValue
  ) => {
    setLoading(true);
    setError('');
    try {
      const [sortBy, sortDir] = (activeSort || 'createdAt:desc').split(':');
      const params = {
        pageNumber: currentPage,
        pageSize: currentPageSize,
        sortBy,
        sortDir,
      };
      if (activeFilters.searchTerm) params.searchTerm = activeFilters.searchTerm;
      if (activeFilters.action) params.action = activeFilters.action;
      if (activeFilters.entityName) params.entityName = activeFilters.entityName;
      if (activeFilters.schoolId) params.schoolId = activeFilters.schoolId;
      if (activeFilters.userEmail) params.userEmail = activeFilters.userEmail;
      if (activeFilters.fromDate) params.fromDate = activeFilters.fromDate;
      if (activeFilters.toDate) params.toDate = activeFilters.toDate;

      const data = await auditLogService.getSystemAuditLogs(params);
      setLogs(data.items || data.data || data || []);
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.totalCount !== undefined ? data.totalCount : (data.items?.length || 0));
      setPage(currentPage);
    } catch (err) {
      console.error('Lỗi tải nhật ký hệ thống:', err);
      setError(err.response?.data?.message || 'Không thể lấy dữ liệu nhật ký hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1, pageSize, filters, sortValue);
  }, [filters, sortValue]);

  const filterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa tổng hợp',
        type: 'text',
        placeholder: 'Chi tiết, hành động, email, IP...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'action',
        label: 'Mã hành động',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả hành động' },
          { value: 'CreateSchool', label: 'CreateSchool' },
          { value: 'UpdateSchool', label: 'UpdateSchool' },
          { value: 'CreateSchoolAdmin', label: 'CreateSchoolAdmin' },
          { value: 'Login', label: 'Login' },
          { value: 'ChangePassword', label: 'ChangePassword' },
          { value: 'Create', label: 'Tạo mới (Create)' },
          { value: 'Update', label: 'Cập nhật (Update)' },
          { value: 'Delete', label: 'Xóa (Delete)' },
          { value: 'Approve', label: 'Phê duyệt (Approve)' },
          { value: 'Reject', label: 'Từ chối (Reject)' },
        ],
      },
      {
        key: 'schoolId',
        label: 'Đơn vị / Trường học',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả trường' },
          ...schools.map((s) => ({
            value: String(s.id),
            label: `${s.schoolCode || ''} - ${s.schoolName || s.name}`,
          })),
        ],
      },
      {
        key: 'entityName',
        label: 'Đối tượng (Entity)',
        type: 'text',
        placeholder: 'VD: School, Student, User...',
        advanced: true,
      },
      {
        key: 'userEmail',
        label: 'Email thực hiện',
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
    [schools]
  );

  const sortOptions = [
    { value: 'createdAt:desc', label: 'Mới nhất trước' },
    { value: 'createdAt:asc', label: 'Cũ nhất trước' },
    { value: 'action:asc', label: 'Hành động (A → Z)' },
    { value: 'entityName:asc', label: 'Đối tượng (A → Z)' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              An Ninh &amp; Kiểm Toán Hạ Tầng
            </span>
            <h1 className="header-title">Nhật Ký Hệ Thống (System Audit Logs)</h1>
            <p className="header-subtitle">
              Lưu vết toàn bộ hành động khởi tạo trường, phân quyền quản trị viên, xác thực và cấu hình bảo mật tối cao.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchLogs(page, pageSize, filters, sortValue)}
            disabled={loading}
            className="btn-sys-secondary"
          >
            <IconRefresh className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới nhật ký</span>
          </button>
        </div>

        {/* Filter Bar (Backend-synced) */}
        <FilterBar
          fields={filterFields}
          values={filters}
          onApply={(next) => setFilters(next)}
          onReset={() => setFilters(DEFAULT_FILTERS)}
          sortOptions={sortOptions}
          sortValue={sortValue}
          onSortChange={(val) => setSortValue(val)}
          resultCount={totalCount}
          itemLabel="bản ghi nhật ký"
        />

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Logs Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          {loading ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              <span className="inline-block w-6 h-6 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
              <p>Đang tải dữ liệu nhật ký hệ thống...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs space-y-2">
              <p className="font-semibold text-slate-700">Không tìm thấy bản ghi nhật ký nào phù hợp.</p>
              <p className="text-slate-400">Hãy thử điều chỉnh hoặc xóa bộ lọc để xem lại toàn bộ nhật ký.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Thời Gian Ghi Nhận</th>
                    <th>Tài Khoản / Đơn Vị</th>
                    <th>Mã Hành Động</th>
                    <th>Đối Tượng</th>
                    <th>Chi Tiết Nghiệp Vụ</th>
                    <th>Địa Chỉ IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, idx) => (
                    <tr key={log.id || idx}>
                      <td className="font-mono text-xs text-slate-500 whitespace-nowrap">
                        <div className="flex items-center space-x-1.5">
                          <IconClock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatDateTime(log.createdAt || log.timestamp)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold text-slate-900">
                          {log.performedBy || log.userEmail || 'Hệ thống tự động'}
                        </div>
                        {log.schoolName && (
                          <div className="text-[11px] text-slate-500">{log.schoolName}</div>
                        )}
                      </td>
                      <td>
                        <span className="inline-flex px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-blue-50 text-[#1E3A8A] border border-blue-200">
                          {log.action}
                        </span>
                      </td>
                      <td className="text-xs font-medium text-slate-700 whitespace-nowrap">
                        {log.entityName}
                        {log.entityId ? <span className="text-slate-400 font-mono ml-1">#{log.entityId}</span> : ''}
                      </td>
                      <td className="text-slate-600 max-w-md break-words">
                        {log.details || log.description || log.newValue || '—'}
                      </td>
                      <td className="font-mono text-xs text-slate-500">
                        {log.ipAddress || '127.0.0.1'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalCount={totalCount}
            pageSize={pageSize}
            pageSizeOptions={[15, 30, 50, 100]}
            onPageChange={(p) => fetchLogs(p, pageSize, filters, sortValue)}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              fetchLogs(1, newSize, filters, sortValue);
            }}
            itemLabel="bản ghi nhật ký"
          />
        </div>
      </div>
    </div>
  );
};
