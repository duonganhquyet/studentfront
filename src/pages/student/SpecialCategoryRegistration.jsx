import React, { useState, useEffect } from 'react';
import { specialCategoryService } from '../../services/specialCategoryService';
import { getImageUrl, formatDateTime } from '../../utils/formatters';
import { ReviewStatusBadge } from '../../components/StatusBadge';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { IconTag, IconPlus, IconFileText, IconCheckCircle } from '../../components/Icons';

export const SpecialCategoryRegistration = () => {
  const [categories, setCategories] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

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
      setCategories(catsData || []);
      setMyRegistrations(regsData || []);
      if (catsData?.length > 0) setSelectedCatId(catsData[0].id);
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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCatId || !proofFile) {
      setToast({ message: 'Vui lòng chọn danh mục và nộp file minh chứng (giấy chứng nhận, thẻ hộ nghèo...).', type: 'warning' });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('SpecialCategoryId', selectedCatId);
      formData.append('ProofFile', proofFile);

      await specialCategoryService.registerCategory(formData);
      setToast({ message: 'Nộp đăng ký đối tượng ưu đãi thành công! Đang chờ Admin xét duyệt.', type: 'success' });
      setIsModalOpen(false);
      setProofFile(null);
      fetchData();
    } catch (err) {
      console.error('Lỗi nộp đăng ký:', err);
      setToast({ message: err.response?.data?.message || 'Không thể gửi đăng ký.', type: 'error' });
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
            <span>Đăng Ký Ưu Đãi Đối Tượng Đặc Biệt</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Sinh viên thuộc diện chính sách, hộ nghèo, khuyết tật, con thương binh... đăng ký nộp minh chứng tại đây
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 hover:opacity-95 transition-all"
        >
          <IconPlus className="w-4 h-4" />
          <span>Nộp Đăng Ký Mới</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Registrations List */}
      <div className="glass-panel rounded-3xl border border-slate-800 p-6 space-y-6">
        <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3">
          Các Đơn Đăng Ký Đã Nộp
        </h3>

        {loading ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            <span className="inline-block w-6 h-6 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-2" />
            <p>Đang tải đơn đăng ký của bạn...</p>
          </div>
        ) : myRegistrations.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            Bạn chưa đăng ký danh mục ưu đãi đối tượng đặc biệt nào.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myRegistrations.map((reg) => (
              <div key={reg.id} className="glass-card p-5 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-start justify-between">
                  <h4 className="text-sm font-bold text-purple-300">{reg.categoryName}</h4>
                  <ReviewStatusBadge status={reg.reviewStatus || reg.status} />
                </div>

                <div className="text-xs text-slate-400 space-y-1">
                  <div>Ngày nộp: <span className="font-mono text-slate-300">{formatDateTime(reg.createdAt)}</span></div>
                  {reg.adminNote && (
                    <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-amber-300 text-[11px]">
                      Ghi chú từ Admin: {reg.adminNote}
                    </div>
                  )}
                </div>

                {reg.proofDocumentPath && (
                  <div className="pt-2 border-t border-slate-800">
                    <a
                      href={getImageUrl(reg.proofDocumentPath)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-purple-400 hover:underline font-medium inline-flex items-center space-x-1"
                    >
                      <IconFileText className="w-3.5 h-3.5" />
                      <span>Xem file minh chứng đã gửi</span>
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Register */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Đăng Ký Minh Chứng Ưu Đãi" maxWidth="max-w-xl">
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Chọn Danh Mục Ưu Đãi
            </label>
            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              File Minh Chứng (Giấy chứng nhận, Thẻ hộ nghèo...)
            </label>
            <input
              type="file"
              required
              accept="application/pdf,image/*"
              onChange={(e) => setProofFile(e.target.files[0] || null)}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-purple-600 file:text-white"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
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
                <span>Gửi Đăng Ký</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
