import React, { useState, useEffect, useMemo } from 'react';
import { documentService } from '../../services/documentService';
import { getImageUrl, formatDateTime } from '../../utils/formatters';
import { ReviewStatusBadge } from '../../components/StatusBadge';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { DocumentLightboxModal } from '../../components/DocumentLightboxModal';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, sortItems } from '../../utils/filterHelpers';
import { IconUpload, IconFileText, IconPlus, IconCheckCircle, IconXCircle } from '../../components/Icons';

const DEFAULT_DOC_FILTERS = {
  searchTerm: '',
  documentType: '',
  status: '',
  fromDate: '',
  toDate: '',
};

const DOCUMENT_CATEGORIES = [
  { name: 'Căn cước công dân (CCCD/CMND)', isImportant: true, description: 'Hình ảnh/file scan 2 mặt CCCD/CMND' },
  { name: 'Bằng tốt nghiệp THPT', isImportant: true, description: 'Bằng tốt nghiệp hoặc Giấy CNTN tạm thời' },
  { name: 'Giấy khai sinh (Bản sao)', isImportant: true, description: 'Bản sao công chứng Giấy khai sinh' },
  { name: 'Học bạ THPT', isImportant: true, description: 'Bản sao công chứng Học bạ THPT' },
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
  const [docFilters, setDocFilters] = useState(DEFAULT_DOC_FILTERS);
  const [docSort, setDocSort] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);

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
        
        let finalDocName = docType;
        if (docFile.length > 1) {
            finalDocName = `[Phần ${i + 1}] ` + docType;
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

  const docTypeOptions = useMemo(
    () => Array.from(new Set(documents.map((d) => d.documentType).filter(Boolean))).sort(),
    [documents]
  );

  const filteredDocuments = useMemo(() => {
    const matched = documents.filter((d) => {
      if (!matchesKeyword([d.documentType, d.documentName, d.rejectionReason], docFilters.searchTerm)) return false;
      if (docFilters.documentType && d.documentType !== docFilters.documentType) return false;
      if (docFilters.status && d.status !== docFilters.status) return false;
      if (!matchesDateRange(d.createdAt, docFilters.fromDate, docFilters.toDate)) return false;
      return true;
    });

    return sortItems(matched, docSort, {
      createdAt: (d) => new Date(d.createdAt || 0),
      documentType: (d) => d.documentType || '',
    });
  }, [documents, docFilters, docSort]);

  return (
    <div className="animate-fade-in text-[#111827] space-y-6">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Main Container: Sổ Lưu Chiểu Tài Liệu */}
      <div className="bg-white rounded border border-[#D1D5DB] p-6 sm:p-7 shadow-xs space-y-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-3 border-b border-[#E5E7EB]">
          <div>
            <h1 className="header-title text-[24px] font-bold text-[#111827] leading-tight flex items-center gap-2.5">
              <IconUpload className="w-6 h-6 text-[#1E3A8A]" />
              <span>Kho Lưu Chiểu Hồ Sơ & Tài Liệu Sinh Viên</span>
            </h1>
            <p className="header-subtitle text-[13px] text-[#6B7280] mt-1">
              Hệ thống lưu trữ và kiểm duyệt bản số hóa CCCD, văn bằng, học bạ THPT và giấy chứng nhận học vụ.
            </p>
          </div>

          <button
            onClick={() => handleOpenUploadForDoc('Căn cước công dân (CCCD/CMND)')}
            className="btn-academic-primary text-xs h-[38px] cursor-pointer"
          >
            <IconPlus className="w-4 h-4" />
            <span>Nộp Bổ Sung Văn Bản</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {/* Comprehensive Checklist of ALL Document Categories */}
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-6 rounded-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <IconFileText className="w-5 h-5 text-emerald-600" />
              <h3 className="text-sm font-bold tracking-wide">Trạng Thái Danh Mục Hồ Sơ & Tài Liệu Yêu Cầu</h3>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold flex-wrap">
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>Bắt buộc (Chưa nộp)</span>
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Tùy chọn (Chưa nộp)</span>
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Đã nộp</span>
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
                if (uploadedDoc.status === 'Rejected') {
                  cardStyle = 'border-l-4 border-l-rose-500 bg-white border border-[#E2E8F0] text-[#0F172A] shadow-sm';
                  badgeText = 'YÊU CẦU NỘP LẠI';
                  badgeStyle = 'bg-rose-50 text-rose-700 border-rose-200 font-bold';
                } else if (uploadedDoc.status === 'Approved') {
                  cardStyle = 'border-l-4 border-l-emerald-600 bg-white border border-[#E2E8F0] text-[#0F172A] shadow-sm';
                  badgeText = 'ĐÃ LƯU HỒ SƠ';
                  badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold';
                } else {
                  cardStyle = 'border-l-4 border-l-emerald-500 bg-white border border-[#E2E8F0] text-[#0F172A] shadow-sm';
                  badgeText = 'ĐÃ NỘP (CHỜ DUYỆT)';
                  badgeStyle = 'bg-amber-50 text-amber-700 border-amber-200 font-medium';
                }
              } else if (cat.isImportant) {
                cardStyle = 'border-l-4 border-l-rose-500 bg-white border border-rose-200 text-[#0F172A] shadow-sm';
                badgeText = 'BẮT BUỘC CHƯA NỘP';
                badgeStyle = 'bg-rose-50 text-rose-700 border-rose-200 font-bold';
              } else {
                cardStyle = 'border-l-4 border-l-amber-500 bg-white border border-amber-200 text-[#0F172A] shadow-sm';
                badgeText = 'TÙY CHỌN CHƯA NỘP';
                badgeStyle = 'bg-amber-50 text-amber-700 border-amber-200 font-medium';
              }

              return (
                <div
                  key={cat.name}
                  onClick={() => !isUploaded && handleOpenUploadForDoc(cat.name)}
                  className={`p-4 rounded-xl flex flex-col justify-between space-y-3 transition-all duration-200 ${cardStyle} ${!isUploaded ? 'cursor-pointer hover:shadow-md' : ''}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="text-xs font-bold text-[#0F172A] line-clamp-1">{cat.name}</h4>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full border ${badgeStyle}`}>
                        {badgeText}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] line-clamp-2">{cat.description}</p>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                    {isUploaded ? (
                      uploadedDoc.status === 'Rejected' ? (
                        <div className="w-full">
                          <div className="flex items-center gap-1 text-rose-600 font-semibold mb-1">
                            <IconXCircle className="w-4 h-4" />
                            <span>Bị từ chối: {uploadedDoc.rejectionReason}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenUploadForDoc(cat.name);
                            }}
                            className="text-xs font-bold underline flex items-center gap-1 text-emerald-600 hover:text-emerald-700 cursor-pointer"
                          >
                            <IconPlus className="w-3.5 h-3.5" />
                            <span>Nộp lại ngay</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                          <IconCheckCircle className="w-4 h-4" />
                          <span>Đã nộp thành công</span>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenUploadForDoc(cat.name);
                        }}
                        className="text-xs font-bold underline flex items-center gap-1 text-emerald-600 hover:text-emerald-700 cursor-pointer"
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
        <div className="space-y-4">
          <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
            <span>📁 Chi Tiết Các Tệp Đã Tải Lên ({documents.length})</span>
          </h3>

          {documents.length > 0 && (
            <FilterBar
              fields={[
                {
                  key: 'searchTerm',
                  label: 'Từ khóa',
                  type: 'text',
                  placeholder: 'Tên tài liệu, loại hồ sơ...',
                  colSpan: 'sm:col-span-2',
                },
                {
                  key: 'documentType',
                  label: 'Loại hồ sơ',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả loại hồ sơ' },
                    ...docTypeOptions.map((t) => ({ value: t, label: t })),
                  ],
                },
                {
                  key: 'status',
                  label: 'Trạng thái duyệt',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả trạng thái' },
                    { value: 'Pending', label: 'Chờ duyệt' },
                    { value: 'Approved', label: 'Đã lưu hồ sơ' },
                    { value: 'Rejected', label: 'Yêu cầu nộp lại' },
                  ],
                },
                { key: 'fromDate', label: 'Ngày nộp từ', type: 'date', advanced: true },
                { key: 'toDate', label: 'Ngày nộp đến', type: 'date', advanced: true },
              ]}
              values={docFilters}
              onApply={(next) => {
                setDocFilters(next);
                setPage(1);
              }}
              onReset={() => {
                setDocFilters(DEFAULT_DOC_FILTERS);
                setPage(1);
              }}
              sortOptions={[
                { value: 'createdAt:desc', label: 'Mới tải lên nhất' },
                { value: 'createdAt:asc', label: 'Cũ nhất trước' },
                { value: 'documentType:asc', label: 'Loại hồ sơ (A → Z)' },
              ]}
              sortValue={docSort}
              onSortChange={(val) => {
                setDocSort(val);
                setPage(1);
              }}
              resultCount={filteredDocuments.length}
              totalCount={documents.length}
              itemLabel="tài liệu"
            />
          )}

          {loading ? (
            <div className="p-12 text-center text-[#64748B] text-sm">
              <span className="inline-block w-6 h-6 border-2 border-emerald-500/30 border-t-emerald-600 rounded-full animate-spin mb-2" />
              <p>Đang tải tài liệu vật lý...</p>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="p-12 text-center text-[#64748B] text-sm bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
              {documents.length === 0
                ? 'Bạn chưa tải lên tài liệu vật lý nào. Hãy nhấp vào các mục viền đỏ / vàng ở trên để nộp ngay!'
                : 'Không tìm thấy tài liệu nào phù hợp với điều kiện lọc.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDocuments.slice((page - 1) * pageSize, page * pageSize).map((doc) => (
                  <div key={doc.id} className="p-5 rounded-xl border border-[#E2E8F0] bg-white shadow-sm hover:border-emerald-300 flex flex-col gap-4 transition-all">
                    <div className="flex items-center justify-between gap-4 w-full">
                      <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
                          <IconFileText className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-[#0F172A]">{doc.documentType}</h4>
                          <span className="text-xs text-[#64748B] block mt-0.5">
                            Nộp ngày: {formatDateTime(doc.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${
                          doc.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          doc.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            doc.status === 'Approved' ? 'bg-emerald-600' :
                            doc.status === 'Rejected' ? 'bg-rose-500' :
                            'bg-amber-500'
                          }`}></span>
                          <span>{doc.status === 'Approved' ? 'Đã lưu hồ sơ' : doc.status === 'Rejected' ? 'Yêu cầu nộp lại' : 'Chờ duyệt'}</span>
                        </span>
                        <div className="flex items-center gap-3 mt-1">
                          {doc.status !== 'Approved' && (
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="text-xs text-rose-600 hover:text-rose-700 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <IconXCircle className="w-3.5 h-3.5" />
                              <span>Xóa</span>
                            </button>
                          )}
                          {doc.fileUrl && (
                            <button
                              onClick={() => setPreviewDocUrl(doc.fileUrl)}
                              className="text-xs text-emerald-600 hover:text-emerald-700 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <span>Xem file 👁️</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Image Preview Area */}
                    {doc.fileUrl && /\.(jpe?g|png|gif|webp)$/i.test(doc.fileUrl) && (
                      <div
                        onClick={() => setPreviewDocUrl(doc.fileUrl)}
                        className="w-full bg-[#F8FAFC] rounded-xl overflow-hidden flex justify-center border border-[#E2E8F0] p-2 mt-1 cursor-pointer hover:border-emerald-400 transition-all"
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
                      <div className="w-full bg-[#F8FAFC] rounded-xl overflow-hidden flex justify-center border border-[#E2E8F0] p-2 mt-1 h-[320px]">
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

              <div className="pt-2">
                <Pagination
                  currentPage={page}
                  totalPages={Math.ceil(filteredDocuments.length / pageSize) || 1}
                  totalCount={filteredDocuments.length}
                  pageSize={pageSize}
                  pageSizeOptions={[4, 8, 12]}
                  onPageChange={setPage}
                  onPageSizeChange={(newSize) => {
                    setPageSize(newSize);
                    setPage(1);
                  }}
                  itemLabel="tài liệu"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Upload Document */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Tải Lên Tài Liệu Vật Lý Mới" maxWidth="max-w-xl">
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1.5">
              Danh mục đã chọn
            </label>
            <select
              value={docType}
              disabled
              className="w-full px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-slate-100 text-[#0F172A] text-sm opacity-75 cursor-not-allowed"
            >
              {DOCUMENT_CATEGORIES.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} {cat.isImportant ? '⚠️ [Bắt buộc]' : '📋 [Tùy chọn]'}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#64748B] mt-1.5 ml-1">
              * Danh mục này đã bị khóa theo thẻ bạn vừa chọn ở ngoài.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-1.5">
              File Đính Kèm (Hỗ trợ chọn nhiều ảnh)
            </label>
            <input
              type="file"
              required
              multiple
              accept="application/pdf,image/*"
              onChange={(e) => setDocFile(Array.from(e.target.files))}
              className="w-full px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-sm file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700"
            />
            {docType.toLowerCase().includes('căn cước') && (
              <p className="text-xs text-rose-600 mt-1.5 ml-1">
                ⚠️ Đối với CCCD, bạn có thể quét/chọn cùng lúc 2 ảnh (Mặt trước + Mặt sau) để tải lên một lượt!
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="h-[40px] px-4 py-2 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-slate-50 text-sm font-medium cursor-pointer shadow-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-[40px] px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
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
