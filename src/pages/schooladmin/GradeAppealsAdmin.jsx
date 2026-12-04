import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { academicService } from '../../services/academicService';
import { useSchool } from '../../hooks/useSchool';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, matchesNumberRange, sortItems } from '../../utils/filterHelpers';
import { formatDateTime } from '../../utils/formatters';
import { exportDataToExcel } from '../../utils/excelExport';
import {
  IconRefresh,
  IconDownload,
  IconCheckCircle,
  IconXCircle,
} from '../../components/Icons';

const DEFAULT_FILTERS = {
  searchTerm: '',
  semester: '',
  className: '',
  minScore: '',
  maxScore: '',
  fromDate: '',
  toDate: '',
};

export const GradeAppealsAdmin = () => {
  const { currentSchool } = useSchool();
  const [appeals, setAppeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Review Modal
  const [selectedAppeal, setSelectedAppeal] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [newScore, setNewScore] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPendingAppeals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await academicService.getPendingGradeAppeals();
      setAppeals(Array.isArray(data) ? data : []);
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Không thể tải danh sách yêu cầu phúc khảo điểm.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingAppeals();
  }, [fetchPendingAppeals]);

  const openReviewModal = (appeal, defaultStatus) => {
    setSelectedAppeal(appeal);
    setReviewStatus(defaultStatus);
    setNewScore(appeal.oldScore != null ? String(appeal.oldScore) : '');
    setReviewNote('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAppeal) return;

    if (reviewStatus === 'Approved') {
      const parsed = parseFloat(newScore);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) {
        setToast({ message: 'Điểm sau phúc khảo phải là số từ 0 đến 10.', type: 'error' });
        return;
      }
    }

    if (reviewStatus === 'Rejected' && !reviewNote.trim()) {
      setToast({ message: 'Vui lòng nhập lý do từ chối phúc khảo.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      await academicService.reviewGradeAppeal(selectedAppeal.id, {
        status: reviewStatus,
        newScore: reviewStatus === 'Approved' ? parseFloat(newScore) : null,
        reviewNote: reviewNote.trim(),
      });
      setToast({
        message:
          reviewStatus === 'Approved'
            ? `Đã phê duyệt phúc khảo và cập nhật điểm mới (${newScore}) cho SV ${selectedAppeal.studentCode}.`
            : `Đã từ chối đơn phúc khảo của SV ${selectedAppeal.studentCode}.`,
        type: 'success',
      });
      setSelectedAppeal(null);
      fetchPendingAppeals();
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Không thể xử lý yêu cầu phúc khảo.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const semesters = useMemo(
    () => Array.from(new Set(appeals.map((a) => a.semester).filter(Boolean))).sort().reverse(),
    [appeals]
  );
  const classNames = useMemo(
    () => Array.from(new Set(appeals.map((a) => a.className).filter(Boolean))).sort(),
    [appeals]
  );

  const filteredAppeals = useMemo(() => {
    const matched = appeals.filter((a) => {
      if (
        !matchesKeyword(
          [a.studentCode, a.fullName, a.className, a.subjectCode, a.subjectName, a.semester, a.reason],
          filters.searchTerm
        )
      ) {
        return false;
      }
      if (filters.semester && a.semester !== filters.semester) return false;
      if (filters.className && a.className !== filters.className) return false;
      if (!matchesNumberRange(a.oldScore, filters.minScore, filters.maxScore)) return false;
      if (!matchesDateRange(a.createdAt, filters.fromDate, filters.toDate)) return false;
      return true;
    });

    return sortItems(matched, sortValue, {
      createdAt: (a) => (a.createdAt ? new Date(a.createdAt) : new Date(0)),
      oldScore: (a) => Number(a.oldScore ?? 0),
      studentCode: (a) => a.studentCode || '',
      subjectName: (a) => a.subjectName || '',
    });
  }, [appeals, filters, sortValue]);

  const filterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa',
        type: 'text',
        placeholder: 'MSSV, họ tên, mã/tên học phần, lý do...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'semester',
        label: 'Học kỳ',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả học kỳ' },
          ...semesters.map((s) => ({ value: s, label: s })),
        ],
      },
      {
        key: 'className',
        label: 'Lớp hành chính',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả lớp' },
          ...classNames.map((c) => ({ value: c, label: c })),
        ],
      },
      {
        key: 'minScore',
        label: 'Điểm cũ từ',
        type: 'number',
        min: 0,
        max: 10,
        step: 0.1,
        placeholder: '0.0',
        advanced: true,
      },
      {
        key: 'maxScore',
        label: 'Điểm cũ đến',
        type: 'number',
        min: 0,
        max: 10,
        step: 0.1,
        placeholder: '10.0',
        advanced: true,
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
    [semesters, classNames]
  );

  const sortOptions = [
    { value: 'createdAt:desc', label: 'Mới gửi nhất' },
    { value: 'createdAt:asc', label: 'Gửi cũ nhất' },
    { value: 'oldScore:asc', label: 'Điểm cũ thấp → cao' },
    { value: 'oldScore:desc', label: 'Điểm cũ cao → thấp' },
    { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
  ];

  const totalPages = Math.ceil(filteredAppeals.length / pageSize) || 1;
  const paginatedAppeals = filteredAppeals.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = () => {
    if (filteredAppeals.length === 0) {
      setToast({ message: 'Không có đơn phúc khảo nào để xuất/in.', type: 'error' });
      return;
    }
    exportDataToExcel({
      title: 'DANH SÁCH ĐƠN PHÚC KHẢO ĐIỂM CHỜ XỬ LÝ',
      subtitle: `Tổng số đơn chờ duyệt: ${filteredAppeals.length}`,
      headers: ['STT', 'MSSV', 'Họ và tên', 'Lớp', 'Mã HP', 'Tên học phần', 'Học kỳ', 'Điểm cũ', 'Lý do phúc khảo', 'Ngày gửi'],
      rows: filteredAppeals.map((a, idx) => [
        idx + 1,
        a.studentCode,
        a.fullName,
        a.className || '—',
        a.subjectCode,
        a.subjectName,
        a.semester,
        a.oldScore,
        a.reason || '',
        formatDateTime(a.createdAt),
      ]),
      fileName: 'DanhSachPhucKhaoDiem',
      school: currentSchool,
    });
  };

  return (
    <div className="space-y-6">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Khảo Thí & Đảm Bảo Chất Lượng
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Xét Duyệt Phúc Khảo Điểm Học Phần
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Tiếp nhận, thẩm định và cập nhật điểm sau phúc khảo cho sinh viên kèm lưu vết Nhật ký Hệ thống.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              disabled={filteredAppeals.length === 0}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>In / Xuất Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={fetchPendingAppeals}
              disabled={loading}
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
          resultCount={filteredAppeals.length}
          totalCount={appeals.length}
          itemLabel="đơn phúc khảo"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">STT</th>
                <th className="py-3 px-4">Sinh viên</th>
                <th className="py-3 px-4">Học phần / Học kỳ</th>
                <th className="py-3 px-4 text-center">Điểm hiện tại</th>
                <th className="py-3 px-4">Lý do phúc khảo</th>
                <th className="py-3 px-4">Ngày gửi</th>
                <th className="py-3 px-4 text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Đang tải danh sách đơn phúc khảo...
                  </td>
                </tr>
              ) : paginatedAppeals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Hiện không có đơn phúc khảo điểm nào đang chờ duyệt.
                  </td>
                </tr>
              ) : (
                paginatedAppeals.map((a, idx) => (
                  <tr key={a.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-4 text-center font-mono text-slate-500">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{a.fullName}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {a.studentCode} {a.className ? `· ${a.className}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1E3A8A]">
                        {a.subjectCode} — {a.subjectName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {a.semester} · {a.credits} TC
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-800">{a.oldScore}</td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs">{a.reason}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">{formatDateTime(a.createdAt)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openReviewModal(a, 'Approved')}
                          className="px-2.5 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <IconCheckCircle className="w-3.5 h-3.5" />
                          <span>Duyệt & Sửa điểm</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openReviewModal(a, 'Rejected')}
                          className="px-2.5 py-1.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <IconXCircle className="w-3.5 h-3.5" />
                          <span>Từ chối</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPage(1);
            }}
            totalCount={filteredAppeals.length}
            itemLabel="đơn phúc khảo"
          />
        </div>
      </div>

      <Modal
        isOpen={Boolean(selectedAppeal)}
        onClose={() => setSelectedAppeal(null)}
        title={
          reviewStatus === 'Approved'
            ? `Phê duyệt Phúc khảo — ${selectedAppeal?.studentCode || ''}`
            : `Từ chối Phúc khảo — ${selectedAppeal?.studentCode || ''}`
        }
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            <div>
              Sinh viên: <strong>{selectedAppeal?.fullName}</strong> ({selectedAppeal?.studentCode})
            </div>
            <div>
              Học phần: <strong>{selectedAppeal?.subjectCode} — {selectedAppeal?.subjectName}</strong> ({selectedAppeal?.semester})
            </div>
            <div>
              Điểm hiện tại: <strong className="font-mono text-[#1E3A8A]">{selectedAppeal?.oldScore}</strong>
            </div>
            <div>
              Lý do SV nêu: <span className="italic">{selectedAppeal?.reason}</span>
            </div>
          </div>

          {reviewStatus === 'Approved' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Điểm tổng kết mới (thang 10) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                required
                value={newScore}
                onChange={(e) => setNewScore(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {reviewStatus === 'Approved' ? 'Ghi chú quyết định phúc khảo' : 'Lý do từ chối'}{' '}
              {reviewStatus === 'Rejected' && <span className="text-rose-600">*</span>}
            </label>
            <textarea
              rows={3}
              required={reviewStatus === 'Rejected'}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder={
                reviewStatus === 'Approved'
                  ? 'VD: Hội đồng chấm phúc khảo thống nhất điều chỉnh điểm...'
                  : 'VD: Bài thi đã được chấm đúng đáp án và biểu điểm...'
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setSelectedAppeal(null)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                reviewStatus === 'Approved'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-rose-700 hover:bg-rose-800'
              }`}
            >
              {submitting ? 'Đang xử lý...' : reviewStatus === 'Approved' ? 'Xác nhận Duyệt' : 'Xác nhận Từ chối'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default GradeAppealsAdmin;
