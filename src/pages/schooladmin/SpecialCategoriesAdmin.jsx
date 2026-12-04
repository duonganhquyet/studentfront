import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { specialCategoryService } from '../../services/specialCategoryService';
import { ReviewStatusBadge as StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { Toast } from '../../components/Toast';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, sortItems } from '../../utils/filterHelpers';
import { formatDate, getImageUrl } from '../../utils/formatters';
import { exportDataToExcel } from '../../utils/excelExport';
import { IconDownload, IconPlus, IconFileText, IconTag, IconEye } from '../../components/Icons';

const DEFAULT_REG_FILTERS = {
  searchTerm: '',
  categoryName: '',
  status: '',
  hasProof: '',
  fromDate: '',
  toDate: '',
};

const DEFAULT_CAT_FILTERS = {
  searchTerm: '',
  isActive: 'ALL',
};

const SpecialCategoriesAdmin = () => {
  const [activeTab, setActiveTab] = useState('registrations'); // 'registrations' | 'categories'
  const [categories, setCategories] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Filters
  const [regFilters, setRegFilters] = useState(DEFAULT_REG_FILTERS);
  const [regSort, setRegSort] = useState('createdAt:desc');
  const [catFilters, setCatFilters] = useState(DEFAULT_CAT_FILTERS);
  const [catSort, setCatSort] = useState('name:asc');

  // Create Category Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Review Registration Modal
  const [selectedReg, setSelectedReg] = useState(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isApproved, setIsApproved] = useState(true);
  const [rejectionReason, setRejectionReason] = useState('');

  // Pagination
  const [regPage, setRegPage] = useState(1);
  const [regPageSize, setRegPageSize] = useState(10);
  const [catPage, setCatPage] = useState(1);
  const [catPageSize, setCatPageSize] = useState(10);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catData, regData] = await Promise.all([
        specialCategoryService.getCategories(),
        specialCategoryService.getPendingRegistrations(),
      ]);
      setCategories(Array.isArray(catData) ? catData : []);
      setRegistrations(Array.isArray(regData) ? regData : []);
    } catch (err) {
      setToast({ message: 'Không thể tải dữ liệu đối tượng chính sách & miễn giảm.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await specialCategoryService.createCategory({ name: catName, description: catDesc });
      setToast({ message: `Đã thêm danh mục "${catName}" thành công!`, type: 'success' });
      setIsAddModalOpen(false);
      setCatName('');
      setCatDesc('');
      fetchData();
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi tạo danh mục.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (cat) => {
    try {
      await specialCategoryService.toggleCategoryStatus(cat.id);
      setToast({
        message: `Đã ${cat.isActive ? 'tạm ngưng' : 'kích hoạt'} danh mục "${cat.name}"`,
        type: 'success',
      });
      fetchData();
    } catch (err) {
      setToast({ message: 'Lỗi khi cập nhật trạng thái danh mục.', type: 'error' });
    }
  };

  const openReviewModal = (reg, approve) => {
    setSelectedReg(reg);
    setIsApproved(approve);
    setRejectionReason('');
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReg) return;
    if (!isApproved && !rejectionReason.trim()) {
      setToast({ message: 'Vui lòng nhập lý do từ chối.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      await specialCategoryService.reviewRegistration(selectedReg.id, isApproved, rejectionReason);
      setToast({
        message: isApproved
          ? `Đã phê duyệt đối tượng ưu tiên cho SV ${selectedReg.fullName || selectedReg.studentCode}`
          : 'Đã từ chối hồ sơ đăng ký.',
        type: 'success',
      });
      setIsReviewModalOpen(false);
      setSelectedReg(null);
      fetchData();
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi duyệt hồ sơ.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportExcel = () => {
    if (activeTab === 'registrations') {
      if (registrations.length === 0) {
        setToast({ message: 'Hiện không có đơn đăng ký chờ duyệt nào để xuất Excel.', type: 'error' });
        return;
      }
      exportDataToExcel({
        title: 'DANH SÁCH SINH VIÊN ĐĂNG KÝ ĐỐI TƯỢNG CHÍNH SÁCH & MIỄN GIẢM HỌC PHÍ',
        subtitle: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')} | Số hồ sơ: ${registrations.length}`,
        headers: ['STT', 'Mã Sinh Viên', 'Họ và Tên', 'Đối Tượng Chính Sách Đăng Ký', 'Ngày Nộp Hồ Sơ', 'Trạng Thái'],
        rows: registrations.map((r, i) => [
          i + 1,
          r.studentCode || `#${r.studentId}`,
          r.fullName || r.studentName || '—',
          r.categoryName || r.specialCategoryName || '—',
          formatDate(r.createdAt || r.registeredAt),
          r.status === 'Approved' ? 'Đã duyệt' : r.status === 'Rejected' ? 'Từ chối' : 'Chờ duyệt',
        ]),
        fileName: `DangKyChinhSachMienGiam_${new Date().toISOString().slice(0, 10)}.xls`,
        sheetName: 'DonDangKyChinhSach',
      });
      setToast({ message: 'Đã xuất file Excel danh sách đăng ký chính sách!', type: 'success' });
    } else {
      if (categories.length === 0) {
        setToast({ message: 'Không có danh mục nào để xuất Excel.', type: 'error' });
        return;
      }
      exportDataToExcel({
        title: 'DANH MỤC ĐỐI TƯỢNG CHÍNH SÁCH & MIỄN GIẢM HỌC PHÍ CỦA TRƯỜNG',
        subtitle: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')} | Tổng số danh mục: ${categories.length}`,
        headers: ['STT', 'Mã Danh Mục', 'Tên Đối Tượng Chính Sách / Học Bổng', 'Mô Tả Chế Độ Ưu Đãi', 'Trạng Thái Áp Dụng'],
        rows: categories.map((c, i) => [
          i + 1,
          `#${c.id}`,
          c.name,
          c.description || '—',
          c.isActive ? 'Đang áp dụng' : 'Tạm ngưng',
        ]),
        fileName: `DanhMucChinhSachUuDai_${new Date().toISOString().slice(0, 10)}.xls`,
        sheetName: 'DanhMucUuDai',
      });
      setToast({ message: 'Đã xuất file Excel danh mục chính sách ưu đãi!', type: 'success' });
    }
  };

  const regCategoryNames = useMemo(
    () =>
      Array.from(
        new Set(registrations.map((r) => r.categoryName || r.specialCategoryName).filter(Boolean))
      ).sort(),
    [registrations]
  );

  const filteredRegistrations = useMemo(() => {
    const matched = registrations.filter((r) => {
      if (
        !matchesKeyword(
          [r.studentCode, r.fullName, r.studentName, r.categoryName, r.specialCategoryName],
          regFilters.searchTerm
        )
      ) {
        return false;
      }
      const cat = r.categoryName || r.specialCategoryName || '';
      if (regFilters.categoryName && cat !== regFilters.categoryName) return false;
      const st = r.status || 'Pending';
      if (regFilters.status && st !== regFilters.status) return false;
      const hasFile = Boolean(r.proofFileUrl || r.proofDocumentPath);
      if (regFilters.hasProof === 'YES' && !hasFile) return false;
      if (regFilters.hasProof === 'NO' && hasFile) return false;
      if (!matchesDateRange(r.createdAt || r.registeredAt, regFilters.fromDate, regFilters.toDate)) return false;
      return true;
    });

    return sortItems(matched, regSort, {
      createdAt: (r) => new Date(r.createdAt || r.registeredAt || 0),
      studentCode: (r) => r.studentCode || '',
      categoryName: (r) => r.categoryName || r.specialCategoryName || '',
    });
  }, [registrations, regFilters, regSort]);

  const filteredCategories = useMemo(() => {
    const matched = categories.filter((c) => {
      if (!matchesKeyword([c.name, c.description], catFilters.searchTerm)) return false;
      if (catFilters.isActive === 'ACTIVE' && !c.isActive) return false;
      if (catFilters.isActive === 'INACTIVE' && c.isActive) return false;
      return true;
    });

    return sortItems(matched, catSort, {
      name: (c) => c.name || '',
      id: (c) => Number(c.id || 0),
    });
  }, [categories, catFilters, catSort]);

  const regTotalPages = Math.ceil(filteredRegistrations.length / regPageSize) || 1;
  const paginatedRegistrations = filteredRegistrations.slice(
    (regPage - 1) * regPageSize,
    regPage * regPageSize
  );

  const catTotalPages = Math.ceil(filteredCategories.length / catPageSize) || 1;
  const paginatedCategories = filteredCategories.slice((catPage - 1) * catPageSize, catPage * catPageSize);
  const activeCatCount = categories.filter((c) => c.isActive).length;

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Page Header & Stats */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Công tác Sinh viên & Chế độ Chính sách
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Đối Tượng Chính Sách & Miễn Giảm Học Phí
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Xét duyệt hồ sơ minh chứng miễn giảm học phí, trợ cấp xã hội và quản lý danh mục diện ưu tiên theo Nghị định 81/2021/NĐ-CP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>
                Xuất Excel ({activeTab === 'registrations' ? 'DS Đơn đăng ký' : 'Danh mục Chính sách'})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 rounded-md bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              <span>Thêm Danh Mục Chính Sách</span>
            </button>
          </div>
        </div>

        {/* Stat Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
          <div className="stat-card border-l-4 border-l-amber-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Hồ Sơ Đang Chờ Xét Duyệt
            </span>
            <span className="text-2xl font-extrabold text-amber-700 font-mono mt-1 block">
              {registrations.length}
            </span>
            <span className="text-[11px] text-slate-500">Đơn đăng ký cần kiểm tra minh chứng</span>
          </div>

          <div className="stat-card border-l-4 border-l-[#1E3A8A]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Tổng Danh Mục Chính Sách
            </span>
            <span className="text-2xl font-extrabold text-slate-900 font-mono mt-1 block">
              {categories.length}
            </span>
            <span className="text-[11px] text-slate-500">Chế độ miễn giảm học phí & học bổng</span>
          </div>

          <div className="stat-card border-l-4 border-l-emerald-700">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Danh Mục Đang Mở Đăng Ký
            </span>
            <span className="text-2xl font-extrabold text-emerald-700 font-mono mt-1 block">
              {activeCatCount}
            </span>
            <span className="text-[11px] text-slate-500">Sinh viên có thể nộp hồ sơ trực tuyến</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('registrations')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'registrations'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <IconFileText className="w-4 h-4" />
            <span>Đơn Đăng Ký Chờ Duyệt</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
              {registrations.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'categories'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <IconTag className="w-4 h-4" />
            <span>Danh Mục Đối Tượng Ưu Tiên ({categories.length})</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-400">
          Đang tải dữ liệu...
        </div>
      ) : activeTab === 'registrations' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <FilterBar
              fields={[
                {
                  key: 'searchTerm',
                  label: 'Từ khóa',
                  type: 'text',
                  placeholder: 'MSSV, họ tên, tên diện chính sách...',
                  colSpan: 'sm:col-span-2',
                },
                {
                  key: 'categoryName',
                  label: 'Đối tượng chính sách',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả đối tượng' },
                    ...regCategoryNames.map((n) => ({ value: n, label: n })),
                  ],
                },
                {
                  key: 'hasProof',
                  label: 'File minh chứng',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả' },
                    { value: 'YES', label: 'Có file minh chứng' },
                    { value: 'NO', label: 'Chưa đính kèm' },
                  ],
                },
                {
                  key: 'status',
                  label: 'Trạng thái',
                  type: 'select',
                  advanced: true,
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
                setRegPage(1);
              }}
              onReset={() => {
                setRegFilters(DEFAULT_REG_FILTERS);
                setRegPage(1);
              }}
              sortOptions={[
                { value: 'createdAt:desc', label: 'Mới nộp nhất' },
                { value: 'createdAt:asc', label: 'Nộp cũ nhất' },
                { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
                { value: 'categoryName:asc', label: 'Đối tượng (A → Z)' },
              ]}
              sortValue={regSort}
              onSortChange={(val) => {
                setRegSort(val);
                setRegPage(1);
              }}
              resultCount={filteredRegistrations.length}
              totalCount={registrations.length}
              itemLabel="đơn đăng ký"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3.5 px-4">Mã SV</th>
                  <th className="py-3.5 px-4">Họ và Tên Sinh Viên</th>
                  <th className="py-3.5 px-4">Đối Tượng Đăng Ký</th>
                  <th className="py-3.5 px-4">File Minh Chứng</th>
                  <th className="py-3.5 px-4">Ngày Nộp</th>
                  <th className="py-3.5 px-4">Trạng Thái</th>
                  <th className="py-3.5 px-4 text-right">Thao Tác Xét Duyệt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-slate-700">
                {paginatedRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      Hiện không có đơn đăng ký đối tượng ưu tiên nào đang chờ duyệt.
                    </td>
                  </tr>
                ) : (
                  paginatedRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                        {reg.studentCode || `#${reg.studentId}`}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {reg.fullName || reg.studentName || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-xs">
                          {reg.categoryName || reg.specialCategoryName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {reg.proofFileUrl || reg.proofDocumentPath ? (
                          <a
                            href={getImageUrl(reg.proofFileUrl || reg.proofDocumentPath)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-300 font-semibold hover:bg-slate-200"
                          >
                            <IconEye className="w-3.5 h-3.5" />
                            <span>Xem minh chứng</span>
                          </a>
                        ) : (
                          <span className="text-slate-400">Không có file</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {formatDate(reg.createdAt || reg.registeredAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={reg.status || 'Pending'} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openReviewModal(reg, true)}
                            className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            Phê duyệt
                          </button>
                          <button
                            type="button"
                            onClick={() => openReviewModal(reg, false)}
                            className="px-3 py-1.5 rounded bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                          >
                            Từ chối
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredRegistrations.length > 0 && (
            <Pagination
              currentPage={regPage}
              totalPages={regTotalPages}
              totalCount={filteredRegistrations.length}
              pageSize={regPageSize}
              onPageChange={setRegPage}
              onPageSizeChange={(newSize) => {
                setRegPageSize(newSize);
                setRegPage(1);
              }}
              itemLabel="đơn đăng ký"
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <FilterBar
            fields={[
              {
                key: 'searchTerm',
                label: 'Từ khóa',
                type: 'text',
                placeholder: 'Tên danh mục, mô tả chế độ ưu đãi...',
                colSpan: 'sm:col-span-2',
              },
              {
                key: 'isActive',
                label: 'Trạng thái áp dụng',
                type: 'select',
                defaultValue: 'ALL',
                options: [
                  { value: 'ALL', label: `Tất cả (${categories.length})` },
                  { value: 'ACTIVE', label: `Đang mở đăng ký (${activeCatCount})` },
                  { value: 'INACTIVE', label: `Tạm ngưng (${categories.length - activeCatCount})` },
                ],
              },
            ]}
            values={catFilters}
            onApply={(next) => {
              setCatFilters(next);
              setCatPage(1);
            }}
            onReset={() => {
              setCatFilters(DEFAULT_CAT_FILTERS);
              setCatPage(1);
            }}
            sortOptions={[
              { value: 'name:asc', label: 'Tên danh mục (A → Z)' },
              { value: 'name:desc', label: 'Tên danh mục (Z → A)' },
              { value: 'id:desc', label: 'Mới thêm nhất' },
            ]}
            sortValue={catSort}
            onSortChange={(val) => {
              setCatSort(val);
              setCatPage(1);
            }}
            resultCount={filteredCategories.length}
            totalCount={categories.length}
            itemLabel="danh mục"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedCategories.length === 0 ? (
              <div className="col-span-full bg-white rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-400">
                Chưa có danh mục chính sách nào.
              </div>
            ) : (
              paginatedCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between hover:border-blue-300 transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px] font-bold">
                        Mã #{cat.id}
                      </span>
                      <StatusBadge status={cat.isActive ? 'Active' : 'Inactive'} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mb-1.5">{cat.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {cat.description || 'Chưa có mô tả chi tiết.'}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(cat)}
                      className={`px-3.5 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                        cat.isActive
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {cat.isActive ? 'Tạm ngưng áp dụng' : 'Kích hoạt lại'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {filteredCategories.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <Pagination
                currentPage={catPage}
                totalPages={catTotalPages}
                totalCount={filteredCategories.length}
                pageSize={catPageSize}
                onPageChange={setCatPage}
                onPageSizeChange={(newSize) => {
                  setCatPageSize(newSize);
                  setCatPage(1);
                }}
                itemLabel="danh mục"
              />
            </div>
          )}
        </div>
      )}

      {/* Add Category Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Thêm Danh Mục Chính Sách / Miễn Giảm Học Phí"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tên Đối Tượng / Chính Sách Ưu Tiên *
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="VD: Hộ nghèo (Miễn 100% Học phí)..."
              className="glass-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Mô Tả Chế Độ Ưu Đãi & Hồ Sơ Yêu Cầu
            </label>
            <textarea
              rows={3}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Mô tả mức miễn giảm học phí và giấy tờ minh chứng cần nộp..."
              className="glass-input"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Đang tạo...' : 'Tạo Danh Mục'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        title={isApproved ? 'Phê Duyệt Hồ Sơ Đối Tượng Chính Sách' : 'Từ Chối Hồ Sơ Đối Tượng Chính Sách'}
      >
        {selectedReg && (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <p>
                <span className="text-slate-500">Sinh viên:</span>{' '}
                <strong className="text-slate-900">
                  {selectedReg.fullName || selectedReg.studentName} ({selectedReg.studentCode})
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Diện đăng ký:</span>{' '}
                <strong className="text-purple-700">
                  {selectedReg.categoryName || selectedReg.specialCategoryName}
                </strong>
              </p>
            </div>

            {!isApproved && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Lý Do Từ Chối *
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Nhập lý do từ chối (VD: Giấy chứng nhận hết hiệu lực, ảnh mờ...)"
                  className="glass-input"
                />
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`px-5 py-2 rounded-lg text-white text-xs font-bold cursor-pointer ${
                  isApproved ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submitting ? 'Đang xử lý...' : isApproved ? 'Xác Nhận Phê Duyệt' : 'Xác Nhận Từ Chối'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default SpecialCategoriesAdmin;
