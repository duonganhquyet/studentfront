import React, { useState, useEffect } from 'react';
import { identityService } from '../../services/identityService';
import { getImageUrl, formatDate } from '../../utils/formatters';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { IconScan, IconLock, IconCheckCircle, IconUpload, IconFileText, IconAlertTriangle } from '../../components/Icons';

export const OcrIdentityVerification = () => {
  const [identity, setIdentity] = useState(null);
  const [pendingEditReq, setPendingEditReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // OCR Upload Step State
  const [frontFile, setFrontFile] = useState(null);
  const [backFile, setBackFile] = useState(null);
  const [processingOcr, setProcessingOcr] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);

  // Editable Confirm Data State
  const [confirmIdNumber, setConfirmIdNumber] = useState('');
  const [confirmFullName, setConfirmFullName] = useState('');
  const [confirmDob, setConfirmDob] = useState('');
  const [confirmGender, setConfirmGender] = useState('Nam');
  const [confirmIssueDate, setConfirmIssueDate] = useState('');
  const [confirmIssuePlace, setConfirmIssuePlace] = useState('');
  const [confirmAddress, setConfirmAddress] = useState('');
  const [confirming, setConfirming] = useState(false);

  // Edit Request State (When Locked)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [fieldName, setFieldName] = useState('FullName');
  const [newValue, setNewValue] = useState('');
  const [editReason, setEditReason] = useState('');
  const [submittingEditReq, setSubmittingEditReq] = useState(false);

  const fetchIdentityData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await identityService.getMyIdentity();
      setIdentity(data);

      if (data?.isLocked) {
        // Lấy thông tin pending edit request nếu có
        try {
          const req = await identityService.getMyPendingEditRequest();
          setPendingEditReq(req);
        } catch (e) {
          setPendingEditReq(null);
        }
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu căn cước:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIdentityData();
  }, []);

  const handleProcessOcr = async (e) => {
    e.preventDefault();
    if (!frontFile || !backFile) {
      setToast({ message: 'Vui lòng chọn đủ 2 mặt ảnh CCCD (Mặt trước & Mặt sau).', type: 'warning' });
      return;
    }

    setProcessingOcr(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('cccdFront', frontFile);
      formData.append('cccdBack', backFile);

      const result = await identityService.processOcr(formData);
      setOcrResult(result);
      
      // Auto-fill editable confirm form
      setConfirmIdNumber(result.idNumber || '');
      setConfirmFullName(result.fullName || '');
      setConfirmDob(result.dob ? result.dob.substring(0, 10) : '');
      setConfirmGender(result.gender || 'Nam');
      setConfirmIssueDate(result.issueDate ? result.issueDate.substring(0, 10) : '');
      setConfirmIssuePlace(result.issuePlace || '');
      setConfirmAddress(result.address || '');

      setToast({ message: 'Trích xuất OCR ảnh CCCD thành công! Kiểm tra lại thông tin bên dưới.', type: 'success' });
    } catch (err) {
      console.error('Lỗi xử lý OCR:', err);
      setError(err.response?.data?.message || 'Không thể trích xuất dữ liệu OCR từ ảnh CCCD.');
    } finally {
      setProcessingOcr(false);
    }
  };

  const handleConfirmIdentity = async (e) => {
    e.preventDefault();
    setConfirming(true);
    setError('');
    try {
      await identityService.confirmIdentity({
        idNumber: confirmIdNumber,
        fullName: confirmFullName,
        dob: confirmDob,
        gender: confirmGender,
        issueDate: confirmIssueDate,
        issuePlace: confirmIssuePlace,
        address: confirmAddress,
      });

      setToast({ message: 'Xác thực thành công! Dữ liệu nhân thân của bạn đã được khóa bảo vệ.', type: 'success' });
      setOcrResult(null);
      fetchIdentityData();
    } catch (err) {
      console.error('Lỗi xác nhận CCCD:', err);
      setError(err.response?.data?.message || 'Không thể xác nhận thông tin CCCD.');
    } finally {
      setConfirming(false);
    }
  };

  const handleCreateEditRequest = async (e) => {
    e.preventDefault();
    setSubmittingEditReq(true);
    try {
      await identityService.createEditRequest({
        fieldName,
        newValue,
        reason: editReason,
      });
      setToast({ message: 'Gửi yêu cầu xin chỉnh sửa thành công! Đang chờ Admin duyệt.', type: 'success' });
      setIsEditModalOpen(false);
      setNewValue('');
      setEditReason('');
      fetchIdentityData();
    } catch (err) {
      console.error('Lỗi gửi yêu cầu xin sửa:', err);
      setToast({ message: err.response?.data?.message || 'Không thể gửi yêu cầu xin sửa.', type: 'error' });
    } finally {
      setSubmittingEditReq(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400 text-xs">
        <span className="inline-block w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin mb-2" />
        <p>Đang kiểm tra trạng thái xác thực CCCD...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-teal-500/20">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-3">
            <IconScan className="w-6 h-6 text-teal-400" />
            <span>Xác Thực Nhân Thân Tự Động (CCCD OCR)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Trích xuất tự động dữ liệu thẻ Căn cước công dân và kích hoạt bảo vệ khóa dữ liệu</p>
        </div>

        {identity?.isLocked && (
          <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <IconLock className="w-4 h-4" />
            <span>Dữ Liệu Đã Khóa Bảo Vệ</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* SCENARIO A: IDENTITY IS ALREADY LOCKED */}
      {identity?.isLocked ? (
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-3xl border border-emerald-500/30 space-y-6">
            <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
              <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400">
                <IconCheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Căn Cước Công Dân Đã Xác Thực</h3>
                <p className="text-xs text-slate-400">Họ tên, Ngày sinh, Giới tính đã được khóa để tránh Admin hay bên thứ 3 tự ý sửa đổi.</p>
              </div>
            </div>

            {/* Displayed Locked Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs">
              <div>
                <span className="text-slate-400 block mb-1">Mã CCCD:</span>
                <span className="font-mono font-bold text-teal-300 text-sm">{identity.idNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Họ và Tên:</span>
                <span className="font-bold text-white text-sm">{identity.fullName}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Ngày sinh:</span>
                <span className="font-semibold text-slate-200">{formatDate(identity.dob)}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Giới tính:</span>
                <span className="font-semibold text-slate-200">{identity.gender}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Nơi cấp:</span>
                <span className="font-semibold text-slate-200">{identity.issuePlace || '-'}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-1">Ngày cấp:</span>
                <span className="font-semibold text-slate-200">{formatDate(identity.issueDate)}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 block mb-1">Địa chỉ thường trú:</span>
                <span className="font-semibold text-slate-200">{identity.address || '-'}</span>
              </div>
            </div>

            {/* Edit Request Status / Button */}
            <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              {pendingEditReq ? (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center space-x-2">
                  <IconAlertTriangle className="w-4 h-4" />
                  <span>
                    Bạn đang có 1 yêu cầu xin sửa trường <strong className="text-white">{pendingEditReq.fieldName}</strong> đang chờ SchoolAdmin duyệt.
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-400">Nếu có sai sót cần đính chính dữ liệu, vui lòng gửi yêu cầu xin chỉnh sửa.</p>
              )}

              <button
                onClick={() => setIsEditModalOpen(true)}
                disabled={!!pendingEditReq}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-lg shadow-amber-600/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all whitespace-nowrap"
              >
                Gửi Yêu Cầu Xin Sửa Dữ Liệu
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* SCENARIO B: UNLOCKED / NOT YET VERIFIED -> OCR UPLOAD & CONFIRM FLOW */
        <div className="space-y-6">
          {/* Step 1: Upload Photos */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <span>Bước 1: Tải Ảnh Mặt Trước & Mặt Sau CCCD</span>
            </h3>

            <form onSubmit={handleProcessOcr} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Front photo */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Ảnh CCCD Mặt Trước
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFrontFile(e.target.files[0] || null)}
                  className="w-full px-4 py-3 rounded-xl glass-input text-xs text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-600 file:text-white"
                />
              </div>

              {/* Back photo */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Ảnh CCCD Mặt Sau
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setBackFile(e.target.files[0] || null)}
                  className="w-full px-4 py-3 rounded-xl glass-input text-xs text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-600 file:text-white"
                />
              </div>

              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={processingOcr}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-xs font-bold shadow-lg shadow-teal-600/30 flex items-center space-x-2 hover:opacity-95 transition-all"
                >
                  {processingOcr ? (
                    <>
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Đang trích xuất OCR dữ liệu...</span>
                    </>
                  ) : (
                    <>
                      <IconScan className="w-4 h-4" />
                      <span>Trích Xuất OCR Tự Động</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Step 2: OCR Preview & Confirm Form */}
          {ocrResult && (
            <div className="glass-panel p-6 rounded-3xl border border-teal-500/30 space-y-6 animate-fade-in">
              <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3">
                Bước 2: Kiểm Tra Dữ Liệu Trích Xuất & Xác Nhận Khóa Dữ Liệu
              </h3>

              <form onSubmit={handleConfirmIdentity} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Mã Số CCCD
                    </label>
                    <input
                      type="text"
                      required
                      value={confirmIdNumber}
                      onChange={(e) => setConfirmIdNumber(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs font-mono font-bold text-teal-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Họ và Tên
                    </label>
                    <input
                      type="text"
                      required
                      value={confirmFullName}
                      onChange={(e) => setConfirmFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs font-bold text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Ngày Sinh
                    </label>
                    <input
                      type="date"
                      required
                      value={confirmDob}
                      onChange={(e) => setConfirmDob(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Giới Tính
                    </label>
                    <select
                      value={confirmGender}
                      onChange={(e) => setConfirmGender(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs"
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Ngày Cấp
                    </label>
                    <input
                      type="date"
                      value={confirmIssueDate}
                      onChange={(e) => setConfirmIssueDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Nơi Cấp
                    </label>
                    <input
                      type="text"
                      value={confirmIssuePlace}
                      onChange={(e) => setConfirmIssuePlace(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2 md:col-span-3">
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Địa Chỉ Thường Trú
                    </label>
                    <input
                      type="text"
                      value={confirmAddress}
                      onChange={(e) => setConfirmAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs">
                  🔒 Bằng việc chốt xác nhận, thông tin Họ tên, Ngày sinh và Giới tính sẽ được tự động đồng bộ vào Hồ sơ và bật cờ <strong>IsLocked = True</strong> để bảo vệ chống chỉnh sửa tùy tiện.
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={confirming}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center space-x-2"
                  >
                    {confirming ? (
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <IconLock className="w-4 h-4" />
                        <span>Chốt Xác Nhận & Khóa Bảo Vệ Hồ Sơ</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Modal Create Edit Request (When Locked) */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Gửi Yêu Cầu Xin Sửa Dữ Liệu Đã Khóa" maxWidth="max-w-md">
        <form onSubmit={handleCreateEditRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Trường dữ liệu cần chỉnh sửa
            </label>
            <select
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
            >
              <option value="FullName">Họ và Tên</option>
              <option value="Dob">Ngày sinh</option>
              <option value="Gender">Giới tính</option>
              <option value="IdNumber">Số CCCD</option>
              <option value="Address">Địa chỉ thường trú</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Giá trị mới đề xuất
            </label>
            <input
              type="text"
              required
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="VD: Nguyễn Văn Bình..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Lý do xin điều chỉnh
            </label>
            <textarea
              required
              rows={3}
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="VD: Sai sót chính tả trong kết quả OCR..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
            />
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
              disabled={submittingEditReq}
              className="px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold shadow-lg shadow-amber-600/30 flex items-center space-x-2"
            >
              {submittingEditReq ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Gửi Yêu Cầu</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
