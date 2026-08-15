import React, { useState, useEffect } from 'react';
import { documentService } from '../../services/documentService';
import { getImageUrl, formatDateTime } from '../../utils/formatters';
import { ReviewStatusBadge } from '../../components/StatusBadge';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { DocumentLightboxModal } from '../../components/DocumentLightboxModal';
import { IconUpload, IconFileText, IconPlus, IconCheckCircle, IconXCircle } from '../../components/Icons';

const DOCUMENT_CATEGORIES = [
  { name: 'Căn cước công dân (CCCD/CMND)', isImportant: true, description: 'Hình ảnh/file scan 2 mặt CCCD/CMND' },
  { name: 'Bằng tốt nghiệp THPT', isImportant: true, description: 'Bằng tốt nghiệp hoặc Giấy CNTN tạm thời' },
  { name: 'Giấy khai sinh (Bản sao)', isImportant: true, description: 'Bản sao công chứng Giấy khai sinh' },
  { name: 'Học bạ THPT', isImportant: false, description: 'Bản sao công chứng Học bạ THPT' },
  { name: 'Giấy khám sức khỏe', isImportant: false, description: 'Giấy khám sức khỏe cấp trong 6 tháng' },
  { name: 'Chứng chỉ Tiếng Anh / Tin học', isImportant: false, description: 'IELTS, TOEIC, VSTEP, MOS, ICDL...' },
  { name: 'Khác', isImportant: false, description: 'Giấy tờ đính kèm bổ sung khác' },
];

export const MyDocuments = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [previewDocUrl, setPreviewDocUrl] = useState(null);

  // Upload Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [docType, setDocType] = useState('Căn cước công dân (CCCD/CMND)');
  const [docFile, setDocFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchMyDocuments = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await documentService.getMyDocuments();
      setDocuments(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách tài liệu:', err);
      setError(err.response?.data?.message || 'Không thể tải danh sách tài liệu của bạn.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyDocuments();
  }, []);

  const handleOpenUploadForDoc = (categoryName) => {
    setDocType(categoryName);
    setDocFile(null);
    setIsModalOpen(true);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!docFile || docFile.length === 0) {
      setToast({ message: 'Vui lòng chọn file tài liệu để đính kèm.', type: 'warning' });
      return;
    }

    setSubmitting(true);
    try {
      // Vì docFile giờ là một mảng (Array) do hỗ trợ tải lên nhiều file (đặc biệt là CCCD 2 mặt)
      // Ta sẽ lặp qua từng file và gọi API tải lên lần lượt
      for (let i = 0; i < docFile.length; i++) {
        const file = docFile[i];
        const formData = new FormData();
        
        formData.append('documentType', docType);
        
        // Nếu tải lên nhiều file cùng lúc, thêm hậu tố (1), (2) vào tên cho dễ phân biệt
        let finalDocName = file.name;
        if (docFile.length > 1) {
            finalDocName = `[Phần ${i + 1}] ` + file.name;
        }
        formData.append('documentName', finalDocName);
        formData.append('file', file);

        await documentService.uploadMyDocument(formData);
      }
      
      setToast({ message: `Tải lên thành công ${docFile.length} tài liệu!`, type: 'success' });
      setIsModalOpen(false);
      setDocFile(null);
      fetchMyDocuments();
    } catch (err) {
      console.error('Lỗi upload tài liệu:', err);
      setToast({ message: err.response?.data?.message || 'Không thể tải lên tài liệu.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa tài liệu này? Hành động này không thể hoàn tác.')) return;
    try {
      await documentService.deleteMyDocument(docId);
      setToast({ message: 'Đã xóa tài liệu thành công.', type: 'success' });
      fetchMyDocuments();
    } catch (err) {
      console.error('Lỗi xóa tài liệu:', err);
      setToast({ message: err.response?.data?.message || 'Không thể xóa tài liệu.', type: 'error' });
    }
  };

  // Helper matching document types in database
  const getUploadedDoc = (catName) => {
    return documents.find(d => {
      const type = (d.documentType || '').toLowerCase();
      const target = catName.toLowerCase();
      return type.includes(target) || target.includes(type) ||
        (target.includes('cccd') && (type.includes('cccd') || type.includes('căn cước') || type.includes('identity')));
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-teal-500/20">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-3">
            <IconUpload className="w-6 h-6 text-teal-400" />
            <span>Tài Liệu Vật Lý Đã Tải Lên</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Lưu trữ CCCD/CMND, bằng cấp, học bạ, bản sao công chứng nộp cho trường</p>
        </div>

        <button
          onClick={() => handleOpenUploadForDoc('Căn cước công dân (CCCD/CMND)')}
          className="flex items-center space-x-2 px-4.5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 hover:opacity-95 transition-all cursor-pointer"
        >
          <IconPlus className="w-4 h-4" />
          <span>Tải Lên Tài Liệu Mới</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Comprehensive Checklist of ALL Document Categories */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <div className="flex items-center space-x-2.5 text-white">
            <IconFileText className="w-5 h-5 text-teal-400" />
            <h3 className="text-sm font-bold tracking-wide">Trạng Thái Danh Mục Hồ Sơ & Tài Liệu Yêu Cầu</h3>
          </div>
          <div className="flex items-center space-x-4 text-[11px] font-semibold">
            <span className="flex items-center space-x-1.5 text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span>Viền đỏ: Bắt buộc (Chưa nộp)</span>
            </span>
            <span className="flex items-center space-x-1.5 text-amber-400">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>Viền vàng: Tùy chọn (Chưa nộp)</span>
            </span>
            <span className="flex items-center space-x-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Viền xanh: Đã nộp</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {DOCUMENT_CATEGORIES.map((cat) => {
            const uploadedDoc = getUploadedDoc(cat.name);
            const isUploaded = !!uploadedDoc;

            // Border & Styling Logic based on importance & status
            let cardStyle = '';
            let badgeText = '';
            let badgeStyle = '';

            if (isUploaded) {
              cardStyle = 'border-2 border-emerald-500/80 bg-emerald-950/20 text-emerald-300 shadow-md shadow-emerald-950/30';
              badgeText = 'ĐÃ NỘP';
              badgeStyle = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
            } else if (cat.isImportant) {
              cardStyle = 'border-2 border-rose-500/80 bg-rose-950/20 text-rose-300 shadow-lg shadow-rose-950/40 animate-pulse-subtle';
              badgeText = 'BẮT BUỘC CHƯA NỘP';
              badgeStyle = 'bg-rose-500/20 text-rose-300 border-rose-500/40 font-bold';
            } else {
              cardStyle = 'border-2 border-amber-500/80 bg-amber-950/20 text-amber-300 shadow-md shadow-amber-950/30';
              badgeText = 'TÙY CHỌN CHƯA NỘP';
              badgeStyle = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
            }

            return (
              <div
                key={cat.name}
                onClick={() => !isUploaded && handleOpenUploadForDoc(cat.name)}
                className={`p-4 rounded-2xl flex flex-col justify-between space-y-3 transition-all duration-200 ${cardStyle} ${!isUploaded ? 'cursor-pointer hover:scale-[1.02]' : ''}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="text-xs font-bold text-white line-clamp-1">{cat.name}</h4>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full border font-mono ${badgeStyle}`}>
                      {badgeText}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 line-clamp-2">{cat.description}</p>
                </div>

                <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                  {isUploaded ? (
                    <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
                      <IconCheckCircle className="w-4 h-4" />
                      <span>Đã nộp thành công</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenUploadForDoc(cat.name);
                      }}
                      className="text-xs font-bold underline flex items-center space-x-1 hover:opacity-80 cursor-pointer"
                    >
                      <IconPlus className="w-3.5 h-3.5" />
                      <span>Bấm để nộp ngay</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Documents List */}
      <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden p-6">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center space-x-2">
          <span>📁</span>
          <span>Chi Tiết Các Tệp Đã Tải Lên ({documents.length})</span>
        </h3>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <span className="inline-block w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin mb-2" />
            <p>Đang tải tài liệu vật lý...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Bạn chưa tải lên tài liệu vật lý nào. Hãy nhấp vào các mục viền đỏ / vàng ở trên để nộp ngay!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {documents.map((doc) => (
              <div key={doc.id} className="glass-card p-5 rounded-2xl border border-slate-800 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4 w-full">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 rounded-xl bg-teal-500/10 text-teal-400">
                      <IconFileText className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{doc.documentType}</h4>
                      <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                        Nộp ngày: {formatDateTime(doc.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end space-y-2">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold font-mono bg-teal-500/10 text-teal-400 border border-teal-500/30 flex items-center space-x-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span>
                      <span>Đã nộp</span>
                    </span>
                    <button
                      onClick={() => setPreviewDocUrl(doc.fileUrl)}
                      className="text-xs text-teal-400 hover:underline font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <span>Xem file 👁️</span>
                    </button>
                  </div>
                </div>

                {/* Image Preview Area */}
                {doc.fileUrl && /\.(jpe?g|png|gif|webp)$/i.test(doc.fileUrl) && (
                  <div
                    onClick={() => setPreviewDocUrl(doc.fileUrl)}
                    className="w-full bg-slate-950/60 rounded-xl overflow-hidden flex justify-center border border-slate-800 p-2 mt-1 cursor-pointer hover:border-teal-500/50 transition-all"
                  >
                    <img
                      src={getImageUrl(doc.fileUrl)}
                      alt={doc.documentName || 'Preview'}
                      className="max-w-full h-auto object-contain max-h-[260px] rounded-lg"
                    />
                  </div>
                )}

                {/* PDF Preview Area */}
                {doc.fileUrl && /\.pdf$/i.test(doc.fileUrl) && (
                  <div className="w-full bg-slate-950/60 rounded-xl overflow-hidden flex justify-center border border-slate-800 p-2 mt-1 h-[320px]">
                    <iframe
                      src={getImageUrl(doc.fileUrl)}
                      title={doc.documentName || 'PDF Preview'}
                      className="w-full h-full rounded-lg border-0"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Upload Document */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Tải Lên Tài Liệu Vật Lý Mới" maxWidth="max-w-xl">
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Danh mục đã chọn
            </label>
            <select
              value={docType}
              disabled
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs opacity-70 cursor-not-allowed bg-slate-900/50"
            >
              {DOCUMENT_CATEGORIES.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} {cat.isImportant ? '⚠️ [Bắt buộc]' : '📋 [Tùy chọn]'}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-teal-400 mt-1.5 ml-1">
              * Danh mục này đã bị khóa theo thẻ bạn vừa chọn ở ngoài.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              File Đính Kèm (Hỗ trợ chọn nhiều ảnh)
            </label>
            <input
              type="file"
              required
              multiple
              accept="application/pdf,image/*"
              onChange={(e) => setDocFile(Array.from(e.target.files))}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-600 file:text-white"
            />
            {docType.toLowerCase().includes('căn cước') && (
              <p className="text-[10px] text-rose-400 mt-1.5 ml-1">
                ⚠️ Đối với CCCD, bạn có thể quét/chọn cùng lúc 2 ảnh (Mặt trước + Mặt sau) để tải lên một lượt!
              </p>
            )}
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2 cursor-pointer"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Tải Lên Thường Trực</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Floating Lightbox Preview Modal */}
      <DocumentLightboxModal
        isOpen={!!previewDocUrl}
        onClose={() => setPreviewDocUrl(null)}
        fileUrl={previewDocUrl}
        title="Tài Liệu Vật Lý Đã Nộp"
      />
    </div>
  );
};

export default MyDocuments;
