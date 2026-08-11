import React, { useState, useEffect } from 'react';
import { specialCategoryService } from '../../services/specialCategoryService';
import { getImageUrl, formatDateTime } from '../../utils/formatters';
import { Modal } from '../../components/Modal';
import { DocumentLightboxModal } from '../../components/DocumentLightboxModal';
import { Toast } from '../../components/Toast';
import { ActiveBadge } from '../../components/StatusBadge';
import { IconTag, IconPlus, IconCheckCircle, IconXCircle, IconRefresh, IconFileText, IconZap } from '../../components/Icons';

const PRESET_TUITION_CATEGORIES = [
  { name: 'Hộ nghèo (Miễn 100% Học phí)', description: 'Miễn 100% học phí cho sinh viên thuộc hộ nghèo theo NĐ 81/2021/NĐ-CP.' },
  { name: 'Hộ cận nghèo (Giảm 50% Học phí)', description: 'Giảm 50% học phí cho sinh viên gia đình thuộc hộ cận nghèo.' },
  { name: 'Con thương binh / Bệnh binh (Miễn 100% Học phí)', description: 'Miễn 100% học phí cho con của người có công với cách mạng.' },
  { name: 'Sinh viên Khuyết tật nặng (Miễn 100% Học phí)', description: 'Miễn 100% học phí đối với sinh viên bị khuyết tật nặng/đặc biệt nặng.' },
  { name: 'Mồ côi cả cha lẫn mẹ (Miễn 100% Học phí)', description: 'Miễn 100% học phí và hỗ trợ chi phí sinh hoạt cho sinh viên mồ côi.' },
  { name: 'Dân tộc thiểu số rất ít người (Giảm 70% Học phí)', description: 'Giảm 70% học phí cho sinh viên vùng đặc biệt khó khăn & vùng cao.' },
  { name: 'Con TNLĐ / Bệnh nghề nghiệp (Giảm 30% Học phí)', description: 'Giảm 30% học phí cho con cán bộ công nhân viên bị tai nạn lao động.' },
];

export const SpecialCategoriesAdmin = () => {
  const [categories, setCategories] = useState([]);
  const [pendingRegs, setPendingRegs] = useState([]);
  const [activeTab, setActiveTab] = useState('categories');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Add Category Form
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Review Modal
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedReg, setSelectedReg] = useState(null);
  const [isApproved, setIsApproved] = useState(true);
  const [adminNote, setAdminNote] = useState('');
  const [previewDocUrl, setPreviewDocUrl] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [catsData, regsData] = await Promise.all([
        specialCategoryService.getCategories(),
        specialCategoryService.getPendingRegistrations(),
      ]);
      setCategories(catsData || []);
      setPendingRegs(regsData || []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu đối tượng đặc biệt:', err);
      setError(err.response?.data?.message || 'Không thể lấy dữ liệu danh mục ưu đãi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await specialCategoryService.createCategory({ name: catName, description: catDesc });
      setToast({ message: 'Tạo danh mục thành công!', type: 'success' });
      setIsAddModalOpen(false);
      setCatName('');
      setCatDesc('');
      fetchData();
    } catch (err) {
      console.error('Lỗi tạo danh mục:', err);
      setToast({ message: err.response?.data?.message || 'Không thể tạo danh mục.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeedPresets = async () => {
    setSeeding(true);
    try {
      for (const preset of PRESET_TUITION_CATEGORIES) {
        if (!categories.some((c) => c.name === preset.name)) {
          await specialCategoryService.createCategory(preset);
        }
      }
      setToast({ message: 'Đã tự động khởi tạo các Danh mục Ưu đãi Miễn giảm Học phí chuẩn!', type: 'success' });
      fetchData();
    } catch (err) {
      console.error('Lỗi khởi tạo danh mục:', err);
      setToast({ message: 'Có lỗi xảy ra khi tạo các danh mục ưu đãi.', type: 'error' });
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleCatStatus = async (catId) => {
    try {
      await specialCategoryService.toggleCategoryStatus(catId);
      setToast({ message: 'Cập nhật trạng thái danh mục thành công!', type: 'success' });
      fetchData();
    } catch (err) {
      console.error('Lỗi đổi trạng thái danh mục:', err);
      setToast({ message: 'Không thể đổi trạng thái danh mục.', type: 'error' });
    }
  };

  const openReviewModal = (reg, approve) => {
    setSelectedReg(reg);
    setIsApproved(approve);
    setAdminNote('');
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReg) return;
    setSubmitting(true);
    try {
      await specialCategoryService.reviewRegistration(selectedReg.id, isApproved, adminNote);
      setToast({
        message: `Đã ${isApproved ? 'duyệt' : 'từ chối'} minh chứng đăng ký thành công!`,
        type: isApproved ? 'success' : 'warning',
      });
      setIsReviewModalOpen(false);
      setSelectedReg(null);
      fetchData();
    } catch (err) {
      console.error('Lỗi duyệt đăng ký:', err);
      setToast({ message: err.response?.data?.message || 'Không thể duyệt đăng ký.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-purple-500/20">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-3">
            <IconTag className="w-6 h-6 text-purple-400" />
            <span>Quản Lý Danh Mục Đối Tượng & Miễn Giảm Học Phí</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Cấu hình các mức ưu đãi miễn giảm học phí (Hộ nghèo, Con thương binh, Khuyết tật...) và duyệt minh chứng sinh viên</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleSeedPresets}
            disabled={seeding}
            className="flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all cursor-pointer"
          >
            <IconZap className={`w-4 h-4 text-amber-400 ${seeding ? 'animate-spin' : ''}`} />
            <span>⚡ Khởi Tạo 7 Mẫu Ưu Đãi Học Phí</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 hover:opacity-95 transition-all cursor-pointer"
          >
            <IconPlus className="w-4 h-4" />
            <span>Thêm Danh Mục Mới</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 space-x-6 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('categories')}
          className={`pb-3 transition-colors border-b-2 ${
            activeTab === 'categories'
              ? 'border-purple-500 text-purple-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Danh Mục Cấu Hình ({categories.length})
        </button>
        <button
          onClick={() => setActiveTab('registrations')}
          className={`pb-3 transition-colors border-b-2 ${
            activeTab === 'registrations'
              ? 'border-purple-500 text-purple-400 font-bold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Minh Chứng Chờ Duyệt ({pendingRegs.length})
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* TAB 1: CATEGORIES CONFIG */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div key={cat.id} className="glass-card p-6 rounded-3xl border border-slate-800 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{cat.name}</h3>
                  <ActiveBadge isActive={cat.isActive} />
                </div>
                <p className="text-xs text-slate-400 mt-2">{cat.description || 'Chưa có mô tả chi tiết.'}</p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  onClick={() => handleToggleCatStatus(cat.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    cat.isActive
                      ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/30'
                      : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  }`}
                >
                  {cat.isActive ? 'Tạm Ẩn Danh Mục' : 'Bật Danh Mục'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: PENDING REGISTRATIONS */}
      {activeTab === 'registrations' && (
        <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden">
          {pendingRegs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Hiện không có đơn đăng ký minh chứng nào chờ duyệt.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                  <tr>
                    <th className="px-6 py-3.5">Sinh viên (MSSV)</th>
                    <th className="px-6 py-3.5">Danh mục Miễn giảm / Ưu đãi</th>
                    <th className="px-6 py-3.5">Minh chứng (File)</th>
                    <th className="px-6 py-3.5">Ngày nộp</th>
                    <th className="px-6 py-3.5 text-right">Phê duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {pendingRegs.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-4 font-medium text-white">
                        <div>{reg.studentName || reg.fullName}</div>
                        <span className="text-[10px] font-mono font-bold text-teal-400">MSSV: {reg.studentCode}</span>
                      </td>
                      <td className="px-6 py-4 font-semibold text-purple-300">{reg.categoryName}</td>
                      <td className="px-6 py-4">
                        {(reg.proofFileUrl || reg.proofDocumentPath) ? (
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={() => setPreviewDocUrl(reg.proofFileUrl || reg.proofDocumentPath)}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 font-semibold cursor-pointer"
                            >
                              <IconFileText className="w-3.5 h-3.5 text-purple-400" />
                              <span>👁️ Xem Preview</span>
                            </button>
                            <a
                              href={getImageUrl(reg.proofFileUrl || reg.proofDocumentPath)}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
                              title="Tải về / Mở tab mới"
                            >
                              ↗️
                            </a>
                          </div>
                        ) : (
                          <span className="text-slate-500">Chưa tải file</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-400">{formatDateTime(reg.createdAt)}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => openReviewModal(reg, true)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold"
                        >
                          Duyệt
                        </button>
                        <button
                          onClick={() => openReviewModal(reg, false)}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold"
                        >
                          Từ chối
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Add Category */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Thêm Danh Mục Ưu Đãi / Miễn Giảm Học Phí Mới" maxWidth="max-w-md">
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Tên Danh Mục & Mức Miễn Giảm
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="VD: Hộ nghèo (Miễn 100% học phí)..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Mô tả Chi tiết & Chính sách áp dụng
            </label>
            <textarea
              rows={3}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Căn cứ quy định nhà nước và yêu cầu giấy tờ minh chứng..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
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
              className="px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 flex items-center space-x-2"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Tạo Danh Mục</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Review Registration */}
      <Modal isOpen={isReviewModalOpen} onClose={() => setIsReviewModalOpen(false)} title={`${isApproved ? 'Chấp Nhận' : 'Từ Chối'} Minh Chứng Đăng Ký`} maxWidth="max-w-2xl">
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 space-y-1">
            <div><span className="text-slate-400">Sinh viên:</span> <span className="font-semibold text-white">{selectedReg?.studentName || selectedReg?.fullName}</span> (<span className="font-mono text-teal-300">MSSV: {selectedReg?.studentCode}</span>)</div>
            <div><span className="text-slate-400">Danh mục:</span> <span className="font-semibold text-purple-300">{selectedReg?.categoryName}</span></div>
          </div>

          {/* Inline Proof File Preview inside Review Modal */}
          {(selectedReg?.proofFileUrl || selectedReg?.proofDocumentPath) && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                📌 Ảnh / File Minh Chứng Đính Kèm của Sinh Viên
              </label>
              <div className="w-full bg-slate-950 p-2 rounded-xl border border-slate-800 flex justify-center max-h-[300px] overflow-auto">
                {/\.(jpe?g|png|gif|webp)$/i.test(selectedReg.proofFileUrl || selectedReg.proofDocumentPath) ? (
                  <img
                    src={getImageUrl(selectedReg.proofFileUrl || selectedReg.proofDocumentPath)}
                    alt="Minh chứng"
                    className="max-w-full max-h-[280px] object-contain rounded-lg"
                  />
                ) : /\.pdf$/i.test(selectedReg.proofFileUrl || selectedReg.proofDocumentPath) ? (
                  <iframe
                    src={getImageUrl(selectedReg.proofFileUrl || selectedReg.proofDocumentPath)}
                    title="PDF Proof"
                    className="w-full h-[280px] rounded-lg border-0"
                  />
                ) : (
                  <a
                    href={getImageUrl(selectedReg.proofFileUrl || selectedReg.proofDocumentPath)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-purple-400 underline text-xs p-4"
                  >
                    Xem file đính kèm ở tab mới
                  </a>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Ghi chú của Quản trị (Admin Note)
            </label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Ghi nhận lý do duyệt hoặc từ chối..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsReviewModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-5 py-2 rounded-xl text-white text-xs font-semibold shadow-lg flex items-center space-x-2 ${
                isApproved ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30' : 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
              }`}
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Xác nhận</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Prominent Floating Lightbox Preview Modal */}
      <DocumentLightboxModal
        isOpen={!!previewDocUrl}
        onClose={() => setPreviewDocUrl(null)}
        fileUrl={previewDocUrl}
        title="File Minh Chứng Ưu Đãi"
      />
    </div>
  );
};
