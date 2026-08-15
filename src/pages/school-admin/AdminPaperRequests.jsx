import React, { useState, useEffect } from 'react';
import { paperRequestService } from '../../services/paperRequestService';
import { formatDateTime } from '../../utils/formatters';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { ReviewStatusBadge, StudentStatusBadge } from '../../components/StatusBadge';
import { IconFileText, IconCheckCircle, IconXCircle, IconRefresh, IconSearch } from '../../components/Icons';

export const AdminPaperRequests = () => {
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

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
      setRequests(data);
      applyFilters(data, searchTerm, statusFilter);
    } catch (err) {
      setError('Không thể tải danh sách yêu cầu cấp giấy tờ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const applyFilters = (data, search, status) => {
    let filtered = data;
    if (status !== 'All') {
      filtered = filtered.filter(r => r.status === status);
    }
    if (search.trim()) {
      const lowerSearch = search.toLowerCase();
      filtered = filtered.filter(r => 
        (r.studentCode || '').toLowerCase().includes(lowerSearch) ||
        (r.fullName || '').toLowerCase().includes(lowerSearch) ||
        (r.paperType || '').toLowerCase().includes(lowerSearch)
      );
    }
    setFilteredRequests(filtered);
  };

  useEffect(() => {
    applyFilters(requests, searchTerm, statusFilter);
  }, [searchTerm, statusFilter, requests]);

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

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-teal-500/20">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-3">
            <IconFileText className="w-6 h-6 text-teal-400" />
            <span>Quản Lý Cấp Giấy Tờ</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Phê duyệt hoặc từ chối các yêu cầu xin cấp giấy tờ hành chính của sinh viên.</p>
        </div>
        <button
          onClick={fetchRequests}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium"
        >
          <IconRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="glass-panel rounded-3xl border border-slate-800 p-6 space-y-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <IconSearch className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm theo MSSV, Họ tên, Loại giấy tờ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl glass-input text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-48 px-4 py-2 rounded-xl glass-input text-xs"
          >
            <option value="All">Tất cả trạng thái</option>
            <option value="Pending">Chờ duyệt</option>
            <option value="Approved">Đã duyệt</option>
            <option value="Rejected">Đã từ chối</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center p-12 text-slate-400 text-xs">Đang tải dữ liệu...</div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-500/10 text-rose-400 text-xs border border-rose-500/20">{error}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider">
                  <th className="p-3 font-semibold">Sinh viên</th>
                  <th className="p-3 font-semibold">Loại giấy tờ</th>
                  <th className="p-3 font-semibold">Đối tượng / Học vụ</th>
                  <th className="p-3 font-semibold">Trạng thái</th>
                  <th className="p-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredRequests.length === 0 ? (
                  <tr><td colSpan="5" className="p-8 text-center text-slate-400 text-xs">Không tìm thấy yêu cầu nào.</td></tr>
                ) : (
                  filteredRequests.map(req => (
                    <tr key={req.id} className="hover:bg-slate-800/30 transition-colors group">
                      <td className="p-3">
                        <p className="text-sm font-bold text-white">{req.fullName}</p>
                        <p className="text-xs text-teal-400 font-mono">{req.studentCode}</p>
                      </td>
                      <td className="p-3">
                        <p className="text-sm text-slate-200 font-medium">{req.paperType}</p>
                        <p className="text-[10px] text-slate-400 font-mono">Gửi: {formatDateTime(req.createdAt)}</p>
                        {req.note && <p className="text-[10px] text-slate-500 italic mt-1 max-w-[250px] truncate" title={req.note}>"{req.note}"</p>}
                      </td>
                      <td className="p-3">
                        {req.specialCategories?.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-[200px] mb-2">
                            {req.specialCategories.map((c, i) => (
                              <span key={i} className="px-2 py-0.5 rounded text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/30 whitespace-nowrap">
                                {c}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-500 mb-2">Không có ĐTƯT</div>
                        )}
                        <StudentStatusBadge status={req.academicStatus} />
                      </td>
                      <td className="p-3">
                        {req.status === 'Approved' ? (
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-rose-500 border border-rose-500/30 bg-rose-500/10 px-2 py-1 rounded inline-block w-max">Đã xử lý và có lịch hẹn</span>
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
                                 <div className="text-[9px] mt-1 text-slate-300 bg-slate-900/50 p-1.5 rounded border border-slate-700">
                                   <div>* Ngày hẹn: Từ <strong className="text-blue-400">{formatD(startDate)}</strong></div>
                                   <div>Đến <strong className="text-blue-400">{formatD(endDate)}</strong></div>
                                 </div>
                               );
                            })()}
                          </div>
                        ) : (
                          <>
                            <ReviewStatusBadge status={req.status} />
                            {req.status === 'Rejected' && req.rejectionReason && (
                              <p className="text-[10px] text-rose-400 mt-1 max-w-[150px] truncate" title={req.rejectionReason}>Lý do: {req.rejectionReason}</p>
                            )}
                          </>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        {req.status === 'Pending' ? (
                          <button
                            onClick={() => handleOpenReview(req)}
                            className="px-4 py-1.5 rounded-lg bg-teal-600/20 text-teal-400 border border-teal-500/30 hover:bg-teal-600 hover:text-white text-xs font-semibold transition-colors"
                          >
                            Phê duyệt
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500">Đã xử lý</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={isReviewOpen} onClose={() => !submitting && setIsReviewOpen(false)} title="Xét Duyệt Yêu Cầu Giấy Tờ" maxWidth="max-w-md">
        {selectedReq && (
          <form onSubmit={handleReviewSubmit} className="space-y-5">
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-xs text-slate-400">Sinh viên: <strong className="text-white">{selectedReq.fullName}</strong> ({selectedReq.studentCode})</p>
              <p className="text-xs text-slate-400 mt-1">Loại giấy tờ: <strong className="text-teal-300">{selectedReq.paperType}</strong></p>
              {selectedReq.note && <p className="text-xs text-slate-400 mt-1">Ghi chú: <span className="text-slate-300 italic">{selectedReq.note}</span></p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Quyết Định Của Bạn</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReviewStatus('Approved')}
                  className={`flex items-center justify-center space-x-2 py-3 rounded-xl border-2 transition-all ${
                    reviewStatus === 'Approved' ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <IconCheckCircle className="w-5 h-5" />
                  <span className="text-sm font-bold">Đồng Ý Cấp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewStatus('Rejected')}
                  className={`flex items-center justify-center space-x-2 py-3 rounded-xl border-2 transition-all ${
                    reviewStatus === 'Rejected' ? 'border-rose-500 bg-rose-500/10 text-rose-400' : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <IconXCircle className="w-5 h-5" />
                  <span className="text-sm font-bold">Hủy Bỏ / Từ Chối</span>
                </button>
              </div>
            </div>

            {reviewStatus === 'Rejected' && (
              <div className="animate-fade-in">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Lý Do Hủy Bỏ <span className="text-rose-400">*</span></label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  required
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl glass-input text-xs border-rose-500/30 focus:border-rose-500"
                  placeholder="Nhập lý do không cấp giấy tờ này..."
                />
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold shadow-lg flex justify-center items-center ${
                  reviewStatus === 'Approved' ? 'bg-emerald-600 shadow-emerald-600/30' : 'bg-rose-600 shadow-rose-600/30'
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
