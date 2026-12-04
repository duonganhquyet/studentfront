import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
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
  IconDownload,
  IconUpload,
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

export const TeacherGradeEntry = () => {
  const { currentSchool } = useSchool();
  const location = useLocation();
  const navState = location.state || {};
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

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [students, setStudents] = useState([]);
  const [loadingAssignments, setLoadingAssignments] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const DEFAULT_GRADE_FILTERS = { searchTerm: '', status: '', letterGrade: '', minScore: '', maxScore: '' };
  const [gradeFilters, setGradeFilters] = useState(DEFAULT_GRADE_FILTERS);
  const [gradeSort, setGradeSort] = useState('studentCode:asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [subjectConfig, setSubjectConfig] = useState({ midtermWeight: 0.4, finalWeight: 0.6, minFinalScore: 3.0 });

  // Tải danh sách phân công của Giảng viên
  useEffect(() => {
    loadMyAssignments();
  }, []);

  const loadMyAssignments = async () => {
    setLoadingAssignments(true);
    try {
      const data = await teacherService.getMyAssignments();
      setAssignments(data || []);

      // Nếu được chuyển sang từ Dashboard với state sẵn
      if (navState.selectedClassId && navState.selectedSubjectId) {
        const found = (data || []).find(
          (a) =>
            a.academicClassId === navState.selectedClassId &&
            a.subjectId === navState.selectedSubjectId &&
            (!navState.selectedSemester || a.semester === navState.selectedSemester)
        );
        if (found) {
          setSelectedAssignmentId(String(found.id));
        } else if (data && data.length > 0) {
          setSelectedAssignmentId(String(data[0].id));
        }
      } else if (data && data.length > 0) {
        setSelectedAssignmentId(String(data[0].id));
      }
    } catch (err) {
      console.error('Lỗi tải danh sách phân công:', err);
      setToast({ message: 'Không thể tải danh sách môn & lớp được phân công.', type: 'error' });
    } finally {
      setLoadingAssignments(false);
    }
  };

  // Tải danh sách SV khi chọn 1 phân công (Lớp & Môn & Học kỳ)
  useEffect(() => {
    if (!selectedAssignmentId) {
      setStudents([]);
      return;
    }

    const currentAssignment = assignments.find((a) => String(a.id) === String(selectedAssignmentId));
    if (currentAssignment) {
      loadStudentsForGrading(currentAssignment);
    }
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

      // Định dạng sẵn dữ liệu để người dùng nhập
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
    } catch (err) {
      const msg = err.response?.data?.message || 'Không thể tải danh sách sinh viên của lớp.';
      setToast({ message: msg, type: 'error' });
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  // Thay đổi điểm của 1 sinh viên trong state (dùng studentId để độc lập với phân trang)
  const handleScoreChange = (studentId, field, value) => {
    if (value !== '' && (isNaN(value) || parseFloat(value) < 0 || parseFloat(value) > 10)) {
      return; // Chỉ chấp nhận số từ 0 đến 10
    }

    setStudents((prev) => {
      return prev.map((item) => {
        if (item.studentId !== studentId) return item;

        const updatedItem = { ...item, [field]: value };
        const m = updatedItem.midtermScore !== '' ? parseFloat(updatedItem.midtermScore) : null;
        const f = updatedItem.finalScore !== '' ? parseFloat(updatedItem.finalScore) : null;

        if (m !== null && f !== null) {
          const total = Math.round((m * subjectConfig.midtermWeight + f * subjectConfig.finalWeight) * 10) / 10;
          updatedItem.score = total;
          if (f < subjectConfig.minFinalScore) {
            updatedItem.letterGrade = 'F';
            updatedItem.status = 'Không đạt (Điểm liệt)';
          } else {
            updatedItem.letterGrade = calculateLetterGrade(total);
            updatedItem.status = total >= 4.0 ? 'Đạt' : 'Không đạt';
          }
        } else {
          updatedItem.score = '';
          updatedItem.letterGrade = '';
          updatedItem.status = 'Đang học';
        }

        return updatedItem;
      });
    });
  };

  // Nộp bảng điểm lên Backend
  const handleSaveGrades = async () => {
    const currentAssignment = assignments.find((a) => String(a.id) === String(selectedAssignmentId));
    if (!currentAssignment) {
      setToast({ message: 'Vui lòng chọn lớp học và môn học.', type: 'error' });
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
        message: `Đã lưu thành công bảng điểm cho lớp ${currentAssignment.className} - môn ${currentAssignment.subjectName}!`,
        type: 'success',
      });

      // Cập nhật lại thông tin phân công
      loadMyAssignments();
    } catch (err) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi nộp bảng điểm.';
      setToast({ message: msg, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const currentAssignment = assignments.find((a) => String(a.id) === String(selectedAssignmentId));
  const isAssignmentLocked = Boolean(currentAssignment?.isLocked);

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

  // Dán bảng điểm trực tiếp từ Excel (BangDanExcel)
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

  const handleDownloadGradeTemplate = async () => {
    if (!selectedAssignmentId) return;
    try {
      setToast({ message: 'Đang tạo file Excel mẫu nhập điểm...', type: 'info' });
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

  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedAssignmentId) return;
    try {
      setSaving(true);
      const res = await teacherService.importGradesFromExcel(selectedAssignmentId, file);
      setToast({ message: res.message || 'Nhập bảng điểm từ Excel thành công!', type: 'success' });
      if (currentAssignment) {
        await loadStudentsForGrading(currentAssignment);
      }
    } catch (err) {
      setToast({ message: 'Lỗi nhập Excel: ' + (err.response?.data?.message || err.message), type: 'error' });
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  // Thống kê nhanh bảng điểm
  const gradedCount = students.filter((s) => s.score !== '' && s.score !== null && !isNaN(s.score)).length;
  const passedCount = students.filter((s) => s.status === 'Đạt').length;
  const avgScore =
    gradedCount > 0
      ? (
          students
            .filter((s) => s.score !== '' && s.score !== null && !isNaN(s.score))
            .reduce((sum, s) => sum + parseFloat(s.score), 0) / gradedCount
        ).toFixed(2)
      : '0.00';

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

  useEffect(() => {
    setPage(1);
  }, [gradeFilters, gradeSort, selectedAssignmentId]);

  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1;
  const paginatedStudents = filteredStudents.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Input file ẩn cho Import Excel */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImportExcel}
        accept=".xlsx,.xls"
        className="hidden"
      />

      {/* Header & Assignment Selector */}
      <div className="bg-surface p-6 rounded-2xl border border-border space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <IconChartBar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-ink">Nhập Điểm Theo Lớp Phụ Trách</h1>
              <p className="text-xs text-ink-muted mt-0.5">
                Chấm điểm quá trình ({Math.round(subjectConfig.midtermWeight * 100)}%) và thi kết thúc môn ({Math.round(subjectConfig.finalWeight * 100)}%) cho sinh viên lớp phân công.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Nút Tải file mẫu */}
            <button
              onClick={handleDownloadGradeTemplate}
              disabled={!selectedAssignmentId || saving}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold border border-slate-300 transition cursor-pointer"
              title="Tải file Excel mẫu có sẵn danh sách sinh viên lớp để điền điểm"
            >
              <IconDownload className="w-4 h-4 text-[#1E3A8A]" />
              <span>Tải file mẫu (.xlsx)</span>
            </button>

            {/* Nút Dán điểm từ Excel (BangDanExcel) */}
            <button
              onClick={handleOpenPasteGradesExcel}
              disabled={students.length === 0 || saving || isAssignmentLocked}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-md bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-[#1E3A8A] text-xs font-semibold border border-blue-300 transition cursor-pointer"
              title="Copy bảng điểm từ Excel rồi nhấn Ctrl+V để nhập nhanh"
            >
              <IconUpload className="w-4 h-4 text-[#1E3A8A]" />
              <span>Dán điểm Excel</span>
            </button>

            {/* Nút Nhập từ file Excel */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={students.length === 0 || saving || isAssignmentLocked}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold border border-slate-300 transition cursor-pointer"
              title="Nhập điểm từ file Excel (.xlsx)"
            >
              <IconUpload className="w-4 h-4 text-slate-600" />
              <span>Nhập file Excel</span>
            </button>

            {/* Nút In / Xuất Excel chuẩn NĐ 30 */}
            <button
              onClick={handleExportExcel}
              disabled={students.length === 0 || saving}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold border border-slate-300 transition cursor-pointer"
              title="Xem trước, in PDF và xuất bảng điểm lớp ra Excel (.xlsx) chuẩn NĐ 30"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>In / Xuất Excel</span>
            </button>

            {/* Nút Lưu & Nộp */}
            <button
              onClick={handleSaveGrades}
              disabled={saving || students.length === 0 || isAssignmentLocked}
              className="flex items-center space-x-2 px-5 py-2 rounded-md bg-[#1E3A8A] hover:bg-[#172554] disabled:opacity-50 text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
            >
              <IconCheckCircle className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu & Nộp Bảng Điểm'}</span>
            </button>
          </div>
        </div>

        {/* Assignment Selector Box */}
        <div className="pt-4 border-t border-border flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Chọn Lớp & Môn Học Giảng Dạy:
            </label>
            <select
              value={selectedAssignmentId}
              onChange={(e) => setSelectedAssignmentId(e.target.value)}
              disabled={loadingAssignments || assignments.length === 0}
              className="w-full px-3.5 py-2.5 rounded-md bg-paper border border-border text-xs text-ink focus:outline-none focus:border-[#1E3A8A] font-medium"
            >
              {assignments.length === 0 ? (
                <option value="">Chưa có phân công giảng dạy nào</option>
              ) : (
                assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.isLocked ? '[Khóa / Dự kiến] ' : '[Đang mở chấm] '} [{a.className}] - {a.subjectName} ({a.subjectCode}, {a.credits} TC) - {a.semester}
                  </option>
                ))
              )}
            </select>
          </div>

          {currentAssignment && (
            <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-5">
              <span className="px-3 py-1.5 rounded bg-slate-100 text-slate-800 text-xs font-mono font-semibold border border-slate-300">
                Lớp: {currentAssignment.className}
              </span>
              <span className="px-3 py-1.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300">
                {currentAssignment.credits} Tín chỉ
              </span>
              <span className="px-3 py-1.5 rounded bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300">
                {currentAssignment.semester}
              </span>

              {/* Trạng thái Khóa / Hạn chót */}
              {currentAssignment.isLocked ? (
                <span className="px-3 py-1.5 rounded bg-rose-50 text-rose-800 text-xs font-semibold border border-rose-200 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-600" />
                  Đã khóa sổ điểm / Môn dự kiến
                </span>
              ) : (
                <span className="px-3 py-1.5 rounded bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  Đang mở nhập điểm
                </span>
              )}
            </div>
          )}
        </div>

        {/* Cảnh báo khi học kỳ đang bị khóa / Môn dự kiến */}
        {isAssignmentLocked && currentAssignment && (
          <div className="mt-4 p-4 rounded-lg bg-amber-50 border border-amber-200 border-l-4 border-l-amber-600 text-amber-900 flex items-start gap-3">
            <IconAlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Học kỳ chưa mở đợt chấm điểm hoặc đã khóa sổ điểm ({currentAssignment.semester})
              </h4>
              <p className="text-xs text-amber-800 mt-1">
                Học kỳ này là môn học dự kiến hoặc chưa được Quản trị viên Nhà trường mở đợt chấm điểm. Thầy/Cô chỉ có thể xem danh sách sinh viên của lớp, chức năng nhập và lưu điểm hiện đang bị khóa.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Mini Stats Bar */}
      {currentAssignment && students.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="stat-card border-l-4 border-l-slate-600">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Sĩ số lớp</div>
            <div className="text-2xl font-extrabold text-slate-900 academic-tabular mt-1">{students.length} SV</div>
          </div>
          <div className="stat-card border-l-4 border-l-[#1E3A8A]">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Đã chấm điểm</div>
            <div className="text-2xl font-extrabold text-[#1E3A8A] academic-tabular mt-1">
              {gradedCount}/{students.length} SV
            </div>
          </div>
          <div className="stat-card border-l-4 border-l-amber-500">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Điểm trung bình</div>
            <div className="text-2xl font-extrabold text-amber-600 academic-tabular mt-1">{avgScore} / 10</div>
          </div>
          <div className="stat-card border-l-4 border-l-emerald-600">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Tỉ lệ Đạt (&ge; 4.0)</div>
            <div className="text-2xl font-extrabold text-emerald-700 academic-tabular mt-1">
              {gradedCount > 0 ? `${Math.round((passedCount / gradedCount) * 100)}%` : '—'}
            </div>
          </div>
        </div>
      )}

      {/* Grade Table & Filter */}
      <div className="bg-surface rounded-2xl border border-border overflow-hidden">
        <div className="p-4 border-b border-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-ink">Bảng Điểm Chi Tiết:</span>
              <span className="text-xs text-ink-muted">
                (Công thức: <strong className="text-[#1E3A8A]">Tổng kết = Quá trình × {Math.round(subjectConfig.midtermWeight * 100)}% + Cuối kỳ × {Math.round(subjectConfig.finalWeight * 100)}%</strong>)
              </span>
            </div>

            {currentAssignment && (
              <button
                onClick={() => loadStudentsForGrading(currentAssignment)}
                title="Tải lại danh sách"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer"
              >
                <IconRefresh className="w-3.5 h-3.5" />
                <span>Tải lại</span>
              </button>
            )}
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
            onApply={(next) => setGradeFilters(next)}
            onReset={() => setGradeFilters(DEFAULT_GRADE_FILTERS)}
            sortOptions={[
              { value: 'studentCode:asc', label: 'MSSV (A → Z)' },
              { value: 'fullName:asc', label: 'Họ tên (A → Z)' },
              { value: 'score:desc', label: 'Điểm cao → thấp' },
              { value: 'score:asc', label: 'Điểm thấp → cao' },
            ]}
            sortValue={gradeSort}
            onSortChange={(val) => setGradeSort(val)}
            resultCount={filteredStudents.length}
            totalCount={students.length}
            itemLabel="sinh viên"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3.5 text-center w-12">STT</th>
                <th className="px-4 py-3.5">Mã SV</th>
                <th className="px-4 py-3.5">Họ và tên Sinh viên</th>
                <th className="px-4 py-3.5 text-center w-36">
                  Điểm Quá trình
                  <span className="block text-[10px] text-indigo-600 lowercase font-normal">(hệ số {Math.round(subjectConfig.midtermWeight * 100)}%)</span>
                </th>
                <th className="px-4 py-3.5 text-center w-36">
                  Điểm Cuối kỳ
                  <span className="block text-[10px] text-teal-600 lowercase font-normal">(hệ số {Math.round(subjectConfig.finalWeight * 100)}% - liệt &lt; {subjectConfig.minFinalScore})</span>
                </th>
                <th className="px-4 py-3.5 text-center w-28">Tổng kết</th>
                <th className="px-4 py-3.5 text-center w-20">Điểm Chữ</th>
                <th className="px-4 py-3.5 text-center w-28">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingStudents ? (
                <tr>
                  <td colSpan="8" className="px-4 py-12 text-center text-ink-muted">
                    Đang tải danh sách sinh viên...
                  </td>
                </tr>
              ) : !currentAssignment ? (
                <tr>
                  <td colSpan="8" className="px-4 py-12 text-center text-ink-muted">
                    Vui lòng chọn lớp học và môn học để bắt đầu nhập điểm.
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-12 text-center text-ink-muted">
                    Lớp này chưa có sinh viên nào hoặc không tìm thấy sinh viên phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((s, idx) => {
                  const isPassed = s.status === 'Đạt';
                  const hasScore = s.score !== '' && s.score !== null;

                  return (
                    <tr key={s.studentId} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 text-center text-slate-500 font-mono text-[11px]">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-indigo-600">
                        {s.studentCode}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {s.fullName}
                      </td>

                      {/* Điểm Quá Trình */}
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          placeholder="—"
                          value={s.midtermScore}
                          disabled={isAssignmentLocked}
                          onChange={(e) => handleScoreChange(s.studentId, 'midtermScore', e.target.value)}
                          className="w-20 px-2.5 py-1.5 text-center rounded-lg bg-white border border-slate-300 text-xs text-slate-900 font-bold focus:outline-none focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
                        />
                      </td>

                      {/* Điểm Cuối Kỳ */}
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          placeholder="—"
                          value={s.finalScore}
                          disabled={isAssignmentLocked}
                          onChange={(e) => handleScoreChange(s.studentId, 'finalScore', e.target.value)}
                          className={`w-20 px-2.5 py-1.5 text-center rounded-lg bg-white border text-xs text-slate-900 font-bold focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition ${
                            s.finalScore !== '' && parseFloat(s.finalScore) < subjectConfig.minFinalScore
                              ? 'border-rose-500 text-rose-600 focus:border-rose-500'
                              : 'border-slate-300 focus:border-teal-500'
                          }`}
                        />
                        {s.finalScore !== '' && parseFloat(s.finalScore) < subjectConfig.minFinalScore && (
                          <div className="text-[10px] text-rose-600 font-bold mt-0.5">Điểm liệt</div>
                        )}
                      </td>

                      {/* Điểm Tổng Kết (Thang 10) */}
                      <td className="px-4 py-3 text-center font-bold text-sm text-slate-900">
                        {hasScore ? (
                          <span className={isPassed ? 'text-slate-900' : 'text-rose-600'}>
                            {s.score}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Điểm Chữ */}
                      <td className="px-4 py-3 text-center font-mono font-bold">
                        {s.letterGrade ? (
                          <span
                            className={`px-2 py-0.5 rounded border ${
                              s.letterGrade === 'A'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : s.letterGrade.startsWith('B')
                                ? 'bg-teal-50 text-teal-700 border-teal-200'
                                : s.letterGrade.startsWith('C')
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : s.letterGrade.startsWith('D')
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {s.letterGrade}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Trạng Thái */}
                      <td className="px-4 py-3 text-center">
                        {hasScore ? (
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                              isPassed
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {s.status}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Chưa đủ điểm</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredStudents.length > 0 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalCount={filteredStudents.length}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50, 100]}
            onPageChange={setPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setPage(1);
            }}
            itemLabel="sinh viên"
          />
        )}

        {students.length > 0 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="text-xs text-slate-600 font-medium">
              Đang hiển thị {filteredStudents.length} / {students.length} sinh viên
            </div>
            <button
              onClick={handleSaveGrades}
              disabled={saving}
              className="flex items-center space-x-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-md transition cursor-pointer"
            >
              <IconCheckCircle className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu & Nộp Bảng Điểm'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherGradeEntry;
