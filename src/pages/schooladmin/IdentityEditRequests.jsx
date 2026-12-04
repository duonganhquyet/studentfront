import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { identityService } from '../../services/identityService';
import { studentService } from '../../services/studentService';
import { ReviewStatusBadge as StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { Toast } from '../../components/Toast';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesDateRange, sortItems } from '../../utils/filterHelpers';
import StudentDetailModal from './StudentDetailModal';
import { formatDate, formatDateTime, getImageUrl } from '../../utils/formatters';
import { exportDataToExcel } from '../../utils/excelExport';
import {
  IconDownload,
  IconRefresh,
  IconLock,
  IconUnlock,
  IconFileText,
  IconEye,
  IconCheckCircle,
  IconXCircle,
  IconMail,
  IconScan,
} from '../../components/Icons';

const DEFAULT_REQ_FILTERS = {
  searchTerm: '',
  status: '',
  hasProof: '',
  fromDate: '',
  toDate: '',
};

const DEFAULT_DOC_FILTERS = {
  searchTerm: '',
  documentStatus: '',
  academicStatus: '',
  facultyName: '',
  className: '',
};

const IdentityEditRequests = () => {
  const [activeTab, setActiveTab] = useState('requests'); // 'requests' | 'documents'
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Tab 1 Filters
  const [reqFilters, setReqFilters] = useState(DEFAULT_REQ_FILTERS);
  const [reqSort, setReqSort] = useState('requestedAt:desc');

  // Review Modal State
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isApproved, setIsApproved] = useState(true);
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // School-wide Lock Status
  const [schoolIsLocked, setSchoolIsLocked] = useState(false);
  const [schoolLockLoading, setSchoolLockLoading] = useState(false);

  // Tab 2: Student Document Status List (Backend-filtered)
  const [docStudents, setDocStudents] = useState([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docFilters, setDocFilters] = useState(DEFAULT_DOC_FILTERS);
  const [docSort, setDocSort] = useState('documentStatus:asc');
  const [docPage, setDocPage] = useState(1);
  const [docPageSize, setDocPageSize] = useState(10);
  const [docTotalCount, setDocTotalCount] = useState(0);
  const [docTotalPages, setDocTotalPages] = useState(1);
  const [remindingId, setRemindingId] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  // Detail modal
  const [detailStudent, setDetailStudent] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Pagination for Tab 1
  const [reqPage, setReqPage] = useState(1);
  const [reqPageSize, setReqPageSize] = useState(10);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [reqData, lockData] = await Promise.all([
        identityService.getPendingEditRequests(),
        identityService.getSchoolLockStatus().catch(() => ({ isSchoolWideLocked: false })),
      ]);
      setRequests(Array.isArray(reqData) ? reqData : []);
      if (lockData) {
        const locked =
          typeof lockData.isSchoolWideLocked === 'boolean'
            ? lockData.isSchoolWideLocked
            : typeof lockData.isLocked === 'boolean'
            ? lockData.isLocked
            : false;
        setSchoolIsLocked(locked);
      }
    } catch (err) {
      setToast({ message: 'Không thể tải danh sách yêu cầu chỉnh sửa CCCD.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDocStatuses = useCallback(
    async (currentPage = docPage, currentSize = docPageSize, activeFilters = docFilters, activeSort = docSort) => {
      setDocLoading(true);
      try {
        const [sortBy, sortDir] = (activeSort || 'documentStatus:asc').split(':');
        const data = await studentService.getStudentDocumentStatuses({
          pageNumber: currentPage,
          pageSize: currentSize,
          searchTerm: activeFilters.searchTerm || undefined,
          documentStatus: activeFilters.documentStatus || undefined,
          academicStatus: activeFilters.academicStatus || undefined,
          facultyName: activeFilters.facultyName || undefined,
          className: activeFilters.className || undefined,
          sortBy,
          sortDir,
        });
        if (data && Array.isArray(data.items)) {
          setDocStudents(data.items);
          setDocTotalCount(data.totalCount || 0);
          setDocTotalPages(
            data.totalPages || Math.max(1, Math.ceil((data.totalCount || 0) / currentSize))
          );
        } else if (Array.isArray(data)) {
          setDocStudents(data);
          setDocTotalCount(data.length);
          setDocTotalPages(1);
        } else {
          setDocStudents([]);
          setDocTotalCount(0);
        }
      } catch (err) {
        setToast({ message: 'Không thể tải tiến độ nộp hồ sơ của sinh viên.', type: 'error' });
      } finally {
        setDocLoading(false);
      }
    },
    [docPage, docPageSize, docFilters, docSort]
  );

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    if (activeTab === 'documents') {
      fetchDocStatuses(docPage, docPageSize, docFilters, docSort);
    }
  }, [activeTab, docPage, docPageSize, docFilters, docSort, fetchDocStatuses]);

  const handleToggleSchoolLock = async () => {
    setSchoolLockLoading(true);
    try {
      const nextState = !schoolIsLocked;
      const res = await identityService.toggleSchoolLockStatus(nextState);
      setSchoolIsLocked(nextState);
      setToast({
        message:
          res?.message ||
          (nextState
            ? 'Đã khóa chức năng tự sửa CCCD toàn trường.'
            : 'Đã mở khóa cho phép sinh viên toàn trường cập nhật CCCD!'),
        type: 'success',
      });
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi đổi trạng thái khóa CCCD.', type: 'error' });
    } finally {
      setSchoolLockLoading(false);
    }
  };

  const openReviewModal = (req, approve) => {
    setSelectedRequest(req);
    setIsApproved(approve);
    setAdminNote('');
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;
    if (!isApproved && !adminNote.trim()) {
      setToast({ message: 'Vui lòng nhập lý do từ chối.', type: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      await identityService.reviewEditRequest(selectedRequest.id, isApproved, adminNote);
      setToast({
        message: isApproved
          ? `Đã phê duyệt và mở khóa chỉnh sửa CCCD cho SV ${selectedRequest.studentName || selectedRequest.studentCode}.`
          : `Đã từ chối yêu cầu của SV ${selectedRequest.studentName || selectedRequest.studentCode}.`,
        type: 'success',
      });
      setIsReviewModalOpen(false);
      setSelectedRequest(null);
      fetchRequests();
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi xử lý yêu cầu.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemindStudent = async (student) => {
    setRemindingId(student.id);
    try {
      const res = await studentService.remindDocuments(student.id);
      setToast({
        message: res?.message || `Đã gửi email nhắc nhở nộp hồ sơ cho ${student.fullName}!`,
        type: 'success',
      });
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi gửi email nhắc nhở.', type: 'error' });
    } finally {
      setRemindingId(null);
    }
  };

  const handleSelectAllDocs = (e) => {
    if (e.target.checked) {
      setSelectedStudentIds(docStudents.map((s) => s.id));
    } else {
      setSelectedStudentIds([]);
    }
  };

  const handleSelectOneDoc = (id) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkApprove = async () => {
    if (selectedStudentIds.length === 0) return;
    setBulkActionLoading(true);
    try {
      const res = await studentService.bulkApproveDocuments(selectedStudentIds);
      setToast({
        message: res?.message || `Đã duyệt hồ sơ cho ${selectedStudentIds.length} sinh viên!`,
        type: 'success',
      });
      setSelectedStudentIds([]);
      fetchDocStatuses(docPage);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi duyệt hàng loạt.', type: 'error' });
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkRemind = async () => {
    if (selectedStudentIds.length === 0) return;
    setBulkActionLoading(true);
    try {
      const res = await studentService.bulkRemindDocuments(selectedStudentIds);
      setToast({
        message: res?.message || `Đã gửi email nhắc nhở cho ${selectedStudentIds.length} sinh viên!`,
        type: 'success',
      });
      setSelectedStudentIds([]);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi gửi nhắc nhở hàng loạt.', type: 'error' });
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleExportExcel = () => {
    if (activeTab === 'requests') {
      if (requests.length === 0) {
        setToast({ message: 'Không có yêu cầu sửa CCCD nào để xuất Excel.', type: 'error' });
        return;
      }
      exportDataToExcel({
        title: 'DANH SÁCH YÊU CẦU ĐỀ NGHỊ CHỈNH SỬA CCCD / ĐỊNH DANH',
        subtitle: `Ngày xuất báo cáo: ${new Date().toLocaleDateString('vi-VN')} | Tổng số yêu cầu: ${requests.length}`,
        headers: ['STT', 'Mã Sinh Viên', 'Họ và Tên', 'Lý Do Đề Nghị Chỉnh Sửa', 'Ngày Gửi Yêu Cầu', 'Trạng Thái'],
        rows: requests.map((r, i) => [
          i + 1,
          r.studentCode || `#${r.studentId}`,
          r.studentName || r.requestedFullName || '—',
          r.reason || '',
          formatDateTime(r.requestedAt || r.createdAt),
          r.status === 'Approved' ? 'Đã duyệt' : r.status === 'Rejected' ? 'Từ chối' : 'Chờ duyệt',
        ]),
        fileName: `YeuCauSuaCCCD_${new Date().toISOString().slice(0, 10)}.xls`,
        sheetName: 'YeuCauSuaCCCD',
      });
      setToast({ message: 'Đã xuất file Excel danh sách yêu cầu sửa CCCD!', type: 'success' });
    } else {
      if (docStudents.length === 0) {
        setToast({ message: 'Không có dữ liệu tiến độ hồ sơ để xuất Excel.', type: 'error' });
        return;
      }
      exportDataToExcel({
        title: 'BÁO CÁO TIẾN ĐỘ NỘP HỒ SƠ & XÁC THỰC CCCD SINH VIÊN',
        subtitle: `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')} | Số sinh viên: ${docStudents.length}`,
        headers: ['STT', 'Mã Sinh Viên', 'Họ và Tên', 'Email', 'Lớp', 'Khoa / Ngành', 'Trạng Thái Hồ Sơ'],
        rows: docStudents.map((s, i) => [
          i + 1,
          s.studentCode,
          s.fullName || '—',
          s.email,
          s.className,
          s.facultyName,
          s.documentStatus || 'Chưa nộp hồ sơ',
        ]),
        fileName: `TienDoHoSoSinhVien_${new Date().toISOString().slice(0, 10)}.xls`,
        sheetName: 'TienDoHoSo',
      });
      setToast({ message: 'Đã xuất file Excel tiến độ nộp hồ sơ sinh viên!', type: 'success' });
    }
  };

  const pendingReqCount = requests.filter((r) => !r.status || r.status === 'Pending').length;

  const filteredRequests = useMemo(() => {
    const matched = requests.filter((r) => {
      if (
        !matchesKeyword(
          [r.studentCode, r.studentName, r.requestedFullName, r.reason],
          reqFilters.searchTerm
        )
      ) {
        return false;
      }
      const st = r.status || 'Pending';
      if (reqFilters.status && st !== reqFilters.status) return false;
      const hasAttachment = Boolean(r.proofFileUrl || r.evidenceImageUrl);
      if (reqFilters.hasProof === 'YES' && !hasAttachment) return false;
      if (reqFilters.hasProof === 'NO' && hasAttachment) return false;
      if (!matchesDateRange(r.requestedAt || r.createdAt, reqFilters.fromDate, reqFilters.toDate)) return false;
      return true;
    });

    return sortItems(matched, reqSort, {
      requestedAt: (r) => new Date(r.requestedAt || r.createdAt || 0),
      studentCode: (r) => r.studentCode || '',
      studentName: (r) => r.studentName || r.requestedFullName || '',
    });
  }, [requests, reqFilters, reqSort]);

  const reqTotalPages = Math.ceil(filteredRequests.length / reqPageSize) || 1;
  const paginatedRequests = filteredRequests.slice((reqPage - 1) * reqPageSize, reqPage * reqPageSize);

  const reqFilterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa',
        type: 'text',
        placeholder: 'MSSV, họ tên, lý do sửa CCCD...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'status',
        label: 'Trạng thái',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả trạng thái' },
          { value: 'Pending', label: 'Chờ duyệt' },
          { value: 'Approved', label: 'Đã duyệt' },
          { value: 'Rejected', label: 'Từ chối' },
        ],
      },
      {
        key: 'hasProof',
        label: 'Ảnh minh chứng',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả' },
          { value: 'YES', label: 'Có đính kèm' },
          { value: 'NO', label: 'Không đính kèm' },
        ],
      },
      { key: 'fromDate', label: 'Ngày gửi từ', type: 'date', advanced: true },
      { key: 'toDate', label: 'Ngày gửi đến', type: 'date', advanced: true },
    ],
    []
  );

  const docFilterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa',
        type: 'text',
        placeholder: 'MSSV, họ tên, email, lớp...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'documentStatus',
        label: 'Trạng thái hồ sơ',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả trạng thái hồ sơ' },
          { value: 'Chờ xét duyệt', label: 'Chờ xét duyệt' },
          { value: 'Chưa đủ', label: 'Chưa đủ hồ sơ' },
          { value: 'Chưa nộp', label: 'Chưa nộp hồ sơ' },
          { value: 'Đã hoàn thành', label: 'Đã hoàn thành' },
        ],
      },
      {
        key: 'academicStatus',
        label: 'Trạng thái học vụ',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả học vụ' },
          { value: 'Studying', label: 'Đang học' },
          { value: 'Reserved', label: 'Bảo lưu' },
          { value: 'Suspended', label: 'Đình chỉ' },
          { value: 'Quit', label: 'Thôi học' },
          { value: 'Graduated', label: 'Đã tốt nghiệp' },
        ],
      },
      { key: 'facultyName', label: 'Khoa', type: 'text', placeholder: 'Lọc theo tên khoa...', advanced: true },
      { key: 'className', label: 'Lớp', type: 'text', placeholder: 'Lọc theo tên lớp...', advanced: true },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header & School-wide Lock Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Quản lý Định danh & Hồ sơ
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Duyệt Chỉnh Sửa CCCD & Tiến Độ Hồ Sơ
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Phê duyệt yêu cầu mở khóa sửa CCCD và theo dõi, đôn đốc tiến độ nộp hồ sơ nhập học toàn trường.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>Xuất Excel ({activeTab === 'requests' ? 'DS Yêu cầu CCCD' : 'Tiến độ Hồ sơ'})</span>
            </button>

            <button
              type="button"
              onClick={() => (activeTab === 'requests' ? fetchRequests() : fetchDocStatuses(docPage))}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconRefresh className="w-3.5 h-3.5 text-slate-500" />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* School-wide Lock Control Card */}
        <div
          className={`p-4 rounded-lg border border-l-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white ${
            schoolIsLocked
              ? 'border-slate-200 border-l-amber-600'
              : 'border-slate-200 border-l-emerald-700'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {schoolIsLocked ? (
                <IconLock className="w-4 h-4 text-amber-700" />
              ) : (
                <IconUnlock className="w-4 h-4 text-emerald-700" />
              )}
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
                {schoolIsLocked
                  ? 'Đang khóa chỉnh sửa CCCD toàn trường'
                  : 'Đang mở cho phép cập nhật CCCD toàn trường'}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              {schoolIsLocked
                ? 'Sinh viên đã xác thực CCCD không thể tự ý sửa đổi, trừ khi gửi đơn và được Admin duyệt.'
                : 'Tất cả sinh viên trong trường hiện có thể tự quét lại hoặc chỉnh sửa thông tin CCCD mà không cần gửi đơn.'}
            </p>
          </div>

          <button
            type="button"
            disabled={schoolLockLoading}
            onClick={handleToggleSchoolLock}
            className={`px-4 py-2 rounded-md text-xs font-semibold text-white transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer ${
              schoolIsLocked ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-amber-700 hover:bg-amber-800'
            }`}
          >
            {schoolIsLocked ? (
              <IconUnlock className="w-3.5 h-3.5" />
            ) : (
              <IconLock className="w-3.5 h-3.5" />
            )}
            <span>
              {schoolLockLoading
                ? 'Đang xử lý...'
                : schoolIsLocked
                ? 'Mở khóa toàn trường'
                : 'Khóa chỉnh sửa toàn trường'}
            </span>
          </button>
        </div>

        {/* Tabs Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'requests'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <IconScan className="w-4 h-4" />
            <span>Yêu cầu xin sửa CCCD</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                pendingReqCount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {requests.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'documents'
                ? 'border-[#1E3A8A] text-[#1E3A8A]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <IconFileText className="w-4 h-4" />
            <span>Tiến độ nộp hồ sơ Sinh viên</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CCCD EDIT REQUESTS */}
      {activeTab === 'requests' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <FilterBar
              fields={reqFilterFields}
              values={reqFilters}
              onApply={(next) => {
                setReqFilters(next);
                setReqPage(1);
              }}
              onReset={() => {
                setReqFilters(DEFAULT_REQ_FILTERS);
                setReqPage(1);
              }}
              sortOptions={[
                { value: 'requestedAt:desc', label: 'Mới gửi nhất' },
                { value: 'requestedAt:asc', label: 'Gửi cũ nhất' },
                { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
                { value: 'studentName:asc', label: 'Họ tên (A → Z)' },
              ]}
              sortValue={reqSort}
              onSortChange={(val) => {
                setReqSort(val);
                setReqPage(1);
              }}
              resultCount={filteredRequests.length}
              totalCount={requests.length}
              itemLabel="yêu cầu"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3.5 px-4">Mã SV</th>
                  <th className="py-3.5 px-4">Họ và Tên Sinh Viên</th>
                  <th className="py-3.5 px-4">Lý Do Đề Nghị Chỉnh Sửa</th>
                  <th className="py-3.5 px-4">Minh Chứng</th>
                  <th className="py-3.5 px-4">Ngày Gửi</th>
                  <th className="py-3.5 px-4">Trạng Thái</th>
                  <th className="py-3.5 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      Đang tải danh sách yêu cầu...
                    </td>
                  </tr>
                ) : paginatedRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      Hiện không có yêu cầu chỉnh sửa CCCD nào.
                    </td>
                  </tr>
                ) : (
                  paginatedRequests.map((req) => {
                    const isPending = !req.status || req.status === 'Pending';
                    return (
                      <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                          {req.studentCode || `#${req.studentId}`}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {req.studentName || '—'}
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-slate-700 line-clamp-2" title={req.reason}>
                            {req.reason || '—'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          {req.proofFileUrl || req.evidenceImageUrl ? (
                            <a
                              href={getImageUrl(req.proofFileUrl || req.evidenceImageUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-300 font-semibold hover:bg-slate-200"
                            >
                              <IconEye className="w-3.5 h-3.5" />
                              <span>Xem ảnh</span>
                            </a>
                          ) : (
                            <span className="text-slate-400">Không đính kèm</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">
                          {formatDate(req.requestedAt || req.createdAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={req.status || 'Pending'} />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isPending ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openReviewModal(req, true)}
                                className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                Duyệt mở khóa
                              </button>
                              <button
                                type="button"
                                onClick={() => openReviewModal(req, false)}
                                className="px-3 py-1.5 rounded bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                              >
                                Từ chối
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Đã xử lý</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {filteredRequests.length > 0 && (
            <Pagination
              currentPage={reqPage}
              totalPages={reqTotalPages}
              totalCount={filteredRequests.length}
              pageSize={reqPageSize}
              onPageChange={setReqPage}
              onPageSizeChange={(newSize) => {
                setReqPageSize(newSize);
                setReqPage(1);
              }}
              itemLabel="yêu cầu"
            />
          )}
        </div>
      ) : (
        /* TAB 2: STUDENT DOCUMENT PROGRESS */
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden space-y-4">
          {/* Filter Bar */}
          <div className="p-4 border-b border-slate-200 space-y-3">
            <FilterBar
              fields={docFilterFields}
              values={docFilters}
              onApply={(next) => {
                setDocFilters(next);
                setDocPage(1);
              }}
              onReset={() => {
                setDocFilters(DEFAULT_DOC_FILTERS);
                setDocPage(1);
              }}
              sortOptions={[
                { value: 'documentStatus:asc', label: 'Ưu tiên hồ sơ chờ duyệt' },
                { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
                { value: 'fullName:asc', label: 'Họ tên (A → Z)' },
                { value: 'className:asc', label: 'Lớp (A → Z)' },
                { value: 'createdAt:desc', label: 'Mới tạo nhất' },
              ]}
              sortValue={docSort}
              onSortChange={(val) => {
                setDocSort(val);
                setDocPage(1);
              }}
              resultCount={docTotalCount}
              itemLabel="sinh viên"
            />

            {selectedStudentIds.length > 0 && (
              <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-md border border-slate-300 w-fit">
                <span className="text-xs font-bold text-slate-800">
                  Đã chọn {selectedStudentIds.length} SV:
                </span>
                <button
                  type="button"
                  disabled={bulkActionLoading}
                  onClick={handleBulkApprove}
                  className="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Duyệt hàng loạt
                </button>
                <button
                  type="button"
                  disabled={bulkActionLoading}
                  onClick={handleBulkRemind}
                  className="px-3 py-1 rounded bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Nhắc nhở hàng loạt
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/70 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3.5 px-4 w-10">
                    <input
                      type="checkbox"
                      onChange={handleSelectAllDocs}
                      checked={docStudents.length > 0 && selectedStudentIds.length === docStudents.length}
                      className="rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4">Mã SV</th>
                  <th className="py-3.5 px-4">Họ và Tên</th>
                  <th className="py-3.5 px-4">Lớp / Khoa</th>
                  <th className="py-3.5 px-4">Tiến Độ Hồ Sơ</th>
                  <th className="py-3.5 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-slate-700">
                {docLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Đang tải danh sách tiến độ hồ sơ...
                    </td>
                  </tr>
                ) : docStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Không tìm thấy sinh viên phù hợp.
                    </td>
                  </tr>
                ) : (
                  docStudents.map((st) => {
                    const isApprovedDoc = st.documentStatus === 'Đã duyệt';
                    return (
                      <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-4">
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.includes(st.id)}
                            onChange={() => handleSelectOneDoc(st.id)}
                            className="rounded border-slate-300 text-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                          {st.studentCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{st.fullName || '—'}</div>
                          <div className="text-[11px] text-slate-500">{st.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{st.className}</div>
                          <div className="text-[11px] text-slate-500">{st.facultyName}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                              st.documentStatus === 'Đã duyệt'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : st.documentStatus === 'Đang chờ duyệt'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : st.documentStatus === 'Chưa nộp đủ hồ sơ'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {st.documentStatus || 'Chưa nộp hồ sơ'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setDetailStudent(st);
                                setIsDetailModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <IconEye className="w-3.5 h-3.5 text-slate-500" />
                              <span>Xem hồ sơ</span>
                            </button>
                            {!isApprovedDoc && (
                              <button
                                type="button"
                                disabled={remindingId === st.id}
                                onClick={() => handleRemindStudent(st)}
                                className="px-3 py-1.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <IconMail className="w-3.5 h-3.5" />
                                <span>{remindingId === st.id ? 'Đang gửi...' : 'Nhắc nộp'}</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={docPage}
            totalPages={docTotalPages}
            totalCount={docTotalCount}
            pageSize={docPageSize}
            onPageChange={(p) => setDocPage(p)}
            onPageSizeChange={(newSize) => {
              setDocPageSize(newSize);
              setDocPage(1);
            }}
            itemLabel="sinh viên"
          />
        </div>
      )}

      {/* Review CCCD Request Modal */}
      <Modal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        title={isApproved ? 'Phê Duyệt Mở Khóa Chỉnh Sửa CCCD' : 'Từ Chối Yêu Cầu Chỉnh Sửa CCCD'}
      >
        {selectedRequest && (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <p>
                <span className="text-slate-500">Sinh viên:</span>{' '}
                <strong className="text-slate-900">
                  {selectedRequest.studentName} ({selectedRequest.studentCode})
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Lý do sinh viên trình bày:</span>{' '}
                <span className="font-medium text-slate-800">{selectedRequest.reason}</span>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Ghi chú phản hồi của Admin {!isApproved && '*'}
              </label>
              <textarea
                rows={3}
                required={!isApproved}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder={
                  isApproved
                    ? 'Ghi chú hướng dẫn thêm cho sinh viên (không bắt buộc)...'
                    : 'Nhập lý do từ chối yêu cầu...'
                }
                className="glass-input"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`px-5 py-2 rounded-lg text-white text-xs font-bold cursor-pointer ${
                  isApproved ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submitting ? 'Đang xử lý...' : isApproved ? 'Xác nhận Duyệt' : 'Xác nhận Từ chối'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <StudentDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setDetailStudent(null);
        }}
        student={detailStudent}
        onUpdateSuccess={() => fetchDocStatuses(docPage)}
      />
    </div>
  );
};

export default IdentityEditRequests;
