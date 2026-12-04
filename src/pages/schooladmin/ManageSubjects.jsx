import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { academicService } from '../../services/academicService';
import { IconPlus, IconSearch, IconDownload } from '../../components/Icons';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesNumberRange, sortItems } from '../../utils/filterHelpers';
import { exportDataToExcel } from '../../utils/excelExport';

const DEFAULT_SUB_FILTERS = {
  searchTerm: '',
  semester: 'ALL',
  type: 'ALL',
  minCredits: '',
  maxCredits: '',
};

const ManageSubjects = () => {
  const [majors, setMajors] = useState([]);
  const [selectedMajorId, setSelectedMajorId] = useState('');
  const [majorSearch, setMajorSearch] = useState('');
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Filters
  const [subFilters, setSubFilters] = useState(DEFAULT_SUB_FILTERS);
  const [subSort, setSubSort] = useState('subjectCode:asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Add Major Modal
  const [isMajorModalOpen, setIsMajorModalOpen] = useState(false);
  const [majorCode, setMajorCode] = useState('');
  const [majorName, setMajorName] = useState('');
  const [submittingMajor, setSubmittingMajor] = useState(false);

  // Add Class Modal
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [classNameInput, setClassNameInput] = useState('');
  const [academicYear, setAcademicYear] = useState('2025-2029');
  const [submittingClass, setSubmittingClass] = useState(false);

  // Add Subject Modal
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [credits, setCredits] = useState(3);
  const [recommendedSemester, setRecommendedSemester] = useState('HK1 2025-2026');
  const [isRequired, setIsRequired] = useState(true);
  const [submittingSubject, setSubmittingSubject] = useState(false);

  const fetchMajors = useCallback(async () => {
    setLoading(true);
    try {
      const data = await academicService.getMajors();
      const list = Array.isArray(data) ? data : [];
      setMajors(list);
      if (list.length > 0) {
        setSelectedMajorId((prev) => prev || String(list[0].id));
      }
    } catch (err) {
      setToast({ message: 'Không thể tải danh sách chuyên ngành.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMajorDetails = useCallback(async (majorId) => {
    if (!majorId) {
      setClasses([]);
      setSubjects([]);
      return;
    }
    try {
      const [clsData, subData] = await Promise.all([
        academicService.getClassesByMajor(majorId),
        academicService.getSubjectsByMajor(majorId),
      ]);
      setClasses(Array.isArray(clsData) ? clsData : []);
      setSubjects(Array.isArray(subData) ? subData : []);
    } catch (err) {
      setToast({ message: 'Không thể tải danh sách lớp và môn học của ngành.', type: 'error' });
    }
  }, []);

  useEffect(() => {
    fetchMajors();
  }, [fetchMajors]);

  useEffect(() => {
    if (selectedMajorId) {
      fetchMajorDetails(selectedMajorId);
      setPage(1);
    }
  }, [selectedMajorId, fetchMajorDetails]);

  const currentMajor = majors.find((m) => String(m.id) === String(selectedMajorId));

  const handleCreateMajor = async (e) => {
    e.preventDefault();
    setSubmittingMajor(true);
    try {
      const created = await academicService.createMajor({
        majorCode: majorCode.trim().toUpperCase(),
        majorName: majorName.trim(),
      });
      setToast({ message: `Đã thêm chuyên ngành "${majorName}" thành công!`, type: 'success' });
      setIsMajorModalOpen(false);
      setMajorCode('');
      setMajorName('');
      await fetchMajors();
      if (created?.id) setSelectedMajorId(String(created.id));
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi tạo chuyên ngành.', type: 'error' });
    } finally {
      setSubmittingMajor(false);
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!selectedMajorId) return;
    setSubmittingClass(true);
    try {
      await academicService.createClass(Number(selectedMajorId), {
        className: classNameInput.trim().toUpperCase(),
        academicYear: academicYear.trim(),
      });
      setToast({ message: `Đã mở lớp "${classNameInput.toUpperCase()}" thành công!`, type: 'success' });
      setIsClassModalOpen(false);
      setClassNameInput('');
      fetchMajorDetails(selectedMajorId);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi mở lớp học mới.', type: 'error' });
    } finally {
      setSubmittingClass(false);
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!selectedMajorId) return;
    setSubmittingSubject(true);
    try {
      await academicService.createSubject({
        majorId: Number(selectedMajorId),
        subjectCode: subjectCode.trim().toUpperCase(),
        subjectName: subjectName.trim(),
        credits: Number(credits),
        recommendedSemester: recommendedSemester.trim(),
        isRequired,
      });
      setToast({ message: `Đã thêm môn học "${subjectName}" và đồng bộ khung đào tạo!`, type: 'success' });
      setIsSubjectModalOpen(false);
      setSubjectCode('');
      setSubjectName('');
      setCredits(3);
      fetchMajorDetails(selectedMajorId);
    } catch (err) {
      setToast({ message: err.response?.data?.message || 'Lỗi khi thêm môn học.', type: 'error' });
    } finally {
      setSubmittingSubject(false);
    }
  };

  const filteredMajors = useMemo(
    () => majors.filter((m) => matchesKeyword([m.majorName, m.majorCode, m.facultyName], majorSearch)),
    [majors, majorSearch]
  );

  const semestersList = useMemo(
    () => Array.from(new Set(subjects.map((s) => s.recommendedSemester).filter(Boolean))).sort(),
    [subjects]
  );

  const filteredSubjects = useMemo(() => {
    const matched = subjects.filter((s) => {
      if (!matchesKeyword([s.subjectCode, s.subjectName, s.recommendedSemester], subFilters.searchTerm)) return false;
      if (subFilters.semester && subFilters.semester !== 'ALL' && s.recommendedSemester !== subFilters.semester) return false;
      if (subFilters.type === 'REQUIRED' && s.isRequired === false) return false;
      if (subFilters.type === 'ELECTIVE' && s.isRequired !== false) return false;
      if (!matchesNumberRange(s.credits, subFilters.minCredits, subFilters.maxCredits)) return false;
      return true;
    });

    return sortItems(matched, subSort, {
      subjectCode: (s) => s.subjectCode || '',
      subjectName: (s) => s.subjectName || '',
      credits: (s) => Number(s.credits || 0),
      semester: (s) => s.recommendedSemester || '',
    });
  }, [subjects, subFilters, subSort]);

  const totalCredits = filteredSubjects.reduce((sum, s) => sum + (Number(s.credits) || 0), 0);
  const totalPages = Math.ceil(filteredSubjects.length / pageSize) || 1;
  const paginatedSubjects = filteredSubjects.slice((page - 1) * pageSize, page * pageSize);

  const handleExportSubjectsExcel = () => {
    if (filteredSubjects.length === 0) {
      setToast({ message: 'Không có môn học nào để xuất Excel.', type: 'error' });
      return;
    }
    exportDataToExcel({
      title: `KHUNG CHƯƠNG TRÌNH ĐÀO TẠO - NGÀNH: ${(currentMajor?.majorName || '').toUpperCase()}`,
      subtitle: `Mã ngành: ${currentMajor?.majorCode || '—'} | Số lớp hành chính: ${classes.length} | Tổng số môn: ${filteredSubjects.length} (${totalCredits} Tín chỉ)`,
      headers: ['STT', 'Mã Môn Học', 'Tên Học Phần', 'Số Tín Chỉ', 'Học Kỳ Khuyến Nghị', 'Loại Học Phần', 'Chuyên Ngành'],
      rows: filteredSubjects.map((s, idx) => [
        idx + 1,
        s.subjectCode,
        s.subjectName,
        Number(s.credits) || 0,
        s.recommendedSemester || 'Tự chọn',
        s.isRequired ? 'Bắt buộc' : 'Tự chọn',
        currentMajor?.majorName || '',
      ]),
      fileName: `KhungDaoTao_${currentMajor?.majorCode || 'ChuyenNganh'}.xls`,
      sheetName: 'DanhMucMonHoc',
    });
    setToast({ message: 'Đã mở cửa sổ Xem trước / In / Xuất Excel khung chương trình đào tạo!', type: 'info' });
  };

  return (
    <div className="space-y-6">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Page Header & Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Quản lý Chương trình Đào tạo
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Chuyên Ngành, Lớp Hành Chính & Môn Học
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Thiết lập cấu trúc Khoa/Ngành, mở lớp niên khóa và quản lý danh mục học phần tự động gán cho sinh viên.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportSubjectsExcel}
              disabled={filteredSubjects.length === 0}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>Xuất Excel Khung Đào Tạo</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMajorModalOpen(true)}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconPlus className="w-4 h-4 text-slate-500" />
              <span>Thêm Ngành Mới</span>
            </button>

            <button
              type="button"
              disabled={!selectedMajorId}
              onClick={() => setIsClassModalOpen(true)}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <IconPlus className="w-4 h-4 text-[#1E3A8A]" />
              <span>Mở Lớp Học</span>
            </button>

            <button
              type="button"
              disabled={!selectedMajorId}
              onClick={() => setIsSubjectModalOpen(true)}
              className="px-4 py-2 rounded-md bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              <span>Thêm Môn Học</span>
            </button>
          </div>
        </div>

        {/* Stat Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-200">
          <div className="stat-card border-l-4 border-l-slate-700">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Tổng Chuyên Ngành
            </span>
            <span className="text-2xl font-extrabold text-slate-900 font-mono mt-1 block">
              {majors.length}
            </span>
            <span className="text-[11px] text-slate-500">Đang đào tạo tại trường</span>
          </div>

          <div className="stat-card border-l-4 border-l-[#1E3A8A]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Lớp Hành Chính ({currentMajor?.majorCode || '—'})
            </span>
            <span className="text-2xl font-extrabold text-[#1E3A8A] font-mono mt-1 block">
              {classes.length}
            </span>
            <span className="text-[11px] text-slate-500">Lớp thuộc ngành đang chọn</span>
          </div>

          <div className="stat-card border-l-4 border-l-blue-700">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Số Học Phần
            </span>
            <span className="text-2xl font-extrabold text-slate-900 font-mono mt-1 block">
              {subjects.length}
            </span>
            <span className="text-[11px] text-slate-500">Môn học trong khung chương trình</span>
          </div>

          <div className="stat-card border-l-4 border-l-emerald-700">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Tổng Khối Lượng
            </span>
            <span className="text-2xl font-extrabold text-emerald-800 font-mono mt-1 block">
              {totalCredits} <span className="text-sm font-bold">TC</span>
            </span>
            <span className="text-[11px] text-slate-500">Tín chỉ tích lũy tiêu chuẩn</span>
          </div>
        </div>
      </div>

      {/* Main Layout: Left Major & Class Selector + Right Subject Curriculum Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Majors & Classes */}
        <div className="lg:col-span-4 space-y-6">
          {/* Majors List Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                1. Chọn Khoa / Chuyên Ngành ({majors.length})
              </h2>
              <button
                type="button"
                onClick={() => setIsMajorModalOpen(true)}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                + Thêm ngành
              </button>
            </div>
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <IconSearch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={majorSearch}
                  onChange={(e) => setMajorSearch(e.target.value)}
                  placeholder="Tìm nhanh chuyên ngành..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
            <div className="p-3 space-y-1.5 max-h-72 overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="py-8 text-center text-xs text-slate-400">Đang tải danh sách ngành...</div>
              ) : filteredMajors.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">Không tìm thấy chuyên ngành phù hợp.</div>
              ) : (
                filteredMajors.map((m) => {
                  const isSelected = String(m.id) === String(selectedMajorId);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMajorId(String(m.id))}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-xs'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 font-medium'
                      }`}
                    >
                      <span className="truncate pr-2">{m.majorName}</span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.majorCode}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Classes List Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                2. Lớp Hành Chính Thuộc Ngành ({classes.length})
              </h2>
              <button
                type="button"
                disabled={!selectedMajorId}
                onClick={() => setIsClassModalOpen(true)}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 disabled:opacity-40 cursor-pointer"
              >
                + Mở lớp
              </button>
            </div>
            <div className="p-4">
              {classes.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Chuyên ngành này chưa mở lớp hành chính nào.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {classes.map((c) => (
                    <div
                      key={c.id}
                      className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs"
                    >
                      <span className="font-mono font-bold text-blue-700">{c.className}</span>
                      {c.academicYear && (
                        <span className="text-[10px] text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                          {c.academicYear}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Subjects Table */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            {/* Table Toolbar */}
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Danh Mục Học Phần — {currentMajor?.majorName || 'Chưa chọn ngành'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Hiển thị {filteredSubjects.length} môn học ({totalCredits} tín chỉ)
                </p>
              </div>

              <FilterBar
                fields={[
                  {
                    key: 'searchTerm',
                    label: 'Từ khóa',
                    type: 'text',
                    placeholder: 'Mã học phần, tên môn học...',
                    colSpan: 'sm:col-span-2',
                  },
                  {
                    key: 'semester',
                    label: 'Học kỳ khuyến nghị',
                    type: 'select',
                    defaultValue: 'ALL',
                    options: [
                      { value: 'ALL', label: 'Tất cả học kỳ' },
                      ...semestersList.map((sem) => ({ value: sem, label: sem })),
                    ],
                  },
                  {
                    key: 'type',
                    label: 'Phân loại',
                    type: 'select',
                    defaultValue: 'ALL',
                    options: [
                      { value: 'ALL', label: 'Tất cả loại' },
                      { value: 'REQUIRED', label: 'Bắt buộc' },
                      { value: 'ELECTIVE', label: 'Tự chọn' },
                    ],
                  },
                  { key: 'minCredits', label: 'Tín chỉ từ', type: 'number', min: 1, max: 15, placeholder: '1', advanced: true },
                  { key: 'maxCredits', label: 'Tín chỉ đến', type: 'number', min: 1, max: 15, placeholder: '10', advanced: true },
                ]}
                values={subFilters}
                onApply={(next) => {
                  setSubFilters(next);
                  setPage(1);
                }}
                onReset={() => {
                  setSubFilters(DEFAULT_SUB_FILTERS);
                  setPage(1);
                }}
                sortOptions={[
                  { value: 'subjectCode:asc', label: 'Mã môn (A → Z)' },
                  { value: 'subjectName:asc', label: 'Tên môn (A → Z)' },
                  { value: 'credits:desc', label: 'Tín chỉ cao → thấp' },
                  { value: 'credits:asc', label: 'Tín chỉ thấp → cao' },
                ]}
                sortValue={subSort}
                onSortChange={(val) => {
                  setSubSort(val);
                  setPage(1);
                }}
                resultCount={filteredSubjects.length}
                totalCount={subjects.length}
                itemLabel="môn học"
              />
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4 text-center w-12">STT</th>
                    <th className="py-3 px-4">Mã Học Phần</th>
                    <th className="py-3 px-4">Tên Môn Học</th>
                    <th className="py-3 px-4 text-center">Số Tín Chỉ</th>
                    <th className="py-3 px-4 text-center">Học Kỳ Khuyến Nghị</th>
                    <th className="py-3 px-4 text-center">Phân Loại</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 text-slate-700">
                  {paginatedSubjects.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        Chưa có môn học nào trong danh mục hoặc không khớp bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    paginatedSubjects.map((sub, idx) => (
                      <tr key={sub.id || idx} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-slate-400">
                          {(page - 1) * pageSize + idx + 1}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-blue-700">
                          {sub.subjectCode}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {sub.subjectName}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800 font-mono font-bold">
                            {sub.credits} TC
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/70 font-semibold text-[11px]">
                            {sub.recommendedSemester || 'Chưa phân kỳ'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {sub.isRequired !== false ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              Bắt buộc
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                              Tự chọn
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredSubjects.length > 0 && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalCount={filteredSubjects.length}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(1);
                }}
                itemLabel="môn học"
              />
            )}
          </div>
        </div>
      </div>

      {/* Modal 1: Thêm Chuyên Ngành */}
      <Modal
        isOpen={isMajorModalOpen}
        onClose={() => setIsMajorModalOpen(false)}
        title="Thêm Khoa / Chuyên Ngành Đào Tạo Mới"
      >
        <form onSubmit={handleCreateMajor} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Mã Chuyên Ngành *
            </label>
            <input
              type="text"
              required
              value={majorCode}
              onChange={(e) => setMajorCode(e.target.value)}
              placeholder="VD: CNPM, ATTT, QTKD..."
              className="glass-input font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tên Chuyên Ngành Đào Tạo *
            </label>
            <input
              type="text"
              required
              value={majorName}
              onChange={(e) => setMajorName(e.target.value)}
              placeholder="VD: Kỹ thuật Phần mềm"
              className="glass-input"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsMajorModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingMajor}
              className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              {submittingMajor ? 'Đang lưu...' : 'Tạo Chuyên Ngành'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Mở Lớp Hành Chính */}
      <Modal
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        title={`Mở Lớp Hành Chính — Ngành ${currentMajor?.majorName || ''}`}
      >
        <form onSubmit={handleCreateClass} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Mã Lớp Hành Chính *
            </label>
            <input
              type="text"
              required
              value={classNameInput}
              onChange={(e) => setClassNameInput(e.target.value)}
              placeholder="VD: K26-CNPM01"
              className="glass-input font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Niên Khóa Đào Tạo
            </label>
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="VD: 2025-2029"
              className="glass-input"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsClassModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingClass}
              className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              {submittingClass ? 'Đang mở lớp...' : 'Xác Nhận Mở Lớp'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Thêm Môn Học */}
      <Modal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        title={`Thêm Học Phần Mới — Ngành ${currentMajor?.majorName || ''}`}
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mã Học Phần *
              </label>
              <input
                type="text"
                required
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                placeholder="VD: IT3040"
                className="glass-input font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Số Tín Chỉ *
              </label>
              <input
                type="number"
                min={1}
                max={15}
                required
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
                className="glass-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tên Học Phần *
            </label>
            <input
              type="text"
              required
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="VD: Lập trình Hướng đối tượng"
              className="glass-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Học Kỳ Khuyến Nghị *
              </label>
              <select
                value={recommendedSemester}
                onChange={(e) => setRecommendedSemester(e.target.value)}
                className="glass-input"
              >
                <option value="HK1 2025-2026">HK1 2025-2026</option>
                <option value="HK2 2025-2026">HK2 2025-2026</option>
                <option value="HK1 2026-2027">HK1 2026-2027</option>
                <option value="HK2 2026-2027">HK2 2026-2027</option>
                <option value="HK1 2027-2028">HK1 2027-2028</option>
                <option value="HK2 2027-2028">HK2 2027-2028</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Loại Học Phần
              </label>
              <select
                value={isRequired ? 'true' : 'false'}
                onChange={(e) => setIsRequired(e.target.value === 'true')}
                className="glass-input"
              >
                <option value="true">Học phần Bắt buộc</option>
                <option value="false">Học phần Tự chọn</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsSubjectModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingSubject}
              className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              {submittingSubject ? 'Đang thêm...' : 'Lưu Môn Học'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageSubjects;
