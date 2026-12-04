import React, { useState, useEffect, useMemo } from 'react';
import { teacherService } from '../../services/teacherService';
import { academicService } from '../../services/academicService';
import { openInAnPreview } from '../../utils/inAnSetup';
import { Modal } from '../../components/Modal';
import { Toast } from '../../components/Toast';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, sortItems } from '../../utils/filterHelpers';
import {
  IconUsers,
  IconUserCheck,
  IconPlus,
  IconBookOpen,
  IconSearch,
  IconTrash,
  IconCheckCircle,
  IconXCircle,
  IconRefresh,
  IconDownload,
  IconLock,
  IconUnlock,
} from '../../components/Icons';

export const TeacherManagement = () => {
  const [activeTab, setActiveTab] = useState('assignments'); // 'assignments' | 'teachers'
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Dữ liệu cơ bản
  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [majors, setMajors] = useState([]);
  const [filterSemester, setFilterSemester] = useState('');
  const DEFAULT_ASSIGN_FILTERS = { searchTerm: '', semester: '', lockStatus: '', progressStatus: '', facultyName: '' };
  const DEFAULT_TEACHER_FILTERS = { searchTerm: '', academicTitle: '', facultyName: '', assignmentStatus: '' };
  const [assignFilters, setAssignFilters] = useState(DEFAULT_ASSIGN_FILTERS);
  const [assignSort, setAssignSort] = useState('semester:desc');
  const [teacherFilters, setTeacherFilters] = useState(DEFAULT_TEACHER_FILTERS);
  const [teacherSort, setTeacherSort] = useState('teacherCode:asc');
  const [pageAssignments, setPageAssignments] = useState(1);
  const [pageSizeAssignments, setPageSizeAssignments] = useState(10);
  const [pageTeachers, setPageTeachers] = useState(1);
  const [pageSizeTeachers, setPageSizeTeachers] = useState(10);

  // Quản lý đợt chấm điểm theo học kỳ
  const [lockTargetSemester, setLockTargetSemester] = useState('HK1 2024-2025');
  const [lockLoading, setLockLoading] = useState(false);

  // Modal Thêm Giảng viên
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    teacherCode: '',
    fullName: '',
    email: '',
    temporaryPassword: 'Password@123',
    phoneNumber: '',
    academicTitle: 'Thạc sĩ',
    facultyName: '',
  });

  // Modal Phân công Giảng dạy
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    teacherId: '',
    majorId: '',
    subjectId: '',
    academicClassId: '',
    semester: 'HK1 2024-2025',
  });
  const [majorSubjects, setMajorSubjects] = useState([]);
  const [majorClasses, setMajorClasses] = useState([]);
  const [loadingMajorData, setLoadingMajorData] = useState(false);

  // Load initial data
  useEffect(() => {
    loadAllData();
  }, []);

  // Lọc assignments khi filterSemester thay đổi
  useEffect(() => {
    loadAssignments(filterSemester);
  }, [filterSemester]);

  // Load môn học & lớp học khi chọn Chuyên ngành trong Form Phân công
  useEffect(() => {
    if (assignForm.majorId) {
      loadMajorSubjectsAndClasses(assignForm.majorId);
    } else {
      setMajorSubjects([]);
      setMajorClasses([]);
      setAssignForm((prev) => ({ ...prev, subjectId: '', academicClassId: '' }));
    }
  }, [assignForm.majorId]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([loadTeachers(), loadAssignments(filterSemester), loadMajors()]);
    } catch (err) {
      console.error(err);
      setToast({ message: 'Lỗi tải dữ liệu ban đầu.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const data = await teacherService.getTeachers();
      setTeachers(data || []);
    } catch (err) {
      console.error('Lỗi load danh sách GV:', err);
    }
  };

  const loadAssignments = async (semester = '') => {
    try {
      const data = await teacherService.getSchoolAssignments(semester);
      setAssignments(data || []);
    } catch (err) {
      console.error('Lỗi load phân công:', err);
    }
  };

  const loadMajors = async () => {
    try {
      const data = await academicService.getMajors();
      setMajors(data || []);
    } catch (err) {
      console.error('Lỗi load danh sách ngành:', err);
    }
  };

  const loadMajorSubjectsAndClasses = async (majorId) => {
    setLoadingMajorData(true);
    try {
      const [subs, cls] = await Promise.all([
        academicService.getSubjectsByMajor(majorId),
        academicService.getClassesByMajor(majorId),
      ]);
      setMajorSubjects(subs || []);
      setMajorClasses(cls || []);
    } catch (err) {
      console.error('Lỗi load môn và lớp theo ngành:', err);
      setToast({ message: 'Không thể tải môn học và lớp của ngành này.', type: 'error' });
    } finally {
      setLoadingMajorData(false);
    }
  };

  // Xử lý tạo Giảng viên
  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    if (!teacherForm.teacherCode.trim() || !teacherForm.fullName.trim() || !teacherForm.email.trim()) {
      setToast({ message: 'Vui lòng điền đủ Mã GV, Họ tên và Email.', type: 'error' });
      return;
    }

    try {
      await teacherService.createTeacher(teacherForm);
      setToast({ message: `Đã khởi tạo giảng viên ${teacherForm.fullName} thành công!`, type: 'success' });
      setIsTeacherModalOpen(false);
      setTeacherForm({
        teacherCode: '',
        fullName: '',
        email: '',
        temporaryPassword: 'Password@123',
        phoneNumber: '',
        academicTitle: 'Thạc sĩ',
        facultyName: '',
      });
      loadTeachers();
    } catch (err) {
      const msg = err.response?.data?.message || 'Không thể tạo tài khoản giảng viên.';
      setToast({ message: msg, type: 'error' });
    }
  };

  // Xử lý Phân công Giảng dạy
  const handleAssignTeaching = async (e) => {
    e.preventDefault();
    if (!assignForm.teacherId || !assignForm.subjectId || !assignForm.academicClassId || !assignForm.semester.trim()) {
      setToast({ message: 'Vui lòng chọn đầy đủ Giảng viên, Môn học, Lớp học và Học kỳ.', type: 'error' });
      return;
    }

    try {
      await teacherService.assignTeaching({
        teacherId: parseInt(assignForm.teacherId, 10),
        subjectId: parseInt(assignForm.subjectId, 10),
        academicClassId: parseInt(assignForm.academicClassId, 10),
        semester: assignForm.semester.trim(),
      });
      setToast({ message: 'Phân công giảng dạy thành công!', type: 'success' });
      setIsAssignModalOpen(false);
      setAssignForm({
        teacherId: '',
        majorId: '',
        subjectId: '',
        academicClassId: '',
        semester: assignForm.semester,
      });
      loadAssignments(filterSemester);
      loadTeachers();
    } catch (err) {
      const msg = err.response?.data?.message || 'Không thể phân công giảng dạy.';
      setToast({ message: msg, type: 'error' });
    }
  };

  // Xử lý Hủy Phân công
  const handleDeleteAssignment = async (assignmentId, info) => {
    if (!window.confirm(`Bạn có chắc chắn muốn hủy phân công: ${info}?`)) return;
    try {
      await teacherService.deleteAssignment(assignmentId);
      setToast({ message: 'Đã hủy phân công giảng dạy thành công.', type: 'success' });
      loadAssignments(filterSemester);
      loadTeachers();
    } catch (err) {
      const msg = err.response?.data?.message || 'Không thể hủy phân công.';
      setToast({ message: msg, type: 'error' });
    }
  };

  // Mở modal phân công nhanh cho 1 GV cụ thể
  const handleOpenAssignForTeacher = (teacherId) => {
    setAssignForm((prev) => ({ ...prev, teacherId: String(teacherId) }));
    setIsAssignModalOpen(true);
  };

  // Danh sách các học kỳ
  const semesterOptions = [
    'HK1 2023-2024',
    'HK2 2023-2024',
    'HK1 2024-2025',
    'HK2 2024-2025',
    'HK1 2025-2026',
    'HK2 2025-2026',
    'HK1 2026-2027',
    'HK2 2026-2027',
  ];
  const availableSemesters = Array.from(
    new Set([...semesterOptions, ...assignments.map((a) => a.semester).filter(Boolean)])
  );

  // Mở / Khóa đợt chấm điểm cho toàn bộ học kỳ
  const handleUpdateSemesterLock = async (isLocked) => {
    if (!lockTargetSemester) {
      setToast({ message: 'Vui lòng chọn học kỳ cần thao tác.', type: 'error' });
      return;
    }

    const actionText = isLocked
      ? 'KHÓA đợt chấm điểm (giữ trạng thái Môn học dự kiến)'
      : 'MỞ ĐỢT CHẤM ĐIỂM (chuyển các môn sang trạng thái Đang học để giảng viên chấm điểm)';
    
    if (!window.confirm(`Bạn có chắc chắn muốn ${actionText} cho học kỳ ${lockTargetSemester}?`)) {
      return;
    }

    setLockLoading(true);
    try {
      const res = await teacherService.updateSemesterLockStatus({
        semester: lockTargetSemester,
        isLocked: isLocked,
      });
      setToast({
        message: res?.message || `Đã cập nhật đợt chấm điểm cho học kỳ ${lockTargetSemester} thành công!`,
        type: 'success',
      });
      await loadAssignments(filterSemester);
    } catch (err) {
      console.error('Lỗi cập nhật đợt chấm điểm:', err);
      const msg = err.response?.data?.message || 'Không thể cập nhật trạng thái đợt chấm điểm.';
      setToast({ message: msg, type: 'error' });
    } finally {
      setLockLoading(false);
    }
  };

  // Đổi trạng thái khóa của từng phân công đơn lẻ
  const handleToggleAssignmentLock = async (assignment) => {
    try {
      await teacherService.updateAssignmentLockStatus(assignment.id, {
        isLocked: !assignment.isLocked,
      });
      setToast({
        message: `Đã ${!assignment.isLocked ? 'khóa' : 'mở'} chấm điểm cho môn ${assignment.subjectName} (${assignment.className})!`,
        type: 'success',
      });
      loadAssignments(filterSemester);
    } catch (err) {
      const msg = err.response?.data?.message || 'Không thể thay đổi trạng thái phân công.';
      setToast({ message: msg, type: 'error' });
    }
  };

  const assignFaculties = useMemo(
    () => Array.from(new Set(assignments.map((a) => a.facultyName).filter(Boolean))).sort(),
    [assignments]
  );
  const teacherFaculties = useMemo(
    () => Array.from(new Set(teachers.map((t) => t.facultyName).filter(Boolean))).sort(),
    [teachers]
  );
  const academicTitles = useMemo(
    () => Array.from(new Set(teachers.map((t) => t.academicTitle).filter(Boolean))).sort(),
    [teachers]
  );

  // Lọc tìm kiếm đa cột
  const filteredAssignments = useMemo(() => {
    const matched = assignments.filter((a) => {
      if (
        !matchesKeyword(
          [a.teacherName, a.teacherCode, a.subjectName, a.subjectCode, a.className, a.semester, a.facultyName],
          assignFilters.searchTerm
        )
      ) {
        return false;
      }
      if (assignFilters.semester && a.semester !== assignFilters.semester) return false;
      if (assignFilters.lockStatus === 'OPEN' && a.isLocked) return false;
      if (assignFilters.lockStatus === 'LOCKED' && !a.isLocked) return false;
      if (assignFilters.facultyName && a.facultyName !== assignFilters.facultyName) return false;
      if (assignFilters.progressStatus) {
        const total = Number(a.totalStudents || 0);
        const graded = Number(a.gradedStudents || 0);
        if (assignFilters.progressStatus === 'DONE' && !(total > 0 && graded >= total)) return false;
        if (assignFilters.progressStatus === 'IN_PROGRESS' && !(graded > 0 && graded < total)) return false;
        if (assignFilters.progressStatus === 'NOT_STARTED' && graded > 0) return false;
      }
      return true;
    });

    return sortItems(matched, assignSort, {
      semester: (a) => a.semester || '',
      className: (a) => a.className || '',
      teacherName: (a) => a.teacherName || '',
      subjectName: (a) => a.subjectName || '',
      totalStudents: (a) => Number(a.totalStudents || 0),
    });
  }, [assignments, assignFilters, assignSort]);

  const filteredTeachers = useMemo(() => {
    const matched = teachers.filter((t) => {
      if (
        !matchesKeyword(
          [t.fullName, t.teacherCode, t.email, t.phoneNumber, t.facultyName, t.academicTitle],
          teacherFilters.searchTerm
        )
      ) {
        return false;
      }
      if (teacherFilters.academicTitle && t.academicTitle !== teacherFilters.academicTitle) return false;
      if (teacherFilters.facultyName && t.facultyName !== teacherFilters.facultyName) return false;
      if (teacherFilters.assignmentStatus === 'ASSIGNED' && !(t.totalAssignments > 0)) return false;
      if (teacherFilters.assignmentStatus === 'UNASSIGNED' && t.totalAssignments > 0) return false;
      return true;
    });

    return sortItems(matched, teacherSort, {
      teacherCode: (t) => t.teacherCode || '',
      fullName: (t) => t.fullName || '',
      totalAssignments: (t) => Number(t.totalAssignments || 0),
    });
  }, [teachers, teacherFilters, teacherSort]);

  useEffect(() => {
    setPageAssignments(1);
    setPageTeachers(1);
  }, [assignFilters, teacherFilters, activeTab]);

  const totalPagesAssignments = Math.ceil(filteredAssignments.length / pageSizeAssignments) || 1;
  const paginatedAssignments = filteredAssignments.slice(
    (pageAssignments - 1) * pageSizeAssignments,
    pageAssignments * pageSizeAssignments
  );

  const totalPagesTeachers = Math.ceil(filteredTeachers.length / pageSizeTeachers) || 1;
  const paginatedTeachers = filteredTeachers.slice(
    (pageTeachers - 1) * pageSizeTeachers,
    pageTeachers * pageSizeTeachers
  );

  const uniqueSubjectsCount = new Set(assignments.map((a) => a.subjectId).filter(Boolean)).size;
  const uniqueClassesCount = new Set(assignments.map((a) => a.academicClassId).filter(Boolean)).size;

  const handleExportTeachersExcel = async () => {
    try {
      await openInAnPreview('SAM/DanhSachGiangVien', { items: filteredTeachers });
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở cửa sổ In / Xuất Excel giảng viên.', type: 'error' });
    }
  };

  const handleExportAssignmentsExcel = async () => {
    try {
      await openInAnPreview('SAM/PhanCongGiangDay', {
        items: filteredAssignments,
        semester: filterSemester || 'Tất cả học kỳ',
      });
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở cửa sổ In / Xuất Excel phân công.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* KHỐI CONTAINER CHÍNH */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#E2E8F0] space-y-6">
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#F1F5F9]">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Quản lý Giảng viên & Phân công</h1>
            <p className="text-xs text-[#64748B] mt-1">
              Quản lý đội ngũ giảng viên và phân công chuyên môn theo từng môn học, lớp học và học kỳ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={activeTab === 'assignments' ? handleExportAssignmentsExcel : handleExportTeachersExcel}
              className="h-[40px] px-3.5 py-2 border border-[#CBD5E1] bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Xuất dữ liệu tab hiện tại ra file Excel (.xlsx)"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>{activeTab === 'assignments' ? 'Xuất Excel Phân công' : 'Xuất Excel Giảng viên'}</span>
            </button>

            <button
              onClick={() => setIsTeacherModalOpen(true)}
              className="h-[40px] px-4 py-2 border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0F172A] font-semibold rounded-lg text-xs shadow-2xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <IconPlus className="w-4 h-4 text-[#64748B]" />
              <span>Thêm Giảng viên</span>
            </button>

            <button
              onClick={() => setIsAssignModalOpen(true)}
              className="h-[40px] px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white font-semibold rounded-lg text-xs shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <IconPlus className="w-4 h-4 text-white" />
              <span>Phân công Giảng dạy</span>
            </button>
          </div>
        </div>

        {/* Thông báo Quy chuẩn nghiệp vụ */}
        <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 flex items-start space-x-3 text-xs text-blue-900 leading-relaxed">
          <IconBookOpen className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-blue-950">Quy chuẩn nghiệp vụ phân công & chấm điểm:</span>
            <ul className="list-disc pl-4 mt-1 space-y-0.5 text-blue-900">
              <li>1 Giảng viên có thể phụ trách nhiều Môn học khác nhau.</li>
              <li>1 Môn học có thể mở cho nhiều Lớp học cùng học.</li>
              <li>Mỗi Lớp học trong một Học kỳ chỉ có duy nhất 1 Giảng viên phụ trách môn đó.</li>
              <li>
                <strong className="text-amber-800">Lưu ý quan trọng:</strong> Quản trị trường (School Admin) không trực tiếp chấm điểm. Chỉ Giảng viên đúng môn và đúng lớp phụ trách mới được quyền chấm điểm sinh viên.
              </li>
            </ul>
          </div>
        </div>

        {/* VÙNG 2: THẺ THỐNG KÊ (STAT CARDS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Thẻ 1: Tổng Giảng viên (accent: #CBD5E1 - xám) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#CBD5E1] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Tổng Giảng viên</p>
            <p className="text-[32px] font-bold text-[#0F172A] leading-tight mt-2">
              {teachers.length.toLocaleString()}
            </p>
          </div>

          {/* Thẻ 2: Phân công Giảng dạy (accent: #2563EB - xanh dương) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#2563EB] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Phân công Giảng dạy</p>
            <p className="text-[32px] font-bold text-[#2563EB] leading-tight mt-2">
              {assignments.length.toLocaleString()}
            </p>
          </div>

          {/* Thẻ 3: Môn học phụ trách (accent: #F59E0B - cam) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#F59E0B] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Môn học đã phân công</p>
            <p className="text-[32px] font-bold text-[#F59E0B] leading-tight mt-2">
              {uniqueSubjectsCount}
            </p>
          </div>

          {/* Thẻ 4: Lớp học tiếp nhận (accent: #334155 - slate đậm) */}
          <div className="stat-card bg-white border border-[#E2E8F0] border-l-4 border-l-[#334155] rounded-[12px] p-[16px_20px] shadow-sm flex flex-col justify-between">
            <p className="text-[14px] text-[#64748B] font-medium">Lớp học tiếp nhận</p>
            <p className="text-[32px] font-bold text-[#334155] leading-tight mt-2">
              {uniqueClassesCount}
            </p>
          </div>
        </div>

        {/* BẢNG ĐIỀU KHIỂN: QUẢN LÝ ĐỢT CHẤM ĐIỂM THEO HỌC KỲ */}
        <div className="rounded-lg border border-slate-200 border-l-4 border-l-[#1E3A8A] bg-white p-5 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <IconLock className="w-4 h-4 text-[#1E3A8A]" />
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Điều Phối & Quản Lý Đợt Chấm Điểm Theo Học Kỳ
                </h3>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Theo quy chế, chỉ có <strong>duy nhất 1 học kỳ đang học</strong> được mở cho Giảng viên nhập điểm. Các học kỳ còn lại tự động chuyển về trạng thái <strong>Môn học dự kiến</strong> và bị khóa sổ điểm.
              </p>
            </div>

            {/* Thao tác Mở / Khóa */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={lockTargetSemester}
                onChange={(e) => setLockTargetSemester(e.target.value)}
                disabled={lockLoading}
                className="h-[38px] px-3 border border-[#CBD5E1] rounded-md text-xs bg-white text-[#0F172A] font-semibold focus:outline-none focus:border-[#1E3A8A] shadow-2xs cursor-pointer"
              >
                {availableSemesters.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>

              <button
                onClick={() => handleUpdateSemesterLock(false)}
                disabled={lockLoading}
                className="h-[38px] px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-md text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition cursor-pointer"
                title="Mở đợt chấm điểm cho học kỳ này (Chuyển sang Đang học)"
              >
                <IconUnlock className="w-3.5 h-3.5" />
                <span>Mở đợt chấm</span>
              </button>

              <button
                onClick={() => handleUpdateSemesterLock(true)}
                disabled={lockLoading}
                className="h-[38px] px-3.5 py-1.5 bg-slate-700 hover:bg-slate-800 disabled:opacity-50 text-white rounded-md text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition cursor-pointer"
                title="Khóa đợt chấm điểm cho học kỳ này (Chuyển sang Môn học dự kiến)"
              >
                <IconLock className="w-3.5 h-3.5" />
                <span>Khóa đợt chấm</span>
              </button>
            </div>
          </div>
        </div>

        {/* VÙNG 3: BỘ LỌC (FILTER BAR) & TABS */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex space-x-1 p-1 bg-[#F1F5F9] rounded-lg">
              <button
                onClick={() => setActiveTab('assignments')}
                className={`h-[34px] px-3.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'assignments'
                    ? 'bg-white text-[#2563EB] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Danh sách Phân công ({assignments.length})
              </button>
              <button
                onClick={() => setActiveTab('teachers')}
                className={`h-[34px] px-3.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  activeTab === 'teachers'
                    ? 'bg-white text-[#2563EB] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Danh sách Giảng viên ({teachers.length})
              </button>
            </div>

            <button
              onClick={loadAllData}
              title="Làm mới dữ liệu"
              className="h-9 px-3 flex items-center gap-1.5 border border-[#E2E8F0] rounded-lg bg-white text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] transition cursor-pointer"
            >
              <IconRefresh className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>

          {activeTab === 'assignments' ? (
            <FilterBar
              fields={[
                {
                  key: 'searchTerm',
                  label: 'Từ khóa',
                  type: 'text',
                  placeholder: 'Giảng viên, mã GV, môn học, lớp...',
                  colSpan: 'sm:col-span-2',
                },
                {
                  key: 'semester',
                  label: 'Học kỳ',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả học kỳ' },
                    ...availableSemesters.map((s) => ({ value: s, label: s })),
                  ],
                },
                {
                  key: 'lockStatus',
                  label: 'Đợt chấm điểm',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả' },
                    { value: 'OPEN', label: 'Đang mở chấm' },
                    { value: 'LOCKED', label: 'Đã khóa sổ' },
                  ],
                },
                {
                  key: 'progressStatus',
                  label: 'Tiến độ nhập điểm',
                  type: 'select',
                  advanced: true,
                  options: [
                    { value: '', label: 'Tất cả tiến độ' },
                    { value: 'DONE', label: 'Hoàn thành 100%' },
                    { value: 'IN_PROGRESS', label: 'Đang chấm' },
                    { value: 'NOT_STARTED', label: 'Chưa chấm' },
                  ],
                },
                {
                  key: 'facultyName',
                  label: 'Khoa',
                  type: 'select',
                  advanced: true,
                  options: [
                    { value: '', label: 'Tất cả khoa' },
                    ...assignFaculties.map((f) => ({ value: f, label: f })),
                  ],
                },
              ]}
              values={assignFilters}
              onApply={(next) => {
                setAssignFilters(next);
                setFilterSemester(next.semester || '');
              }}
              onReset={() => {
                setAssignFilters(DEFAULT_ASSIGN_FILTERS);
                setFilterSemester('');
              }}
              sortOptions={[
                { value: 'semester:desc', label: 'Học kỳ mới nhất' },
                { value: 'className:asc', label: 'Tên lớp (A → Z)' },
                { value: 'teacherName:asc', label: 'Giảng viên (A → Z)' },
                { value: 'subjectName:asc', label: 'Môn học (A → Z)' },
                { value: 'totalStudents:desc', label: 'Sĩ số cao → thấp' },
              ]}
              sortValue={assignSort}
              onSortChange={(val) => setAssignSort(val)}
              resultCount={filteredAssignments.length}
              totalCount={assignments.length}
              itemLabel="phân công"
            />
          ) : (
            <FilterBar
              fields={[
                {
                  key: 'searchTerm',
                  label: 'Từ khóa',
                  type: 'text',
                  placeholder: 'Mã GV, họ tên, email, SĐT...',
                  colSpan: 'sm:col-span-2',
                },
                {
                  key: 'facultyName',
                  label: 'Khoa / Bộ môn',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả khoa' },
                    ...teacherFaculties.map((f) => ({ value: f, label: f })),
                  ],
                },
                {
                  key: 'academicTitle',
                  label: 'Học vị / Chức danh',
                  type: 'select',
                  options: [
                    { value: '', label: 'Tất cả học vị' },
                    ...academicTitles.map((t) => ({ value: t, label: t })),
                  ],
                },
                {
                  key: 'assignmentStatus',
                  label: 'Tình trạng phân công',
                  type: 'select',
                  advanced: true,
                  options: [
                    { value: '', label: 'Tất cả' },
                    { value: 'ASSIGNED', label: 'Đã có phân công' },
                    { value: 'UNASSIGNED', label: 'Chưa phân công' },
                  ],
                },
              ]}
              values={teacherFilters}
              onApply={(next) => setTeacherFilters(next)}
              onReset={() => setTeacherFilters(DEFAULT_TEACHER_FILTERS)}
              sortOptions={[
                { value: 'teacherCode:asc', label: 'Mã GV (A → Z)' },
                { value: 'fullName:asc', label: 'Họ tên (A → Z)' },
                { value: 'totalAssignments:desc', label: 'Số phân công nhiều → ít' },
              ]}
              sortValue={teacherSort}
              onSortChange={(val) => setTeacherSort(val)}
              resultCount={filteredTeachers.length}
              totalCount={teachers.length}
              itemLabel="giảng viên"
            />
          )}
        </div>

        {/* VÙNG 4: BẢNG DỮ LIỆU (DATA TABLE) */}
        {activeTab === 'assignments' ? (
          /* TAB 1: PHÂN CÔNG GIẢNG DẠY */
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
            <table className="admin-table w-full text-left">
              <thead>
                <tr>
                  <th>Giảng viên phụ trách</th>
                  <th>Môn học</th>
                  <th>Lớp học</th>
                  <th>Học kỳ</th>
                  <th className="text-center">Sĩ số SV</th>
                  <th className="text-center">Đợt Chấm Điểm</th>
                  <th className="text-center">Tiến độ Điểm</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-[#64748B]">
                      Đang tải danh sách phân công giảng dạy...
                    </td>
                  </tr>
                ) : filteredAssignments.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-12 text-center text-[#64748B]">
                      Chưa có phân công giảng dạy nào phù hợp với điều kiện tìm kiếm.
                    </td>
                  </tr>
                ) : (
                  paginatedAssignments.map((a) => {
                    const progressPercent =
                      a.totalStudents > 0 ? Math.round((a.gradedStudents / a.totalStudents) * 100) : 0;
                    return (
                      <tr key={a.id}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#0F172A]">
                            {a.academicTitle ? `${a.academicTitle} ` : ''}
                            {a.teacherName}
                          </div>
                          <div className="text-xs font-mono text-[#2563EB] mt-0.5">
                            {a.teacherCode}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#0F172A]">{a.subjectName}</div>
                          <div className="text-xs text-[#64748B] mt-0.5 flex items-center space-x-2">
                            <span className="font-mono">{a.subjectCode}</span>
                            <span>•</span>
                            <span>{a.credits} tín chỉ</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-blue-50 text-[#2563EB] border border-blue-200">
                            {a.className}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#334155]">{a.semester}</td>
                        <td className="px-4 py-3 text-center font-semibold text-[#0F172A]">
                          {a.totalStudents} SV
                        </td>
                        <td className="px-4 py-3 text-center">
                          {a.isLocked ? (
                            <button
                              onClick={() => handleToggleAssignmentLock(a)}
                              title="Bấm để mở đợt chấm riêng cho phân công này"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 border border-slate-300 hover:border-emerald-300 transition cursor-pointer"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              <span>Đã khóa (Dự kiến)</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleToggleAssignmentLock(a)}
                              title="Bấm để khóa sổ điểm phân công này"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700 border border-emerald-200 hover:border-rose-300 transition cursor-pointer"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span>Đang mở chấm</span>
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="w-28 mx-auto space-y-1">
                            <div className="flex justify-between text-[11px] text-[#64748B]">
                              <span>
                                {a.gradedStudents}/{a.totalStudents}
                              </span>
                              <span className="font-semibold text-[#2563EB]">{progressPercent}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  progressPercent === 100 ? 'bg-[#15803D]' : 'bg-[#2563EB]'
                                }`}
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() =>
                              handleDeleteAssignment(
                                a.id,
                                `${a.teacherName} - ${a.subjectName} (${a.className})`
                              )
                            }
                            className="text-xs text-rose-600 hover:text-rose-800 hover:underline transition font-medium cursor-pointer"
                            title="Hủy phân công này"
                          >
                            Hủy phân công
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            <Pagination
              currentPage={pageAssignments}
              totalPages={totalPagesAssignments}
              totalCount={filteredAssignments.length}
              pageSize={pageSizeAssignments}
              pageSizeOptions={[10, 20, 50, 100]}
              onPageChange={setPageAssignments}
              onPageSizeChange={(newSize) => {
                setPageSizeAssignments(newSize);
                setPageAssignments(1);
              }}
              itemLabel="phân công"
            />
          </div>
        ) : (
          /* TAB 2: DANH SÁCH GIẢNG VIÊN */
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
            <table className="admin-table w-full text-left">
              <thead>
                <tr>
                  <th>Mã GV</th>
                  <th>Họ và tên</th>
                  <th>Học vị / Chức danh</th>
                  <th>Khoa / Bộ môn</th>
                  <th>Thông tin Liên hệ</th>
                  <th className="text-center">Phân công</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-[#64748B]">
                      Đang tải danh sách giảng viên...
                    </td>
                  </tr>
                ) : filteredTeachers.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-12 text-center text-[#64748B]">
                      Chưa có giảng viên nào được khởi tạo trong trường.
                    </td>
                  </tr>
                ) : (
                  paginatedTeachers.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono font-semibold text-[#2563EB]">{t.teacherCode}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#0F172A]">{t.fullName}</div>
                        <span className="inline-block mt-0.5 text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Đang hoạt động
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#334155]">{t.academicTitle || '—'}</td>
                      <td className="px-4 py-3 text-[#334155]">{t.facultyName || '—'}</td>
                      <td className="px-4 py-3">
                        <div className="text-[#334155]">{t.email}</div>
                        {t.phoneNumber && <div className="text-xs text-[#64748B]">{t.phoneNumber}</div>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {t.totalAssignments} lớp/môn
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleOpenAssignForTeacher(t.id)}
                          className="text-xs text-[#2563EB] hover:underline font-semibold transition cursor-pointer"
                        >
                          + Phân công
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <Pagination
              currentPage={pageTeachers}
              totalPages={totalPagesTeachers}
              totalCount={filteredTeachers.length}
              pageSize={pageSizeTeachers}
              pageSizeOptions={[10, 20, 50, 100]}
              onPageChange={setPageTeachers}
              onPageSizeChange={(newSize) => {
                setPageSizeTeachers(newSize);
                setPageTeachers(1);
              }}
              itemLabel="giảng viên"
            />
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: THÊM GIẢNG VIÊN MỚI                             */}
      {/* ========================================================= */}
      <Modal
        isOpen={isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        title="Khởi tạo Tài khoản Giảng viên Mới"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateTeacher} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Mã Giảng viên *</label>
              <input
                type="text"
                required
                placeholder="VD: GV001"
                value={teacherForm.teacherCode}
                onChange={(e) => setTeacherForm({ ...teacherForm, teacherCode: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Học vị / Học hàm</label>
              <select
                value={teacherForm.academicTitle}
                onChange={(e) => setTeacherForm({ ...teacherForm, academicTitle: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              >
                <option value="Giảng viên">Giảng viên</option>
                <option value="Thạc sĩ">Thạc sĩ</option>
                <option value="Tiến sĩ">Tiến sĩ</option>
                <option value="Phó Giáo sư">Phó Giáo sư (PGS)</option>
                <option value="Giáo sư">Giáo sư (GS)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Họ và tên Giảng viên *</label>
            <input
              type="text"
              required
              placeholder="VD: TS. Nguyễn Văn A"
              value={teacherForm.fullName}
              onChange={(e) => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
              className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Email đăng nhập *</label>
              <input
                type="email"
                required
                placeholder="teacher@school.edu.vn"
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Số điện thoại</label>
              <input
                type="text"
                placeholder="0987654321"
                value={teacherForm.phoneNumber}
                onChange={(e) => setTeacherForm({ ...teacherForm, phoneNumber: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Khoa / Bộ môn</label>
              <input
                type="text"
                placeholder="VD: Công nghệ Thông tin"
                value={teacherForm.facultyName}
                onChange={(e) => setTeacherForm({ ...teacherForm, facultyName: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Mật khẩu ban đầu</label>
              <input
                type="text"
                required
                value={teacherForm.temporaryPassword}
                onChange={(e) => setTeacherForm({ ...teacherForm, temporaryPassword: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB] font-mono"
              />
            </div>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
            Hệ thống sẽ gửi thông tin đăng nhập đến email của Giảng viên. Giảng viên sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên.
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setIsTeacherModalOpen(false)}
              className="h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-[#64748B] hover:bg-[#F8FAFC] border border-[#E2E8F0] transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-[40px] px-4 py-2 rounded-lg bg-[#2563EB] text-white hover:bg-blue-700 text-sm font-medium shadow-sm transition cursor-pointer"
            >
              Tạo Giảng viên
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 2: PHÂN CÔNG GIẢNG DẠY (MÔN - LỚP - KỲ)             */}
      {/* ========================================================= */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Phân công Giảng dạy Chuyên môn"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAssignTeaching} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Chọn Giảng viên phụ trách *</label>
            <select
              required
              value={assignForm.teacherId}
              onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}
              className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            >
              <option value="">-- Chọn giảng viên --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.teacherCode}] {t.fullName} {t.academicTitle ? `(${t.academicTitle})` : ''} - {t.facultyName || 'Khoa chung'}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#64748B] mt-1">
              * 1 Giảng viên có thể được phân công dạy nhiều môn học và nhiều lớp.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Chọn Chuyên ngành đào tạo *</label>
            <select
              required
              value={assignForm.majorId}
              onChange={(e) => setAssignForm({ ...assignForm, majorId: e.target.value })}
              className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            >
              <option value="">-- Chọn ngành để tải môn học và lớp --</option>
              {majors.map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.majorCode}] {m.majorName} ({m.facultyName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Chọn Môn học *</label>
              <select
                required
                disabled={!assignForm.majorId || loadingMajorData}
                value={assignForm.subjectId}
                onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB] disabled:opacity-50"
              >
                <option value="">
                  {loadingMajorData ? 'Đang tải...' : '-- Chọn môn học --'}
                </option>
                {majorSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.subjectCode}] {s.subjectName} ({s.credits} TC)
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-[#64748B] mt-1">1 Môn có thể dạy nhiều lớp</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">Chọn Lớp học *</label>
              <select
                required
                disabled={!assignForm.majorId || loadingMajorData}
                value={assignForm.academicClassId}
                onChange={(e) => setAssignForm({ ...assignForm, academicClassId: e.target.value })}
                className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB] disabled:opacity-50"
              >
                <option value="">
                  {loadingMajorData ? 'Đang tải...' : '-- Chọn lớp --'}
                </option>
                {majorClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    Lớp {c.className}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-[#64748B] mt-1">Lớp nhận phân công</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1">Học kỳ giảng dạy *</label>
            <input
              type="text"
              required
              placeholder="VD: HK1 2024-2025"
              value={assignForm.semester}
              onChange={(e) => setAssignForm({ ...assignForm, semester: e.target.value })}
              className="w-full h-[40px] px-3 border border-[#E2E8F0] rounded-lg text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900">
            Sau khi phân công, Giảng viên được chọn sẽ nhìn thấy lớp này trong danh sách phân công và có quyền chấm điểm danh sách sinh viên của lớp.
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setIsAssignModalOpen(false)}
              className="h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-[#64748B] hover:bg-[#F8FAFC] border border-[#E2E8F0] transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-[40px] px-4 py-2 rounded-lg bg-[#2563EB] text-white hover:bg-blue-700 text-sm font-medium shadow-sm transition cursor-pointer"
            >
              Xác nhận Phân công
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TeacherManagement;
