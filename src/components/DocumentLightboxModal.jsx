import React, { useState, useEffect } from 'react';
import { getImageUrl } from '../utils/formatters';
import { IconX, IconCheckCircle, IconXCircle, IconEye, IconDownload } from './Icons';

export const DocumentLightboxModal = ({
  isOpen,
  onClose,
  fileUrl,
  title,
  doc,
  onApprove,
  onReject,
}) => {
  const [isZoomed, setIsZoomed] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectError, setRejectError] = useState('');

  useEffect(() => {
    setIsZoomed(false);
    setRejectReason('');
    setIsRejecting(false);
    setRejectError('');
  }, [isOpen, fileUrl]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !fileUrl) return null;

  const cleanUrl = String(fileUrl).split('?')[0];
  const isImage = /\.(jpe?g|png|gif|webp)$/i.test(cleanUrl);
  const isPdf = /\.pdf$/i.test(cleanUrl);
  const fullUrl = getImageUrl(fileUrl);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-900/75 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] bg-white border border-slate-200 border-t-4 border-t-[#1E3A8A] rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto transition-all duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="w-full flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1E3A8A] shrink-0">
              <IconEye className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {title || 'Xem Trước Tệp Minh Chứng Hồ Sơ'}
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {isImage
                  ? 'Định dạng: Hình ảnh số hóa (Click vào ảnh để phóng to / thu nhỏ)'
                  : isPdf
                  ? 'Định dạng: Văn bản PDF lưu chiểu'
                  : 'Tệp đính kèm hồ sơ'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-300 hover:border-rose-200 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold shrink-0"
            title="Đóng (Esc)"
          >
            <span>Đóng</span>
            <IconX className="w-4 h-4" />
          </button>
        </div>

        {/* Viewer Body */}
        <div className="p-4 sm:p-6 flex-1 flex justify-center items-center overflow-auto bg-slate-900/95 w-full min-h-[320px] max-h-[62vh]">
          {isImage ? (
            <img
              src={fullUrl}
              alt={title || 'Preview'}
              onClick={() => setIsZoomed(!isZoomed)}
              className={`object-contain rounded-lg shadow-xl transition-transform duration-200 cursor-zoom-in ${
                isZoomed
                  ? 'max-w-none max-h-none w-auto h-auto scale-110 cursor-zoom-out'
                  : 'max-w-full max-h-[54vh] w-auto h-auto'
              }`}
              title="Nhấp để Phóng to / Thu nhỏ"
            />
          ) : isPdf ? (
            <iframe
              src={fullUrl}
              title="PDF Preview"
              className="w-full h-[54vh] rounded-lg border border-slate-700 bg-white"
            />
          ) : (
            <div className="p-12 text-center text-slate-300 text-xs space-y-2">
              <p>Trình duyệt không hỗ trợ xem trực tiếp định dạng tệp này.</p>
              <p className="text-slate-400">Vui lòng nhấn nút "Mở tệp gốc / Tải về" bên dưới.</p>
            </div>
          )}
        </div>

        {/* Footer Controls Bar */}
        <div className="w-full flex flex-wrap items-center justify-between px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-white text-xs font-semibold gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {isImage && (
              <button
                type="button"
                onClick={() => setIsZoomed(!isZoomed)}
                className="btn-sys-secondary text-xs h-9"
              >
                <span>{isZoomed ? 'Thu nhỏ kích thước' : 'Phóng to ảnh'}</span>
              </button>
            )}
            <a
              href={fullUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-sys-secondary text-xs h-9"
            >
              <IconDownload className="w-4 h-4 text-[#1E3A8A]" />
              <span>Mở tệp gốc / Tải về</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onApprove && onReject && doc && (
              <>
                {isRejecting ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-col">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => {
                          setRejectReason(e.target.value);
                          if (rejectError) setRejectError('');
                        }}
                        placeholder="Nhập lý do yêu cầu nộp lại..."
                        className={`px-3 py-1.5 rounded-lg bg-white border text-slate-900 text-xs w-56 focus:outline-none ${
                          rejectError ? 'border-rose-500 bg-rose-50' : 'border-rose-300 focus:border-rose-600'
                        }`}
                      />
                      {rejectError && (
                        <span className="text-[10px] text-rose-600 mt-0.5">{rejectError}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!rejectReason.trim()) {
                          setRejectError('Vui lòng nhập lý do từ chối.');
                          return;
                        }
                        onReject(doc.id, rejectReason.trim());
                        setIsRejecting(false);
                        setRejectReason('');
                        onClose();
                      }}
                      className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Xác nhận Từ chối
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRejecting(false);
                        setRejectError('');
                      }}
                      className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsRejecting(true)}
                    className="btn-sys-danger h-9"
                  >
                    <IconXCircle className="w-4 h-4" />
                    <span>Yêu cầu Nộp lại</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={doc.status === 'Approved'}
                  onClick={() => {
                    onApprove(doc.id);
                    onClose();
                  }}
                  className="btn-sys-success h-9"
                >
                  <IconCheckCircle className="w-4 h-4" />
                  <span>{doc.status === 'Approved' ? 'Đã Duyệt Lưu Hồ Sơ' : 'Phê Duyệt Tài Liệu'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="btn-sys-primary h-9"
            >
              <span>Đóng Xem Trước</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
