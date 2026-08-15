import React, { useState, useEffect } from 'react';
import { identityService } from '../../services/identityService';
import { formatDateTime } from '../../utils/formatters';
import { Modal } from '../../components/Modal';
import { Toast } from '../../components/Toast';
import { IconScan, IconCheckCircle, IconXCircle, IconRefresh } from '../../components/Icons';

export const IdentityEditRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Modal Review
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);
  const [isApproved, setIsApproved] = useState(true);
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchEditRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await identityService.getPendingEditRequests();
      setRequests(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách xin sửa CCCD:', err);
      setError(err.response?.data?.message || 'Không thể tải danh sách yêu cầu chỉnh sửa CCCD.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEditRequests();
  }, []);

  const openReviewModal = (req, approve) => {
    setSelectedReq(req);
    setIsApproved(approve);
    setAdminNote('');
    setIsModalOpen(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReq) return;
    setSubmitting(true);
    try {
      await identityService.reviewEditRequest(selectedReq.id, isApproved, adminNote);
      setToast({
        message: `Đã ${isApproved ? 'duyệt' : 'từ chối'} yêu cầu sửa dữ liệu thành công!`,
        type: isApproved ? 'success' : 'warning',
      });
      setIsModalOpen(false);
      setSelectedReq(null);
      fetchEditRequests();
    } catch (err) {
      console.error('Lỗi xử lý yêu cầu:', err);
      setToast({ message: err.response?.data?.message || 'Không thể xử lý yêu cầu.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>
        <div className="relative z-10">
          <h2 className="text-xl font-bold text-white mb-2 flex items-center space-x-2">
            <IconScan className="w-6 h-6 text-teal-400" />
            <span>Duyệt sửa thông tin hồ sơ sinh viên</span>
          </h2>
          <p className="text-xs text-slate-400">
            Dữ liệu nhân khẩu học sau khi xác thực OCR bị khóa. Sinh viên xin sửa sẽ hiển thị ở đây để Admin phê duyệt.
          </p>
        </div>

        <button
          onClick={fetchEditRequests}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-colors"
        >
          <IconRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Tải lại yêu cầu</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Requests List */}
      <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <span className="inline-block w-6 h-6 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mb-2" />
            <p>Đang tải danh sách yêu cầu xin chỉnh sửa...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Hiện không có yêu cầu chỉnh sửa dữ liệu nào đang chờ duyệt.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3.5">MÃ SINH VIÊN (MSSV)</th>
                  <th className="px-6 py-3.5">HỌ VÀ TÊN SINH VIÊN</th>
                  <th className="px-6 py-3.5">NỘI DUNG YÊU CẦU & LÝ DO CHỈNH SỬA</th>
                  <th className="px-6 py-3.5">THỜI GIAN GỬI</th>
                  <th className="px-6 py-3.5 text-right">HÀNH ĐỘNG XỬ LÝ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4">
                      <span className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono font-bold text-xs shadow-inner">
                        🆔 {req.studentCode || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-white text-xs">
                      <div>{req.requestedFullName || req.studentName || req.fullName || 'Sinh viên'}</div>
                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">Sinh viên đã xác thực hồ sơ</div>
                    </td>
                    <td className="px-6 py-4 text-slate-200 max-w-md">
                      <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                        <div className="font-medium text-amber-300 whitespace-pre-line font-mono text-[11px] leading-relaxed">{req.reason}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-400">{formatDateTime(req.createdAt)}</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => openReviewModal(req, true)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold cursor-pointer transition-all"
                      >
                        ✅ Đồng Ý Sửa
                      </button>
                      <button
                        onClick={() => openReviewModal(req, false)}
                        className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold cursor-pointer transition-all"
                      >
                        ❌ Từ Chối
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Confirmation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`${isApproved ? '✅ Chấp Nhận & Mở Khóa' : '❌ Từ Chối'} Yêu Cầu Xin Sửa Dữ Liệu`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400 font-medium">Mã sinh viên (MSSV):</span>
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-bold border border-amber-500/30">
                  🆔 {selectedReq?.studentCode || 'N/A'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {selectedReq?.createdAt ? formatDateTime(selectedReq.createdAt) : ''}
              </span>
            </div>

            <div>
              <span className="text-slate-400 font-medium">Họ và Tên sinh viên:</span>{' '}
              <span className="font-bold text-white text-sm ml-1">
                {selectedReq?.requestedFullName || selectedReq?.studentName || selectedReq?.fullName || 'Sinh viên'}
              </span>
            </div>

            <div className="pt-1">
              <span className="text-slate-400 font-medium block mb-1">Nội dung đề xuất & Lý do xin sửa:</span>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-emerald-300 font-medium leading-relaxed whitespace-pre-line text-xs font-mono">
                {selectedReq?.reason || 'Chưa có thông tin lý do.'}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Ghi chú của Quản trị viên (Admin Note)
            </label>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="VD: Đã đối soát minh chứng bản gốc CCCD và duyệt yêu cầu mở khóa sửa thông tin..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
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
              className={`px-5 py-2 rounded-xl text-white text-xs font-semibold shadow-lg flex items-center space-x-2 ${
                isApproved ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30' : 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
              }`}
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>{isApproved ? 'Duyệt & Ghi đè Profile' : 'Xác nhận Từ Chối'}</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
