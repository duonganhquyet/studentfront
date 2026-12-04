import React, { useState, useEffect } from 'react';
import { identityService } from '../../services/identityService';
import { formatDate } from '../../utils/formatters';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import {
  IconScan,
  IconLock,
  IconCheckCircle,
  IconUpload,
  IconAlertTriangle,
} from '../../components/Icons';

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
        try {
          const req = await identityService.getMyPendingEditRequest();
          setPendingEditReq(req);
        } catch {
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
      setToast({
        message: 'Vui lòng chọn đủ 2 mặt ảnh CCCD (Mặt trước & Mặt sau).',
        type: 'warning',
      });
      return;
    }

    setProcessingOcr(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('FrontImage', frontFile);
      formData.append('BackImage', backFile);
      formData.append('cccdFront', frontFile);
      formData.append('cccdBack', backFile);

      const result = await identityService.processOcr(formData);
      const ocr = result?.ocrData || result;
      setOcrResult(ocr);

      setConfirmIdNumber(ocr?.idNumber || '');
      setConfirmFullName((ocr?.fullName || '').toUpperCase());
      const rawDob = ocr?.dateOfBirth || ocr?.dob;
      setConfirmDob(rawDob ? String(rawDob).substring(0, 10) : '');
      setConfirmGender(ocr?.gender || 'Nam');
      const rawIssue = ocr?.issueDate;
      setConfirmIssueDate(rawIssue ? String(rawIssue).substring(0, 10) : '');
      setConfirmIssuePlace(ocr?.issuePlace || '');
      setConfirmAddress(ocr?.placeOfResidence || ocr?.address || '');

      setToast({
        message: 'Trích xuất OCR ảnh CCCD thành công! Vui lòng kiểm tra lại thông tin ở Bước 2.',
        type: 'success',
      });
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
        dob: confirmDob || null,
        gender: confirmGender,
        issueDate: confirmIssueDate || null,
        issuePlace: confirmIssuePlace,
        address: confirmAddress,
      });

      setToast({
        message: 'Xác thực thành công! Dữ liệu nhân thân của bạn đã được khóa bảo vệ an toàn.',
        type: 'success',
      });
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
      const trimmedValue = (newValue || '').trim();
      const payload = {
        requestedFullName: fieldName === 'FullName' ? trimmedValue : null,
        requestedDateOfBirth: fieldName === 'Dob' && trimmedValue ? trimmedValue : null,
        requestedGender: fieldName === 'Gender' ? trimmedValue : null,
        reason:
          fieldName !== 'FullName' && fieldName !== 'Dob' && fieldName !== 'Gender' && trimmedValue
            ? `[${fieldName}: ${trimmedValue}] ${editReason}`
            : editReason,
      };
      await identityService.createEditRequest(payload);
      setToast({
        message: 'Gửi yêu cầu xin chỉnh sửa thành công! Đang chờ Phòng Đào tạo duyệt.',
        type: 'success',
      });
      setIsEditModalOpen(false);
      setNewValue('');
      setEditReason('');
      fetchIdentityData();
    } catch (err) {
      console.error('Lỗi gửi yêu cầu xin sửa:', err);
      setToast({
        message: err.response?.data?.message || 'Không thể gửi yêu cầu xin sửa.',
        type: 'error',
      });
    } finally {
      setSubmittingEditReq(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500 text-xs bg-white rounded-xl border border-slate-200">
        <span className="inline-block w-6 h-6 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
        <p>Đang kiểm tra trạng thái xác thực CCCD...</p>
      </div>
    );
  }

  const isLocked = Boolean(identity?.isLocked);
  const currentWizardStep = isLocked ? 3 : ocrResult ? 2 : 1;

  return (
    <div className="space-y-6 animate-fade-in text-[#111827]">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <div className="bg-white rounded-xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Định Danh Điện Tử &amp; Bảo Vệ Hồ Sơ Gốc
            </span>
            <h1 className="header-title flex items-center gap-2.5">
              <IconScan className="w-6 h-6 text-[#1E3A8A]" />
              <span>Xác Thực Nhân Thân Tự Động (CCCD OCR)</span>
            </h1>
            <p className="header-subtitle">
              Quy trình 3 bước trích xuất tự động dữ liệu thẻ Căn cước công dân và kích hoạt khóa bảo vệ hồ sơ sinh viên.
            </p>
          </div>

          {isLocked ? (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <IconLock className="w-4 h-4 text-emerald-600" />
              <span>Đã Xác Thực &amp; Khóa Bảo Vệ</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <IconScan className="w-4 h-4 text-amber-600" />
              <span>Chưa Khóa Bảo Vệ — Bước {currentWizardStep}/3</span>
            </div>
          )}
        </div>

        {/* VÙNG 2: WIZARD STEPPER 3 BƯỚC (DON'T MAKE ME THINK) */}
        <div className="docket-stepper rounded-xl border border-slate-200 bg-slate-50/80">
          <div className={`step-node ${currentWizardStep > 1 ? 'completed' : 'active'}`}>
            <div className="step-number-disc">{currentWizardStep > 1 ? '✓' : '1'}</div>
            <div>
              <p className="text-xs font-bold text-slate-900">Bước 1: Tải ảnh 2 mặt CCCD</p>
              <p className="text-[11px] text-slate-500">Chọn ảnh mặt trước &amp; mặt sau rõ nét</p>
            </div>
          </div>

          <div
            className={`step-node ${
              currentWizardStep > 2 ? 'completed' : currentWizardStep === 2 ? 'active' : ''
            }`}
          >
            <div className="step-number-disc">{currentWizardStep > 2 ? '✓' : '2'}</div>
            <div>
              <p className="text-xs font-bold text-slate-900">Bước 2: Đối soát kết quả OCR</p>
              <p className="text-[11px] text-slate-500">Kiểm tra &amp; hiệu chỉnh thông tin trích xuất</p>
            </div>
          </div>

          <div className={`step-node ${currentWizardStep === 3 ? 'completed' : ''}`}>
            <div className="step-number-disc">{currentWizardStep === 3 ? '✓' : '3'}</div>
            <div>
              <p className="text-xs font-bold text-slate-900">Bước 3: Chốt &amp; Khóa bảo vệ</p>
              <p className="text-[11px] text-slate-500">Đồng bộ vào sổ bộ học vụ chính thức</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {/* SCENARIO A: IDENTITY IS ALREADY LOCKED */}
        {isLocked ? (
          <div className="bg-slate-50/70 border border-emerald-200 p-6 rounded-xl space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                <IconCheckCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Căn Cước Công Dân Đã Được Xác Thực &amp; Khóa An Toàn
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Các trường định danh cốt lõi (Số CCCD, Họ tên, Ngày sinh, Giới tính) đã được khóa để ngăn chặn chỉnh sửa trái phép.
                </p>
              </div>
            </div>

            {/* Displayed Locked Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-500 block mb-1">Mã Số CCCD:</span>
                <span className="font-mono font-bold text-[#1E3A8A] text-sm">
                  {identity.idNumber || '—'}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-500 block mb-1">Họ và Tên:</span>
                <span className="font-bold text-slate-900 text-sm">{identity.fullName || '—'}</span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-500 block mb-1">Ngày sinh:</span>
                <span className="font-semibold text-slate-900 academic-tabular">
                  {formatDate(identity.dateOfBirth || identity.dob)}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-500 block mb-1">Giới tính:</span>
                <span className="font-semibold text-slate-900">{identity.gender || '—'}</span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-500 block mb-1">Ngày cấp:</span>
                <span className="font-semibold text-slate-900 academic-tabular">
                  {formatDate(identity.issueDate)}
                </span>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-500 block mb-1">Nơi cấp:</span>
                <span className="font-semibold text-slate-900">{identity.issuePlace || '—'}</span>
              </div>
              <div className="sm:col-span-2 md:col-span-3 p-3.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[11px] text-slate-500 block mb-1">Địa chỉ thường trú:</span>
                <span className="font-semibold text-slate-900">
                  {identity.placeOfResidence || identity.address || '—'}
                </span>
              </div>
            </div>

            {/* Edit Request Status / Button */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              {pendingEditReq ? (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                  <IconAlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Bạn đang có 1 đơn đề nghị chỉnh sửa dữ liệu đang chờ Phòng Đào tạo xét duyệt.
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Nếu phát hiện sai sót cần đính chính dữ liệu nhân thân, vui lòng gửi yêu cầu mở khóa chỉnh sửa tới Phòng Đào tạo.
                </p>
              )}

              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                disabled={!!pendingEditReq}
                className="btn-sys-primary"
              >
                <span>{pendingEditReq ? 'Đang Chờ Phê Duyệt' : 'Gửi Yêu Cầu Xin Sửa Dữ Liệu'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* SCENARIO B: UNLOCKED / NOT YET VERIFIED -> OCR UPLOAD & CONFIRM FLOW */
          <div className="space-y-6">
            {/* Step 1: Upload Photos */}
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-white text-xs font-bold inline-flex items-center justify-center">
                    1
                  </span>
                  <span>Tải Lên Ảnh Mặt Trước &amp; Mặt Sau Thẻ CCCD</span>
                </h3>
                <span className="text-xs text-slate-500">Hỗ trợ JPG, PNG, WEBP</span>
              </div>

              <form onSubmit={handleProcessOcr} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <IconUpload className="w-4 h-4 text-[#1E3A8A]" />
                    <span>Ảnh CCCD Mặt Trước *</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFrontFile(e.target.files[0] || null)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#1E3A8A] cursor-pointer"
                  />
                  {frontFile && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      ✓ Đã chọn: {frontFile.name}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <IconUpload className="w-4 h-4 text-[#1E3A8A]" />
                    <span>Ảnh CCCD Mặt Sau *</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setBackFile(e.target.files[0] || null)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#1E3A8A] cursor-pointer"
                  />
                  {backFile && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      ✓ Đã chọn: {backFile.name}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={processingOcr}
                    className="btn-sys-primary"
                  >
                    <IconScan className="w-4 h-4" />
                    <span>
                      {processingOcr
                        ? 'Đang trích xuất OCR dữ liệu...'
                        : 'Bước 1: Trích Xuất OCR Tự Động'}
                    </span>
                  </button>
                </div>
              </form>
            </div>

            {/* Step 2: OCR Preview & Confirm Form */}
            {ocrResult && (
              <div className="bg-white border-2 border-[#1E3A8A] shadow-md p-6 rounded-xl space-y-5 animate-fade-in">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#1E3A8A] text-white text-xs font-bold inline-flex items-center justify-center">
                      2
                    </span>
                    <span>Kiểm Tra Dữ Liệu Trích Xuất &amp; Xác Nhận Khóa Bảo Vệ</span>
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    Đã điền tự động từ OCR
                  </span>
                </div>

                <form onSubmit={handleConfirmIdentity} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Mã Số CCCD *
                      </label>
                      <input
                        type="text"
                        required
                        value={confirmIdNumber}
                        onChange={(e) => setConfirmIdNumber(e.target.value)}
                        className="glass-input font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Họ và Tên *
                      </label>
                      <input
                        type="text"
                        required
                        value={confirmFullName}
                        onChange={(e) => setConfirmFullName(e.target.value.toUpperCase())}
                        className="glass-input font-bold uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Ngày Sinh *
                      </label>
                      <input
                        type="date"
                        required
                        value={confirmDob}
                        onChange={(e) => setConfirmDob(e.target.value)}
                        className="glass-input"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Giới Tính
                      </label>
                      <select
                        value={confirmGender}
                        onChange={(e) => setConfirmGender(e.target.value)}
                        className="glass-input"
                      >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Ngày Cấp
                      </label>
                      <input
                        type="date"
                        value={confirmIssueDate}
                        onChange={(e) => setConfirmIssueDate(e.target.value)}
                        className="glass-input"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Nơi Cấp
                      </label>
                      <input
                        type="text"
                        value={confirmIssuePlace}
                        onChange={(e) => setConfirmIssuePlace(e.target.value)}
                        className="glass-input"
                      />
                    </div>

                    <div className="sm:col-span-2 md:col-span-3">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Địa Chỉ Thường Trú
                      </label>
                      <input
                        type="text"
                        value={confirmAddress}
                        onChange={(e) => setConfirmAddress(e.target.value)}
                        className="glass-input"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-[#1E3A8A] text-xs leading-relaxed">
                    🔒 <strong>Bảo mật dữ liệu nhân thân:</strong> Sau khi bấm xác nhận, thông tin CCCD, Họ tên, Ngày sinh và Giới tính sẽ được đồng bộ vào Hồ sơ sinh viên và bật trạng thái <strong>Khóa bảo vệ (IsLocked)</strong> để tránh chỉnh sửa tùy tiện.
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={confirming}
                      className="btn-sys-success h-10 px-5"
                    >
                      <IconLock className="w-4 h-4" />
                      <span>
                        {confirming
                          ? 'Đang lưu & khóa bảo vệ...'
                          : 'Bước 3: Chốt Xác Nhận & Khóa Bảo Vệ Hồ Sơ'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Create Edit Request (When Locked) */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Gửi Yêu Cầu Xin Sửa Dữ Liệu Định Danh Đã Khóa"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateEditRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Trường dữ liệu cần chỉnh sửa
            </label>
            <select
              value={fieldName}
              onChange={(e) => setFieldName(e.target.value)}
              className="glass-input"
            >
              <option value="FullName">Họ và Tên</option>
              <option value="Dob">Ngày sinh</option>
              <option value="Gender">Giới tính</option>
              <option value="IdNumber">Số CCCD</option>
              <option value="Address">Địa chỉ thường trú</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Giá trị mới đề xuất *
            </label>
            <input
              type="text"
              required
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="VD: Nguyễn Văn Bình..."
              className="glass-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Lý do xin điều chỉnh *
            </label>
            <textarea
              required
              rows={3}
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="VD: Sai sót chính tả trong kết quả quét OCR..."
              className="glass-input"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="btn-sys-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={submittingEditReq} className="btn-sys-primary">
              <span>{submittingEditReq ? 'Đang gửi...' : 'Gửi Yêu Cầu Duyệt'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
