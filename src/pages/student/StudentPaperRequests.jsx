import React, { useState, useEffect } from 'react';
import { paperRequestService } from '../../services/paperRequestService';
import { formatDateTime } from '../../utils/formatters';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { ReviewStatusBadge } from '../../components/StatusBadge';
import { IconPlus, IconFileText, IconCheckCircle, IconRefresh } from '../../components/Icons';

const PAPER_TYPES = [
  'Giấy xác nhận tạm hoãn nghĩa vụ quân sự',
  'Giấy giới thiệu',
  'Giấy xin miễn giảm học phí',
  'Đơn đề nghị hỗ trợ học tập',
  'Khác'
];

export const StudentPaperRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [paperType, setPaperType] = useState(PAPER_TYPES[0]);
  const [note, setNote] = useState('');
  
  // Captcha State
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [captchaCode, setCaptchaCode] = useState('');
  const [userCaptchaInput, setUserCaptchaInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const data = await paperRequestService.getMyRequests();
      setRequests(data);
    } catch (err) {
      setError('Không thể tải danh sách yêu cầu cấp giấy tờ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const generateCaptcha = () => {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    setCaptchaCode(code);
    setUserCaptchaInput('');
  };

  const handleStartSubmit = (e) => {
    e.preventDefault();
    generateCaptcha();
    setShowCaptcha(true);
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    if (userCaptchaInput !== captchaCode) {
      setToast({ message: 'Mã xác nhận Captcha không đúng!', type: 'error' });
      generateCaptcha();
      return;
    }

    setSubmitting(true);
    try {
      await paperRequestService.createRequest({ paperType, note });
      setToast({ message: 'Gửi yêu cầu cấp giấy tờ thành công!', type: 'success' });
      setShowCaptcha(false);
      setNote('');
      fetchRequests();
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Không thể gửi yêu cầu.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy yêu cầu này?')) return;
    try {
      await paperRequestService.deleteRequest(id);
      setToast({ message: 'Đã hủy yêu cầu.', type: 'success' });
      fetchRequests();
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Không thể hủy yêu cầu.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <div className="p-6 glass-panel rounded-3xl border border-teal-500/20">
        <div className="flex items-center space-x-3 mb-2">
          <IconFileText className="w-6 h-6 text-teal-400" />
          <h1 className="text-xl font-bold text-white">Yêu Cầu Cấp Giấy Tờ</h1>
        </div>
        <p className="text-xs text-slate-400">Gửi yêu cầu đến nhà trường để được cấp các loại giấy tờ hành chính cần thiết.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Yêu Cầu */}
        <div className="lg:col-span-1 glass-card p-5 rounded-3xl border border-slate-800 self-start">
          <h3 className="text-sm font-bold text-white mb-4 border-b border-slate-800 pb-2">Tạo Yêu Cầu Mới</h3>
          <form onSubmit={handleStartSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Loại Giấy Tờ</label>
              <select
                value={paperType}
                onChange={(e) => setPaperType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
              >
                {PAPER_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Ghi Chú / Lý Do</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 rounded-xl glass-input text-xs"
                placeholder="Nhập mục đích xin giấy tờ..."
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow-lg shadow-teal-600/30 flex items-center justify-center space-x-2"
            >
              <IconPlus className="w-4 h-4" />
              <span>Thêm Yêu Cầu</span>
            </button>
          </form>
        </div>

        {/* Danh sách Yêu cầu */}
        <div className="lg:col-span-2 glass-card rounded-3xl border border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-2">
            <h3 className="text-sm font-bold text-white">Lịch Sử Yêu Cầu</h3>
            <button onClick={fetchRequests} className="text-teal-400 hover:text-teal-300 p-1">
              <IconRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {loading ? (
            <div className="text-center p-8"><span className="animate-pulse text-slate-400 text-sm">Đang tải...</span></div>
          ) : requests.length === 0 ? (
            <div className="text-center p-8 text-slate-400 text-xs">Bạn chưa có yêu cầu cấp giấy tờ nào.</div>
          ) : (
            <div className="space-y-3">
              {requests.map(req => (
                <div key={req.id} className="p-4 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-teal-300">{req.paperType}</h4>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">Ngày gửi: {formatDateTime(req.createdAt)}</p>
                    {req.note && <p className="text-xs text-slate-300 mt-1.5 italic">" {req.note} "</p>}
                    
                    {/* Hiển thị đối tượng ưu tiên hiện có */}
                    {req.specialCategories?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {req.specialCategories.map((c, i) => (
                          <span key={i} className="px-2 py-0.5 rounded text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            Thuộc ĐTƯT: {c}
                          </span>
                        ))}
                      </div>
                    )}

                    {req.status === 'Rejected' && req.rejectionReason && (
                      <div className="mt-2 text-xs text-rose-400 bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                        Lý do từ chối: {req.rejectionReason}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {req.status === 'Approved' ? (
                      <div className="flex flex-col gap-1 items-end">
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
                             <div className="text-[9px] mt-1 text-slate-300 bg-slate-900/50 p-1.5 rounded border border-slate-700 text-left">
                               <div>* Ngày hẹn: Từ <strong className="text-blue-400">{formatD(startDate)}</strong></div>
                               <div>Đến <strong className="text-blue-400">{formatD(endDate)}</strong> tại phòng CTSV</div>
                             </div>
                           );
                        })()}
                      </div>
                    ) : (
                      <>
                        <ReviewStatusBadge status={req.status} />
                        {req.status === 'Pending' && (
                          <button
                            onClick={() => handleDelete(req.id)}
                            className="text-[10px] text-rose-400 hover:underline"
                          >
                            Hủy yêu cầu
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Captcha Modal */}
      <Modal isOpen={showCaptcha} onClose={() => setShowCaptcha(false)} title="Xác Nhận Bảo Mật" maxWidth="max-w-sm">
        <form onSubmit={handleFinalSubmit} className="space-y-4">
          <p className="text-xs text-slate-300 text-center">Vui lòng nhập mã Captcha dưới đây để chứng minh bạn không phải là người máy.</p>
          
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="bg-slate-950 border border-slate-700 px-6 py-3 rounded-lg select-none flex items-center justify-center w-full overflow-hidden relative">
              {/* Noise elements for Captcha visually */}
              <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSIvPjwvc3ZnPg==')]"></div>
              <span className="text-2xl tracking-[0.5em] font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-indigo-500 rotate-[-2deg] scale-y-110 blur-[0.3px]">
                {captchaCode}
              </span>
            </div>
            <button type="button" onClick={generateCaptcha} className="text-[10px] text-teal-400 hover:underline">
              Đổi mã khác
            </button>
          </div>

          <div>
            <input
              type="text"
              required
              autoFocus
              placeholder="Nhập mã xác nhận..."
              value={userCaptchaInput}
              onChange={(e) => setUserCaptchaInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-center tracking-widest font-bold"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCaptcha(false)}
              className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || !userCaptchaInput}
              className="flex-1 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold shadow-lg shadow-teal-600/30 disabled:opacity-50"
            >
              {submitting ? 'Đang gửi...' : 'Xác Nhận'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
