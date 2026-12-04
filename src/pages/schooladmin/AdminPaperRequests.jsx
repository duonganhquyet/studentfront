import React, { useState, useEffect, useMemo } from 'react';
import { paperRequestService } from '../../services/paperRequestService';
import { openInAnPreview } from '../../utils/inAnSetup';
import { formatDateTime } from '../../utils/formatters';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, sortItems } from '../../utils/filterHelpers';
import { ReviewStatusBadge, StudentStatusBadge } from '../../components/StatusBadge';
import { IconCheckCircle, IconXCircle, IconRefresh, IconDownload } from '../../components/Icons';

const DEFAULT_FILTERS = {
  searchTerm: '',
  status: 'All',
  paperType: '',
  academicStatus: '',
  hasSpecialCategory: '',
  fromDate: '',
  toDate: '',
};

export const AdminPaperRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Review Modal State
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const data = await paperRequestService.getAllRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Không thể tải danh sách yêu cầu cấp giấy tờ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const paperTypes = useMemo(
    () => Array.from(new Set(requests.map((r) => r.paperType).filter(Boolean))).sort(),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const matched = requests.filter((r) => {
      if (filters.status && filters.status !== 'All' && r.status !== filters.status) return false;
      if (filters.paperType && r.paperType !== filters.paperType) return false;
      if (filters.academicStatus && r.academicStatus !== filters.academicStatus) return false;
      if (filters.hasSpecialCategory === 'YES' && !(r.specialCategories?.length > 0)) return false;
      if (filters.hasSpecialCategory === 'NO' && r.specialCategories?.length > 0) return false;
      if (
        !matchesKeyword(
          [r.studentCode, r.fullName, r.paperType, r.note, ...(r.specialCategories || [])],
          filters.searchTerm
        )
      ) {
        return false;
      }
      if (!matchesDateRange(r.createdAt, filters.fromDate, filters.toDate)) return false;
      return true;
    });

    return sortItems(matched, sortValue, {
      createdAt: (r) => (r.createdAt ? new Date(r.createdAt) : new Date(0)),
      studentCode: (r) => r.studentCode || '',
      paperType: (r) => r.paperType || '',
      status: (r) => r.status || '',
    });
  }, [requests, filters, sortValue]);

  const totalPages = Math.ceil(filteredRequests.length / pageSize) || 1;
  const paginatedRequests = filteredRequests.slice((page - 1) * pageSize, page * pageSize);

  const handleOpenReview = (req) => {
    setSelectedReq(req);
    setReviewStatus('Approved');
    setRejectionReason('');
    setIsReviewOpen(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (reviewStatus === 'Rejected' && !rejectionReason.trim()) {
      setToast({ message: 'Vui lòng nhập lý do từ chối.', type: 'warning' });
      return;
    }

    setSubmitting(true);
    try {
      await paperRequestService.reviewRequest(selectedReq.id, {
        status: reviewStatus,
        rejectionReason: reviewStatus === 'Rejected' ? rejectionReason : null
      });
      setToast({ message: 'Đã xử lý yêu cầu thành công.', type: 'success' });
      setIsReviewOpen(false);
      fetchRequests();
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Không thể xử lý yêu cầu.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const totalPending = requests.filter(r => r.status === 'Pending').length;
  const totalApproved = requests.filter(r => r.status === 'Approved').length;
  const totalRejected = requests.filter(r => r.status === 'Rejected').length;

  const filterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa',
        type: 'text',
        placeholder: 'MSSV, họ tên, loại giấy tờ, ghi chú...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'status',
        label: 'Trạng thái duyệt',
        type: 'select',
        defaultValue: 'All',
        options: [
          { value: 'All', label: `Tất cả (${requests.length})` },
          { value: 'Pending', label: `Chờ duyệt (${totalPending})` },
          { value: 'Approved', label: `Đã duyệt (${totalApproved})` },
          { value: 'Rejected', label: `Từ chối (${totalRejected})` },
        ],
      },
      {
        key: 'paperType',
        label: 'Loại giấy tờ',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả loại giấy tờ' },
          ...paperTypes.map((p) => ({ value: p, label: p })),
        ],
      },
      {
        key: 'academicStatus',
        label: 'Trạng thái học vụ',
        type: 'select',
        advanced: true,
        options: [
          { value: '', label: 'Tất cả học vụ' },
          { value: 'Studying', label: 'Đang học' },
          { value: 'Reserved', label: 'Bảo lưu' },
          { value: 'Suspended', label: 'Đình chỉ' },
          { value: 'Quit', label: 'Thôi học' },
          { value: 'Graduated', label: 'Đã tốt nghiệp' },
        ],
      },
      {
        key: 'hasSpecialCategory',
        label: 'Diện chính sách',
        type: 'select',
        advanced: true,
        options: [
          { value: '', label: 'Tất cả' },
          { value: 'YES', label: 'Có diện chính sách' },
          { value: 'NO', label: 'Không có ĐTƯT' },
        ],
      },
      {
        key: 'fromDate',
        label: 'Ngày gửi từ',
        type: 'date',
        advanced: true,
      },
      {
        key: 'toDate',
        label: 'Ngày gửi đến',
        type: 'date',
        advanced: true,
      },
    ],
    [requests.length, totalPending, totalApproved, totalRejected, paperTypes]
  );

  const sortOptions = [
    { value: 'createdAt:desc', label: 'Mới gửi nhất' },
    { value: 'createdAt:asc', label: 'Gửi cũ nhất' },
    { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
    { value: 'paperType:asc', label: 'Loại giấy tờ (A → Z)' },
  ];

  const handleExportExcel = async () => {
    try {
      await openInAnPreview('SAM/YeuCauGiayTo', {
        items: filteredRequests.length > 0 ? filteredRequests : requests,
      });
    } catch (err) {
      setToast({ message: err.message || 'Lỗi khi mở cửa sổ In / Xuất Excel.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* CONTAINER CHÍNH */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#E2E8F0] space-y-6">
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#F1F5F9]">
          <div>
            <h1 className="header-title">Xử lý Cấp Giấy Tờ</h1>
            <p className="header-subtitle">
              Phê duyệt hoặc từ chối các yêu cầu xin cấp giấy tờ hành chính và quản lý lịch hẹn của sinh viên.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              disabled={requests.length === 0}
              className="h-[40px] px-4 py-2 border border-[#CBD5E1] bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>Xuất Excel DS Giấy tờ (.xlsx)</span>
            </button>

            <button
              onClick={fetchRequests}
              disabled={loading}
              className="h-[40px] px-4 py-2 border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-medium rounded-lg text-sm shadow-sm flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <IconRefresh className={`w-4 h-4 text-[#64748B] ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới dữ liệu</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {/* VÙNG 2: THẺ THỐNG KÊ (STAT CARDS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Thẻ 1: Tổng yêu cầu (accent: #CBD5E1 - xám) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#CBD5E1] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Tổng yêu cầu</p>
            <p className="text-[32px] font-bold text-[#0F172A] leading-tight mt-2">
              {requests.length.toLocaleString()}
            </p>
          </div>

          {/* Thẻ 2: Yêu cầu Chờ duyệt (accent: #F59E0B - vàng cam) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#F59E0B] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Chờ phê duyệt</p>
            <div className="flex items-baseline justify-between gap-2 mt-2">
              <p className="text-[32px] font-bold text-[#F59E0B] leading-tight">
                {totalPending}
              </p>
              {totalPending > 0 && (
                <span className="text-xs font-semibold text-[#B45309] bg-[#FEF3C7] px-2 py-0.5 rounded-full">
                  Cần xử lý
                </span>
              )}
            </div>
          </div>

          {/* Thẻ 3: Đã cấp & Lên lịch (accent: #2563EB - xanh dương) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#2563EB] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Đã cấp & Hẹn lịch</p>
            <p className="text-[32px] font-bold text-[#2563EB] leading-tight mt-2">
              {totalApproved}
            </p>
          </div>

          {/* Thẻ 4: Đã từ chối (accent: #EF4444 - đỏ) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#EF4444] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Đã từ chối</p>
            <p className="text-[32px] font-bold text-[#EF4444] leading-tight mt-2">
              {totalRejected}
            </p>
          </div>
        </div>

        {/* VÙNG 3: BỘ LỌC (FILTER BAR) & TOOLBAR */}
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
          resultCount={filteredRequests.length}
          totalCount={requests.length}
          itemLabel="yêu cầu"
        />

        {/* VÙNG 4: BẢNG DỮ LIỆU (DATA TABLE) */}
        {loading ? (
          <div className="text-center p-12 text-[#64748B] text-sm">
            Đang tải dữ liệu danh sách yêu cầu...
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
            <table className="admin-table w-full text-left">
              <thead>
                <tr>
                  <th>Sinh viên</th>
                  <th>Loại giấy tờ</th>
                  <th>Đối tượng / Học vụ</th>
                  <th>Trạng thái & Lịch hẹn</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-[#64748B] text-sm">
                      Không tìm thấy yêu cầu cấp giấy tờ nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  paginatedRequests.map((req) => (
                    <tr key={req.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0F172A]">{req.fullName}</div>
                        <div className="text-xs font-mono text-[#2563EB] mt-0.5">{req.studentCode}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0F172A]">{req.paperType}</div>
                        <div className="text-[11px] text-[#64748B] font-mono mt-0.5">
                          Gửi: {formatDateTime(req.createdAt)}
                        </div>
                        {req.note && (
                          <div className="text-xs text-[#64748B] italic mt-1 max-w-[280px] truncate" title={req.note}>
                            "{req.note}"
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {req.specialCategories?.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-[220px] mb-1.5">
                            {req.specialCategories.map((c, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-full text-[10px] bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-[#94A3B8] mb-1.5">Không có ĐTƯT</div>
                        )}
                        <StudentStatusBadge status={req.academicStatus} />
                      </td>

                      <td className="px-4 py-3">
                        {req.status === 'Approved' ? (
                          <div className="flex flex-col gap-1.5">
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 w-fit">
                              Đã xử lý & Có lịch hẹn
                            </span>
                            {(() => {
                              const reqDate = new Date(req.createdAt);
                              const hour = reqDate.getHours();
                              const startDate = new Date(reqDate);
                              if (hour >= 16) {
                                startDate.setDate(startDate.getDate() + 1);
                              }
                              startDate.setHours(16, 0, 0, 0);
                              const endDate = new Date(reqDate);
                              endDate.setDate(endDate.getDate() + 5);
                              endDate.setHours(16, 0, 0, 0);

                              const formatD = (d) => {
                                const dd = String(d.getDate()).padStart(2, '0');
                                const mm = String(d.getMonth() + 1).padStart(2, '0');
                                const yyyy = d.getFullYear();
                                return `${d.getHours()} giờ - 0 phút - Ngày ${dd}/${mm}/${yyyy}`;
                              };
                              return (
                                <div className="text-[11px] text-[#334155] bg-[#F8FAFC] p-2 rounded-lg border border-[#E2E8F0] space-y-0.5">
                                  <div>
                                    Hẹn từ: <strong className="text-[#2563EB]">{formatD(startDate)}</strong>
                                  </div>
                                  <div>
                                    Đến: <strong className="text-[#2563EB]">{formatD(endDate)}</strong>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        ) : req.status === 'Pending' ? (
                          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                            Chờ phê duyệt
                          </span>
                        ) : (
                          <div>
                            <span className="inline-block px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                              Đã từ chối
                            </span>
                            {req.rejectionReason && (
                              <p className="text-xs text-rose-600 mt-1 max-w-[200px] truncate" title={req.rejectionReason}>
                                Lý do: {req.rejectionReason}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {req.status === 'Pending' ? (
                          <button
                            onClick={() => handleOpenReview(req)}
                            className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                          >
                            Xét duyệt
                          </button>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">Đã xử lý</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalCount={filteredRequests.length}
              pageSize={pageSize}
              pageSizeOptions={[10, 20, 50, 100]}
              onPageChange={setPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(1);
              }}
              itemLabel="yêu cầu"
            />
          </div>
        )}
      </div>

      {/* MODAL XÉT DUYỆT YÊU CẦU */}
      <Modal
        isOpen={isReviewOpen}
        onClose={() => !submitting && setIsReviewOpen(false)}
        title="Xét Duyệt Yêu Cầu Cấp Giấy Tờ"
        maxWidth="max-w-md"
      >
        {selectedReq && (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <p className="text-xs text-[#64748B]">
                Sinh viên: <strong className="text-[#0F172A]">{selectedReq.fullName}</strong> ({selectedReq.studentCode})
              </p>
              <p className="text-xs text-[#64748B]">
                Loại giấy tờ: <strong className="text-[#2563EB]">{selectedReq.paperType}</strong>
              </p>
              {selectedReq.note && (
                <p className="text-xs text-[#64748B]">
                  Ghi chú mục đích: <span className="text-[#0F172A] italic">"{selectedReq.note}"</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-2">Quyết định phê duyệt *</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReviewStatus('Approved')}
                  className={`flex items-center justify-center space-x-2 py-3 rounded-lg border-2 transition-all cursor-pointer ${
                    reviewStatus === 'Approved'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <IconCheckCircle className="w-5 h-5 text-emerald-600" />
                  <span className="text-sm font-bold">Đồng Ý Cấp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewStatus('Rejected')}
                  className={`flex items-center justify-center space-x-2 py-3 rounded-lg border-2 transition-all cursor-pointer ${
                    reviewStatus === 'Rejected'
                      ? 'border-rose-500 bg-rose-50 text-rose-700'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <IconXCircle className="w-5 h-5 text-rose-600" />
                  <span className="text-sm font-bold">Từ Chối</span>
                </button>
              </div>
            </div>

            {reviewStatus === 'Rejected' && (
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  Lý do từ chối <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  required
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-rose-300 text-sm bg-white text-[#0F172A] focus:outline-none focus:border-rose-500"
                  placeholder="Nhập lý do không cấp giấy tờ này..."
                />
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="h-[40px] px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#64748B] text-sm font-medium transition"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`h-[40px] px-5 py-2 rounded-lg text-white text-sm font-medium shadow-sm transition cursor-pointer flex items-center justify-center ${
                  reviewStatus === 'Approved'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submitting ? 'Đang lưu...' : 'Xác Nhận'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
