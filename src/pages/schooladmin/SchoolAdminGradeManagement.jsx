import React, { useState, useEffect, useRef, useMemo } from 'react';
import { teacherService } from '../../services/teacherService';
import { useSchool } from '../../hooks/useSchool';
import { Toast } from '../../components/Toast';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesNumberRange, sortItems } from '../../utils/filterHelpers';
import { createPasteExcelDialog } from '../../utils/bangDanExcelHelper';
import { openInAnPreview } from '../../utils/inAnSetup';
import {
  IconChartBar,
  IconCheckCircle,
  IconSave,
  IconRefresh,
  IconBookOpen,
  IconUsers,
  IconAlertTriangle,
  IconLock,
  IconUnlock,
  IconDownload,
  IconUpload,
  IconSearch,
} from '../../components/Icons';

// Hàm tính điểm chữ theo thang điểm tín chỉ Việt Nam
const calculateLetterGrade = (score) => {
  if (score === null || score === undefined || isNaN(score) || score === '') return '';
  const num = parseFloat(score);
  if (num >= 8.5) return 'A';
  if (num >= 8.0) return 'B+';
  if (num >= 7.0) return 'B';
  if (num >= 6.5) return 'C+';
  if (num >= 5.5) return 'C';
  if (num >= 5.0) return 'D+';
  if (num >= 4.0) return 'D';
  return 'F';
};

export const SchoolAdminGradeManagement = () => {
  const { currentSchool } = useSchool();
  const fileInputRef = useRef(null);
  const pasteGradesDialogRef = useRef(null);

  useEffect(() => {
    return () => {
      if (pasteGradesDialogRef.current) {
        pasteGradesDialogRef.current.huy();
        pasteGradesDialogRef.current = null;
      }
    };
  }, []);

  // Dữ liệu phân công & học kỳ
  const [assignments, setAssignments] = useState([]);
  const [loadingAssignments, setLoadingAssignments] = useState(true);
  const [filterSemester, setFilterSemester] = useState('');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');

  // Dữ liệu sinh viên & điểm
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const DEFAULT_GRADE_FILTERS = { searchTerm: '', status: '', letterGrade: '', minScore: '', maxScore: '' };
  const [gradeFilters, setGradeFilters] = useState(DEFAULT_GRADE_FILTERS);
  const [gradeSort, setGradeSort] = useState('studentCode:asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [subjectConfig, setSubjectConfig] = useState({ midtermWeight: 0.4, finalWeight: 0.6, minFinalScore: 3.0 });

  // Quản lý đợt mở học kỳ
  const [actionLoading, setActionLoading] = useState(false);

  // Danh sách các học kỳ chuẩn
  const defaultSemesters = [
    'HK1 2023-2024',
    'HK2 2023-2024',
    'HK1 2024-2025',
    'HK2 2024-2025',
    'HK1 2025-2026',
    'HK2 2025-2026',
  ];

  // 1. Tải danh sách tất cả phân công giảng dạy của trường
  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    setLoadingAssignments(true);
    try {
      const data = await teacherService.getSchoolAssignments('');
      setAssignments(data || []);

      // Xác định danh sách học kỳ có trong hệ thống
      const sems = Array.from(new Set([...defaultSemesters, ...(data || []).map((a) => a.semester).filter(Boolean)]));
      
      // Chọn học kỳ đang mở nếu chưa chọn
      if (!filterSemester) {
        const openItem = (data || []).find((a) => !a.isLocked);
        const defaultSem = openItem ? openItem.semester : sems[0] || 'HK1 2024-2025';
        setFilterSemester(defaultSem);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách phân công:', err);
      setToast({ message: 'Không thể tải dữ liệu phân công giảng dạy.', type: 'error' });
    } finally {
      setLoadingAssignments(false);
    }
  };

  // Lấy danh sách các học kỳ duy nhất
  const availableSemesters = Array.from(
    new Set([...defaultSemesters, ...assignments.map((a) => a.semester).filter(Boolean)])
  );

  // Tìm học kỳ hiện tại đang MỞ (nếu có)
  const openSemesters = Array.from(
    new Set(assignments.filter((a) => !a.isLocked).map((a) => a.semester))
  );

  // Lọc các phân công theo học kỳ đang chọn
  const currentSemesterAssignments = assignments.filter(
    (a) => !filterSemester || a.semester?.toLowerCase() === filterSemester?.toLowerCase()
  );

  // Tự động chọn phân công đầu tiên khi học kỳ thay đổi hoặc khi assignments được tải
  useEffect(() => {
    if (currentSemesterAssignments.length > 0) {
      const stillValid = currentSemesterAssignments.some((a) => String(a.id) === String(selectedAssignmentId));
      if (!stillValid) {
        setSelectedAssignmentId(String(currentSemesterAssignments[0].id));
      }
    } else {
      setSelectedAssignmentId('');
      setStudents([]);
    }
  }, [filterSemester, assignments]);

  // Phân công hiện tại đang được chọn để xem/chấm điểm
  const currentAssignment = assignments.find((a) => String(a.id) === String(selectedAssignmentId));
  const isAssignmentLocked = Boolean(currentAssignment?.isLocked);

  // 2. Tải danh sách sinh viên & điểm khi chọn phân công
  useEffect(() => {
    if (!currentAssignment) {
      setStudents([]);
      return;
    }
    loadStudentsForGrading(currentAssignment);
  }, [selectedAssignmentId]);

  const loadStudentsForGrading = async (assignment) => {
    setLoadingStudents(true);
    try {
      const data = await teacherService.getClassStudentsForGrading(
        assignment.academicClassId,
        assignment.subjectId,
        assignment.semester
      );

      const mWeight = data?.[0]?.midtermWeight !== undefined ? parseFloat(data[0].midtermWeight) : 0.4;
      const fWeight = data?.[0]?.finalWeight !== undefined ? parseFloat(data[0].finalWeight) : 0.6;
      const minScore = data?.[0]?.minFinalScore !== undefined ? parseFloat(data[0].minFinalScore) : 3.0;
      setSubjectConfig({ midtermWeight: mWeight, finalWeight: fWeight, minFinalScore: minScore });

      const formatted = (data || []).map((s) => {
        const midterm = s.midtermScore !== null && s.midtermScore !== undefined ? s.midtermScore : '';
        const final = s.finalScore !== null && s.finalScore !== undefined ? s.finalScore : '';
        const hasBothScores = midterm !== '' && final !== '';
        let calculated = '';
        let letterGrade = '';
        let status = 'Đang học';

        if (hasBothScores) {
          const m = parseFloat(midterm);
          const f = parseFloat(final);
          calculated = Math.round((m * mWeight + f * fWeight) * 10) / 10;
          if (f < minScore) {
            letterGrade = 'F';
            status = 'Không đạt (Điểm liệt)';
          } else {
            letterGrade = calculateLetterGrade(calculated);
            status = calculated >= 4.0 ? 'Đạt' : 'Không đạt';
          }
        }

        return {
          studentId: s.studentId,
          studentCode: s.studentCode,
          fullName: s.fullName,
          className: s.className || assignment.className,
          midtermScore: midterm,
          finalScore: final,
          score: hasBothScores ? calculated : '',
          letterGrade: hasBothScores ? letterGrade : '',
          status: status,
          notes: s.notes || '',
        };
      });

      setStudents(formatted);
      setPage(1);
    } catch (err) {
      console.error('Lỗi tải bảng điểm sinh viên:', err);
      const msg = err.response?.data?.message || 'Không thể tải danh sách sinh viên của lớp.';
      setToast({ message: msg, type: 'error' });
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  // 3. Xử lý MỞ hoặc KHÓA đợt chấm điểm cho học kỳ
  const handleToggleSemesterLock = async (semester, shouldLock) => {
    const actionName = shouldLock ? 'KHÓA đợt chấm điểm (chuyển thành Môn dự kiến)' : 'MỞ ĐỢT CHẤM ĐIỂM';
    const confirmMsg = shouldLock
      ? `Bạn có chắc chắn muốn KHÓA đợt chấm điểm học kỳ ${semester}? Giảng viên và Quản trị viên sẽ không thể nhập điểm cho học kỳ này.`
      : `Bạn có muốn MỞ ĐỢT CHẤM ĐIỂM cho học kỳ ${semester}?\n\nTheo quy chế, hệ thống sẽ tự động khóa các học kỳ khác để chỉ duy nhất học kỳ ${semester} là học kỳ đang học/chấm điểm.`;

    if (!window.confirm(confirmMsg)) return;

    setActionLoading(true);
    try {
      if (!shouldLock) {
        // Nếu MỞ: Khóa tất cả các học kỳ khác trước để đảm bảo chỉ có 1 kỳ đang học
        const otherSemesters = availableSemesters.filter((s) => s.toLowerCase() !== semester.toLowerCase());
        for (const other of otherSemesters) {
          try {
            await teacherService.updateSemesterLockStatus({
              semester: other,
              isLocked: true,
            });
          } catch (e) {
            // bỏ qua nếu kỳ không có phân công
          }
        }
      }

      // Cập nhật trạng thái kỳ mục tiêu
      await teacherService.updateSemesterLockStatus({
        semester: semester,
        isLocked: shouldLock,
      });

      setToast({
        message: shouldLock
          ? `Đã khóa đợt chấm điểm học kỳ ${semester} thành công.`
          : `Đã mở đợt chấm điểm cho học kỳ ${semester}! Quản trị viên và giảng viên hiện có thể chấm điểm.`,
        type: 'success',
      });

      await loadAssignments();
    } catch (err) {
      console.error('Lỗi cập nhật đợt chấm:', err);
      const msg = err.response?.data?.message || 'Không thể cập nhật đợt chấm điểm.';
      setToast({ message: msg, type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Thay đổi điểm trực tiếp trên bảng
  const handleGradeChange = (studentId, field, value) => {
    if (isAssignmentLocked) return; // Nếu bị khóa thì không cho sửa

    let val = value;
    if (val !== '') {
      const num = parseFloat(val);
      if (isNaN(num)) return;
      if (num < 0) val = '0';
      if (num > 10) val = '10';
    }

    setStudents((prev) =>
      prev.map((s) => {
        if (s.studentId !== studentId) return s;

        const updated = { ...s, [field]: val };
        const m = updated.midtermScore !== '' ? parseFloat(updated.midtermScore) : null;
        const f = updated.finalScore !== '' ? parseFloat(updated.finalScore) : null;

        if (m !== null && f !== null) {
          const calc = Math.round((m * subjectConfig.midtermWeight + f * subjectConfig.finalWeight) * 10) / 10;
          updated.score = calc;

          if (f < subjectConfig.minFinalScore) {
            updated.letterGrade = 'F';
            updated.status = 'Không đạt (Điểm liệt)';
          } else {
            updated.letterGrade = calculateLetterGrade(calc);
            updated.status = calc >= 4.0 ? 'Đạt' : 'Không đạt';
          }
        } else {
          updated.score = '';
          updated.letterGrade = '';
          updated.status = 'Đang học';
        }

        return updated;
      })
    );
  };

  // 5. Lưu bảng điểm lên backend
  const handleSaveGrades = async () => {
    if (!currentAssignment) {
      setToast({ message: 'Vui lòng chọn lớp học và môn học.', type: 'error' });
      return;
    }

    if (isAssignmentLocked) {
      setToast({
        message: 'Học kỳ này đang bị khóa đợt chấm điểm (Môn học dự kiến). Vui lòng mở đợt chấm điểm trước khi lưu!',
        type: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        academicClassId: currentAssignment.academicClassId,
        subjectId: currentAssignment.subjectId,
        semester: currentAssignment.semester,
        grades: students.map((s) => ({
          studentId: s.studentId,
          midtermScore: s.midtermScore !== '' ? parseFloat(s.midtermScore) : null,
          finalScore: s.finalScore !== '' ? parseFloat(s.finalScore) : null,
          score: s.score !== '' ? parseFloat(s.score) : 0,
          notes: s.notes || '',
        })),
      };

      await teacherService.submitClassGrades(payload);
      setToast({
        message: `Quản trị viên đã lưu thành công bảng điểm cho lớp ${currentAssignment.className} - môn ${currentAssignment.subjectName}!`,
        type: 'success',
      });

      loadAssignments();
    } catch (err) {
      console.error('Lỗi lưu bảng điểm:', err);
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi lưu bảng điểm.';
      setToast({ message: msg, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // 6. Xem trước / In / Xuất Excel chuẩn NĐ 30 (InAn)
  const handleExportExcel = async () => {
    if (!selectedAssignmentId || !currentAssignment) return;
    try {
      await openInAnPreview(
        'SAM/BangDiemLop',
        {
          className: currentAssignment.className,
          subjectCode: currentAssignment.subjectCode,
          subjectName: currentAssignment.subjectName,
          semester: currentAssignment.semester,
          teacherName: currentAssignment.teacherName || '',
          weightLabel: `${Math.round(subjectConfig.midtermWeight * 100)}% QT - ${Math.round(subjectConfig.finalWeight * 100)}% CK`,
          students,
        },
        currentSchool
      );
    } catch (err) {
      setToast({ message: 'Lỗi mở cửa sổ In / Xuất Excel: ' + (err.message || ''), type: 'error' });
    }
  };

  // 6a. Dán bảng điểm trực tiếp từ Excel (BangDanExcel)
  const handleOpenPasteGradesExcel = () => {
    if (!currentAssignment) {
      setToast({ message: 'Vui lòng chọn lớp học và môn học trước.', type: 'error' });
      return;
    }
    if (isAssignmentLocked) {
      setToast({ message: 'Học kỳ này đang bị khóa đợt chấm điểm, không thể nhập điểm.', type: 'error' });
      return;
    }
    try {
      if (pasteGradesDialogRef.current) {
        pasteGradesDialogRef.current.huy();
        pasteGradesDialogRef.current = null;
      }

      const studentByCode = new Map(
        students.map((s) => [String(s.studentCode || '').trim().toLowerCase(), s])
      );
      const parseScore = (v) => {
        if (v === '' || v === null || v === undefined) return null;
        const normalized = String(v).trim().replace(',', '.');
        if (!/^-?\d+(\.\d+)?$/.test(normalized)) return NaN;
        return Number(normalized);
      };
      const validateScore = (v) => {
        const n = parseScore(v);
        if (Number.isNaN(n) || n < 0 || n > 10) return 'Điểm phải là số từ 0 đến 10.';
        return '';
      };

      const dialog = createPasteExcelDialog({
        tieuDe: `Dán điểm từ Excel — Lớp ${currentAssignment.className} (${currentAssignment.subjectCode})`,
        ghiChu:
          'Copy các cột [MSSV | Họ tên (tuỳ chọn) | Điểm quá trình | Điểm cuối kỳ | Ghi chú] từ Excel rồi Ctrl+V vào ô đầu tiên.',
        cot: [
          {
            truong: 'studentCode',
            tieuDe: 'MSSV',
            rong: 140,
            batBuoc: true,
            khongTrung: true,
            tenKhac: ['Mã SV', 'Mã sinh viên', 'Ma sv'],
            danhSach: students.map((s) => s.studentCode),
          },
          {
            truong: 'fullName',
            tieuDe: 'Họ và tên (tham chiếu)',
            rong: 190,
            tenKhac: ['Họ tên', 'Tên sinh viên'],
          },
          {
            truong: 'midtermScore',
            tieuDe: `Điểm QT (${Math.round(subjectConfig.midtermWeight * 100)}%)`,
            rong: 120,
            tenKhac: ['Điểm quá trình', 'QT', 'Điểm GK', 'Giữa kỳ'],
            kiemTra: validateScore,
          },
          {
            truong: 'finalScore',
            tieuDe: `Điểm CK (${Math.round(subjectConfig.finalWeight * 100)}%)`,
            rong: 120,
            tenKhac: ['Điểm cuối kỳ', 'CK', 'Điểm thi', 'Cuối kỳ'],
            kiemTra: validateScore,
          },
          {
            truong: 'notes',
            tieuDe: 'Ghi chú',
            tenKhac: ['Note', 'Nhận xét'],
          },
        ],
        kiemTra: async (dsDong, bang) => {
          dsDong.forEach((r) => {
            const key = String(r.studentCode || '').trim().toLowerCase();
            if (key && !studentByCode.has(key)) {
              bang.danhDauLoi(
                r._dong,
                'studentCode',
                `MSSV "${r.studentCode}" không có trong danh sách lớp ${currentAssignment.className}.`,
                false
              );
            }
          });
        },
        luu: async (dsDong, tienDo) => {
          tienDo(25);
          const gradesPayload = [];
          dsDong.forEach((d) => {
            const sv = studentByCode.get(String(d.duLieu.studentCode || '').trim().toLowerCase());
            if (!sv) return;
            const m = parseScore(d.duLieu.midtermScore);
            const f = parseScore(d.duLieu.finalScore);
            const finalM = m !== null ? m : (sv.midtermScore !== '' ? parseFloat(sv.midtermScore) : null);
            const finalF = f !== null ? f : (sv.finalScore !== '' ? parseFloat(sv.finalScore) : null);
            const total =
              finalM !== null && finalF !== null
                ? Math.round((finalM * subjectConfig.midtermWeight + finalF * subjectConfig.finalWeight) * 10) / 10
                : 0;
            gradesPayload.push({
              studentId: sv.studentId,
              midtermScore: finalM,
              finalScore: finalF,
              score: total,
              notes: d.duLieu.notes || sv.notes || '',
            });
          });

          try {
            await teacherService.submitClassGrades({
              academicClassId: currentAssignment.academicClassId,
              subjectId: currentAssignment.subjectId,
              semester: currentAssignment.semester,
              grades: gradesPayload,
            });
            tienDo(100);
            loadStudentsForGrading(currentAssignment);
            return { daLuu: dsDong.map((d) => d.dong), loi: [] };
          } catch (err) {
            const msg = err.response?.data?.message || 'Không thể lưu bảng điểm từ Excel.';
            setToast({ message: msg, type: 'error' });
            return { daLuu: [], loi: [{ dong: dsDong[0]?.dong || 1, truong: 'studentCode', thongBao: msg }], loiChung: true };
          }
        },
        thongBaoNgoai: (loai, noiDung) => {
          const mappedType =
            loai === 'thanhCong' ? 'success' : loai === 'loi' ? 'error' : loai === 'canhBao' ? 'warning' : 'info';
          setToast({ message: noiDung, type: mappedType });
        },
      });

      pasteGradesDialogRef.current = dialog;
      dialog.mo();
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở bảng dán điểm Excel.', type: 'error' });
    }
  };

  // 6b. Tải file Excel mẫu để nhập điểm
  const handleDownloadGradeTemplate = async () => {
    if (!selectedAssignmentId) return;
    try {
      setToast({ message: 'Đang tạo file mẫu nhập điểm...', type: 'info' });
      const blob = await teacherService.downloadGradeImportTemplate(selectedAssignmentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MauNhapDiem_${currentAssignment?.className || 'Lop'}_${currentAssignment?.subjectCode || 'Mon'}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setToast({ message: 'Đã tải xuống file Excel mẫu nhập điểm thành công!', type: 'success' });
    } catch (err) {
      setToast({ message: 'Lỗi tải file mẫu: ' + (err.response?.data?.message || err.message), type: 'error' });
    }
  };

  // 7. Nhập từ file Excel
  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedAssignmentId) return;

    if (isAssignmentLocked) {
      setToast({ message: 'Học kỳ này đang bị khóa đợt chấm điểm, không thể nhập file Excel.', type: 'error' });
      return;
    }

    try {
      setToast({ message: 'Đang xử lý đọc file Excel...', type: 'info' });
      const res = await teacherService.importGradesFromExcel(selectedAssignmentId, file);
      setToast({ message: res?.message || 'Nhập bảng điểm từ Excel thành công!', type: 'success' });
      loadStudentsForGrading(currentAssignment);
    } catch (err) {
      const msg = err.response?.data?.message || 'Lỗi đọc file Excel.';
      setToast({ message: msg, type: 'error' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Lọc sinh viên theo đa điều kiện
  const filteredStudents = useMemo(() => {
    const matched = students.filter((s) => {
      if (!matchesKeyword([s.studentCode, s.fullName, s.notes], gradeFilters.searchTerm)) return false;
      if (gradeFilters.status) {
        if (gradeFilters.status === 'UNGRADED' && s.score !== '') return false;
        if (gradeFilters.status === 'PASS' && s.status !== 'Đạt') return false;
        if (gradeFilters.status === 'FAIL' && !s.status?.startsWith('Không đạt')) return false;
        if (gradeFilters.status === 'FAIL_FINAL' && s.status !== 'Không đạt (Điểm liệt)') return false;
      }
      if (gradeFilters.letterGrade && s.letterGrade !== gradeFilters.letterGrade) return false;
      if (!matchesNumberRange(s.score, gradeFilters.minScore, gradeFilters.maxScore)) return false;
      return true;
    });

    return sortItems(matched, gradeSort, {
      studentCode: (s) => s.studentCode || '',
      fullName: (s) => s.fullName || '',
      score: (s) => (s.score === '' ? -1 : Number(s.score)),
    });
  }, [students, gradeFilters, gradeSort]);

  // Phân trang
  const totalStudents = filteredStudents.length;
  const totalPages = Math.ceil(totalStudents / pageSize) || 1;
  const pagedStudents = filteredStudents.slice((page - 1) * pageSize, page * pageSize);

  // Thống kê nhanh
  const gradedCount = students.filter((s) => s.midtermScore !== '' || s.finalScore !== '').length;
  const passedCount = students.filter((s) => s.status === 'Đạt').length;
  const failedCount = students.filter((s) => s.status?.startsWith('Không đạt')).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Toast thông báo */}
      {toast.message && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
      )}

      {/* Header Trang */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <IconChartBar className="w-7 h-7 text-teal-600" />
            Quản Lý Điểm & Đợt Học Kỳ
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý đợt mở học kỳ, kiểm soát phân quyền chấm điểm và nhập bảng điểm trực tiếp cho tất cả lớp học trong trường
          </p>
        </div>

        {/* Trạng thái học kỳ đang mở toàn trường */}
        <div className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500">Học kỳ đang mở chấm:</span>
          {openSemesters.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {openSemesters.join(', ')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
              <IconLock className="w-3.5 h-3.5" />
              Tất cả đang khóa
            </span>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* PHẦN 1: BẢNG ĐIỀU KHIỂN QUẢN LÝ ĐỢT MỞ HỌC KỲ */}
      {/* ============================================================ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
              Đợt Mở Học Kỳ & Quyền Chấm Điểm
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Quy tắc hệ thống: Chỉ có 01 học kỳ được mở để học và chấm điểm. Các học kỳ còn lại là môn học dự kiến.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadAssignments()}
              disabled={loadingAssignments}
              className="p-2 text-slate-500 hover:text-teal-600 hover:bg-slate-50 rounded-lg border border-slate-200 transition-colors"
              title="Làm mới dữ liệu"
            >
              <IconRefresh className={`w-4 h-4 ${loadingAssignments ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Danh sách các học kỳ dạng Pills/Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {availableSemesters.map((sem) => {
            const semAssignments = assignments.filter((a) => a.semester?.toLowerCase() === sem.toLowerCase());
            const total = semAssignments.length;
            const isOpen = total > 0 && semAssignments.some((a) => !a.isLocked);
            const isSelected = filterSemester.toLowerCase() === sem.toLowerCase();

            return (
              <div
                key={sem}
                onClick={() => setFilterSemester(sem)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-teal-500 bg-teal-50/40 ring-2 ring-teal-500/20'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-slate-800">{sem}</span>
                    {isOpen ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-300 flex items-center gap-1">
                        <IconUnlock className="w-2.5 h-2.5" />
                        Đang mở chấm
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-200 text-slate-600 border border-slate-300 flex items-center gap-1">
                        <IconLock className="w-2.5 h-2.5" />
                        Đã khóa / Dự kiến
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {total > 0 ? `${total} môn học được phân công` : 'Chưa có phân công môn'}
                  </p>
                </div>

                {/* Nút thao tác nhanh cho từng kỳ */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60">
                  {isOpen ? (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSemesterLock(sem, true);
                      }}
                      className="w-full py-1 px-2 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <IconLock className="w-3 h-3" />
                      Khóa đợt chấm
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSemesterLock(sem, false);
                      }}
                      className="w-full py-1 px-2 rounded-lg text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <IconUnlock className="w-3 h-3" />
                      Mở đợt chấm kỳ này
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* PHẦN 2: CHỌN MÔN & LỚP ĐỂ CHẤM ĐIỂM */}
      {/* ============================================================ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            {/* Dropdown Học kỳ */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">1. Học kỳ:</label>
              <select
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-teal-500 font-medium"
              >
                {availableSemesters.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem} {openSemesters.includes(sem) ? '— Đang mở chấm' : '— Đã khóa / Môn dự kiến'}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropdown Lớp & Môn học */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">2. Lớp & Môn học:</label>
              <select
                value={selectedAssignmentId}
                onChange={(e) => setSelectedAssignmentId(e.target.value)}
                disabled={currentSemesterAssignments.length === 0}
                className="w-full h-10 px-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-teal-500 font-medium disabled:opacity-60"
              >
                {currentSemesterAssignments.length === 0 ? (
                  <option value="">-- Kỳ này chưa có phân công môn học --</option>
                ) : (
                  currentSemesterAssignments.map((a) => (
                    <option key={a.id} value={a.id}>
                      [{a.className}] {a.subjectName} ({a.subjectCode}) - GV: {a.teacherName || 'Chưa phân công'} ({a.isLocked ? 'Khóa' : 'Mở'})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Quick Actions: Template, Import & Export Excel */}
          <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImportExcel}
              accept=".xlsx,.xls"
              className="hidden"
            />
            <button
              onClick={handleDownloadGradeTemplate}
              disabled={!selectedAssignmentId}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Tải file Excel mẫu có sẵn danh sách sinh viên của lớp để nhập điểm"
            >
              <IconDownload className="w-3.5 h-3.5 text-blue-600" />
              <span>Tải file mẫu</span>
            </button>

            <button
              onClick={handleOpenPasteGradesExcel}
              disabled={isAssignmentLocked || !selectedAssignmentId || students.length === 0}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-blue-300 bg-blue-50/80 text-[#1E3A8A] hover:bg-blue-100 transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Copy điểm từ Excel rồi dán trực tiếp bằng Ctrl+V"
            >
              <IconUpload className="w-3.5 h-3.5 text-[#1E3A8A]" />
              <span>Dán điểm Excel</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isAssignmentLocked || !selectedAssignmentId}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Nhập điểm từ file Excel (.xlsx)"
            >
              <IconUpload className="w-3.5 h-3.5 text-slate-500" />
              <span>Nhập file Excel</span>
            </button>

            <button
              onClick={handleExportExcel}
              disabled={!selectedAssignmentId}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Xem trước, in PDF và xuất bảng điểm ra Excel (.xlsx) chuẩn NĐ 30"
            >
              <IconDownload className="w-3.5 h-3.5 text-emerald-600" />
              <span>In / Xuất Excel</span>
            </button>

            <button
              onClick={handleSaveGrades}
              disabled={saving || isAssignmentLocked || !selectedAssignmentId}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-md shadow-teal-600/20 transition-all flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <IconSave className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu bảng điểm'}</span>
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* BANNER THÔNG BÁO QUYỀN CHẤM ĐIỂM (THEO YÊU CẦU CỦA USER) */}
        {/* ============================================================ */}
        {isAssignmentLocked ? (
          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 border-l-4 border-l-amber-600 text-amber-900 flex items-start gap-3">
            <IconAlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Đợt chấm điểm đang khóa (Môn học dự kiến)
              </p>
              <p className="text-xs text-amber-800 leading-relaxed">
                Học kỳ <strong>{filterSemester}</strong> hiện đang bị khóa đợt chấm điểm. Theo quy chế học vụ, Quản trị viên và Giảng viên <strong>chỉ được phép nhập hoặc chỉnh sửa điểm khi đợt chấm điểm của học kỳ này được mở</strong>.
              </p>
              <p className="text-xs text-amber-900 font-medium pt-0.5">
                Để chấm điểm, vui lòng bấm nút <strong>"Mở đợt chấm kỳ này"</strong> ở bảng điều khiển phía trên.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 border-l-4 border-l-emerald-700 text-emerald-900 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <IconCheckCircle className="w-4 h-4 text-emerald-700 shrink-0" />
              <p className="text-xs font-medium text-emerald-900">
                <strong>Đợt chấm điểm đang mở</strong> — Quản trị viên và giảng viên có toàn quyền nhập, tính toán tự động và lưu bảng điểm cho môn học này.
              </p>
            </div>
            <span className="text-[11px] font-bold text-emerald-800 bg-white px-2.5 py-0.5 rounded border border-emerald-200">
              Đang học
            </span>
          </div>
        )}

        {/* Thông tin chi tiết môn học */}
        {currentAssignment && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Môn học:</span>
              <span className="font-semibold text-slate-800">
                {currentAssignment.subjectName} ({currentAssignment.subjectCode})
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Lớp & Tín chỉ:</span>
              <span className="font-semibold text-slate-800">
                {currentAssignment.className} • {currentAssignment.credits} TC
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Giảng viên:</span>
              <span className="font-semibold text-slate-800">
                {currentAssignment.teacherName || 'Chưa phân công'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Trọng số điểm:</span>
              <span className="font-semibold text-teal-700">
                GK: {(subjectConfig.midtermWeight * 100).toFixed(0)}% • CK: {(subjectConfig.finalWeight * 100).toFixed(0)}% (Liệt &lt; {subjectConfig.minFinalScore})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* PHẦN 3: BẢNG NHẬP ĐIỂM SINH VIÊN */}
      {/* ============================================================ */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Thanh tìm kiếm & thống kê */}
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-700">Bảng điểm sinh viên trong lớp</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                Tổng: <strong>{students.length}</strong> SV
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 font-medium border border-teal-100">
                Đã nhập: <strong>{gradedCount}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-medium border border-emerald-100">
                Đạt: <strong>{passedCount}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-medium border border-rose-100">
                Không đạt: <strong>{failedCount}</strong>
              </span>
            </div>
          </div>

          <FilterBar
            fields={[
              {
                key: 'searchTerm',
                label: 'Từ khóa',
                type: 'text',
                placeholder: 'Mã SV, họ và tên...',
                colSpan: 'sm:col-span-2',
              },
              {
                key: 'status',
                label: 'Trạng thái kết quả',
                type: 'select',
                options: [
                  { value: '', label: 'Tất cả trạng thái' },
                  { value: 'PASS', label: 'Đạt' },
                  { value: 'FAIL', label: 'Không đạt (gồm điểm liệt)' },
                  { value: 'FAIL_FINAL', label: 'Không đạt (Điểm liệt)' },
                  { value: 'UNGRADED', label: 'Chưa nhập đủ điểm' },
                ],
              },
              {
                key: 'letterGrade',
                label: 'Điểm chữ',
                type: 'select',
                options: [
                  { value: '', label: 'Tất cả điểm chữ' },
                  ...['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'].map((g) => ({ value: g, label: `Điểm ${g}` })),
                ],
              },
              { key: 'minScore', label: 'Điểm tổng kết từ', type: 'number', min: 0, max: 10, step: 0.1, placeholder: '0.0', advanced: true },
              { key: 'maxScore', label: 'Điểm tổng kết đến', type: 'number', min: 0, max: 10, step: 0.1, placeholder: '10.0', advanced: true },
            ]}
            values={gradeFilters}
            onApply={(next) => {
              setGradeFilters(next);
              setPage(1);
            }}
            onReset={() => {
              setGradeFilters(DEFAULT_GRADE_FILTERS);
              setPage(1);
            }}
            sortOptions={[
              { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
              { value: 'fullName:asc', label: 'Họ tên (A → Z)' },
              { value: 'score:desc', label: 'Điểm cao → thấp' },
              { value: 'score:asc', label: 'Điểm thấp → cao' },
            ]}
            sortValue={gradeSort}
            onSortChange={(val) => {
              setGradeSort(val);
              setPage(1);
            }}
            resultCount={filteredStudents.length}
            totalCount={students.length}
            itemLabel="sinh viên"
          />
        </div>

        {/* Table bảng điểm */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3 text-center w-12">STT</th>
                <th className="py-3 px-4">Mã SV</th>
                <th className="py-3 px-4">Họ và Tên</th>
                <th className="py-3 px-3 text-center w-28">
                  Quá trình ({(subjectConfig.midtermWeight * 100).toFixed(0)}%)
                </th>
                <th className="py-3 px-3 text-center w-28">
                  Cuối kỳ ({(subjectConfig.finalWeight * 100).toFixed(0)}%)
                </th>
                <th className="py-3 px-3 text-center w-24">Tổng kết</th>
                <th className="py-3 px-3 text-center w-20">Điểm chữ</th>
                <th className="py-3 px-3 text-center w-36">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingStudents ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <span className="inline-block w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mb-2" />
                    <p>Đang tải danh sách sinh viên...</p>
                  </td>
                </tr>
              ) : pagedStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    {currentAssignment ? 'Không tìm thấy sinh viên nào trong lớp này.' : 'Vui lòng chọn môn học và lớp để hiển thị bảng điểm.'}
                  </td>
                </tr>
              ) : (
                pagedStudents.map((s, index) => {
                  const globalIdx = (page - 1) * pageSize + index + 1;
                  const isFail = s.status?.startsWith('Không đạt');
                  const isPass = s.status === 'Đạt';

                  return (
                    <tr
                      key={s.studentId}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isAssignmentLocked ? 'opacity-90' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center text-slate-400 font-medium">{globalIdx}</td>
                      <td className="py-3 px-4 font-bold text-slate-700">{s.studentCode}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.fullName}</td>

                      {/* Ô nhập Điểm Quá Trình */}
                      <td className="py-2 px-3 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          placeholder="—"
                          value={s.midtermScore}
                          onChange={(e) => handleGradeChange(s.studentId, 'midtermScore', e.target.value)}
                          disabled={isAssignmentLocked}
                          className="w-20 h-8 text-center text-xs font-bold rounded-lg border border-slate-200 bg-white focus:bg-teal-50/30 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed mx-auto transition-colors"
                        />
                      </td>

                      {/* Ô nhập Điểm Cuối Kỳ */}
                      <td className="py-2 px-3 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          placeholder="—"
                          value={s.finalScore}
                          onChange={(e) => handleGradeChange(s.studentId, 'finalScore', e.target.value)}
                          disabled={isAssignmentLocked}
                          className="w-20 h-8 text-center text-xs font-bold rounded-lg border border-slate-200 bg-white focus:bg-teal-50/30 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed mx-auto transition-colors"
                        />
                      </td>

                      {/* Điểm tổng kết hệ 10 (Tính tự động) */}
                      <td className="py-3 px-3 text-center font-bold text-slate-800">
                        {s.score !== '' ? (
                          <span className={isFail ? 'text-rose-600' : 'text-slate-900'}>
                            {typeof s.score === 'number' ? s.score.toFixed(1) : s.score}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Điểm chữ */}
                      <td className="py-3 px-3 text-center">
                        {s.letterGrade ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md font-bold text-xs ${
                              s.letterGrade === 'F'
                                ? 'bg-rose-100 text-rose-700'
                                : s.letterGrade.startsWith('A')
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-teal-100 text-teal-800'
                            }`}
                          >
                            {s.letterGrade}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Trạng thái */}
                      <td className="py-3 px-3 text-center">
                        {isPass ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                            <IconCheckCircle className="w-3 h-3" />
                            Đạt
                          </span>
                        ) : isFail ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                            <IconAlertTriangle className="w-3 h-3" />
                            {s.status}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Đang học</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang */}
        {totalStudents > 0 && (
          <div className="p-4 border-t border-slate-100">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
              totalCount={totalStudents}
              pageSize={pageSize}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(1);
              }}
              itemLabel="sinh viên"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default SchoolAdminGradeManagement;
