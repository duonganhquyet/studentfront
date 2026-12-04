import React, { useState, useEffect, useMemo } from 'react';
import { schoolService } from '../../services/schoolService';
import { getImageUrl } from '../../utils/formatters';
import { Modal } from '../../components/Modal';
import { ActiveBadge } from '../../components/StatusBadge';
import { CreateSchoolAdminModal } from './CreateSchoolAdminModal';
import { Toast } from '../../components/Toast';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, sortItems } from '../../utils/filterHelpers';
import {
  IconBuilding,
  IconPlus,
  IconEdit,
  IconUserCheck,
  IconLock,
  IconUnlock,
  IconSearch,
  IconRefresh,
  IconAlertTriangle,
} from '../../components/Icons';

const DEFAULT_FILTERS = {
  searchTerm: '',
  status: 'ALL',
  fromDate: '',
  toDate: '',
};

export const ManageSchools = () => {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [confirmToggleSchool, setConfirmToggleSchool] = useState(null);

  // Form states
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [shortName, setShortName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchSchools = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await schoolService.getAllSchools();
      setSchools(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách trường:', err);
      setError(err.response?.data?.message || 'Không thể tải danh sách trường học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, []);

  const resetForm = () => {
    setSchoolName('');
    setSchoolCode('');
    setShortName('');
    setEmail('');
    setPhoneNumber('');
    setAddress('');
    setWebsite('');
    setDescription('');
    setLogoFile(null);
  };

  const handleCreateSchool = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('SchoolName', schoolName);
      formData.append('SchoolCode', schoolCode);
      if (shortName) formData.append('ShortName', shortName);
      if (email) formData.append('Email', email);
      if (phoneNumber) formData.append('PhoneNumber', phoneNumber);
      if (address) formData.append('Address', address);
      if (website) formData.append('Website', website);
      if (description) formData.append('Description', description);
      if (logoFile) formData.append('Logo', logoFile);

      await schoolService.createSchool(formData);
      setToast({ message: `Đã tạo trường "${schoolName}" thành công!`, type: 'success' });
      setIsAddModalOpen(false);
      resetForm();
      fetchSchools();
    } catch (err) {
      console.error('Lỗi tạo trường:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message || 'Không thể tạo trường.';
      setToast({ message: serverMsg, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSchool = async (e) => {
    e.preventDefault();
    if (!selectedSchool) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('SchoolName', schoolName);
      if (shortName) formData.append('ShortName', shortName);
      if (email) formData.append('Email', email);
      if (phoneNumber) formData.append('PhoneNumber', phoneNumber);
      if (address) formData.append('Address', address);
      if (website) formData.append('Website', website);
      if (description) formData.append('Description', description);
      if (logoFile) formData.append('Logo', logoFile);

      await schoolService.updateSchool(selectedSchool.id, formData);
      setToast({ message: 'Cập nhật thông tin trường học thành công!', type: 'success' });
      setIsEditModalOpen(false);
      setSelectedSchool(null);
      resetForm();
      fetchSchools();
    } catch (err) {
      console.error('Lỗi sửa trường:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message || 'Không thể cập nhật trường.';
      setToast({ message: serverMsg, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const executeToggleStatus = async () => {
    if (!confirmToggleSchool) return;
    const school = confirmToggleSchool;
    const isCurrentlyActive = school.isActive ?? school.isSystemActive ?? false;
    const displayName = school.schoolName || school.name || 'trường';
    setSubmitting(true);
    try {
      if (isCurrentlyActive) {
        await schoolService.deactivateSchool(school.id);
        setToast({ message: `Đã tạm khóa trường ${displayName}`, type: 'warning' });
      } else {
        await schoolService.activateSchool(school.id);
        setToast({ message: `Đã kích hoạt lại trường ${displayName}`, type: 'success' });
      }
      setConfirmToggleSchool(null);
      fetchSchools();
    } catch (err) {
      console.error('Lỗi thay đổi trạng thái:', err);
      setToast({ message: 'Không thể thay đổi trạng thái trường.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (school) => {
    setSelectedSchool(school);
    setSchoolName(school.schoolName || school.name || '');
    setSchoolCode(school.schoolCode || school.code || '');
    setShortName(school.shortName || '');
    setEmail(school.email || '');
    setPhoneNumber(school.phoneNumber || '');
    setAddress(school.address || '');
    setWebsite(school.website || '');
    setDescription(school.description || '');
    setLogoFile(null);
    setIsEditModalOpen(true);
  };

  const openAdminModal = (school) => {
    setSelectedSchool(school);
    setIsAdminModalOpen(true);
  };

  const filteredSchools = useMemo(() => {
    const matched = schools.filter((s) => {
      const matchSearch = matchesKeyword(
        [s.schoolName, s.name, s.schoolCode, s.code, s.shortName, s.email, s.phoneNumber, s.address],
        filters.searchTerm
      );
      const isActive = s.isActive ?? s.isSystemActive ?? false;
      const matchStatus =
        !filters.status ||
        filters.status === 'ALL' ||
        (filters.status === 'ACTIVE' && isActive) ||
        (filters.status === 'LOCKED' && !isActive);
      const matchDate = matchesDateRange(s.createdAt, filters.fromDate, filters.toDate);
      return matchSearch && matchStatus && matchDate;
    });

    return sortItems(matched, sortValue, {
      schoolName: (s) => s.schoolName || s.name || '',
      schoolCode: (s) => s.schoolCode || s.code || '',
      createdAt: (s) => (s.createdAt ? new Date(s.createdAt) : new Date(0)),
    });
  }, [schools, filters, sortValue]);

  const totalPages = Math.ceil(filteredSchools.length / pageSize) || 1;
  const paginatedSchools = filteredSchools.slice((page - 1) * pageSize, page * pageSize);

  const activeCount = schools.filter((s) => s.isActive ?? s.isSystemActive ?? false).length;
  const lockedCount = schools.length - activeCount;

  const filterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa',
        type: 'text',
        placeholder: 'Tên trường, mã trường, email, SĐT...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'status',
        label: 'Trạng thái vận hành',
        type: 'select',
        defaultValue: 'ALL',
        options: [
          { value: 'ALL', label: `Tất cả (${schools.length})` },
          { value: 'ACTIVE', label: `Đang hoạt động (${activeCount})` },
          { value: 'LOCKED', label: `Tạm khóa (${lockedCount})` },
        ],
      },
      {
        key: 'fromDate',
        label: 'Ngày tạo từ',
        type: 'date',
        advanced: true,
      },
      {
        key: 'toDate',
        label: 'Ngày tạo đến',
        type: 'date',
        advanced: true,
      },
    ],
    [schools.length, activeCount, lockedCount]
  );

  const sortOptions = [
    { value: 'createdAt:desc', label: 'Mới nhất trước' },
    { value: 'createdAt:asc', label: 'Cũ nhất trước' },
    { value: 'schoolName:asc', label: 'Tên trường (A → Z)' },
    { value: 'schoolName:desc', label: 'Tên trường (Z → A)' },
    { value: 'schoolCode:asc', label: 'Mã trường (A → Z)' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Quản Trị Đơn Vị Thành Viên
            </span>
            <h1 className="header-title">Quản Lý Danh Sách Trường Học</h1>
            <p className="header-subtitle">
              Khởi tạo trường thành viên mới, cấp tài khoản quản trị (SchoolAdmin) và điều phối trạng thái vận hành.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchSchools}
              disabled={loading}
              className="btn-sys-secondary"
            >
              <IconRefresh className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setIsAddModalOpen(true);
              }}
              className="btn-sys-primary"
            >
              <IconPlus className="w-4 h-4" />
              <span>Thêm Trường Mới</span>
            </button>
          </div>
        </div>

        {/* VÙNG 2: BỘ LỌC & TÌM KIẾM */}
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
          resultCount={filteredSchools.length}
          totalCount={schools.length}
          itemLabel="trường học"
        />

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* VÙNG 3: DANH SÁCH TRƯỜNG HỌC */}
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <span className="inline-block w-6 h-6 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
            <p>Đang tải danh sách trường học...</p>
          </div>
        ) : filteredSchools.length === 0 ? (
          <div className="p-12 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-500 text-xs">
            Không tìm thấy trường học nào phù hợp với điều kiện lọc.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedSchools.map((school) => {
                const displayName = school.schoolName || school.name;
                const displayCode = school.schoolCode || school.code;
                const isActive = school.isActive ?? school.isSystemActive ?? false;

                return (
                  <div
                    key={school.id}
                    className="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-md flex flex-col justify-between space-y-4 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        {school.logoUrl ? (
                          <img
                            src={getImageUrl(school.logoUrl)}
                            alt={displayName}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1E3A8A] font-extrabold text-xs uppercase shrink-0">
                            {displayCode || 'SCH'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                            {displayName}
                          </h3>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-[11px] font-mono font-bold text-[#1E3A8A]">
                            Mã: {displayCode}
                          </span>
                        </div>
                      </div>
                      <ActiveBadge isActive={isActive} />
                    </div>

                    <div className="text-xs text-slate-500 space-y-1">
                      <div>
                        Email: <span className="font-medium text-slate-700">{school.email || 'Chưa cập nhật'}</span>
                      </div>
                      {school.phoneNumber && (
                        <div>
                          Điện thoại: <span className="font-mono text-slate-700">{school.phoneNumber}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => openAdminModal(school)}
                        className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] border border-blue-200 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <IconUserCheck className="w-3.5 h-3.5" />
                        <span>+ Cấp Admin</span>
                      </button>

                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(school)}
                          className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Chỉnh sửa thông tin trường"
                        >
                          <IconEdit className="w-3.5 h-3.5 text-slate-500" />
                          <span>Sửa</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmToggleSchool(school)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                          }`}
                          title={isActive ? 'Tạm khóa trường' : 'Kích hoạt trường'}
                        >
                          {isActive ? (
                            <>
                              <IconLock className="w-3.5 h-3.5" />
                              <span>Khóa</span>
                            </>
                          ) : (
                            <>
                              <IconUnlock className="w-3.5 h-3.5" />
                              <span>Mở</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalCount={filteredSchools.length}
                pageSize={pageSize}
                pageSizeOptions={[6, 9, 12, 24]}
                onPageChange={setPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(1);
                }}
                itemLabel="trường học"
              />
            </div>
          </div>
        )}
      </div>

      {/* Add School Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Khởi Tạo Trường Học Mới"
        subtitle="Thiết lập thông tin định danh và logo cho trường thành viên"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateSchool} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên Trường Đào Tạo <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="VD: Trường Đại học Công nghệ Thông tin..."
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mã Trường <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                placeholder="VD: UIT, HUST, DUT..."
                className="glass-input font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên Viết Tắt
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="VD: ĐH CNTT..."
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Liên Hệ
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@school.edu.vn"
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Số Điện Thoại
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="0243xxxxxx"
                className="glass-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Logo Nhận Diện Trường (Tùy chọn)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setLogoFile(e.target.files[0] || null)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#1E3A8A] hover:file:bg-blue-100 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-end space-x-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="btn-sys-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={submitting} className="btn-sys-primary">
              {submitting ? 'Đang khởi tạo...' : 'Tạo Trường Học'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit School Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Cập Nhật Thông Tin Trường: ${selectedSchool?.schoolName || selectedSchool?.name || ''}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleUpdateSchool} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên Trường <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên Viết Tắt
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Số Điện Thoại
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="glass-input font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Logo Mới (Tùy chọn)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files[0] || null)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#1E3A8A] cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="btn-sys-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={submitting} className="btn-sys-primary">
              {submitting ? 'Đang lưu...' : 'Lưu Cập Nhật'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Modal before Locking / Activating School (Principle 4) */}
      <Modal
        isOpen={!!confirmToggleSchool}
        onClose={() => setConfirmToggleSchool(null)}
        title="Xác Nhận Thay Đổi Trạng Thái Vận Hành Trường"
        maxWidth="max-w-md"
      >
        {confirmToggleSchool && (() => {
          const isCurrentlyActive =
            confirmToggleSchool.isActive ?? confirmToggleSchool.isSystemActive ?? false;
          const displayName = confirmToggleSchool.schoolName || confirmToggleSchool.name;
          return (
            <div className="space-y-4 text-xs">
              <div
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  isCurrentlyActive
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <IconAlertTriangle
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    isCurrentlyActive ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                />
                <div className="space-y-1">
                  <p className="font-bold text-sm">
                    {isCurrentlyActive
                      ? `Tạm khóa quyền truy cập: ${displayName}?`
                      : `Kích hoạt lại hoạt động: ${displayName}?`}
                  </p>
                  <p className="leading-relaxed text-slate-700">
                    {isCurrentlyActive
                      ? 'Khi trường bị tạm khóa, các tài khoản Quản trị viên, Giảng viên và Sinh viên thuộc trường này sẽ tạm thời không thể thao tác học vụ.'
                      : 'Khi kích hoạt lại, toàn bộ tài khoản thuộc trường sẽ hoạt động bình thường trở lại.'}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setConfirmToggleSchool(null)}
                  className="btn-sys-secondary"
                >
                  Hủy thao tác
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={executeToggleStatus}
                  className={isCurrentlyActive ? 'btn-sys-danger h-[38px]' : 'btn-sys-success h-[38px]'}
                >
                  {submitting
                    ? 'Đang xử lý...'
                    : isCurrentlyActive
                    ? 'Xác nhận Tạm khóa'
                    : 'Xác nhận Kích hoạt'}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Create SchoolAdmin Modal */}
      <CreateSchoolAdminModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        school={selectedSchool}
        onSuccess={() =>
          setToast({ message: 'Cấp tài khoản Quản trị viên trường thành công!', type: 'success' })
        }
      />
    </div>
  );
};
