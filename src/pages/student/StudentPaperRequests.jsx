import React, { useState, useEffect, useMemo } from 'react';
import { paperRequestService } from '../../services/paperRequestService';
import { formatDateTime } from '../../utils/formatters';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { ReviewStatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, sortItems } from '../../utils/filterHelpers';
import { IconPlus, IconFileText, IconCheckCircle, IconRefresh } from '../../components/Icons';

const DEFAULT_PAPER_FILTERS = {
  searchTerm: '',
  paperType: '',
  status: '',
  fromDate: '',
  toDate: '',
};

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
  const [paperFilters, setPaperFilters] = useState(DEFAULT_PAPER_FILTERS);
  const [paperSort, setPaperSort] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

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

  const filteredRequests = useMemo(() => {
    const matched = requests.filter((r) => {
      if (!matchesKeyword([r.paperType, r.note, r.rejectionReason], paperFilters.searchTerm)) return false;
      if (paperFilters.paperType && r.paperType !== paperFilters.paperType) return false;
      if (paperFilters.status && r.status !== paperFilters.status) return false;
      if (!matchesDateRange(r.createdAt, paperFilters.fromDate, paperFilters.toDate)) return false;
      return true;
    });

    return sortItems(matched, paperSort, {
      createdAt: (r) => new Date(r.createdAt || 0),
      paperType: (r) => r.paperType || '',
    });
  }, [requests, paperFilters, paperSort]);

  return (
    <div className="space-y-6 animate-fade-in text-[#111827]">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* VÙNG 1: HEADER & TIẾN TRÌNH THỦ TỤC MỘT CỬA */}
      <div className="bg-white rounded border border-[#D1D5DB] p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-3 border-b border-[#E5E7EB]">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
              Văn phòng Tiếp nhận & Giải quyết Thủ tục Sinh viên
            </span>
            <h1 className="header-title text-[24px] font-bold text-[#111827] leading-tight mt-1">
              Thủ Tục Đơn Từ & Cấp Giấy Tờ Học Vụ
            </h1>
            <p className="header-subtitle text-[13px] text-[#6B7280] mt-1">
              Đăng ký cấp giấy chứng nhận sinh viên, giấy hoãn nghĩa vụ quân sự, giấy giới thiệu thực tập và đối tượng ưu tiên.
            </p>
          </div>

          <button
            onClick={fetchRequests}
            disabled={loading}
            className="btn-academic-outline text-xs h-[38px]"
          >
            <IconRefresh className={`w-4 h-4 text-[#6B7280] ${loading ? 'animate-spin' : ''}`} />
            <span>Đối soát danh sách</span>
          </button>
        </div>

        {/* Trục quy trình 4 giai đoạn xử lý hồ sơ hành chính */}
        <div className="docket-stepper rounded border border-[#E5E7EB] bg-[#F9FAFB]">
          <div className="step-node active">
            <div className="step-number-disc bg-[#EFF6FF] border-[#1E3A8A] text-[#1E3A8A]">1</div>
            <div>
              <p className="text-xs font-bold text-[#111827]">1. Nộp hồ sơ trực tuyến</p>
              <p className="text-[11px] text-[#6B7280]">Sinh viên điền biểu mẫu</p>
            </div>
          </div>
          <div className="step-node">
            <div className="step-number-disc">2</div>
            <div>
              <p className="text-xs font-bold text-[#374151]">2. Chuyên viên tiếp nhận</p>
              <p className="text-[11px] text-[#6B7280]">Kiểm tra điều kiện học vụ</p>
            </div>
          </div>
          <div className="step-node">
            <div className="step-number-disc">3</div>
            <div>
              <p className="text-xs font-bold text-[#374151]">3. Phê duyệt & Ký mộc</p>
              <p className="text-[11px] text-[#6B7280]">Lãnh đạo phòng CTSV</p>
            </div>
          </div>
          <div className="step-node">
            <div className="step-number-disc">4</div>
            <div>
              <p className="text-xs font-bold text-[#374151]">4. Trả kết quả & Lịch hẹn</p>
              <p className="text-[11px] text-[#6B7280]">Nhận giấy tại văn phòng</p>
            </div>
          </div>
        </div>

        {/* VÙNG 2 & 3: FORM & DANH SÁCH YÊU CẦU */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
          {/* Form Yêu Cầu */}
          <div className="lg:col-span-1 bg-[#F9FAFB] p-5 rounded border border-[#D1D5DB] self-start space-y-4">
            <h3 className="text-sm font-bold text-[#111827] border-b border-[#E5E7EB] pb-2.5 flex items-center gap-2">
              <IconFileText className="w-4 h-4 text-[#1E3A8A]" />
              <span>Lập Hồ Sơ Đề Nghị Cấp Giấy</span>
            </h3>
            <form onSubmit={handleStartSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4B5563] mb-1.5">
                  Loại Giấy Tờ Học Vụ *
                </label>
                <select
                  value={paperType}
                  onChange={(e) => setPaperType(e.target.value)}
                  className="input-academic h-[38px] text-xs cursor-pointer"
                >
                  {PAPER_TYPES.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4B5563] mb-1.5">
                  Lý Do / Mục Đích Xin Cấp
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  className="input-academic text-xs"
                  placeholder="Ghi rõ cơ quan tiếp nhận hoặc mục đích sử dụng..."
                />
              </div>

              <button
                type="submit"
                className="btn-academic-primary w-full h-[40px] justify-center text-xs"
              >
                <IconPlus className="w-4 h-4" />
                <span>Nộp Hồ Sơ Đề Nghị</span>
              </button>
            </form>
          </div>

          {/* Danh sách Yêu cầu */}
          <div className="lg:col-span-2 bg-white rounded border border-[#D1D5DB] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2.5">
              <h3 className="text-sm font-bold text-[#111827]">Sổ Theo Dõi Đơn Từ ({requests.length})</h3>
              <span className="text-xs text-[#6B7280]">Thời hạn giải quyết: 2-3 ngày làm việc</span>
            </div>

            {requests.length > 0 && (
              <FilterBar
                fields={[
                  {
                    key: 'searchTerm',
                    label: 'Từ khóa',
                    type: 'text',
                    placeholder: 'Loại giấy tờ, mục đích, lý do...',
                    colSpan: 'sm:col-span-2',
                  },
                  {
                    key: 'status',
                    label: 'Trạng thái',
                    type: 'select',
                    options: [
                      { value: '', label: 'Tất cả trạng thái' },
                      { value: 'Pending', label: 'Chờ phê duyệt' },
                      { value: 'Approved', label: 'Đã phê duyệt' },
                      { value: 'Rejected', label: 'Từ chối' },
                    ],
                  },
                  {
                    key: 'paperType',
                    label: 'Loại giấy tờ',
                    type: 'select',
                    advanced: true,
                    options: [
                      { value: '', label: 'Tất cả loại' },
                      ...PAPER_TYPES.map((t) => ({ value: t, label: t })),
                    ],
                  },
                  { key: 'fromDate', label: 'Ngày gửi từ', type: 'date', advanced: true },
                  { key: 'toDate', label: 'Ngày gửi đến', type: 'date', advanced: true },
                ]}
                values={paperFilters}
                onApply={(next) => {
                  setPaperFilters(next);
                  setPage(1);
                }}
                onReset={() => {
                  setPaperFilters(DEFAULT_PAPER_FILTERS);
                  setPage(1);
                }}
                sortOptions={[
                  { value: 'createdAt:desc', label: 'Mới gửi nhất' },
                  { value: 'createdAt:asc', label: 'Cũ nhất trước' },
                  { value: 'paperType:asc', label: 'Loại giấy tờ (A → Z)' },
                ]}
                sortValue={paperSort}
                onSortChange={(val) => {
                  setPaperSort(val);
                  setPage(1);
                }}
                resultCount={filteredRequests.length}
                totalCount={requests.length}
                itemLabel="yêu cầu"
              />
            )}

            {loading ? (
              <div className="text-center p-8 text-[#6B7280] text-xs">
                <span className="inline-block w-6 h-6 border-2 border-[#1E3A8A]/30 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
                <p>Đang đối soát dữ liệu thụ lý...</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="text-center p-8 text-[#6B7280] text-xs bg-[#F9FAFB] rounded border border-[#E5E7EB]">
                {requests.length === 0
                  ? 'Chưa có yêu cầu cấp giấy tờ nào được ghi nhận. Vui lòng lập hồ sơ đề nghị ở biểu mẫu bên cạnh.'
                  : 'Không tìm thấy yêu cầu cấp giấy tờ nào phù hợp với điều kiện lọc.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRequests.slice((page - 1) * pageSize, page * pageSize).map(req => (
                  <div key={req.id} className="p-4 rounded border border-[#D1D5DB] bg-white hover:border-[#94A3B8] transition flex flex-col md:flex-row md:items-start justify-between gap-4 shadow-xs">
                    <div className="space-y-1.5 flex-1">
                      <h4 className="text-sm font-bold text-[#111827]">{req.paperType}</h4>
                      <p className="text-[11px] text-[#6B7280] academic-tabular">Thời gian gửi: {formatDateTime(req.createdAt)}</p>
                      {req.note && <p className="text-xs text-[#4B5563] italic">"{req.note}"</p>}
                      
                      {/* Hiển thị đối tượng ưu tiên hiện có */}
                      {req.specialCategories?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {req.specialCategories.map((c, i) => (
                            <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                              Thuộc ĐTƯT: {c}
                            </span>
                          ))}
                        </div>
                      )}

                      {req.status === 'Rejected' && req.rejectionReason && (
                        <div className="mt-2 text-xs text-[#991B1B] bg-[#FEF2F2] p-2.5 rounded border border-[#FECACA]">
                          Lý do từ chối: {req.rejectionReason}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {req.status === 'Approved' ? (
                        <div className="flex flex-col gap-1.5 items-end">
                          <span className="stamp-verified-tag">
                            Đã Ký Duyệt & Có Lịch Hẹn
                          </span>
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
                               return `${d.getHours()}h00 Ngày ${dd}/${mm}/${yyyy}`;
                             };
                             return (
                               <div className="text-[11px] text-[#374151] bg-[#F9FAFB] p-2.5 rounded border border-[#D1D5DB] text-left space-y-0.5 academic-tabular">
                                 <div>Lịch nhận: <strong className="text-[#065F46]">{formatD(startDate)}</strong></div>
                                 <div>Đến hạn: <strong className="text-[#065F46]">{formatD(endDate)}</strong> tại phòng CTSV</div>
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
                              className="text-xs text-[#991B1B] hover:underline cursor-pointer font-medium"
                            >
                              Hủy yêu cầu
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}

                <div className="pt-2">
                  <Pagination
                    currentPage={page}
                    totalPages={Math.ceil(filteredRequests.length / pageSize) || 1}
                    totalCount={filteredRequests.length}
                    pageSize={pageSize}
                    pageSizeOptions={[5, 10, 20]}
                    onPageChange={setPage}
                    onPageSizeChange={(newSize) => {
                      setPageSize(newSize);
                      setPage(1);
                    }}
                    itemLabel="yêu cầu"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Captcha Modal */}
      <Modal isOpen={showCaptcha} onClose={() => setShowCaptcha(false)} title="Xác Thực Gửi Đơn Hành Chính" maxWidth="max-w-sm">
        <form onSubmit={handleFinalSubmit} className="space-y-4">
          <p className="text-xs text-[#4B5563] text-center">
            Vui lòng nhập mã bảo mật bên dưới để xác nhận nộp hồ sơ vào hệ thống học vụ.
          </p>
          
          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="bg-[#F3F4F6] border border-[#D1D5DB] px-6 py-2.5 rounded select-none flex items-center justify-center w-full">
              <span className="text-2xl tracking-[0.4em] font-bold text-[#1E3A8A] academic-tabular">
                {captchaCode}
              </span>
            </div>
            <button type="button" onClick={generateCaptcha} className="text-xs text-[#1E3A8A] hover:underline cursor-pointer">
              Đổi mã khác
            </button>
          </div>

          <div>
            <input
              type="text"
              required
              autoFocus
              placeholder="Nhập chính xác mã trên..."
              value={userCaptchaInput}
              onChange={(e) => setUserCaptchaInput(e.target.value)}
              className="input-academic h-[38px] text-center tracking-widest font-bold text-sm"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCaptcha(false)}
              className="btn-academic-outline flex-1 justify-center text-xs h-[38px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || !userCaptchaInput}
              className="btn-academic-primary flex-1 justify-center text-xs h-[38px] disabled:opacity-50"
            >
              {submitting ? 'Đang gửi...' : 'Xác Nhận Nộp'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
