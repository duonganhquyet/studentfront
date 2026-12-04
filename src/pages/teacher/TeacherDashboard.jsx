import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { teacherService } from '../../services/teacherService';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, sortItems } from '../../utils/filterHelpers';
import {
  IconBookOpen,
  IconUsers,
  IconChartBar,
  IconCheckCircle,
  IconChevronRight,
  IconRefresh,
  IconLock,
  IconUnlock,
} from '../../components/Icons';

const DEFAULT_FILTERS = {
  searchTerm: '',
  semester: '',
  lockStatus: '',
  progressStatus: '',
};

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortValue, setSortValue] = useState('semester:desc');
  const [loading, setLoading] = useState(true);
  const [allSemesters, setAllSemesters] = useState([]);

  useEffect(() => {
    loadMyAssignments();
  }, [filters.semester]);

  const loadMyAssignments = async () => {
    setLoading(true);
    try {
      const data = await teacherService.getMyAssignments(filters.semester);
      setAssignments(data || []);
      if (!filters.semester && data && data.length > 0) {
        const unique = Array.from(new Set(data.map((a) => a.semester).filter(Boolean)));
        setAllSemesters(unique);
      }
    } catch (err) {
      console.error('Lỗi load phân công giảng dạy:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredAssignments = useMemo(() => {
    const matched = assignments.filter((a) => {
      if (
        !matchesKeyword(
          [a.subjectCode, a.subjectName, a.className, a.semester, a.facultyName],
          filters.searchTerm
        )
      ) {
        return false;
      }
      if (filters.lockStatus === 'OPEN' && a.isLocked) return false;
      if (filters.lockStatus === 'LOCKED' && !a.isLocked) return false;
      if (filters.progressStatus) {
        const total = Number(a.totalStudents || 0);
        const graded = Number(a.gradedStudents || 0);
        if (filters.progressStatus === 'DONE' && !(total > 0 && graded >= total)) return false;
        if (filters.progressStatus === 'IN_PROGRESS' && !(graded > 0 && graded < total)) return false;
        if (filters.progressStatus === 'NOT_STARTED' && graded > 0) return false;
      }
      return true;
    });

    return sortItems(matched, sortValue, {
      semester: (a) => a.semester || '',
      className: (a) => a.className || '',
      subjectName: (a) => a.subjectName || '',
      progress: (a) => (a.totalStudents > 0 ? a.gradedStudents / a.totalStudents : 0),
    });
  }, [assignments, filters, sortValue]);

  const totalClasses = assignments.length;
  const totalStudents = assignments.reduce((sum, a) => sum + (a.totalStudents || 0), 0);
  const totalGraded = assignments.reduce((sum, a) => sum + (a.gradedStudents || 0), 0);
  const overallProgress = totalStudents > 0 ? Math.round((totalGraded / totalStudents) * 100) : 0;

  const handleGoToGrading = (classId, subjectId, sem) => {
    navigate('/teacher/grades', {
      state: { selectedClassId: classId, selectedSubjectId: subjectId, selectedSemester: sem },
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        {/* VÙNG 1: HEADER & TEACHER IDENTITY */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[11px] font-bold uppercase tracking-wider">
                Cổng Thông Tin Giảng Viên &amp; Quản Lý Điểm Học Phần
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-xs font-mono font-bold text-slate-800">
                Mã GV: {user?.teacherCode || 'GV'}
              </span>
            </div>
            <h1 className="header-title">
              Xin chào, {user?.fullName || user?.email || 'Thầy/Cô'}
            </h1>
            <p className="header-subtitle">
              Theo dõi danh sách các lớp học phần được Nhà trường phân công và thực hiện nhập điểm quá trình, điểm thi kết thúc môn.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadMyAssignments}
              disabled={loading}
              className="btn-sys-secondary"
            >
              <IconRefresh className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới phân công</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/teacher/grades')}
              className="btn-sys-primary"
            >
              <IconChartBar className="w-4 h-4" />
              <span>Vào Sổ Nhập Điểm</span>
            </button>
          </div>
        </div>

        {/* VÙNG 2: KPI STAT CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="stat-card border-l-4 border-l-[#1E3A8A] flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Lớp / Học Phần Phụ Trách
              </p>
              <p className="text-3xl font-extrabold text-slate-900 academic-tabular mt-2">
                {totalClasses}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 text-[#1E3A8A] border border-blue-200">
              <IconBookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="stat-card border-l-4 border-l-teal-600 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tổng Sĩ Số Sinh Viên
              </p>
              <p className="text-3xl font-extrabold text-slate-900 academic-tabular mt-2">
                {totalStudents}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <IconUsers className="w-5 h-5" />
            </div>
          </div>

          <div className="stat-card border-l-4 border-l-emerald-600 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Sinh Viên Đã Có Điểm
              </p>
              <p className="text-3xl font-extrabold text-emerald-700 academic-tabular mt-2">
                {totalGraded}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <IconCheckCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="stat-card border-l-4 border-l-amber-500 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tiến Độ Hoàn Thành
              </p>
              <p className="text-3xl font-extrabold text-amber-600 academic-tabular mt-2">
                {overallProgress}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <IconChartBar className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* VÙNG 3: BỘ LỌC HỌC KỲ & DANH SÁCH LỚP PHỤ TRÁCH */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Danh Sách Lớp &amp; Học Phần Được Phân Công
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Nhấp vào lớp học phần đang mở chấm để nhập điểm quá trình và điểm thi cuối kỳ.
            </p>
          </div>

          <FilterBar
            fields={[
              {
                key: 'searchTerm',
                label: 'Từ khóa',
                type: 'text',
                placeholder: 'Mã môn, tên môn học, tên lớp...',
                colSpan: 'sm:col-span-2',
              },
              {
                key: 'semester',
                label: 'Học kỳ',
                type: 'select',
                options: [
                  { value: '', label: 'Tất cả học kỳ' },
                  ...allSemesters.map((s) => ({ value: s, label: s })),
                ],
              },
              {
                key: 'lockStatus',
                label: 'Trạng thái đợt chấm',
                type: 'select',
                options: [
                  { value: '', label: 'Tất cả' },
                  { value: 'OPEN', label: 'Đang mở chấm' },
                  { value: 'LOCKED', label: 'Đã khóa' },
                ],
              },
              {
                key: 'progressStatus',
                label: 'Tiến độ nhập điểm',
                type: 'select',
                advanced: true,
                options: [
                  { value: '', label: 'Tất cả tiến độ' },
                  { value: 'DONE', label: 'Đã hoàn thành 100%' },
                  { value: 'IN_PROGRESS', label: 'Đang nhập điểm' },
                  { value: 'NOT_STARTED', label: 'Chưa nhập điểm' },
                ],
              },
            ]}
            values={filters}
            onApply={(next) => setFilters(next)}
            onReset={() => setFilters(DEFAULT_FILTERS)}
            sortOptions={[
              { value: 'semester:desc', label: 'Học kỳ mới nhất' },
              { value: 'className:asc', label: 'Tên lớp (A → Z)' },
              { value: 'subjectName:asc', label: 'Tên học phần (A → Z)' },
              { value: 'progress:desc', label: 'Tiến độ cao → thấp' },
              { value: 'progress:asc', label: 'Tiến độ thấp → cao' },
            ]}
            sortValue={sortValue}
            onSortChange={(val) => setSortValue(val)}
            resultCount={filteredAssignments.length}
            totalCount={assignments.length}
            itemLabel="lớp học phần"
          />
        </div>

        {/* Grid of Assigned Classes */}
        {loading ? (
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-500">
            <span className="inline-block w-6 h-6 border-2 border-blue-200 border-t-[#1E3A8A] rounded-full animate-spin mb-2" />
            <p>Đang tải danh sách phân công giảng dạy...</p>
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-12 text-center text-xs text-slate-500">
            Không tìm thấy lớp học phần nào phù hợp với điều kiện lọc.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredAssignments.map((item) => {
              const progress =
                item.totalStudents > 0
                  ? Math.round((item.gradedStudents / item.totalStudents) * 100)
                  : 0;
              const isCompleted = progress === 100 && item.totalStudents > 0;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-md transition duration-200 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-md bg-blue-50 text-[#1E3A8A] font-mono text-xs font-bold border border-blue-200">
                        {item.subjectCode}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-300">
                            <IconLock className="w-3 h-3" />
                            <span>Đã khóa</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <IconUnlock className="w-3 h-3" />
                            <span>Đang mở chấm</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <h3
                      className="text-sm font-bold text-slate-900 mt-3 line-clamp-1"
                      title={item.subjectName}
                    >
                      {item.subjectName}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
                      <span>
                        Lớp: <strong className="font-mono text-[#1E3A8A]">{item.className}</strong>
                      </span>
                      <span>•</span>
                      <span>{item.credits} tín chỉ</span>
                      <span>•</span>
                      <span className="font-semibold text-slate-700">{item.semester}</span>
                    </div>

                    {item.facultyName && (
                      <div className="text-[11px] text-slate-500 mt-1 truncate">
                        Khoa: {item.facultyName}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">
                          Tiến độ nhập điểm ({item.gradedStudents}/{item.totalStudents} SV)
                        </span>
                        <span
                          className={`font-bold academic-tabular ${
                            isCompleted ? 'text-emerald-700' : 'text-[#1E3A8A]'
                          }`}
                        >
                          {progress}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isCompleted ? 'bg-emerald-600' : 'bg-[#2563EB]'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {item.isLocked ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleGoToGrading(item.academicClassId, item.subjectId, item.semester)
                        }
                        className="btn-sys-secondary w-full"
                      >
                        <span>Xem danh sách lớp (Đã khóa)</span>
                        <IconChevronRight className="w-4 h-4 text-slate-500" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleGoToGrading(item.academicClassId, item.subjectId, item.semester)
                        }
                        className="btn-sys-primary w-full"
                      >
                        <span>{progress > 0 ? 'Tiếp tục chấm điểm' : 'Bắt đầu chấm điểm'}</span>
                        <IconChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;
