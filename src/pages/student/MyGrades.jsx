import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSchool } from '../../hooks/useSchool';
import { studentService } from '../../services/studentService';
import { academicService } from '../../services/academicService';
import { dashboardService } from '../../services/dashboardService';
import { openInAnPreview } from '../../utils/inAnSetup';
import { formatDateTime } from '../../utils/formatters';
import {
  IconChartBar,
  IconGraduationCap,
  IconBookOpen,
  IconCheckCircle,
  IconXCircle,
  IconClock,
  IconRefresh,
  IconDownload,
  IconAlertTriangle,
} from '../../components/Icons';
import { Modal } from '../../components/Modal';
import { Toast } from '../../components/Toast';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesNumberRange } from '../../utils/filterHelpers';

const DEFAULT_GRADE_FILTERS = {
  searchTerm: '',
  semester: 'ALL',
  status: '',
  letterGrade: '',
  minScore: '',
  maxScore: '',
};

export const MyGrades = () => {
  const { user } = useAuth();
  const { currentSchool } = useSchool();
  const [summaryData, setSummaryData] = useState(null);
  const [rawGrades, setRawGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gradeFilters, setGradeFilters] = useState(DEFAULT_GRADE_FILTERS);
  const selectedSemester = gradeFilters.semester;
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [appeals, setAppeals] = useState([]);
  const [isAppealModalOpen, setIsAppealModalOpen] = useState(false);
  const [appealGradeId, setAppealGradeId] = useState('');
  const [appealReason, setAppealReason] = useState('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);

  const fetchGradesData = async () => {
    setLoading(true);
    setError('');
    try {
      let studentId = user?.studentId;

      if (!studentId) {
        const dashboard = await dashboardService.getStudentDashboard();
        studentId = dashboard?.studentId;
      }

      if (!studentId) {
        throw new Error('Không xác định được mã hồ sơ sinh viên của bạn.');
      }

      const [summaryRes, gradesRes, appealsRes] = await Promise.all([
        studentService.getAcademicSummary(studentId).catch(() => null),
        academicService.getStudentGrades(studentId).catch(() => []),
        academicService.getMyGradeAppeals().catch(() => []),
      ]);

      setSummaryData(summaryRes);
      setRawGrades(Array.isArray(gradesRes) ? gradesRes : []);
      setAppeals(Array.isArray(appealsRes) ? appealsRes : []);
    } catch (err) {
      console.error('Lỗi khi tải bảng điểm sinh viên:', err);
      setError(err.response?.data?.message || err.message || 'Không thể tải bảng điểm.');
    } finally {
      setLoading(false);
    }
  };

  const gradedRawItems = useMemo(
    () =>
      rawGrades.filter(
        (g) => g.id && g.status !== 'Đang học' && g.status !== 'Môn học dự kiến' && g.status !== 'Dự kiến'
      ),
    [rawGrades]
  );

  const handleSubmitAppeal = async (e) => {
    e.preventDefault();
    if (!appealGradeId || !appealReason.trim()) {
      setToast({ message: 'Vui lòng chọn học phần và nhập lý do phúc khảo.', type: 'error' });
      return;
    }
    setSubmittingAppeal(true);
    try {
      await academicService.createGradeAppeal({
        gradeId: Number(appealGradeId),
        reason: appealReason.trim(),
      });
      setToast({ message: 'Đã gửi đơn phúc khảo điểm thành công! Đang chờ Phòng Đào tạo xét duyệt.', type: 'success' });
      setIsAppealModalOpen(false);
      setAppealGradeId('');
      setAppealReason('');
      fetchGradesData();
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Không thể gửi đơn phúc khảo điểm.', type: 'error' });
    } finally {
      setSubmittingAppeal(false);
    }
  };

  const handleExportTranscriptExcel = async () => {
    try {
      const flatGrades = summaryData?.semesters?.length
        ? summaryData.semesters.flatMap((sem) =>
            (sem.subjects || []).map((sub) => ({
              semester: sem.semester,
              subjectCode: sub.subjectCode,
              subjectName: sub.subjectName,
              credits: sub.credits,
              midtermScore: sub.midtermScore,
              finalScore: sub.finalScore,
              score: sub.score,
              letterGrade: sub.letterGrade || sub.grade || '',
              status: sub.status || '',
            }))
          )
        : rawGrades.map((g) => ({
            semester: g.semester,
            subjectCode: g.subject?.subjectCode || g.subjectCode || '',
            subjectName: g.subject?.subjectName || g.subjectName || '',
            credits: g.subject?.credits ?? g.credits ?? '',
            midtermScore: g.midtermScore,
            finalScore: g.finalScore,
            score: g.score,
            letterGrade: g.grade || g.letterGrade || '',
            status: g.status || '',
          }));

      await openInAnPreview(
        'SAM/BangDiemCaNhan',
        {
          studentCode: summaryData?.studentCode || user?.studentCode || '',
          fullName: summaryData?.fullName || user?.fullName || '',
          className: summaryData?.className || '',
          majorName: summaryData?.majorName || summaryData?.facultyName || '',
          gpa4: summaryData?.cpa4 ?? summaryData?.cumulativeGpa4 ?? summaryData?.gpa4 ?? '—',
          gpa10: summaryData?.cpa10 ?? summaryData?.cumulativeGpa10 ?? summaryData?.gpa10 ?? '—',
          totalCredits: summaryData?.totalEarnedCredits ?? summaryData?.totalCreditsEarned ?? summaryData?.totalCredits ?? '—',
          classification: summaryData?.academicClassification || summaryData?.classification || '—',
          grades: flatGrades,
        },
        currentSchool
      );
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở cửa sổ In / Xuất Excel bảng điểm.', type: 'error' });
    }
  };

  useEffect(() => {
    fetchGradesData();
  }, [user]);

  // Danh sách các học kỳ duy nhất để lọc
  const semesters = useMemo(() => {
    if (summaryData?.semesters?.length) {
      return ['ALL', ...summaryData.semesters.map((s) => s.semester)];
    }
    const list = rawGrades.map((g) => g.semester).filter(Boolean);
    return ['ALL', ...Array.from(new Set(list))];
  }, [summaryData, rawGrades]);

  // Các học kỳ & học phần hiển thị theo bộ lọc đa điều kiện
  const displayedSemesters = useMemo(() => {
    if (!summaryData?.semesters) return [];
    const base =
      selectedSemester === 'ALL'
        ? summaryData.semesters
        : summaryData.semesters.filter((s) => s.semester === selectedSemester);

    return base
      .map((sem) => {
        const filteredSubs = (sem.subjects || []).filter((sub) => {
          if (!matchesKeyword([sub.subjectCode, sub.subjectName], gradeFilters.searchTerm)) return false;
          const letter = sub.letterGrade || sub.grade || '';
          if (gradeFilters.letterGrade && letter !== gradeFilters.letterGrade) return false;
          if (gradeFilters.status) {
            if (gradeFilters.status === 'PASS' && sub.status !== 'Đạt') return false;
            if (gradeFilters.status === 'FAIL' && !sub.status?.startsWith('Không đạt')) return false;
            if (gradeFilters.status === 'STUDYING' && sub.status !== 'Đang học') return false;
            if (gradeFilters.status === 'PLANNED' && sub.status !== 'Môn học dự kiến' && sub.status !== 'Dự kiến') return false;
          }
          if (!matchesNumberRange(sub.score, gradeFilters.minScore, gradeFilters.maxScore)) return false;
          return true;
        });
        return { ...sem, subjects: filteredSubs };
      })
      .filter((sem) => sem.subjects.length > 0);
  }, [summaryData, selectedSemester, gradeFilters]);

  const filteredSubjectCount = useMemo(
    () => displayedSemesters.reduce((acc, sem) => acc + (sem.subjects?.length || 0), 0),
    [displayedSemesters]
  );

  // Tổng số môn học tính từ summary hoặc rawGrades
  const totalSubjectCount = useMemo(() => {
    if (summaryData?.semesters) {
      return summaryData.semesters.reduce((acc, sem) => acc + (sem.subjects?.length || 0), 0);
    }
    return rawGrades.length;
  }, [summaryData, rawGrades]);

  const totalPassedCount = useMemo(() => {
    if (summaryData?.semesters) {
      let passed = 0;
      summaryData.semesters.forEach((sem) => {
        sem.subjects?.forEach((sub) => {
          const isGraded = sub.status !== 'Đang học' && sub.status !== 'Môn học dự kiến' && (sub.status === 'Đạt' || sub.status === 'Không đạt' || sub.grade);
          if (isGraded && (sub.status === 'Đạt' || sub.score >= 4.0)) passed++;
        });
      });
      return passed;
    }
    return rawGrades.filter((g) => {
      const isGraded = g.status !== 'Đang học' && g.status !== 'Môn học dự kiến' && (g.status === 'Đạt' || g.status === 'Không đạt' || g.grade);
      return isGraded && (g.status === 'Đạt' || g.score >= 4.0);
    }).length;
  }, [summaryData, rawGrades]);

  const totalStudyingCount = useMemo(() => {
    if (summaryData?.semesters) {
      let studying = 0;
      summaryData.semesters.forEach((sem) => {
        sem.subjects?.forEach((sub) => {
          if (sub.status === 'Đang học') studying++;
        });
      });
      return studying;
    }
    return rawGrades.filter((g) => g.status === 'Đang học').length;
  }, [summaryData, rawGrades]);

  const totalPlannedCount = useMemo(() => {
    if (summaryData?.semesters) {
      let planned = 0;
      summaryData.semesters.forEach((sem) => {
        sem.subjects?.forEach((sub) => {
          if (sub.status === 'Môn học dự kiến' || sub.status === 'Dự kiến') planned++;
        });
      });
      return planned;
    }
    return rawGrades.filter((g) => g.status === 'Môn học dự kiến' || g.status === 'Dự kiến').length;
  }, [summaryData, rawGrades]);

  const totalFailedCount = useMemo(() => {
    if (summaryData?.semesters) {
      let failed = 0;
      summaryData.semesters.forEach((sem) => {
        sem.subjects?.forEach((sub) => {
          const isGraded = sub.status !== 'Đang học' && sub.status !== 'Môn học dự kiến' && (sub.status === 'Đạt' || sub.status === 'Không đạt' || sub.grade);
          if (isGraded && (sub.status === 'Không đạt' || (sub.score < 4.0 && sub.grade))) failed++;
        });
      });
      return failed;
    }
    return rawGrades.filter((g) => {
      const isGraded = g.status !== 'Đang học' && g.status !== 'Môn học dự kiến' && (g.status === 'Đạt' || g.status === 'Không đạt' || g.grade);
      return isGraded && (g.status === 'Không đạt' || (g.score < 4.0 && g.grade));
    }).length;
  }, [summaryData, rawGrades]);

  // Màu sắc huy hiệu xếp loại học lực
  const getRankingColor = (classification) => {
    switch (classification) {
      case 'Xuất sắc':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'Giỏi':
        return 'text-teal-700 bg-teal-50 border-teal-200';
      case 'Khá':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'Trung bình':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'Yếu':
      case 'Kém':
        return 'text-rose-700 bg-rose-50 border-rose-200';
      default:
        return 'text-slate-600 bg-slate-100 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
      {/* Container chính chuẩn Admin */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#E2E8F0] space-y-6">
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2 border-b border-[#F1F5F9]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Academic Transcript
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                MSSV: {summaryData?.studentCode || user?.studentCode}
              </span>
              {summaryData?.className && (
                <span className="px-2.5 py-0.5 rounded text-xs font-medium bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A]">
                  Lớp: {summaryData.className}
                </span>
              )}
            </div>
            <h1 className="header-title text-[24px] font-bold text-[#111827] leading-tight mt-1">
              Bảng Điểm Học Tập & Điểm Tích Lũy (GPA / CPA)
            </h1>
            <p className="header-subtitle text-[13px] text-[#6B7280] mt-1">
              Sổ bộ tra cứu điểm chi tiết các học phần, GPA từng học kỳ và điểm tích lũy CPA chuẩn Bộ GD&ĐT.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsAppealModalOpen(true)}
              disabled={loading || gradedRawItems.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-amber-800 border border-amber-300 text-xs font-semibold transition-colors cursor-pointer h-[38px]"
            >
              <span>Gửi đơn Phúc khảo</span>
            </button>

            <button
              onClick={handleExportTranscriptExcel}
              disabled={loading || !summaryData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A8A] hover:bg-[#172554] disabled:opacity-50 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer h-[38px]"
            >
              <IconDownload className="w-4 h-4" />
              <span>In / Xuất Bảng Điểm</span>
            </button>

            <button
              onClick={fetchGradesData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors cursor-pointer h-[38px]"
            >
              <IconRefresh className={`w-4 h-4 text-[#6B7280] ${loading ? 'animate-spin' : ''}`} />
              <span>Đối soát dữ liệu</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm">
            {error}
          </div>
        )}

        {/* CẢNH BÁO HỌC VỤ (ACADEMIC WARNING BANNER) */}
        {summaryData?.academicWarning && (
          <div className="p-4 sm:p-5 rounded bg-[#FEF2F2] border-l-4 border-l-[#991B1B] border border-[#FECACA] text-[#991B1B] flex items-start gap-3 shadow-xs">
            <IconAlertTriangle className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wide text-[#991B1B]">
                {summaryData.academicWarning}
              </h3>
              <p className="text-xs mt-1 text-[#7F1D1D] leading-relaxed">
                Điểm trung bình tích lũy CPA hệ 4 của bạn đang dưới ngưỡng an toàn theo quy chế đào tạo. Vui lòng liên hệ ngay với <strong>Cố vấn học tập</strong> hoặc <strong>Phòng Đào tạo</strong> để lập kế hoạch cải thiện điểm và đăng ký học lại các học phần chưa đạt.
              </p>
            </div>
          </div>
        )}

        {/* VÙNG 2: THẺ CHỈ SỐ HỌC VỤ (ACADEMIC LEDGER STATS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Thẻ 1: CPA Tích Lũy Toàn Khóa */}
          <div className="stat-card border-t-2 border-t-[#1E3A8A] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-[#4B5563] font-semibold">CPA Tích Lũy Toàn Khóa</p>
              <div className="p-1 rounded bg-[#EFF6FF] text-[#1E3A8A]">
                <IconChartBar className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline space-x-2">
              <span className="text-[30px] font-bold text-[#1E3A8A] academic-tabular leading-tight">
                {Number(summaryData?.cpa4 ?? 0).toFixed(2)}
              </span>
              <span className="text-xs text-[#6B7280]">/ 4.0 (Thang 4)</span>
            </div>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5">
              Thang 10: <strong className="text-[#111827] academic-tabular">{Number(summaryData?.cpa10 ?? 0).toFixed(2)}</strong> / 10.0
            </p>
          </div>

          {/* Thẻ 2: Tín Chỉ Tích Lũy / Đăng Ký */}
          <div className="stat-card border-t-2 border-t-[#065F46] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-[#4B5563] font-semibold">Tín Chỉ Đã Tích Lũy</p>
              <div className="p-1 rounded bg-[#ECFDF5] text-[#065F46]">
                <IconGraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline space-x-2">
              <span className="text-[30px] font-bold text-[#065F46] academic-tabular leading-tight">
                {summaryData?.totalEarnedCredits ?? 0}
              </span>
              <span className="text-xs text-[#6B7280] academic-tabular">
                / {summaryData?.totalRegisteredCredits ?? 0} TC đăng ký
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5">
              {summaryData?.totalRegisteredCredits > 0
                ? `Tỷ lệ đạt: ${Math.round(
                    (summaryData.totalEarnedCredits / summaryData.totalRegisteredCredits) * 100
                  )}% khối lượng`
                : 'Điều kiện xét tốt nghiệp'}
            </p>
          </div>

          {/* Thẻ 3: Xếp Loại Học Lực */}
          <div className="stat-card border-t-2 border-t-[#92400E] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-[#4B5563] font-semibold">Xếp Loại Học Lực</p>
              <div className="p-1 rounded bg-[#FFFBEB] text-[#92400E]">
                <IconCheckCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2">
              <span className="inline-block px-2.5 py-0.5 rounded text-xs font-bold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
                {summaryData?.classification || 'Chưa xếp loại'}
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5">Tiêu chuẩn đào tạo ĐH</p>
          </div>

          {/* Thẻ 4: Tổng Số Học Phần */}
          <div className="stat-card border-t-2 border-t-[#475569] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-[#4B5563] font-semibold">Chương Trình Đào Tạo</p>
              <div className="p-1 rounded bg-[#F1F5F9] text-[#475569]">
                <IconBookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline space-x-2">
              <span className="text-[30px] font-bold text-[#111827] academic-tabular leading-tight">
                {totalSubjectCount}
              </span>
              <span className="text-xs text-[#6B7280]">Học phần</span>
            </div>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5 flex flex-wrap gap-1 items-center">
              <span className="text-[#065F46] font-semibold academic-tabular">{totalPassedCount} Đạt</span>
              <span>•</span>
              <span className="text-[#1E3A8A] font-semibold academic-tabular">{totalStudyingCount} Đang học</span>
              {totalPlannedCount > 0 && (
                <>
                  <span>•</span>
                  <span className="text-slate-600 font-semibold academic-tabular">{totalPlannedCount} Dự kiến</span>
                </>
              )}
              {totalFailedCount > 0 && (
                <>
                  <span>•</span>
                  <span className="text-[#991B1B] font-semibold academic-tabular">{totalFailedCount} Học lại</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* VÙNG 3: BỘ LỌC & DANH SÁCH BẢNG ĐIỂM */}
        <div className="space-y-5 pt-2">
          <div className="pb-2 border-b border-[#F1F5F9]">
            <h2 className="text-base font-bold text-[#0F172A]">
              Chi Tiết Bảng Điểm Các Môn Học Theo Học Kỳ
            </h2>
          </div>

          <FilterBar
            fields={[
              {
                key: 'searchTerm',
                label: 'Từ khóa học phần',
                type: 'text',
                placeholder: 'Mã môn, tên học phần...',
                colSpan: 'sm:col-span-2',
              },
              {
                key: 'semester',
                label: 'Học kỳ',
                type: 'select',
                defaultValue: 'ALL',
                options: semesters.map((sem) => ({
                  value: sem,
                  label: sem === 'ALL' ? 'Tất cả các học kỳ' : sem,
                })),
              },
              {
                key: 'status',
                label: 'Trạng thái',
                type: 'select',
                options: [
                  { value: '', label: 'Tất cả trạng thái' },
                  { value: 'PASS', label: 'Đạt' },
                  { value: 'FAIL', label: 'Không đạt / Học lại' },
                  { value: 'STUDYING', label: 'Đang học' },
                  { value: 'PLANNED', label: 'Dự kiến' },
                ],
              },
              {
                key: 'letterGrade',
                label: 'Điểm chữ',
                type: 'select',
                advanced: true,
                options: [
                  { value: '', label: 'Tất cả điểm chữ' },
                  ...['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'].map((g) => ({ value: g, label: `Điểm ${g}` })),
                ],
              },
              { key: 'minScore', label: 'Điểm từ', type: 'number', min: 0, max: 10, step: 0.1, placeholder: '0.0', advanced: true },
              { key: 'maxScore', label: 'Điểm đến', type: 'number', min: 0, max: 10, step: 0.1, placeholder: '10.0', advanced: true },
            ]}
            values={gradeFilters}
            onApply={(next) => setGradeFilters(next)}
            onReset={() => setGradeFilters(DEFAULT_GRADE_FILTERS)}
            resultCount={filteredSubjectCount}
            totalCount={totalSubjectCount}
            itemLabel="học phần"
          />

          {/* Content */}
          {loading ? (
            <div className="academic-table-wrap">
              <table className="academic-ledger-table">
                <thead className="column-headers">
                  <tr>
                    <th className="py-2.5 px-4 w-12">#</th>
                    <th className="py-2.5 px-4">Mã Môn</th>
                    <th className="py-2.5 px-4">Tên Học Phần</th>
                    <th className="py-2.5 px-4 text-center">Số TC</th>
                    <th className="py-2.5 px-4 text-right">Điểm QT</th>
                    <th className="py-2.5 px-4 text-right">Điểm Thi</th>
                    <th className="py-2.5 px-4 text-right">Tổng Kết (10)</th>
                    <th className="py-2.5 px-4 text-right">Hệ 4</th>
                    <th className="py-2.5 px-4 text-center">Điểm Chữ</th>
                    <th className="py-2.5 px-4 text-center">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} className="ledger-skeleton-row">
                      <td className="px-4"><div className="skeleton-cell w-6" /></td>
                      <td className="px-4"><div className="skeleton-cell w-16" /></td>
                      <td className="px-4"><div className="skeleton-cell w-48" /></td>
                      <td className="px-4"><div className="skeleton-cell w-8 mx-auto" /></td>
                      <td className="px-4"><div className="skeleton-cell w-10 ml-auto" /></td>
                      <td className="px-4"><div className="skeleton-cell w-10 ml-auto" /></td>
                      <td className="px-4"><div className="skeleton-cell w-10 ml-auto" /></td>
                      <td className="px-4"><div className="skeleton-cell w-8 ml-auto" /></td>
                      <td className="px-4"><div className="skeleton-cell w-8 mx-auto" /></td>
                      <td className="px-4"><div className="skeleton-cell w-20 mx-auto" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : displayedSemesters.length === 0 && rawGrades.length === 0 ? (
            <div className="py-12 text-center text-[#6B7280] text-xs bg-white rounded border border-[#D1D5DB]">
              Chưa có thông tin điểm học tập nào được ghi nhận trong sổ bộ.
            </div>
          ) : displayedSemesters.length > 0 ? (
            /* HIỂN THỊ PHÂN NHÓM THEO TỪNG HỌC KỲ (ACADEMIC LEDGER) */
            <div className="space-y-6">
              {displayedSemesters.map((semGroup, sIdx) => {
                const isSemesterCurrent = semGroup.subjects?.some((s) => s.status === 'Đang học');
                const isSemesterPlanned = semGroup.subjects?.length > 0 && semGroup.subjects.every((s) => s.status === 'Môn học dự kiến' || s.status === 'Dự kiến');

                return (
                  <div
                    key={semGroup.semester || sIdx}
                    className="border border-[#D1D5DB] bg-white rounded overflow-hidden shadow-xs"
                  >
                    {/* Semester Header Ledger Ribbon */}
                    <div className="bg-[#F3F4F6] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#D1D5DB]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-white text-[#1E3A8A] border border-[#BFDBFE]">
                          {semGroup.semester}
                        </span>

                        {isSemesterCurrent ? (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE] inline-flex items-center gap-1">
                            <IconClock className="w-3.5 h-3.5 text-[#1E3A8A]" />
                            Học kỳ hiện tại (Đang học)
                          </span>
                        ) : isSemesterPlanned ? (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#F3F4F6] text-[#4B5563] border border-[#D1D5DB] inline-flex items-center gap-1">
                            <IconBookOpen className="w-3.5 h-3.5 text-[#6B7280]" />
                            Môn học dự kiến
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] inline-flex items-center gap-1">
                            <IconCheckCircle className="w-3.5 h-3.5 text-[#065F46]" />
                            Đã kết thúc
                          </span>
                        )}

                        <span className="text-xs text-[#6B7280]">
                          Số học phần: <strong className="text-[#111827] academic-tabular">{semGroup.subjects?.length || 0}</strong>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
                        <div className="bg-white px-2.5 py-1 rounded border border-[#D1D5DB] flex items-center space-x-1.5">
                          <span className="text-[#6B7280]">GPA (10):</span>
                          <strong className="text-[#111827] font-bold academic-tabular">
                            {semGroup.creditsEarned > 0 || semGroup.gpa10 > 0 ? Number(semGroup.gpa10 ?? 0).toFixed(2) : '—'}
                          </strong>
                        </div>
                        <div className="bg-white px-2.5 py-1 rounded border border-[#D1D5DB] flex items-center space-x-1.5">
                          <span className="text-[#6B7280]">GPA (4):</span>
                          <strong className="text-[#1E3A8A] font-bold academic-tabular">
                            {semGroup.creditsEarned > 0 || semGroup.gpa4 > 0 ? Number(semGroup.gpa4 ?? 0).toFixed(2) : '—'}
                          </strong>
                        </div>
                        <div className="bg-white px-2.5 py-1 rounded border border-[#D1D5DB] flex items-center space-x-1.5">
                          <span className="text-[#6B7280]">Tín chỉ Đạt / ĐK:</span>
                          <strong className="text-[#065F46] font-bold academic-tabular">
                            {semGroup.creditsEarned} / {semGroup.creditsRegistered}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Table môn học của học kỳ */}
                    <div className="overflow-x-auto">
                      <table className="academic-ledger-table">
                        <thead className="column-headers">
                          <tr>
                            <th className="py-2.5 px-4 w-10">#</th>
                            <th className="py-2.5 px-4">Mã Môn</th>
                            <th className="py-2.5 px-4">Tên Học Phần</th>
                            <th className="py-2.5 px-4 text-center">Số TC</th>
                            <th className="py-2.5 px-4 text-right">Điểm QT</th>
                            <th className="py-2.5 px-4 text-right">Điểm Thi</th>
                            <th className="py-2.5 px-4 text-right">Tổng Kết (10)</th>
                            <th className="py-2.5 px-4 text-right">Điểm Hệ 4</th>
                            <th className="py-2.5 px-4 text-center">Điểm Chữ</th>
                            <th className="py-2.5 px-4 text-center">Trạng Thái</th>
                          </tr>
                        </thead>
                        <tbody>
                          {semGroup.subjects?.map((sub, idx) => {
                            const isPlanned = sub.status === 'Môn học dự kiến' || sub.status === 'Dự kiến';
                            const isStudying =
                              !isPlanned &&
                              (sub.status === 'Đang học' ||
                                (!sub.midtermScore && !sub.finalScore && (!sub.grade || sub.grade === '')));
                            const isPassed = !isPlanned && !isStudying && (sub.status === 'Đạt' || sub.score >= 4.0);

                            return (
                              <tr key={sub.subjectId || idx}>
                                <td className="py-2 px-4 academic-tabular text-xs text-[#9CA3AF]">{idx + 1}</td>
                                <td className="py-2 px-4 academic-tabular font-bold text-xs text-[#1E3A8A] whitespace-nowrap">
                                  {sub.subjectCode || '-'}
                                </td>
                                <td className="py-2 px-4 font-semibold text-xs text-[#111827]">
                                  {sub.subjectName || 'Học phần'}
                                </td>
                                <td className="py-2 px-4 text-center academic-tabular text-xs font-semibold">
                                  {sub.credits}
                                </td>
                                <td className="py-2 px-4 text-right numeric-col text-xs text-[#4B5563]">
                                  {isPlanned || sub.midtermScore === null || sub.midtermScore === undefined
                                    ? '—'
                                    : Number(sub.midtermScore).toFixed(1)}
                                </td>
                                <td className="py-2 px-4 text-right numeric-col text-xs text-[#4B5563]">
                                  {isPlanned || sub.finalScore === null || sub.finalScore === undefined
                                    ? '—'
                                    : Number(sub.finalScore).toFixed(1)}
                                </td>
                                <td className="py-2 px-4 text-right numeric-col font-bold text-xs text-[#111827]">
                                  {isPlanned || isStudying ? '—' : Number(sub.score).toFixed(1)}
                                </td>
                                <td className="py-2 px-4 text-right numeric-col font-bold text-xs text-[#1E3A8A]">
                                  {isPlanned || isStudying || sub.score4 === null || sub.score4 === undefined
                                    ? '—'
                                    : Number(sub.score4).toFixed(1)}
                                </td>
                                <td className="py-2 px-4 text-center academic-tabular font-bold text-xs">
                                  {isPlanned || isStudying || !sub.grade ? (
                                    <span className="text-[#9CA3AF] font-normal">—</span>
                                  ) : (
                                    <span
                                      className={`px-2 py-0.5 rounded text-xs ${
                                        sub.grade === 'A'
                                          ? 'text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0]'
                                          : sub.grade === 'B+' || sub.grade === 'B'
                                          ? 'text-[#1E3A8A] bg-[#EFF6FF] border border-[#BFDBFE]'
                                          : sub.grade === 'C+' || sub.grade === 'C'
                                          ? 'text-[#374151] bg-[#F3F4F6] border border-[#D1D5DB]'
                                          : sub.grade === 'D+' || sub.grade === 'D'
                                          ? 'text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A]'
                                          : 'text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA]'
                                      }`}
                                    >
                                      {sub.grade}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-4 text-center">
                                  {isPlanned ? (
                                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-[#F3F4F6] text-[#4B5563] border border-[#D1D5DB]">
                                      Dự kiến
                                    </span>
                                  ) : isStudying ? (
                                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                                      Đang học
                                    </span>
                                  ) : isPassed ? (
                                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                                      Đạt
                                    </span>
                                  ) : (
                                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]">
                                      Học lại
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Fallback bảng phẳng nếu dữ liệu semesters chưa nạp xong */
            <div className="academic-table-wrap rounded border border-[#D1D5DB]">
              <table className="academic-ledger-table">
                <thead className="column-headers">
                  <tr>
                    <th className="py-2.5 px-4 w-10">#</th>
                    <th className="py-2.5 px-4">Học Kỳ</th>
                    <th className="py-2.5 px-4">Mã Môn</th>
                    <th className="py-2.5 px-4">Tên Môn Học</th>
                    <th className="py-2.5 px-4 text-center">Số Tín Chỉ</th>
                    <th className="py-2.5 px-4 text-right">Điểm Số (10)</th>
                    <th className="py-2.5 px-4 text-center">Điểm Chữ</th>
                    <th className="py-2.5 px-4 text-center">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {rawGrades.map((g, idx) => {
                    const isPlanned = g.status === 'Môn học dự kiến' || g.status === 'Dự kiến';
                    const isStudying =
                      !isPlanned &&
                      (g.status === 'Đang học' ||
                        (!g.midtermScore && !g.finalScore && (!g.grade || g.grade === '')));
                    const isPassed = !isPlanned && !isStudying && (g.status === 'Đạt' || g.score >= 4.0);

                    return (
                      <tr key={g.id || idx}>
                        <td className="py-2 px-4 academic-tabular text-xs text-[#9CA3AF]">{idx + 1}</td>
                        <td className="py-2 px-4 text-xs font-medium text-[#111827] whitespace-nowrap">
                          {g.semester || '-'}
                        </td>
                        <td className="py-2 px-4 academic-tabular font-bold text-xs text-[#1E3A8A] whitespace-nowrap">
                          {g.subject?.subjectCode || '-'}
                        </td>
                        <td className="py-2 px-4 font-semibold text-xs text-[#111827]">
                          {g.subject?.subjectName || 'Học phần'}
                        </td>
                        <td className="py-2 px-4 text-center academic-tabular text-xs font-semibold">
                          {g.subject?.credits || 0}
                        </td>
                        <td className="py-2 px-4 text-right numeric-col font-bold text-xs text-[#111827]">
                          {isPlanned || isStudying ? '—' : Number(g.score).toFixed(1)}
                        </td>
                        <td className="py-2 px-4 text-center academic-tabular font-bold text-xs">
                          {isPlanned || isStudying || !g.grade ? '—' : g.grade}
                        </td>
                        <td className="py-2 px-4 text-center">
                          {isPlanned ? (
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-[#F3F4F6] text-[#4B5563] border border-[#D1D5DB]">
                              Dự kiến
                            </span>
                          ) : isStudying ? (
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                              Đang học
                            </span>
                          ) : isPassed ? (
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]">
                              Đạt
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]">
                              Học lại
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Lịch sử đơn phúc khảo điểm */}
          {appeals.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Lịch sử Đơn Phúc Khảo Điểm ({appeals.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">Học phần</th>
                      <th className="py-2.5 px-4">Học kỳ</th>
                      <th className="py-2.5 px-4 text-center">Điểm cũ → Mới</th>
                      <th className="py-2.5 px-4">Trạng thái</th>
                      <th className="py-2.5 px-4">Phản hồi</th>
                      <th className="py-2.5 px-4">Ngày gửi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {appeals.map((ap) => (
                      <tr key={ap.id}>
                        <td className="py-2.5 px-4 font-semibold text-slate-800">
                          {ap.subjectCode} — {ap.subjectName}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{ap.semester}</td>
                        <td className="py-2.5 px-4 text-center font-mono">
                          {ap.oldScore} {ap.newScore != null ? `→ ${ap.newScore}` : ''}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              ap.status === 'Approved'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : ap.status === 'Rejected'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {ap.status === 'Approved'
                              ? 'Đã duyệt'
                              : ap.status === 'Rejected'
                              ? 'Từ chối'
                              : 'Chờ xử lý'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{ap.reviewNote || '—'}</td>
                        <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                          {formatDateTime(ap.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Academic Evaluation Reference Footer */}
          <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#64748B] space-y-2">
            <p className="font-bold text-[#0F172A]">Quy định quy đổi thang điểm và xếp loại học lực Bộ GD&ĐT:</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 font-mono text-[10px]">
              <div className="p-1.5 rounded bg-white border border-[#E2E8F0] text-center text-[#0F172A]">A (8.5 - 10): 4.0</div>
              <div className="p-1.5 rounded bg-white border border-[#E2E8F0] text-center text-[#0F172A]">B+ (8.0 - 8.4): 3.5</div>
              <div className="p-1.5 rounded bg-white border border-[#E2E8F0] text-center text-[#0F172A]">B (7.0 - 7.9): 3.0</div>
              <div className="p-1.5 rounded bg-white border border-[#E2E8F0] text-center text-[#0F172A]">C+ (6.5 - 6.9): 2.5</div>
              <div className="p-1.5 rounded bg-white border border-[#E2E8F0] text-center text-[#0F172A]">C (5.5 - 6.4): 2.0</div>
              <div className="p-1.5 rounded bg-white border border-[#E2E8F0] text-center text-[#0F172A]">D+ (5.0 - 5.4): 1.5</div>
              <div className="p-1.5 rounded bg-white border border-[#E2E8F0] text-center text-[#0F172A]">D (4.0 - 4.9): 1.0</div>
              <div className="p-1.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-center font-bold">F (&lt; 4.0): 0.0</div>
            </div>
            <div className="text-[10px] text-[#64748B] pt-1">
              Xếp loại toàn khóa theo CPA hệ 4: Xuất sắc (&ge; 3.60) | Giỏi (3.20 - 3.59) | Khá (2.50 - 3.19) | Trung bình (2.00 - 2.49) | Yếu (&lt; 2.00). Cảnh báo học vụ khi CPA &lt; 1.50 (Mức 1) hoặc &lt; 1.20 (Mức 2).
            </div>
          </div>
        </div>
      </div>

      {/* Modal gửi đơn phúc khảo điểm */}
      <Modal
        isOpen={isAppealModalOpen}
        onClose={() => setIsAppealModalOpen(false)}
        title="Gửi Đơn Phúc Khảo Điểm Học Phần"
      >
        <form onSubmit={handleSubmitAppeal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Chọn học phần cần phúc khảo <span className="text-rose-600">*</span>
            </label>
            <select
              required
              value={appealGradeId}
              onChange={(e) => setAppealGradeId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-[#1E3A8A]"
            >
              <option value="">-- Chọn học phần đã có điểm --</option>
              {gradedRawItems.map((g) => (
                <option key={g.id} value={g.id}>
                  [{g.semester}] {g.subject?.subjectCode} — {g.subject?.subjectName} (Điểm hiện tại: {g.score})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lý do đề nghị phúc khảo <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder="Trình bày rõ lý do đề nghị chấm phúc khảo bài thi / điểm tổng kết..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsAppealModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingAppeal}
              className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submittingAppeal ? 'Đang gửi...' : 'Gửi đơn phúc khảo'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
export default MyGrades;
