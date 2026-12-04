import React, { useState, useEffect, useMemo } from 'react';
import { specialCategoryService } from '../../services/specialCategoryService';
import { getImageUrl, formatDateTime } from '../../utils/formatters';
import { ReviewStatusBadge } from '../../components/StatusBadge';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, sortItems } from '../../utils/filterHelpers';
import { IconTag, IconPlus, IconFileText, IconCheckCircle } from '../../components/Icons';

const DEFAULT_REG_FILTERS = {
  searchTerm: '',
  categoryName: '',
  status: '',
  fromDate: '',
  toDate: '',
};

export const SpecialCategoryRegistration = () => {
  const [categories, setCategories] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [regFilters, setRegFilters] = useState(DEFAULT_REG_FILTERS);
  const [regSort, setRegSort] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);

  // Registration Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [catsData, regsData] = await Promise.all([
        specialCategoryService.getActiveCategories(),
        specialCategoryService.getMyRegistrations(),
      ]);
      const activeCats = (catsData || []).filter((c) => c.isActive !== false);
      setCategories(activeCats);
      setMyRegistrations(regsData || []);
      if (activeCats.length > 0) {
        setSelectedCatId(String(activeCats[0].id));
      }
    } catch (err) {
      console.error('Lỗi tải thông tin đăng ký ưu đãi:', err);
      setError(err.response?.data?.message || 'Không thể tải danh sách ưu đãi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenModal = (presetCategoryId = null) => {
    if (presetCategoryId) {
      setSelectedCatId(String(presetCategoryId));
    } else if (categories.length > 0 && !selectedCatId) {
      setSelectedCatId(String(categories[0].id));
    }
    setProofFile(null);
    setIsModalOpen(true);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCatId || !proofFile) {
      setToast({
        message: 'Vui lòng chọn danh mục và nộp file minh chứng (giấy chứng nhận, thẻ hộ nghèo...).',
        type: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('SpecialCategoryId', selectedCatId);
      formData.append('ProofFile', proofFile);

      await specialCategoryService.registerCategory(formData);
      setToast({
        message: 'Nộp đăng ký đối tượng ưu đãi thành công! Đang chờ Phòng Đào tạo xét duyệt.',
        type: 'success',
      });
      setIsModalOpen(false);
      setProofFile(null);
      fetchData();
    } catch (err) {
      console.error('Lỗi nộp đăng ký:', err);
      setToast({
        message: err.response?.data?.message || 'Không thể gửi đăng ký.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const hasApprovedRegistration = myRegistrations.some(
    (reg) =>
      reg.reviewStatus === 'Approved' ||
      reg.reviewStatus === 'Đã duyệt' ||
      reg.status === 'Approved' ||
      reg.status === 'Đã duyệt'
  );

  const regCategories = useMemo(
    () =>
      Array.from(
        new Set(myRegistrations.map((r) => r.categoryName || r.specialCategoryName).filter(Boolean))
      ).sort(),
    [myRegistrations]
  );

  const filteredRegistrations = useMemo(() => {
    const matched = myRegistrations.filter((r) => {
      const cat = r.categoryName || r.specialCategoryName || '';
      const st = r.reviewStatus || r.status || 'Pending';
      if (!matchesKeyword([cat, r.adminNote, r.rejectionReason], regFilters.searchTerm)) return false;
      if (regFilters.categoryName && cat !== regFilters.categoryName) return false;
      if (regFilters.status && st !== regFilters.status) return false;
      if (!matchesDateRange(r.createdAt, regFilters.fromDate, regFilters.toDate)) return false;
      return true;
    });

    return sortItems(matched, regSort, {
      createdAt: (r) => new Date(r.createdAt || 0),
      categoryName: (r) => r.categoryName || r.specialCategoryName || '',
    });
  }, [myRegistrations, regFilters, regSort]);

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <div className="bg-white rounded-xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Chế Độ Chính Sách &amp; Miễn Giảm Học Phí
            </span>
            <h1 className="header-title">Đăng Ký Đối Tượng Ưu Tiên &amp; Miễn Giảm</h1>
            <p className="header-subtitle">
              Dành cho sinh viên thuộc diện chính sách, hộ nghèo, cận nghèo, khuyết tật, con thương binh nộp minh chứng để xét miễn giảm học phí.
            </p>
          </div>

          {hasApprovedRegistration ? (
            <div className="text-xs text-emerald-800 bg-emerald-50 px-3.5 py-2 rounded-lg border border-emerald-200 font-bold flex items-center gap-1.5">
              <IconCheckCircle className="w-4 h-4 text-emerald-600" />
              <span>Đã có đối tượng ưu đãi được phê duyệt</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="btn-sys-primary"
            >
              <IconPlus className="w-4 h-4" />
              <span>Nộp Hồ Sơ Ưu Đãi</span>
            </button>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* VÙNG 2: DANH MỤC CHÍNH SÁCH ĐANG MỞ ĐĂNG KÝ (DON'T MAKE ME THINK) */}
        {categories.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Các Chế Độ Chính Sách Nhà Trường Đang Tiếp Nhận ({categories.length})
              </h2>
              {!hasApprovedRegistration && (
                <span className="text-xs text-slate-400 hidden sm:inline">
                  Nhấp vào danh mục để nộp hồ sơ ngay
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  onClick={() => !hasApprovedRegistration && handleOpenModal(cat.id)}
                  className={`p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3 transition-all ${
                    !hasApprovedRegistration
                      ? 'cursor-pointer hover:bg-white hover:border-[#2563EB] hover:shadow-sm'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1E3A8A]">
                        <IconTag className="w-3.5 h-3.5" />
                        <span>{cat.name}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {cat.description || 'Áp dụng theo quy định miễn giảm học phí hiện hành của Nhà trường.'}
                    </p>
                  </div>
                  {!hasApprovedRegistration && (
                    <div className="pt-2 border-t border-slate-200/70 text-[11px] font-bold text-[#1E3A8A] flex items-center justify-between">
                      <span>Đăng ký diện này</span>
                      <span>→</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VÙNG 3: LỊCH SỬ ĐƠN ĐĂNG KÝ CỦA SINH VIÊN */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Lịch Sử Hồ Sơ Đã Nộp ({myRegistrations.length})
            </h3>
            <span className="text-xs text-slate-500">
              Trạng thái thẩm định từ Phòng Công tác Sinh viên
            </span>
          </div>

          {myRegistrations.length > 0 && (
            <FilterBar
              fields={[
                {
                  key: 'searchTerm',
                  label: 'Từ khóa',
                  type: 'text',
                  placeholder: 'Tên diện chính sách, phản hồi...',
                  colSpan: 'sm:col-span-2',
                },
                {
                  key: 'categoryName',
                  label: 'Đối tượng chính sách',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả đối tượng' },
                    ...regCategories.map((c) => ({ value: c, label: c })),
                  ],
                },
                {
                  key: 'status',
                  label: 'Trạng thái duyệt',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả trạng thái' },
                    { value: 'Pending', label: 'Chờ duyệt' },
                    { value: 'Approved', label: 'Đã duyệt' },
                    { value: 'Rejected', label: 'Từ chối' },
                  ],
                },
                { key: 'fromDate', label: 'Ngày nộp từ', type: 'date', advanced: true },
                { key: 'toDate', label: 'Ngày nộp đến', type: 'date', advanced: true },
              ]}
              values={regFilters}
              onApply={(next) => {
                setRegFilters(next);
                setPage(1);
              }}
              onReset={() => {
                setRegFilters(DEFAULT_REG_FILTERS);
                setPage(1);
              }}
              sortOptions={[
                { value: 'createdAt:desc', label: 'Mới nộp nhất' },
                { value: 'createdAt:asc', label: 'Cũ nhất trước' },
                { value: 'categoryName:asc', label: 'Đối tượng (A → Z)' },
              ]}
              sortValue={regSort}
              onSortChange={(val) => {
                setRegSort(val);
                setPage(1);
              }}
              resultCount={filteredRegistrations.length}
              totalCount={myRegistrations.length}
              itemLabel="hồ sơ ưu đãi"
            />
          )}

          {loading ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              <span className="inline-block w-6 h-6 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
              <p>Đang tải đơn đăng ký ưu đãi của bạn...</p>
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="p-10 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
              {myRegistrations.length === 0
                ? 'Bạn chưa nộp hồ sơ đăng ký đối tượng ưu tiên nào. Hãy chọn một danh mục ở trên hoặc nhấn nút "Nộp Hồ Sơ Ưu Đãi" để gửi minh chứng.'
                : 'Không tìm thấy hồ sơ ưu đãi nào phù hợp với điều kiện lọc.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredRegistrations.slice((page - 1) * pageSize, page * pageSize).map((reg) => (
                  <div
                    key={reg.id}
                    className="p-5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 shadow-2xs space-y-3 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900">
                        {reg.categoryName || reg.specialCategoryName}
                      </h4>
                      <ReviewStatusBadge status={reg.reviewStatus || reg.status} />
                    </div>

                    <div className="text-xs text-slate-500 space-y-1.5">
                      <div>
                        Ngày nộp:{' '}
                        <span className="font-mono font-semibold text-slate-800">
                          {formatDateTime(reg.createdAt)}
                        </span>
                      </div>
                      {(reg.adminNote || reg.rejectionReason) && (
                        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                          <strong>Phản hồi từ Phòng Đào tạo:</strong>{' '}
                          {reg.adminNote || reg.rejectionReason}
                        </div>
                      )}
                    </div>

                    {(reg.proofDocumentPath || reg.proofFileUrl) && (
                      <div className="pt-2.5 border-t border-slate-100">
                        <a
                          href={getImageUrl(reg.proofDocumentPath || reg.proofFileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-[#1E3A8A] hover:underline font-semibold inline-flex items-center space-x-1.5"
                        >
                          <IconFileText className="w-4 h-4 text-[#1E3A8A]" />
                          <span>Xem tệp minh chứng đã đính kèm</span>
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <Pagination
                  currentPage={page}
                  totalPages={Math.ceil(filteredRegistrations.length / pageSize) || 1}
                  totalCount={filteredRegistrations.length}
                  pageSize={pageSize}
                  pageSizeOptions={[4, 8, 12]}
                  onPageChange={setPage}
                  onPageSizeChange={(newSize) => {
                    setPageSize(newSize);
                    setPage(1);
                  }}
                  itemLabel="hồ sơ ưu đãi"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Register */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nộp Hồ Sơ Minh Chứng Đối Tượng Ưu Tiên"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              1. Chọn Danh Mục Chính Sách Ưu Tiên *
            </label>
            {categories.length === 0 ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
                Hiện tại trường học chưa cấu hình danh mục ưu đãi nào. Vui lòng liên hệ Phòng Công tác Sinh viên.
              </div>
            ) : (
              <>
                <select
                  value={selectedCatId}
                  onChange={(e) => setSelectedCatId(e.target.value)}
                  className="glass-input cursor-pointer"
                >
                  <option value="">-- Chọn danh mục ưu đãi --</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {(() => {
                  const currentCat = categories.find(
                    (c) => String(c.id) === String(selectedCatId)
                  );
                  return currentCat?.description ? (
                    <div className="mt-2 p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-[#1E3A8A]">
                      <strong>Chế độ &amp; Yêu cầu:</strong> {currentCat.description}
                    </div>
                  ) : null;
                })()}
              </>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              2. Đính Kèm Tệp Minh Chứng (PDF hoặc Ảnh chụp rõ nét) *
            </label>
            <input
              type="file"
              required
              accept="application/pdf,image/*"
              onChange={(e) => setProofFile(e.target.files[0] || null)}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#1E3A8A] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-end space-x-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn-sys-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || categories.length === 0}
              className="btn-sys-primary"
            >
              <span>{submitting ? 'Đang gửi hồ sơ...' : 'Gửi Hồ Sơ Xét Duyệt'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
