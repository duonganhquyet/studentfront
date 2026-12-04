import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { useSchool } from '../../hooks/useSchool';
import { createPasteExcelDialog, normalizeDateForApi } from '../../utils/bangDanExcelHelper';
import { openInAnPreview } from '../../utils/inAnSetup';
import { StudentStatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { Modal } from '../../components/Modal';
import { StudentDetailModal } from './StudentDetailModal';
import { Toast } from '../../components/Toast';
import { vietnamProvincesService } from '../../services/vietnamProvincesService';
import { academicService } from '../../services/academicService';
import { dashboardService } from '../../services/dashboardService';
import { identityService } from '../../services/identityService';
import {
  IconUsers,
  IconPlus,
  IconSearch,
  IconRefresh,
  IconKey,
  IconCheckCircle,
  IconDownload,
  IconUpload,
  IconLock,
  IconUnlock,
  IconFileText,
} from '../../components/Icons';

export const StudentManagement = () => {
  const { currentSchool } = useSchool();
  const pasteStudentDialogRef = useRef(null);
  const pollTimerRef = useRef(null);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      if (pasteStudentDialogRef.current) {
        pasteStudentDialogRef.current.huy();
        pasteStudentDialogRef.current = null;
      }
    };
  }, []);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Filter & Search
  const DEFAULT_STUDENT_FILTERS = {
    searchTerm: '',
    facultyName: '',
    majorName: '',
    className: '',
    academicStatus: '',
    documentStatus: '',
    isActive: '',
    fromDate: '',
    toDate: '',
  };
  const [studentFilters, setStudentFilters] = useState(DEFAULT_STUDENT_FILTERS);
  const [draftMajorName, setDraftMajorName] = useState('');
  const [draftFacultyName, setDraftFacultyName] = useState('');
  const [sortValue, setSortValue] = useState('documentStatus:asc');
  // Aliases kept for Excel export & backward compatibility
  const searchTerm = studentFilters.searchTerm;
  const isActiveFilter = studentFilters.academicStatus;
  const facultyFilter = studentFilters.facultyName;
  const majorFilter = studentFilters.majorName;
  const classFilter = studentFilters.className;
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [isBulkApproving, setIsBulkApproving] = useState(false);
  const [isBulkReminding, setIsBulkReminding] = useState(false);
  const [schoolLockStatus, setSchoolLockStatus] = useState(null);
  const [togglingLock, setTogglingLock] = useState(false);
  const [confirmLockModal, setConfirmLockModal] = useState({ isOpen: false, isLocked: false });

  const fetchSchoolLockStatus = async () => {
    try {
      const data = await identityService.getSchoolLockStatus();
      setSchoolLockStatus(data);
    } catch (err) {
      console.error('Lỗi tải trạng thái đợt sửa hồ sơ:', err);
    }
  };

  const handleToggleSchoolLock = async () => {
    setTogglingLock(true);
    try {
      const nextLock = confirmLockModal.isLocked;
      const res = await identityService.toggleSchoolLockStatus(nextLock);
      setToast({
        message: res?.message || (nextLock ? 'Đã khóa hồ sơ toàn bộ sinh viên thành công!' : 'Đã mở đợt sửa hồ sơ toàn trường thành công!'),
        type: nextLock ? 'warning' : 'success'
      });
      setConfirmLockModal({ isOpen: false, isLocked: false });
      fetchSchoolLockStatus();
      fetchStudents(page, pageSize);
    } catch (err) {
      console.error('Lỗi đổi trạng thái đợt sửa:', err);
      setToast({ message: err.response?.data?.message || 'Không thể thay đổi trạng thái đợt sửa.', type: 'error' });
    } finally {
      setTogglingLock(false);
    }
  };

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAcademicModalOpen, setIsAcademicModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Add Form
  const [studentCode, setStudentCode] = useState('');
  const [email, setEmail] = useState('');
  const [facultyName, setFacultyName] = useState('');
  const [majorId, setMajorId] = useState('');
  const [majorName, setMajorName] = useState('');
  const [className, setClassName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Add Form - Expanded Info
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Nam');
  const [idNumber, setIdNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [issuePlace, setIssuePlace] = useState('');
  
  // Regional Info
  const [phoneCodeInput, setPhoneCodeInput] = useState('');
  const [provinceName, setProvinceName] = useState('');
  const [wardName, setWardName] = useState('');
  const [regionType, setRegionType] = useState('KV2');
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);
  const [majorsList, setMajorsList] = useState([]);
  
  // Dynamic Classes State
  const [addClassesList, setAddClassesList] = useState([]);
  const [filterClassesList, setFilterClassesList] = useState([]);
  const [editClassesList, setEditClassesList] = useState([]);

  // Fetch classes when major changes in Add Form
  useEffect(() => {
    if (majorId) {
      academicService.getClassesByMajor(majorId).then(setAddClassesList).catch(console.error);
    } else {
      setAddClassesList([]);
    }
  }, [majorId]);

  // Fetch classes when major changes in Filter
  useEffect(() => {
    const activeMajorName = draftMajorName || majorFilter;
    const major = majorsList.find(m => m.majorName === activeMajorName);
    if (major) {
      academicService.getClassesByMajor(major.id).then(setFilterClassesList).catch(console.error);
    } else {
      setFilterClassesList([]);
    }
  }, [draftMajorName, majorFilter, majorsList]);

  // Academic Edit Form
  const [editAcademicFaculty, setEditAcademicFaculty] = useState('');
  const [editAcademicMajorId, setEditAcademicMajorId] = useState('');
  const [editAcademicMajor, setEditAcademicMajor] = useState('');
  const [editAcademicClass, setEditAcademicClass] = useState('');

  // Fetch classes when major changes in Edit Form
  useEffect(() => {
    if (editAcademicMajorId) {
      academicService.getClassesByMajor(editAcademicMajorId).then(setEditClassesList).catch(console.error);
    } else {
      setEditClassesList([]);
    }
  }, [editAcademicMajorId]);

  // Batch Import Form
  const [rawTextData, setRawTextData] = useState('');
  const [parsedItems, setParsedItems] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  // Excel Export & Direct Excel Import
  const [exportingExcel, setExportingExcel] = useState(false);
  const [importMethod, setImportMethod] = useState('excel'); // 'excel' | 'csv'
  const [excelFile, setExcelFile] = useState(null);
  const [importingExcel, setImportingExcel] = useState(false);
  const [excelImportResult, setExcelImportResult] = useState(null);
  const [importProgress, setImportProgress] = useState(null);

  // Change Status Form
  const [newStatus, setNewStatus] = useState('Studying');
  const [statusReason, setStatusReason] = useState('');

  const fetchStudents = async (currentPage = 1, currentPageSize = pageSize, activeFilters = studentFilters, activeSort = sortValue) => {
    setLoading(true);
    setError('');
    try {
      const [sortBy, sortDir] = (activeSort || 'documentStatus:asc').split(':');
      const data = await studentService.getStudentDocumentStatuses({
        searchTerm: activeFilters.searchTerm || undefined,
        academicStatus: activeFilters.academicStatus || undefined,
        documentStatus: activeFilters.documentStatus || undefined,
        isActive: activeFilters.isActive === 'true' ? true : activeFilters.isActive === 'false' ? false : undefined,
        facultyName: activeFilters.facultyName || undefined,
        majorName: activeFilters.majorName || undefined,
        className: activeFilters.className || undefined,
        fromDate: activeFilters.fromDate || undefined,
        toDate: activeFilters.toDate || undefined,
        sortBy,
        sortDir,
        pageNumber: currentPage,
        pageSize: currentPageSize,
      });
      const studentList = data.items || data.data || data || [];
      const count = data.totalCount !== undefined ? data.totalCount : studentList.length;
      const pages = data.totalPages || (count > 0 ? Math.ceil(count / currentPageSize) : 1);
      setStudents(studentList);
      setTotalPages(pages);
      setTotalCount(count);
      setPage(currentPage);
      setSelectedStudentIds([]); // Clear selection on page change
    } catch (err) {
      console.error('Lỗi tải danh sách sinh viên:', err);
      setError(err.response?.data?.message || 'Không thể lấy danh sách sinh viên.');
    } finally {
      setLoading(false);
    }
  };

  const [remindingId, setRemindingId] = useState(null);

  const handleRemindDocuments = async (studentId) => {
    setRemindingId(studentId);
    try {
      await studentService.remindDocuments(studentId);
      setToast({ message: 'Đã gửi email nhắc nhở thành công!', type: 'success' });
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi gửi email nhắc nhở.', type: 'error' });
    } finally {
      setRemindingId(null);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedStudentIds.length === 0) return;
    setIsBulkApproving(true);
    try {
      await studentService.bulkApproveDocuments(selectedStudentIds);
      setToast({ message: `Đã duyệt thành công hồ sơ của ${selectedStudentIds.length} sinh viên!`, type: 'success' });
      fetchStudents(page);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi duyệt hàng loạt.', type: 'error' });
    } finally {
      setIsBulkApproving(false);
    }
  };

  const handleBulkRemind = async () => {
    if (selectedStudentIds.length === 0) return;
    setIsBulkReminding(true);
    try {
      await studentService.bulkRemindDocuments(selectedStudentIds);
      setToast({ message: `Đã gửi email nhắc nhở tới ${selectedStudentIds.length} sinh viên!`, type: 'success' });
      fetchStudents(page);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi gửi email nhắc nhở hàng loạt.', type: 'error' });
    } finally {
      setIsBulkReminding(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedStudentIds(students.map(s => s.id));
    } else {
      setSelectedStudentIds([]);
    }
  };

  const handleSelectStudent = (studentId) => {
    setSelectedStudentIds(prev => {
      if (prev.includes(studentId)) {
        return prev.filter(id => id !== studentId);
      } else {
        return [...prev, studentId];
      }
    });
  };

  useEffect(() => {
    fetchSchoolLockStatus();
    dashboardService.getSchoolAdminDashboard()
      .then(setDashboardStats)
      .catch(console.error);
    vietnamProvincesService.getProvinces()
      .then(data => setProvinces(data))
      .catch(err => console.error(err));
    academicService.getMajors()
      .then(data => setMajorsList(data))
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    fetchStudents(1, pageSize, studentFilters, sortValue);
  }, [studentFilters, sortValue]);

  const studentFilterFields = useMemo(() => {
    const faculties = [...new Set(majorsList.map((m) => m.facultyName).filter(Boolean))];
    const activeFaculty = draftFacultyName || studentFilters.facultyName;
    const filteredMajors = activeFaculty
      ? majorsList.filter((m) => m.facultyName === activeFaculty)
      : majorsList;

    return [
      {
        key: 'searchTerm',
        label: 'Từ khóa',
        type: 'text',
        placeholder: 'MSSV, họ tên, email, lớp...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'academicStatus',
        label: 'Trạng thái học vụ',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả học vụ' },
          { value: 'Studying', label: 'Đang học (Studying)' },
          { value: 'Reserved', label: 'Bảo lưu (Reserved)' },
          { value: 'Suspended', label: 'Đình chỉ (Suspended)' },
          { value: 'Quit', label: 'Thôi học (Quit)' },
          { value: 'Graduated', label: 'Đã tốt nghiệp (Graduated)' },
        ],
      },
      {
        key: 'documentStatus',
        label: 'Trạng thái hồ sơ',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả hồ sơ' },
          { value: 'Chờ xét duyệt', label: 'Chờ xét duyệt' },
          { value: 'Chưa đủ', label: 'Chưa đủ hồ sơ' },
          { value: 'Chưa nộp', label: 'Chưa nộp hồ sơ' },
          { value: 'Đã hoàn thành', label: 'Đã hoàn thành' },
        ],
      },
      {
        key: 'facultyName',
        label: 'Khoa',
        type: 'select',
        advanced: true,
        options: [
          { value: '', label: 'Tất cả Khoa' },
          ...faculties.map((f) => ({ value: f, label: f })),
        ],
      },
      {
        key: 'majorName',
        label: 'Chuyên ngành',
        type: 'select',
        advanced: true,
        options: [
          { value: '', label: 'Tất cả Ngành' },
          ...filteredMajors.map((m) => ({ value: m.majorName, label: m.majorName })),
        ],
      },
      {
        key: 'className',
        label: 'Lớp hành chính',
        type: 'select',
        advanced: true,
        disabled: filterClassesList.length === 0 && !draftMajorName && !studentFilters.majorName,
        options: [
          { value: '', label: 'Tất cả Lớp' },
          ...filterClassesList.map((c) => ({ value: c.className, label: c.className })),
        ],
      },
      {
        key: 'isActive',
        label: 'Tài khoản đăng nhập',
        type: 'select',
        advanced: true,
        options: [
          { value: '', label: 'Tất cả tài khoản' },
          { value: 'true', label: 'Đang hoạt động' },
          { value: 'false', label: 'Đã bị khóa' },
        ],
      },
      { key: 'fromDate', label: 'Ngày tạo từ', type: 'date', advanced: true },
      { key: 'toDate', label: 'Ngày tạo đến', type: 'date', advanced: true },
    ];
  }, [majorsList, filterClassesList, draftFacultyName, draftMajorName, studentFilters.facultyName, studentFilters.majorName]);

  // Handle phone code input change
  useEffect(() => {
    if (phoneCodeInput && provinces.length > 0) {
      const matched = provinces.find(p => p.code == phoneCodeInput);
      if (matched) {
        setProvinceName(matched.name);
        vietnamProvincesService.getWardsByProvince(matched.code)
          .then(w => setWards(w))
          .catch(err => console.error(err));
      } else {
        setProvinceName('');
        setWards([]);
        setWardName('');
      }
    } else {
      setProvinceName('');
      setWards([]);
      setWardName('');
    }
  }, [phoneCodeInput, provinces]);

  const handleGenerateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const rand = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    const newPwd = `Sv@${rand}!`;
    setPassword(newPwd);
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await studentService.createStudent({
        studentCode: studentCode,
        email: email,
        temporaryPassword: password,
        facultyName: facultyName,
        majorId: majorId ? parseInt(majorId) : null,
        majorName: majorName,
        className: className,
        fullName: fullName,
        dateOfBirth: dob ? dob : null,
        gender: gender,
        idNumber: idNumber,
        issueDate: issueDate ? issueDate : null,
        issuePlace: issuePlace,
        province: provinceName,
        ward: wardName,
        regionType: regionType
      });
      setToast({ message: `Tạo sinh viên ${studentCode} thành công! Đã tự động gửi email thông báo mật khẩu.`, type: 'success' });
      setIsAddModalOpen(false);
      setStudentCode('');
      setEmail('');
      setFacultyName('');
      setMajorId('');
      setMajorName('');
      setClassName('');
      setPassword('');
      setFullName('');
      setDob('');
      setGender('Nam');
      setIdNumber('');
      setIssueDate('');
      setIssuePlace('');
      setPhoneCodeInput('');
      setProvinceName('');
      setWardName('');
      setRegionType('KV2');
      fetchStudents(page);
    } catch (err) {
      console.error('Lỗi tạo sinh viên:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message || 'Không thể tạo sinh viên.';
      setToast({ message: serverMsg, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  // Parse CSV / Text lines
  const handleParseRawText = (text) => {
    setRawTextData(text);
    const lines = text.split('\n');
    const items = [];
    lines.forEach((line) => {
      const clean = line.trim();
      if (!clean) return;
      // Skip header lines
      if (clean.toLowerCase().includes('mssv') || clean.toLowerCase().includes('mã sv')) return;

      // Use standard CSV split, handling potential quotes if needed, but simple split by comma is fine for the template
      const separator = clean.includes('\t') ? '\t' : (clean.includes(';') ? ';' : ',');
      const parts = clean.split(separator);
      
      if (parts.length >= 3) {
        const code = parts[0] ? parts[0].trim() : '';
        const fullName = parts[1] ? parts[1].trim() : '';
        const em = parts[2] ? parts[2].trim() : '';
        
        if (code && em) {
          let parsedDob = parts[7] ? parts[7].trim() : null;
          if (parsedDob === '') {
            parsedDob = null;
          } else if (parsedDob) {
            // Cố gắng chuyển sang YYYY-MM-DD
            try {
              const d = new Date(parsedDob);
              if (!isNaN(d.getTime())) {
                parsedDob = d.toISOString().split('T')[0];
              }
            } catch (e) {
              console.error(e);
            }
          }

          items.push({
            studentCode: code,
            fullName: fullName,
            email: em,
            facultyName: parts[3] ? parts[3].trim() : '',
            majorName: parts[4] ? parts[4].trim() : '',
            className: parts[5] ? parts[5].trim() : '',
            gender: parts[6] ? parts[6].trim() : '',
            dateOfBirth: parsedDob,
            placeOfBirth: parts[8] ? parts[8].trim() : '',
            ethnicity: parts[9] ? parts[9].trim() : '',
            nationality: parts[10] ? parts[10].trim() : '',
            regionType: parts[11] ? parts[11].trim() : '',
            phoneNumber: parts[12] ? parts[12].trim() : '',
            address: parts[13] ? parts[13].trim() : '',
            temporaryAddress: parts[14] ? parts[14].trim() : '',
            guardianName: parts[15] ? parts[15].trim() : '',
            guardianPhoneNumber: parts[16] ? parts[16].trim() : '',
            guardianRelationship: parts[17] ? parts[17].trim() : '',
            residenceType: parts[18] ? parts[18].trim() : '',
            landlordName: parts[19] ? parts[19].trim() : '',
            landlordPhone: parts[20] ? parts[20].trim() : ''
          });
        }
      }
    });
    setParsedItems(items);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target.result;
      handleParseRawText(content);
    };
    reader.readAsText(file);
  };

  const handleRunBatchImport = async () => {
    if (parsedItems.length === 0) return;
    setImporting(true);
    setImportResult(null);
    try {
      const res = await studentService.importBatchStudents(parsedItems);
      setImportResult(res);
      setToast({
        message: `Đã nhập thành công ${res.successCount} sinh viên! Đã tự động gửi email thông báo tài khoản & mật khẩu.`,
        type: 'success',
      });
      fetchStudents(1);
    } catch (err) {
      console.error('Lỗi import lô sinh viên:', err);
      setToast({ message: 'Lỗi khi nhập danh sách sinh viên.', type: 'error' });
    } finally {
      setImporting(false);
    }
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      const filterDesc = [
        facultyFilter ? `Khoa: ${facultyFilter}` : '',
        majorFilter ? `Ngành: ${majorFilter}` : '',
        classFilter ? `Lớp: ${classFilter}` : '',
        isActiveFilter ? `Trạng thái: ${isActiveFilter}` : '',
        searchTerm ? `Từ khóa: "${searchTerm}"` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      await openInAnPreview(
        'SAM/DanhSachSinhVien',
        {
          boLoc: filterDesc || 'Toàn bộ sinh viên trong trường',
          fetchFn: async () => {
            const data = await studentService.getStudents({
              searchTerm,
              academicStatus: isActiveFilter || null,
              facultyName: facultyFilter || null,
              majorName: majorFilter || null,
              className: classFilter || null,
              pageNumber: 1,
              pageSize: 5000,
            });
            return data?.items || data?.data || (Array.isArray(data) ? data : []);
          },
        },
        currentSchool
      );
    } catch (err) {
      console.error('Lỗi mở cửa sổ In / Xuất Excel sinh viên:', err);
      setToast({ message: err.message || 'Không thể xuất / in danh sách sinh viên.', type: 'error' });
    } finally {
      setExportingExcel(false);
    }
  };

  // Mở hộp thoại BangDanExcel để dán danh sách sinh viên trực tiếp từ Excel (Ctrl+V)
  const handleOpenPasteStudentsExcel = () => {
    try {
      if (pasteStudentDialogRef.current) {
        pasteStudentDialogRef.current.huy();
        pasteStudentDialogRef.current = null;
      }

      const majorNames = majorsList.map((m) => m.majorName).filter(Boolean);

      const dialog = createPasteExcelDialog({
        tieuDe: 'Nhập danh sách Sinh viên từ bảng dán Excel',
        ghiChu:
          'Copy trực tiếp các cột từ Excel rồi nhấn Ctrl+V vào ô đầu tiên. Bắt buộc: MSSV, Họ và tên, Email. Ngày sinh hỗ trợ dd/mm/yyyy hoặc yyyy-mm-dd.',
        cot: [
          {
            truong: 'studentCode',
            tieuDe: 'MSSV',
            rong: 130,
            batBuoc: true,
            khongTrung: true,
            tenKhac: ['Mã SV', 'Mã sinh viên', 'Mã học viên', 'Ma sv'],
            goiY: 'VD: SV2025001',
          },
          {
            truong: 'fullName',
            tieuDe: 'Họ và tên',
            rong: 185,
            batBuoc: true,
            tenKhac: ['Họ tên', 'Tên sinh viên', 'Ho ten'],
            goiY: 'Nguyễn Văn A',
          },
          {
            truong: 'email',
            tieuDe: 'Email',
            rong: 205,
            batBuoc: true,
            khongTrung: true,
            mau: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            thongBaoMau: 'Email không đúng định dạng.',
            goiY: 'sv@school.edu.vn',
          },
          {
            truong: 'facultyName',
            tieuDe: 'Khoa',
            rong: 145,
            tenKhac: ['Tên khoa', 'Đơn vị'],
          },
          {
            truong: 'majorName',
            tieuDe: 'Ngành',
            rong: 165,
            danhSach: majorNames,
            tenKhac: ['Chuyên ngành', 'Tên ngành'],
          },
          {
            truong: 'className',
            tieuDe: 'Lớp',
            rong: 120,
            tenKhac: ['Lớp quản lý', 'Lớp hành chính', 'Mã lớp'],
          },
          {
            truong: 'gender',
            tieuDe: 'Giới tính',
            rong: 90,
            danhSach: ['Nam', 'Nữ', 'Khác'],
          },
          {
            truong: 'dateOfBirth',
            tieuDe: 'Ngày sinh',
            rong: 115,
            tenKhac: ['DOB', 'Sinh ngày'],
            goiY: 'dd/mm/yyyy',
            kiemTra: (v) => (normalizeDateForApi(v) ? '' : 'Ngày sinh không hợp lệ (dùng dd/mm/yyyy).'),
          },
          {
            truong: 'phoneNumber',
            tieuDe: 'Điện thoại',
            rong: 120,
            tenKhac: ['SĐT', 'Số điện thoại', 'SDT'],
            mau: /^0\d{8,10}$/,
            thongBaoMau: 'SĐT gồm 9-11 chữ số, bắt đầu bằng 0.',
          },
          {
            truong: 'address',
            tieuDe: 'Địa chỉ',
            rong: 180,
            tenKhac: ['Địa chỉ thường trú', 'Quê quán'],
          },
        ],
        luu: async (dsDong, tienDo) => {
          const daLuu = [];
          const loi = [];
          for (let i = 0; i < dsDong.length; i++) {
            const d = dsDong[i];
            const payload = [
              {
                studentCode: d.duLieu.studentCode,
                fullName: d.duLieu.fullName,
                email: d.duLieu.email,
                facultyName: d.duLieu.facultyName || '',
                majorName: d.duLieu.majorName || '',
                className: d.duLieu.className || '',
                gender: d.duLieu.gender || '',
                dateOfBirth: normalizeDateForApi(d.duLieu.dateOfBirth),
                phoneNumber: d.duLieu.phoneNumber || '',
                address: d.duLieu.address || '',
              },
            ];
            try {
              const res = await studentService.importBatchStudents(payload);
              if (res?.successCount > 0) {
                daLuu.push(d.dong);
              } else {
                const errMsg = (res?.errorMessages && res.errorMessages[0]) || 'Không thể lưu sinh viên này.';
                const lowerErr = errMsg.toLowerCase();
                loi.push({
                  dong: d.dong,
                  truong: lowerErr.includes('email')
                    ? 'email'
                    : lowerErr.includes('điện thoại') || lowerErr.includes('sđt')
                    ? 'phoneNumber'
                    : 'studentCode',
                  thongBao: errMsg,
                });
              }
            } catch (err) {
              loi.push({
                dong: d.dong,
                truong: 'studentCode',
                thongBao: err.response?.data?.message || 'Lỗi máy chủ khi lưu sinh viên.',
              });
            }
            tienDo(((i + 1) / dsDong.length) * 100);
          }
          if (daLuu.length > 0) {
            fetchStudents(1);
          }
          return { daLuu, loi };
        },
        thongBaoNgoai: (loai, noiDung) => {
          const mappedType =
            loai === 'thanhCong' ? 'success' : loai === 'loi' ? 'error' : loai === 'canhBao' ? 'warning' : 'info';
          setToast({ message: noiDung, type: mappedType });
        },
      });

      pasteStudentDialogRef.current = dialog;
      dialog.mo();
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở bảng dán Excel.', type: 'error' });
    }
  };

  const handleRunExcelImport = async () => {
    if (!excelFile) {
      setToast({ message: 'Vui lòng chọn file Excel (.xlsx) trước.', type: 'error' });
      return;
    }
    setImportingExcel(true);
    setExcelImportResult(null);
    setImportProgress({ percent: 5, message: 'Đang gửi file lên máy chủ...' });

    try {
      const res = await studentService.importStudentsFromExcel(excelFile);
      if (res && res.jobId) {
        setImportProgress({ percent: 10, message: 'File đã tiếp nhận. Đang tiến hành xử lý ngầm...' });
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        let pollAttempts = 0;
        let consecutiveErrors = 0;
        const maxPollAttempts = 150; // ~3 phút

        pollTimerRef.current = setInterval(async () => {
          pollAttempts += 1;
          if (pollAttempts > maxPollAttempts) {
            clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
            setImportingExcel(false);
            setImportProgress(null);
            setToast({ message: 'Quá thời gian chờ xử lý file Excel. Vui lòng kiểm tra lại danh sách.', type: 'warning' });
            return;
          }
          try {
            const status = await studentService.getImportJobStatus(res.jobId);
            consecutiveErrors = 0;
            if (status.status === 'Processing') {
              setImportProgress({
                percent: Math.max(10, status.percentComplete || 10),
                message: `Đang xử lý dòng ${status.processedRows}/${status.totalRows} (${status.successCount} thành công, ${status.failedCount} lỗi)...`
              });
            } else if (status.status === 'Completed') {
              clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
              setImportingExcel(false);
              setImportProgress(null);
              setExcelImportResult({
                totalRows: status.totalRows,
                successCount: status.successCount,
                failedCount: status.failedCount,
                errors: status.errors
              });
              setToast({
                message: `Đã hoàn tất nhập ngầm ${status.successCount}/${status.totalRows} sinh viên!`,
                type: 'success',
              });
              fetchStudents(1);
            } else if (status.status === 'Failed') {
              clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
              setImportingExcel(false);
              setImportProgress(null);
              setToast({ message: `Lỗi xử lý file Excel: ${status.errorMessage || 'Thất bại'}`, type: 'error' });
            }
          } catch (pErr) {
            console.error('Lỗi kiểm tra tiến độ import:', pErr);
            consecutiveErrors += 1;
            if (consecutiveErrors >= 3) {
              clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
              setImportingExcel(false);
              setImportProgress(null);
              setToast({ message: 'Mất kết nối khi theo dõi tiến độ nhập Excel.', type: 'error' });
            }
          }
        }, 1200);
      } else {
        setExcelImportResult(res);
        setToast({
          message: res.message || `Đã nhập thành công ${res.successCount} sinh viên từ file Excel!`,
          type: 'success',
        });
        setImportingExcel(false);
        setImportProgress(null);
        fetchStudents(1);
      }
    } catch (err) {
      console.error('Lỗi khi nhập file Excel:', err);
      setToast({ message: err.response?.data?.message || 'Lỗi khi xử lý file Excel sinh viên.', type: 'error' });
      setImportingExcel(false);
      setImportProgress(null);
    }
  };

  const handleDownloadExcelTemplate = async () => {
    try {
      const blob = await studentService.downloadStudentImportTemplate();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'MauNhapDanhSachSinhVien.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setToast({ message: 'Đã tải xuống file Excel mẫu (.xlsx) thành công!', type: 'success' });
    } catch (err) {
      console.error('Lỗi tải file mẫu Excel:', err);
      setToast({ message: 'Không thể tải file Excel mẫu.', type: 'error' });
    }
  };

  const handleChangeStatusSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    try {
      await studentService.changeStatus(selectedStudent.id, newStatus, statusReason);
      setToast({ message: `Cập nhật trạng thái thành công cho SV: ${selectedStudent.fullName || selectedStudent.studentCode}`, type: 'success' });
      setIsStatusModalOpen(false);
      setSelectedStudent(null);
      setStatusReason('');
      fetchStudents(page);
    } catch (err) {
      console.error('Lỗi đổi trạng thái:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : err.response?.data?.message || 'Không thể đổi trạng thái.';
      setToast({ message: serverMsg, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const openAcademicModal = (student) => {
    setSelectedStudent(student);
    setEditAcademicFaculty(student.facultyName || '');
    setEditAcademicMajorId(student.majorId || '');
    setEditAcademicMajor(student.majorName || '');
    setEditAcademicClass(student.className || '');
    setIsAcademicModalOpen(true);
  };

  const handleUpdateAcademicSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setSubmitting(true);
    try {
      await studentService.updateAcademicInfo(selectedStudent.id, {
        facultyName: editAcademicFaculty,
        majorId: editAcademicMajorId ? parseInt(editAcademicMajorId) : null,
        majorName: editAcademicMajor,
        className: editAcademicClass,
      });
      setToast({ message: `Cập nhật Khoa / Ngành / Lớp thành công cho MSSV ${selectedStudent.studentCode}`, type: 'success' });
      setIsAcademicModalOpen(false);
      setSelectedStudent(null);
      fetchStudents(page);
    } catch (err) {
      console.error('Lỗi cập nhật học vụ:', err);
      setToast({ message: err.response?.data?.message || 'Không thể cập nhật học vụ.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const openStatusModal = (student) => {
    setSelectedStudent(student);
    setNewStatus(student.academicStatus || 'Studying');
    setStatusReason('');
    setIsStatusModalOpen(true);
  };

  const openDetailModal = (student) => {
    setSelectedStudent(student);
    setIsDetailModalOpen(true);
  };

  // Safe Modals for Reset Password & Delete Student (Principle 4: Confirmation & Error Recovery)
  const [resetPwdModal, setResetPwdModal] = useState({ isOpen: false, student: null, newPwd: '' });
  const [deleteConfirmModal, setDeleteConfirmModal] = useState({ isOpen: false, student: null });

  const handleResetStudentPassword = (student) => {
    const defaultPwd = `Student@${student.studentCode}`;
    setResetPwdModal({ isOpen: true, student, newPwd: defaultPwd });
  };

  const executeResetStudentPassword = async (e) => {
    e.preventDefault();
    const { student, newPwd } = resetPwdModal;
    if (!student) return;
    const defaultPwd = `Student@${student.studentCode}`;
    setSubmitting(true);
    try {
      const res = await studentService.resetStudentPassword(student.id, newPwd.trim() || defaultPwd);
      setToast({
        message: res?.message || `Đã đặt lại mật khẩu cho SV ${student.studentCode} thành công!`,
        type: 'success',
      });
      setResetPwdModal({ isOpen: false, student: null, newPwd: '' });
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Lỗi khi đặt lại mật khẩu sinh viên.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = (student) => {
    setDeleteConfirmModal({ isOpen: true, student });
  };

  const executeDeleteStudent = async () => {
    const student = deleteConfirmModal.student;
    if (!student) return;
    setSubmitting(true);
    try {
      await studentService.deleteStudent(student.id);
      setToast({
        message: `Đã xóa sinh viên ${student.studentCode} thành công.`,
        type: 'success',
      });
      setDeleteConfirmModal({ isOpen: false, student: null });
      fetchStudents(page, pageSize);
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Không thể xóa sinh viên.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Main Container */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 flex flex-col gap-6">
        
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Quản Lý Hồ Sơ &amp; Học Vụ Sinh Viên
            </span>
            <h1 className="header-title">Danh Sách Sinh Viên Toàn Trường</h1>
            <p className="header-subtitle">Quản lý, xét duyệt hồ sơ lưu chiểu, đồng bộ Excel và điều phối trạng thái học vụ.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Nút In / Xuất Excel chuẩn NĐ 30 */}
            <button
              onClick={handleExportExcel}
              disabled={exportingExcel}
              className="btn-outline h-[40px] px-4 py-2 border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-slate-50 font-semibold rounded-lg text-xs shadow-2xs flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>{exportingExcel ? 'Đang mở...' : 'In / Xuất Excel'}</span>
            </button>
            {/* Nút Dán từ Excel (BangDanExcel) */}
            <button
              onClick={handleOpenPasteStudentsExcel}
              className="btn-outline h-[40px] px-4 py-2 border border-blue-300 bg-blue-50/70 text-[#1E3A8A] hover:bg-blue-100 font-semibold rounded-lg text-xs shadow-2xs flex items-center gap-2 transition-colors cursor-pointer"
              title="Copy từ Excel rồi nhấn Ctrl+V để nhập nhanh danh sách sinh viên"
            >
              <IconUpload className="w-4 h-4 text-[#1E3A8A]" />
              <span>Dán từ Excel</span>
            </button>
            {/* Nút Nhập từ file Excel */}
            <button
              onClick={() => {
                setRawTextData('');
                setParsedItems([]);
                setImportResult(null);
                setExcelFile(null);
                setExcelImportResult(null);
                setImportMethod('excel');
                setIsImportModalOpen(true);
              }}
              className="btn-outline h-[40px] px-4 py-2 border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-slate-50 font-semibold rounded-lg text-xs shadow-2xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <IconUpload className="w-4 h-4 text-slate-600" />
              <span>Nhập file Excel</span>
            </button>
            {/* Nút Tạo mới Sinh viên */}
            <button
              onClick={() => {
                setStudentCode('');
                setEmail('');
                handleGenerateRandomPassword();
                setIsAddModalOpen(true);
              }}
              className="h-[40px] px-4 py-2 bg-[#1E3A8A] hover:bg-[#172554] text-white font-semibold rounded-lg text-xs shadow-2xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <IconPlus className="w-4 h-4 text-white" />
              <span>Tạo mới Sinh viên</span>
            </button>
          </div>
        </div>

        {/* BANNER: QUẢN LÝ ĐỢT MỞ SỬA / KHÓA HỒ SƠ TOÀN TRƯỜNG */}
        <div className={`p-4 rounded-lg border border-l-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white transition-all ${
          schoolLockStatus?.isSchoolWideLocked
            ? 'border-slate-200 border-l-amber-600'
            : 'border-slate-200 border-l-emerald-700'
        }`}>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {schoolLockStatus?.isSchoolWideLocked ? (
                <IconLock className="w-4 h-4 text-amber-700" />
              ) : (
                <IconUnlock className="w-4 h-4 text-emerald-700" />
              )}
              <span className="font-bold text-xs uppercase tracking-wider text-slate-900">
                Đợt cập nhật hồ sơ sinh viên toàn trường:
              </span>
              <span className={`px-2.5 py-0.5 rounded text-xs font-bold border ${
                schoolLockStatus?.isSchoolWideLocked
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}>
                {schoolLockStatus?.isSchoolWideLocked
                  ? `Đang khóa toàn bộ (${schoolLockStatus?.lockedStudentsCount ?? 0}/${schoolLockStatus?.totalStudents ?? 0} SV)`
                  : `Đang mở đợt sửa (${schoolLockStatus?.unlockedStudentsCount ?? 0}/${schoolLockStatus?.totalStudents ?? 0} SV được tự do sửa)`}
              </span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              {schoolLockStatus?.isSchoolWideLocked
                ? 'Khi khóa: Toàn bộ sinh viên không được tự sửa thông tin liên tục. Sinh viên có nhu cầu sửa sớm phải gửi đơn xin phép tới Admin xem xét phê duyệt.'
                : 'Khi mở: Tất cả sinh viên trong trường có thể tự do cập nhật thông tin cá nhân và nơi thường trú trực tiếp trên cổng sinh viên.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0 self-end md:self-center">
            {schoolLockStatus?.isSchoolWideLocked ? (
              <button
                type="button"
                onClick={() => setConfirmLockModal({ isOpen: true, isLocked: false })}
                className="h-[38px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-md text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <IconUnlock className="w-3.5 h-3.5" />
                <span>Mở Đợt Sửa Toàn Trường</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmLockModal({ isOpen: true, isLocked: true })}
                className="h-[38px] px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white font-semibold rounded-md text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <IconLock className="w-3.5 h-3.5" />
                <span>Khóa Hồ Sơ Toàn Trường</span>
              </button>
            )}

            <Link
              to="/schooladmin/edit-requests"
              className="h-[38px] px-3.5 py-2 bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-slate-50 font-semibold rounded-md text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <IconFileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Xem Đơn Xin Sửa</span>
            </Link>
          </div>
        </div>

        {/* VÙNG 2: THẺ THỐNG KÊ (STAT CARDS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Thẻ 1: Tổng Sinh viên (accent: #CBD5E1 - xám) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#CBD5E1] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Tổng Sinh viên</p>
            <p className="text-[32px] font-bold text-[#0F172A] leading-tight mt-2">
              {dashboardStats?.totalStudents ? dashboardStats.totalStudents.toLocaleString() : '0'}
            </p>
          </div>

          {/* Thẻ 2: Hồ sơ chờ duyệt (accent: #F59E0B - cam/vàng) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#F59E0B] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Hồ sơ chờ duyệt</p>
            <div className="flex items-baseline justify-between gap-2 mt-2">
              <p className="text-[32px] font-bold text-[#F59E0B] leading-tight">
                {dashboardStats?.pendingDocuments || 0}
              </p>
              {dashboardStats?.pendingDocuments > 0 && (
                <span className="text-xs font-semibold text-[#D97706] bg-[#FEF3C7] px-2 py-0.5 rounded-full">
                  Cần xử lý
                </span>
              )}
            </div>
          </div>

          {/* Thẻ 3: Hồ sơ thiếu / Từ chối (accent: #EF4444 - đỏ) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#EF4444] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Hồ sơ thiếu / Từ chối</p>
            <p className="text-[32px] font-bold text-[#EF4444] leading-tight mt-2">
              {dashboardStats?.missingOrRejectedDocuments || 0}
            </p>
          </div>

          {/* Thẻ 4: Đang bảo lưu / Thôi học (accent: #334155 - xám đậm) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#334155] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Đang bảo lưu / Thôi học</p>
            <p className="text-[32px] font-bold text-[#334155] leading-tight mt-2">
              {dashboardStats?.quitOrSuspendedStudents || 0}
            </p>
          </div>
        </div>

        {/* VÙNG 3: BỘ LỌC (FILTER BAR) / TOOLBAR */}
        <div className="space-y-3">
          <FilterBar
            fields={studentFilterFields}
            values={studentFilters}
            onDraftChange={(nextDraft, changedKey) => {
              if (changedKey === 'facultyName') {
                setDraftFacultyName(nextDraft.facultyName || '');
                setDraftMajorName('');
              } else if (changedKey === 'majorName') {
                setDraftMajorName(nextDraft.majorName || '');
              } else if (changedKey === null) {
                setDraftFacultyName('');
                setDraftMajorName('');
              }
            }}
            onApply={(next) => {
              setStudentFilters(next);
            }}
            onReset={() => {
              setStudentFilters(DEFAULT_STUDENT_FILTERS);
              setDraftFacultyName('');
              setDraftMajorName('');
            }}
            sortOptions={[
              { value: 'documentStatus:asc', label: 'Ưu tiên hồ sơ chờ duyệt' },
              { value: 'createdAt:desc', label: 'Mới tạo nhất' },
              { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
              { value: 'studentCode:desc', label: 'MSSV (Z → A)' },
              { value: 'fullName:asc', label: 'Họ tên (A → Z)' },
              { value: 'className:asc', label: 'Lớp (A → Z)' },
            ]}
            sortValue={sortValue}
            onSortChange={(val) => setSortValue(val)}
            resultCount={totalCount}
            itemLabel="sinh viên"
            extraActions={
              <>
                {selectedStudentIds.length > 0 && (
                  <span className="text-xs font-semibold text-slate-600">
                    Đã chọn {selectedStudentIds.length} SV:
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleBulkApprove}
                  disabled={selectedStudentIds.length === 0 || isBulkApproving}
                  className="h-8 px-3 bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0] rounded-lg text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                >
                  {isBulkApproving ? 'Đang xử lý...' : 'Duyệt hàng loạt'}
                </button>
                <button
                  type="button"
                  onClick={handleBulkRemind}
                  disabled={selectedStudentIds.length === 0 || isBulkReminding}
                  className="h-8 px-3 bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A] rounded-lg text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
                >
                  {isBulkReminding ? 'Đang xử lý...' : 'Nhắc nộp hồ sơ'}
                </button>
              </>
            }
          />
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl">
            {error}
          </div>
        )}

        {/* VÙNG 4: BẢNG DỮ LIỆU (TABLE) */}
        <div className="border border-[#E2E8F0] rounded-xl overflow-hidden shadow-sm bg-white">
          {loading ? (
            <div className="p-12 text-center text-[#64748B] text-sm">
              <span className="inline-block w-6 h-6 border-2 border-blue-200 border-t-[#2563EB] rounded-full animate-spin mb-2" />
              <p>Đang tải danh sách sinh viên...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="p-12 text-center text-[#64748B] text-sm">
              Chưa tìm thấy sinh viên nào phù hợp với bộ lọc.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="admin-table w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white">
                    <th className="py-3 px-4 w-12 text-center text-[12px] font-semibold text-[#64748B] uppercase tracking-[0.05em] border-b border-[#E2E8F0]">
                      <input
                        type="checkbox"
                        checked={students.length > 0 && selectedStudentIds.length === students.length}
                        onChange={handleSelectAll}
                        className="rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4 text-[12px] font-semibold text-[#64748B] uppercase tracking-[0.05em] border-b border-[#E2E8F0]">MSSV</th>
                    <th className="py-3 px-4 text-[12px] font-semibold text-[#64748B] uppercase tracking-[0.05em] border-b border-[#E2E8F0]">HỌ VÀ TÊN</th>
                    <th className="py-3 px-4 text-[12px] font-semibold text-[#64748B] uppercase tracking-[0.05em] border-b border-[#E2E8F0]">KHÓA / LỚP</th>
                    <th className="py-3 px-4 text-[12px] font-semibold text-[#64748B] uppercase tracking-[0.05em] border-b border-[#E2E8F0]">TIẾN ĐỘ HỒ SƠ</th>
                    <th className="py-3 px-4 text-[12px] font-semibold text-[#64748B] uppercase tracking-[0.05em] border-b border-[#E2E8F0]">TRẠNG THÁI</th>
                    <th className="py-3 px-4 text-right text-[12px] font-semibold text-[#64748B] uppercase tracking-[0.05em] border-b border-[#E2E8F0]">THAO TÁC</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {students.map((st) => {
                    const approved = st.approvedDocumentsCount || 0;
                    const total = st.totalRequiredDocumentsCount || 4;
                    const percent = Math.min(100, Math.round((approved / total) * 100));
                    const barColor =
                      percent === 100 ? 'bg-[#10B981]' : percent >= 50 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]';

                    return (
                      <tr key={st.id} className="border-b border-[#F1F5F9] hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.includes(st.id)}
                            onChange={() => handleSelectStudent(st.id)}
                            className="rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4">
                          {/* Cột MSSV: link màu xanh dương (#2563EB, hover gạch chân) */}
                          <span
                            onClick={() => openDetailModal(st)}
                            className="text-[#2563EB] hover:underline font-semibold cursor-pointer"
                          >
                            {st.studentCode || st.code}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0F172A]">
                            {st.fullName || 'Chưa cập nhật tên'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#64748B] font-medium text-sm">
                          {st.className || 'N/A'} • {st.majorName || 'N/A'}
                        </td>
                        <td className="py-3 px-4">
                          {/* Progress bar: nền xám nhạt, phần fill bo tròn hai đầu (rounded-full) */}
                          <div className="flex items-center gap-2.5 w-36">
                            <div className="flex-1 h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                                style={{ width: `${Math.max(5, percent)}%` }}
                              />
                            </div>
                            <span className="text-xs text-[#64748B] font-mono whitespace-nowrap">
                              {approved}/{total}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {/* Badge trạng thái: dạng pill */}
                          {st.documentStatus === 'Đã hoàn thành' ? (
                            <span className="badge-da-hoan-thanh inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#DCFCE7] text-[#15803D]">
                              Đã hoàn thành
                            </span>
                          ) : st.documentStatus === 'Chờ xét duyệt' ? (
                            <span className="badge-cho-duyet inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#D97706]">
                              Chờ xét duyệt
                            </span>
                          ) : st.documentStatus === 'Chưa đủ' ? (
                            <span className="badge-chua-du inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#DC2626]">
                              Chưa đủ
                            </span>
                          ) : (
                            <span className="badge-chua-nop inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#F1F5F9] text-[#64748B]">
                              {st.documentStatus || 'Chưa nộp'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {/* Cột thao tác: link text màu xanh dương, cách nhau bằng khoảng trắng */}
                          <div className="flex items-center justify-end space-x-3">
                            <button
                              onClick={() => openDetailModal(st)}
                              className="text-[#2563EB] hover:underline text-xs font-semibold cursor-pointer"
                            >
                              {st.documentStatus === 'Đã hoàn thành' ? 'Xem hồ sơ' : 'Mở hồ sơ'}
                            </button>
                            <button
                              onClick={() => openStatusModal(st)}
                              className="text-[#2563EB] hover:underline text-xs font-medium cursor-pointer"
                              title="Đổi trạng thái học vụ"
                            >
                              Trạng thái
                            </button>
                            <button
                              onClick={() => handleResetStudentPassword(st)}
                              className="text-amber-600 hover:underline text-xs font-medium cursor-pointer"
                              title="Đặt lại mật khẩu đăng nhập"
                            >
                              Đặt lại MK
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(st)}
                              className="text-rose-600 hover:underline text-xs font-medium cursor-pointer"
                              title="Xóa sinh viên"
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalCount={totalCount || dashboardStats?.totalStudents}
            pageSize={pageSize}
            onPageChange={(p) => fetchStudents(p, pageSize)}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              fetchStudents(1, newSize);
            }}
            itemLabel="sinh viên"
          />
        </div>
      </div>

      {/* Add Single Student Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Thêm Tài Khoản Sinh Viên Mới" maxWidth="max-w-3xl">
        <form onSubmit={handleCreateStudent} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
                Mã Sinh Viên (MSSV) *
              </label>
              <input
                type="text"
                required
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="VD: SV2026001"
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
                Email Sinh Viên *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@school.edu.vn"
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Tên Khoa *
            </label>
            <select
              required
              value={facultyName}
              onChange={(e) => {
                setFacultyName(e.target.value);
                setMajorId('');
                setMajorName('');
                setClassName('');
              }}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted"
            >
              <option value="">-- Chọn Khoa --</option>
              {[...new Set(majorsList.map(m => m.facultyName).filter(f => f))].map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
                Chuyên Ngành *
              </label>
              <select
                required
                value={majorId}
                onChange={(e) => {
                  setMajorId(e.target.value);
                  const m = majorsList.find(x => x.id.toString() === e.target.value);
                  setMajorName(m ? m.majorName : '');
                  setClassName('');
                }}
                disabled={!facultyName}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted disabled:opacity-50"
              >
                <option value="">-- Chọn Chuyên Ngành --</option>
                {majorsList.filter(m => m.facultyName === facultyName).map(m => (
                  <option key={m.id} value={m.id}>{m.majorCode} - {m.majorName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
                Tên Lớp Quản Lý *
              </label>
              <select
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                disabled={!majorId}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted disabled:opacity-50"
              >
                <option value="">-- Chọn Lớp --</option>
                {addClassesList.map(c => (
                  <option key={c.id} value={c.className}>{c.className}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-border pt-4 mt-4">
            <h3 className="text-xs font-bold text-ink uppercase tracking-wider mb-3">Thông Tin Cá Nhân & CCCD</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Họ và Tên *</label>
                <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Nguyễn Văn A" className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Giới Tính</label>
                <select value={gender} onChange={e => setGender(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted">
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Ngày Sinh</label>
                <input type="date" value={dob} onChange={e => setDob(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Số CCCD</label>
                <input type="text" value={idNumber} onChange={e => setIdNumber(e.target.value)} placeholder="00120..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Ngày Cấp</label>
                <input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Nơi Cấp</label>
                <input type="text" value={issuePlace} onChange={e => setIssuePlace(e.target.value)} placeholder="Cục CS QLHC..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-4 mt-4">
            <h3 className="text-xs font-bold text-ink uppercase tracking-wider mb-3">Hộ Khẩu / Vùng Miền</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Mã Vùng Tỉnh/TP</label>
                <input type="text" value={phoneCodeInput} onChange={e => setPhoneCodeInput(e.target.value)} placeholder="Nhập mã vùng (VD: 1, 79)" className="w-full px-4 py-2.5 rounded-xl glass-input text-sm border-teal-500/30 bg-brand/10" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Tỉnh/Thành Phố</label>
                <input type="text" readOnly value={provinceName} placeholder="Tự động điền..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm bg-paper text-ink-muted" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Phường/Xã *</label>
                <select required value={wardName} onChange={e => setWardName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted">
                  <option value="">-- Chọn Phường/Xã --</option>
                  {wards.map(w => (
                    <option key={w.code} value={w.name}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">Khu Vực (Loại 1,2,3)</label>
                <select value={regionType} onChange={e => setRegionType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted">
                  <option value="KV1">Khu vực 1 (KV1): Các xã thuộc vùng dân tộc và miền núi, bãi ngang ven biển, hải đảo, biên giới</option>
                  <option value="KV2-NT">Khu vực 2 - Nông thôn (KV2-NT): Nông thôn không thuộc KV1, KV2, KV3</option>
                  <option value="KV2">Khu vực 2 (KV2): Thị xã, TP trực thuộc tỉnh, huyện ngoại thành TP TTTW</option>
                  <option value="KV3">Khu vực 3 (KV3): Các quận nội thành của TP trực thuộc trung ương</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-4 mt-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider">
                Mật khẩu Tạm thời *
              </label>
              <button
                type="button"
                onClick={handleGenerateRandomPassword}
                className="text-[11px] font-semibold text-ink hover:text-ink flex items-center space-x-1"
              >
                <IconRefresh className="w-3 h-3" />
                <span>⚡ Tạo Ngẫu Nhiên</span>
              </button>
            </div>
            <div className="relative">
              <input
                type="text"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sv@123456!"
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm font-mono text-ink"
              />
            </div>
            <p className="text-[11px] text-ink-muted mt-1">Mật khẩu này sẽ tự động được gửi tới Email của sinh viên.</p>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-paper text-ink-muted text-xs font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md shadow-blue-600/20 flex items-center space-x-2 cursor-pointer transition-colors"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Thêm & Gửi Email MK</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Batch Import Excel / CSV Modal */}
      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title="Nhập Danh Sách Sinh Viên Từ File Excel / CSV" maxWidth="max-w-4xl">
        <div className="space-y-4">
          {/* Tab Selector */}
          <div className="flex border-b border-slate-200">
            <button
              type="button"
              onClick={() => setImportMethod('excel')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                importMethod === 'excel'
                  ? 'border-[#1E3A8A] text-[#1E3A8A]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              File Excel (.xlsx / .xls) — Khuyên Dùng
            </button>
            <button
              type="button"
              onClick={() => setImportMethod('csv')}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                importMethod === 'csv'
                  ? 'border-[#1E3A8A] text-[#1E3A8A]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              File CSV / Dán Văn Bản Tự Do
            </button>
          </div>

          {importMethod === 'excel' ? (
            /* TAB 1: NHẬP TRỰC TIẾP FILE EXCEL */
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 font-bold text-slate-900">
                    <span>Hướng dẫn nhập danh sách sinh viên từ file Excel chuẩn:</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadExcelTemplate}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
                  >
                    <IconDownload className="w-4 h-4 text-emerald-700" />
                    <span>Tải File Excel Mẫu (.xlsx)</span>
                  </button>
                </div>
                <p>
                  Hệ thống sử dụng bộ xử lý bảng tính <strong>ClosedXML</strong> chuẩn quốc tế. Tải file mẫu ở góc phải bên trên để có sẵn định dạng cột chuẩn:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 font-mono text-[11px] pt-1">
                  <span className="p-1.5 rounded bg-white border border-blue-200 text-center">Cột 1: STT</span>
                  <span className="p-1.5 rounded bg-white border border-blue-200 text-center font-bold text-blue-700">Cột 2: Mã SV (*)</span>
                  <span className="p-1.5 rounded bg-white border border-blue-200 text-center">Cột 3: Họ và Tên</span>
                  <span className="p-1.5 rounded bg-white border border-blue-200 text-center font-bold text-blue-700">Cột 4: Email (*)</span>
                  <span className="p-1.5 rounded bg-white border border-blue-200 text-center">Cột 5: Lớp</span>
                  <span className="p-1.5 rounded bg-white border border-blue-200 text-center">Cột 6: Khoa</span>
                </div>
                <p className="text-[11px] text-slate-500 italic">
                  * Hệ thống sẽ tự động tạo tài khoản, sinh mật khẩu ngẫu nhiên và đưa email thông báo vào hàng đợi gửi email.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Chọn file Excel từ máy tính (.xlsx, .xls)
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => {
                    const f = e.target.files[0];
                    if (f) setExcelFile(f);
                  }}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#2563EB] file:text-white hover:file:bg-blue-700 cursor-pointer"
                />
                {excelFile && (
                  <div className="mt-2 text-xs text-slate-600 flex items-center space-x-2">
                    <span className="font-medium">File đã chọn:</span>
                    <strong className="text-blue-600 font-mono">{excelFile.name}</strong>
                    <span>({(excelFile.size / 1024).toFixed(1)} KB)</span>
                  </div>
                )}
              </div>

              {/* Progress Bar khi đang xử lý ngầm */}
              {importProgress && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold text-blue-900">
                    <span className="flex items-center space-x-2">
                      <span className="inline-block w-3.5 h-3.5 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                      <span>Tiến Trình Nhập Sinh Viên Nền:</span>
                    </span>
                    <span className="font-mono text-blue-700">{importProgress.percent}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-[#2563EB] h-2.5 rounded-full transition-all duration-300"
                      style={{ width: `${importProgress.percent}%` }}
                    />
                  </div>
                  <p className="text-blue-700 text-[11px] font-medium italic">{importProgress.message}</p>
                </div>
              )}

              {/* Excel Import Result Summary */}
              {excelImportResult && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 flex items-center space-x-2">
                    <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Kết Quả Nhập Excel:</span>
                  </div>
                  <p className="text-emerald-700 font-medium">
                    ✓ Nhập thành công: {excelImportResult.successCount} / {excelImportResult.totalRows} sinh viên.
                  </p>
                  {excelImportResult.failedCount > 0 && (
                    <div>
                      <p className="text-rose-600 font-medium">✕ Thất bại / Bỏ qua: {excelImportResult.failedCount} dòng:</p>
                      <ul className="list-disc list-inside text-slate-600 text-[11px] mt-1 space-y-0.5 max-h-32 overflow-y-auto">
                        {excelImportResult.errors?.map((msg, idx) => (
                          <li key={idx}>{msg}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={!excelFile || importingExcel}
                  onClick={handleRunExcelImport}
                  className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold shadow-md flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  {importingExcel ? (
                    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span>⚡ Tiến Hành Nhập Excel & Tạo Hồ Sơ</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* TAB 2: NHẬP CSV / DÁN TEXT */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-700">
                  File nhập cần tuân thủ cấu trúc 21 cột (bao gồm Profile & Ngoại trú). 
                  <br />
                  Dấu phân cách: <code className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-900">Dấu phẩy (,)</code> hoặc <code className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-900">Tab</code>.
                </p>
                <a 
                  href="/ImportSinhVienTemplate.csv" 
                  download
                  className="mt-2 sm:mt-0 px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold whitespace-nowrap"
                >
                  ⬇️ Tải File Mẫu (.csv)
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                    Cách 1: Tải file (.csv / .txt)
                  </label>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-600 file:mr-3 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:bg-slate-200 file:text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                    Cách 2: Copy & Dán trực tiếp
                  </label>
                  <textarea
                    rows={4}
                    value={rawTextData}
                    onChange={(e) => handleParseRawText(e.target.value)}
                    placeholder={"SV001, Nguyễn Văn A, sv001@school.edu.vn, Khoa CNTT, Kỹ thuật Phần mềm, K26-KTPM01, Nam, 01/15/2004, Hà Nội, Kinh, Việt Nam, KV2, 0988123456, 123 Cầu Giấy, 456 Xuân Thủy, Nguyễn Văn B, 0909123456, Ba, Trọ ngoại trú, Trần Thị C, 0912345678"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Parsed Preview List */}
              {parsedItems.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Xem trước danh sách ({parsedItems.length} sinh viên):</span>
                    <span className="text-slate-500 text-[11px]">Cột: MSSV | Email | Khoa | Ngành | Lớp</span>
                  </div>
                  <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-1">
                    {parsedItems.map((item, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 py-1.5 rounded-lg bg-white border border-slate-150 text-xs gap-1">
                        <div className="flex items-center space-x-3">
                          <span className="font-mono text-slate-900 font-bold">{item.studentCode}</span>
                          <span className="text-slate-500">{item.email}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                          <span>{item.facultyName || 'Khoa: N/A'}</span>
                          <span>•</span>
                          <span>{item.majorName || 'Ngành: N/A'}</span>
                          <span>•</span>
                          <span className="font-mono text-slate-800">{item.className || 'Lớp: N/A'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Import Result Summary */}
              {importResult && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-slate-900 flex items-center space-x-2">
                    <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Kết Quả Nhập Lô:</span>
                  </div>
                  <p className="text-emerald-700 font-medium">✓ Khởi tạo thành công & đã gửi Email: {importResult.successCount} sinh viên</p>
                  {importResult.failureCount > 0 && (
                    <div>
                      <p className="text-rose-600 font-medium">✕ Bỏ qua {importResult.failureCount} dòng bị lỗi:</p>
                      <ul className="list-disc list-inside text-slate-600 text-[11px] mt-1 space-y-0.5">
                        {importResult.errorMessages.map((msg, idx) => (
                          <li key={idx}>{msg}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={parsedItems.length === 0 || importing}
                  onClick={handleRunBatchImport}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold shadow-md flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
                >
                  {importing ? (
                    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <span>⚡ Tiến Hành Nhập & Gửi Email ({parsedItems.length})</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Change Status Modal */}
      <Modal isOpen={isStatusModalOpen} onClose={() => setIsStatusModalOpen(false)} title={`Đổi Trạng Thái SV: ${selectedStudent?.fullName || selectedStudent?.studentCode || ''}`} maxWidth="max-w-md">
        <form onSubmit={handleChangeStatusSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Trạng thái mới
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
            >
              <option value="Studying">Đang học (Studying)</option>
              <option value="Reserved">Bảo lưu kết quả (Reserved)</option>
              <option value="Suspended">Tạm dừng / Đình chỉ học (Suspended)</option>
              <option value="Quit">Thôi học (Quit) - Tự động khóa tài khoản</option>
              <option value="Graduated">Đã tốt nghiệp (Graduated)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1.5">
              Lý do thay đổi (Ghi Audit Log)
            </label>
            <textarea
              required
              rows={3}
              value={statusReason}
              onChange={(e) => setStatusReason(e.target.value)}
              placeholder="VD: Nộp đơn xin thôi học nguyện vọng cá nhân..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-paper text-ink-muted text-xs font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-brand text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Lưu Trạng Thái</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Academic Info Modal */}
      <Modal
        isOpen={isAcademicModalOpen}
        onClose={() => setIsAcademicModalOpen(false)}
        title={`Cập Nhật Thông Tin Học Vụ (MSSV: ${selectedStudent?.studentCode || ''})`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleUpdateAcademicSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
              Tên Khoa Quản Lý *
            </label>
            <select
              required
              value={editAcademicFaculty}
              onChange={(e) => {
                setEditAcademicFaculty(e.target.value);
                setEditAcademicMajorId('');
                setEditAcademicMajor('');
                setEditAcademicClass('');
              }}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted"
            >
              <option value="">-- Chọn Khoa --</option>
              {[...new Set(majorsList.map(m => m.facultyName).filter(f => f))].map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
              Chuyên Ngành Đào Tạo *
            </label>
            <select
              required
              value={editAcademicMajorId}
              onChange={(e) => {
                setEditAcademicMajorId(e.target.value);
                const m = majorsList.find(x => x.id.toString() === e.target.value);
                setEditAcademicMajor(m ? m.majorName : '');
                setEditAcademicClass('');
              }}
              disabled={!editAcademicFaculty}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted disabled:opacity-50"
            >
              <option value="">-- Chọn Chuyên Ngành --</option>
              {majorsList.filter(m => m.facultyName === editAcademicFaculty).map(m => (
                <option key={m.id} value={m.id}>{m.majorCode} - {m.majorName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
              Tên Lớp Quản Lý *
            </label>
            <select
              required
              value={editAcademicClass}
              onChange={(e) => setEditAcademicClass(e.target.value)}
              disabled={!editAcademicMajorId}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted disabled:opacity-50"
            >
              <option value="">-- Chọn Lớp --</option>
              {editClassesList.map(c => (
                <option key={c.id} value={c.className}>{c.className}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => setIsAcademicModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-paper text-ink-muted text-xs font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow-lg flex items-center space-x-2 cursor-pointer"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-border/30 border-t-slate-950 rounded-full animate-spin" />
              ) : (
                <span>💾 Cập Nhật Học Vụ</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Detail Modal */}
      <StudentDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        student={selectedStudent}
        onUpdateSuccess={() => {
          fetchStudents(page);
          fetchSchoolLockStatus();
        }}
      />

      {/* MODAL XÁC NHẬN MỞ/KHÓA ĐỢT SỬA TOÀN TRƯỜNG */}
      <Modal
        isOpen={confirmLockModal.isOpen}
        onClose={() => setConfirmLockModal({ isOpen: false, isLocked: false })}
        title={confirmLockModal.isLocked ? "XÁC NHẬN ĐÓNG ĐỢT SỬA & KHÓA HỒ SƠ TOÀN TRƯỜNG" : "XÁC NHẬN MỞ ĐỢT SỬA HỒ SƠ CHO TOÀN BỘ SINH VIÊN"}
        maxWidth="max-w-lg"
      >
        <div className="space-y-4 text-xs">
          <div className={`p-4 rounded-xl border leading-relaxed ${
            confirmLockModal.isLocked
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="font-bold text-sm mb-1.5 flex items-center gap-2">
              <span>{confirmLockModal.isLocked ? '🔒' : '🔓'}</span>
              <span>
                {confirmLockModal.isLocked
                  ? 'Bạn có chắc chắn muốn KHÓA HỒ SƠ TOÀN BỘ SINH VIÊN?'
                  : 'Bạn có chắc chắn muốn MỞ ĐỢT SỬA CHO TOÀN TRƯỜNG?'}
              </span>
            </div>
            <p className="text-[#0F172A] leading-relaxed">
              {confirmLockModal.isLocked
                ? 'Sau khi đóng đợt sửa, toàn bộ sinh viên trong trường sẽ bị khóa các trường nhập liệu hồ sơ. Sinh viên có nhu cầu sửa bắt buộc phải gửi "Đơn xin phép sửa gửi tới Admin" để được xem xét duyệt từng trường hợp.'
                : 'Sau khi mở đợt sửa, tất cả sinh viên trong trường sẽ được phép đăng nhập và tự do cập nhật thông tin cá nhân, nơi thường trú,... trực tiếp trên Cổng sinh viên.'}
            </p>
          </div>

          <div className="flex justify-end items-center gap-3 pt-3 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setConfirmLockModal({ isOpen: false, isLocked: false })}
              className="h-[38px] px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-slate-50 text-xs font-medium cursor-pointer shadow-sm"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={togglingLock}
              onClick={handleToggleSchoolLock}
              className={`h-[38px] px-5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer shadow-sm disabled:opacity-50 transition-colors ${
                confirmLockModal.isLocked
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {togglingLock ? '⏳ Đang xử lý...' : confirmLockModal.isLocked ? '🔒 Đồng ý Khóa Toàn Bộ' : '🔓 Đồng ý Mở Đợt Sửa'}
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL ĐẶT LẠI MẬT KHẨU SINH VIÊN */}
      <Modal
        isOpen={resetPwdModal.isOpen}
        onClose={() => setResetPwdModal({ isOpen: false, student: null, newPwd: '' })}
        title="Đặt Lại Mật Khẩu Đăng Nhập Sinh Viên"
        subtitle={
          resetPwdModal.student
            ? `SV: ${resetPwdModal.student.fullName || ''} (${resetPwdModal.student.studentCode})`
            : ''
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={executeResetStudentPassword} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
            Mật khẩu mới sẽ có hiệu lực ngay lập tức và sinh viên sẽ được yêu cầu đổi lại mật khẩu ở lần đăng nhập kế tiếp.
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Mật khẩu cấp mới <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={6}
              value={resetPwdModal.newPwd}
              onChange={(e) => setResetPwdModal((prev) => ({ ...prev, newPwd: e.target.value }))}
              placeholder="Tối thiểu 6 ký tự..."
              className="glass-input font-mono font-bold text-slate-900"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setResetPwdModal({ isOpen: false, student: null, newPwd: '' })}
              className="btn-sys-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={submitting} className="btn-sys-primary">
              <IconKey className="w-4 h-4" />
              <span>{submitting ? 'Đang cập nhật...' : 'Xác nhận Đặt lại MK'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL XÁC NHẬN XÓA VĨNH VIỄN SINH VIÊN */}
      <Modal
        isOpen={deleteConfirmModal.isOpen}
        onClose={() => setDeleteConfirmModal({ isOpen: false, student: null })}
        title="Cảnh Báo Xóa Hồ Sơ Sinh Viên"
        maxWidth="max-w-md"
      >
        {deleteConfirmModal.student && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1.5">
              <p className="font-bold text-sm text-rose-800">
                Xác nhận xóa vĩnh viễn sinh viên {deleteConfirmModal.student.fullName} ({deleteConfirmModal.student.studentCode})?
              </p>
              <p className="leading-relaxed text-slate-700">
                Hành động này sẽ xóa toàn bộ hồ sơ cá nhân, tài liệu lưu chiểu và điểm số học tập liên quan của sinh viên này. Thao tác không thể hoàn tác.
              </p>
            </div>
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDeleteConfirmModal({ isOpen: false, student: null })}
                className="btn-sys-secondary"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={executeDeleteStudent}
                className="btn-sys-danger h-[38px]"
              >
                {submitting ? 'Đang xóa...' : 'Xác nhận Xóa Vĩnh Viễn'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
