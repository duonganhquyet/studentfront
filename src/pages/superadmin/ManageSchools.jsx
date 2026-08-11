import React, { useState, useEffect } from 'react';
import { schoolService } from '../../services/schoolService';
import { getImageUrl } from '../../utils/formatters';
import { Modal } from '../../components/Modal';
import { ActiveBadge } from '../../components/StatusBadge';
import { CreateSchoolAdminModal } from './CreateSchoolAdminModal';
import { Toast } from '../../components/Toast';
import {
  IconBuilding,
  IconPlus,
  IconEdit,
  IconUserCheck,
  IconLock,
  IconUnlock,
  IconSearch,
  IconRefresh,
} from '../../components/Icons';

export const ManageSchools = () => {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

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
      setToast({ message: 'Tạo trường học thành công!', type: 'success' });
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
      setToast({ message: 'Cập nhật trường học thành công!', type: 'success' });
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

  const handleToggleStatus = async (school) => {
    const isCurrentlyActive = school.isActive ?? school.isSystemActive ?? false;
    const displayName = school.schoolName || school.name || 'trường';
    try {
      if (isCurrentlyActive) {
        await schoolService.deactivateSchool(school.id);
        setToast({ message: `Đã khóa trường ${displayName}`, type: 'warning' });
      } else {
        await schoolService.activateSchool(school.id);
        setToast({ message: `Đã kích hoạt trường ${displayName}`, type: 'success' });
      }
      fetchSchools();
    } catch (err) {
      console.error('Lỗi thay đổi trạng thái:', err);
      setToast({ message: 'Không thể thay đổi trạng thái trường.', type: 'error' });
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

  const filteredSchools = schools.filter(
    (s) =>
      (s.schoolName || s.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.schoolCode || s.code || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-indigo-500/20">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-3">
            <IconBuilding className="w-6 h-6 text-indigo-400" />
            <span>Quản Lý Danh Sách Trường Học</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Cấu hình các trường trong hệ thống Multi-Tenant</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              resetForm();
              setIsAddModalOpen(true);
            }}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 hover:opacity-95 transition-all"
          >
            <IconPlus className="w-4 h-4" />
            <span>Thêm Trường Mới</span>
          </button>
        </div>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên hoặc mã trường..."
            className="w-full pl-10 pr-4 py-2 rounded-xl glass-input text-xs"
          />
        </div>
        <div className="text-xs text-slate-400">
          Hiển thị <span className="text-white font-semibold">{filteredSchools.length}</span> / {schools.length} trường
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Schools Cards / Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">
          <span className="inline-block w-6 h-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-2" />
          <p>Đang tải danh sách trường...</p>
        </div>
      ) : filteredSchools.length === 0 ? (
        <div className="p-12 glass-panel rounded-3xl text-center text-slate-400 text-xs">
          Chưa tìm thấy trường nào phù hợp.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSchools.map((school) => {
            const displayName = school.schoolName || school.name;
            const displayCode = school.schoolCode || school.code;
            const isActive = school.isActive ?? school.isSystemActive ?? false;

            return (
              <div
                key={school.id}
                className="glass-card p-6 rounded-3xl border border-slate-800 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    {school.logoUrl ? (
                      <img
                        src={getImageUrl(school.logoUrl)}
                        alt={displayName}
                        className="w-12 h-12 rounded-2xl object-cover border border-slate-700 bg-slate-800 shadow-md"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-xs uppercase">
                        {displayCode || 'SCH'}
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm font-bold text-white leading-tight">{displayName}</h3>
                      <span className="text-[11px] font-mono text-indigo-400">Mã: {displayCode}</span>
                    </div>
                  </div>
                  <ActiveBadge isActive={isActive} />
                </div>

                {school.email && (
                  <div className="text-xs text-slate-400 truncate">
                    ✉️ {school.email}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <button
                    onClick={() => openAdminModal(school)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-medium transition-colors"
                  >
                    <IconUserCheck className="w-3.5 h-3.5" />
                    <span>+ Tạo Admin</span>
                  </button>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => openEditModal(school)}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                      title="Chỉnh sửa thông tin"
                    >
                      <IconEdit className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleToggleStatus(school)}
                      className={`p-2 rounded-lg border transition-colors ${
                        isActive
                          ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30'
                          : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      }`}
                      title={isActive ? 'Tạm khóa trường' : 'Kích hoạt trường'}
                    >
                      {isActive ? <IconLock className="w-4 h-4" /> : <IconUnlock className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add School Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Thêm Trường Học Mới" maxWidth="max-w-lg">
        <form onSubmit={handleCreateSchool} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Tên Trường *
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Đại Học Công Nghệ..."
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Mã Trường *
              </label>
              <input
                type="text"
                required
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value)}
                placeholder="DUT, HUST, HCMUS..."
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Tên Viết Tắt
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="ĐHCN..."
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Email Trường
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@school.edu.vn"
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Số Điện Thoại
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="0243xxxxxx"
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Logo Trường (Ảnh)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setLogoFile(e.target.files[0] || null)}
              className="w-full px-4 py-2 rounded-xl glass-input text-xs text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 flex items-center space-x-2"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Thêm Mới</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit School Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title={`Cập Nhật Trường: ${selectedSchool?.schoolName || selectedSchool?.name || ''}`} maxWidth="max-w-lg">
        <form onSubmit={handleUpdateSchool} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Tên Trường *
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Tên Viết Tắt
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Số Điện Thoại
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Logo Mới (Tùy chọn)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files[0] || null)}
                className="w-full px-4 py-2 rounded-xl glass-input text-xs text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 flex items-center space-x-2"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Cập Nhật</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create SchoolAdmin Modal */}
      <CreateSchoolAdminModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        school={selectedSchool}
        onSuccess={() => setToast({ message: 'Tạo tài khoản Admin trường thành công!', type: 'success' })}
      />
    </div>
  );
};
