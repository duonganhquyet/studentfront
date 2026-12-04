import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { classMonitorService } from '../../services/classMonitorService';
import { useSchool } from '../../hooks/useSchool';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { FilterBar } from '../../components/FilterBar';
import { matchesKeyword, matchesNumberRange, sortItems } from '../../utils/filterHelpers';
import { createPasteExcelDialog } from '../../utils/bangDanExcelHelper';
import { openInAnPreview } from '../../utils/inAnSetup';
import {
  IconUsers,
  IconUserCheck,
  IconRefresh,
  IconDownload,
  IconUpload,
  IconPlus,
  IconX,
} from '../../components/Icons';

const DEFAULT_FILTERS = {
  searchTerm: '',
  facultyName: '',
  majorName: 'ALL',
  status: 'ALL',
  minStudents: '',
  maxStudents: '',
};

export const ClassMonitorManagement = () => {
  const { currentSchool } = useSchool();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Filters
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortValue, setSortValue] = useState('className:asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Single Assign Modal
  const [selectedClass, setSelectedClass] = useState(null);
  const [classStudents, setClassStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // BangDanExcel dialog ref
  const pasteDialogRef = useRef(null);

  const fetchClassMonitors = useCallback(async () => {
    setLoading(true);
    try {
      const data = await classMonitorService.getAll();
      setClasses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Lỗi tải danh sách lớp trưởng:', err);
      setToast({
        message: err.response?.data?.message || 'Không thể tải danh sách lớp hành chính và lớp trưởng.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClassMonitors();
  }, [fetchClassMonitors]);

  // Hủy hộp thoại BangDanExcel khi unmount
  useEffect(() => {
    return () => {
      if (pasteDialogRef.current) {
        pasteDialogRef.current.huy();
        pasteDialogRef.current = null;
      }
    };
  }, []);

  // Mở hộp thoại BangDanExcel để thêm / cập nhật lớp trưởng hàng loạt từ Excel
  const handleOpenPasteExcel = () => {
    try {
      if (pasteDialogRef.current) {
        pasteDialogRef.current.huy();
        pasteDialogRef.current = null;
      }

      const validClassNames = classes.map((c) => c.className).filter(Boolean);
      const validClassSet = new Set(validClassNames.map((n) => n.trim().toLowerCase()));

      const dialog = createPasteExcelDialog({
        tieuDe: 'Thêm / Bổ nhiệm Lớp trưởng từ bảng dán Excel',
        ghiChu:
          'Copy các cột [Tên lớp | MSSV | Họ tên (tuỳ chọn)] từ Excel rồi nhấn Ctrl+V vào ô đầu tiên. Hệ thống sẽ tự kiểm tra tên lớp và MSSV trước khi lưu.',
        cot: [
          {
            truong: 'className',
            tieuDe: 'Tên lớp',
            rong: 190,
            batBuoc: true,
            khongTrung: true,
            tenKhac: ['Lớp', 'Mã lớp', 'Lớp hành chính', 'Lớp quản lý', 'Ten lop'],
            danhSach: validClassNames,
            goiY: 'VD: CNTT-K21A',
          },
          {
            truong: 'studentCode',
            tieuDe: 'MSSV Lớp trưởng',
            rong: 190,
            batBuoc: true,
            khongTrung: true,
            tenKhac: ['MSSV', 'Mã SV', 'Mã sinh viên', 'Mã học viên', 'Ma sv'],
            goiY: 'VD: SV2025001',
          },
          {
            truong: 'fullName',
            tieuDe: 'Họ và tên (tham chiếu)',
            tenKhac: ['Họ tên', 'Tên sinh viên', 'Lớp trưởng', 'Ho ten'],
            goiY: 'Không bắt buộc',
          },
        ],
        kiemTra: async (dsDong, bang) => {
          dsDong.forEach((r) => {
            const cls = (r.className || '').trim().toLowerCase();
            if (cls && validClassSet.size > 0 && !validClassSet.has(cls)) {
              bang.danhDauLoi(
                r._dong,
                'className',
                `Không tìm thấy lớp "${r.className}" trong danh sách lớp của trường.`,
                false
              );
            }
          });
        },
        luu: async (dsDong, tienDo) => {
          tienDo(20);
          const payload = dsDong.map((d) => ({
            rowNumber: d.dong,
            className: d.duLieu.className,
            studentCode: d.duLieu.studentCode,
            fullName: d.duLieu.fullName || '',
          }));

          try {
            const res = await classMonitorService.batchAssign(payload);
            tienDo(100);

            const daLuu = [];
            const loi = [];

            (res.results || []).forEach((r) => {
              if (r.success) {
                daLuu.push(r.rowNumber);
              } else {
                loi.push({
                  dong: r.rowNumber,
                  truong: r.field || 'studentCode',
                  thongBao: r.message || 'Không thể bổ nhiệm lớp trưởng.',
                });
              }
            });

            if (daLuu.length > 0) {
              fetchClassMonitors();
            }

            return { daLuu, loi };
          } catch (err) {
            const msg = err.response?.data?.message || 'Lỗi máy chủ khi bổ nhiệm lớp trưởng hàng loạt.';
            setToast({ message: msg, type: 'error' });
            return { daLuu: [], loi: [{ dong: dsDong[0]?.dong || 1, truong: 'className', thongBao: msg }], loiChung: true };
          }
        },
        thongBaoNgoai: (loai, noiDung) => {
          const mappedType =
            loai === 'thanhCong' ? 'success' : loai === 'loi' ? 'error' : loai === 'canhBao' ? 'warning' : 'info';
          setToast({ message: noiDung, type: mappedType });
        },
      });

      pasteDialogRef.current = dialog;
      dialog.mo();
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở bảng dán Excel.', type: 'error' });
    }
  };

  // Mở modal chọn lớp trưởng cho 1 lớp
  const handleOpenAssignModal = async (cls) => {
    setSelectedClass(cls);
    setSelectedStudentId(cls.monitorStudentId ? String(cls.monitorStudentId) : '');
    setClassStudents([]);
    setLoadingStudents(true);
    try {
      const students = await classMonitorService.getStudentsByClass(cls.id);
      setClassStudents(Array.isArray(students) ? students : []);
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Không thể tải danh sách sinh viên của lớp.',
        type: 'error',
      });
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleAssignSingle = async (e) => {
    e.preventDefault();
    if (!selectedClass || !selectedStudentId) {
      setToast({ message: 'Vui lòng chọn sinh viên làm lớp trưởng.', type: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await classMonitorService.assign(selectedClass.id, Number(selectedStudentId));
      setToast({ message: res?.message || 'Bổ nhiệm lớp trưởng thành công!', type: 'success' });
      setSelectedClass(null);
      fetchClassMonitors();
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Lỗi khi bổ nhiệm lớp trưởng.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMonitor = async (cls) => {
    if (!window.confirm(`Bạn có chắc muốn gỡ lớp trưởng "${cls.monitorFullName || cls.monitorStudentCode}" khỏi lớp ${cls.className}?`)) {
      return;
    }
    try {
      const res = await classMonitorService.remove(cls.id);
      setToast({ message: res?.message || 'Đã gỡ lớp trưởng thành công.', type: 'success' });
      fetchClassMonitors();
    } catch (err) {
      setToast({
        message: err.response?.data?.message || 'Không thể gỡ lớp trưởng.',
        type: 'error',
      });
    }
  };

  // Bộ lọc
  const facultiesList = useMemo(
    () => Array.from(new Set(classes.map((c) => c.facultyName).filter(Boolean))).sort(),
    [classes]
  );
  const majorsList = useMemo(
    () => Array.from(new Set(classes.map((c) => c.majorName).filter(Boolean))).sort(),
    [classes]
  );

  const filteredClasses = useMemo(() => {
    const matched = classes.filter((c) => {
      const matchSearch = matchesKeyword(
        [c.className, c.majorName, c.facultyName, c.monitorStudentCode, c.monitorFullName, c.monitorEmail],
        filters.searchTerm
      );
      const matchFaculty = !filters.facultyName || c.facultyName === filters.facultyName;
      const matchMajor = !filters.majorName || filters.majorName === 'ALL' || c.majorName === filters.majorName;
      const matchStatus =
        !filters.status ||
        filters.status === 'ALL' ||
        (filters.status === 'ASSIGNED' && Boolean(c.monitorStudentId)) ||
        (filters.status === 'UNASSIGNED' && !c.monitorStudentId);
      const matchStudents = matchesNumberRange(c.studentCount, filters.minStudents, filters.maxStudents);
      return matchSearch && matchFaculty && matchMajor && matchStatus && matchStudents;
    });

    return sortItems(matched, sortValue, {
      className: (c) => c.className || '',
      majorName: (c) => c.majorName || '',
      studentCount: (c) => Number(c.studentCount ?? 0),
    });
  }, [classes, filters, sortValue]);

  const filterFields = useMemo(
    () => [
      {
        key: 'searchTerm',
        label: 'Từ khóa',
        type: 'text',
        placeholder: 'Tên lớp, chuyên ngành, MSSV, họ tên lớp trưởng...',
        colSpan: 'sm:col-span-2',
      },
      {
        key: 'majorName',
        label: 'Chuyên ngành',
        type: 'select',
        defaultValue: 'ALL',
        options: [
          { value: 'ALL', label: 'Tất cả chuyên ngành' },
          ...majorsList.map((m) => ({ value: m, label: m })),
        ],
      },
      {
        key: 'status',
        label: 'Trạng thái lớp trưởng',
        type: 'select',
        defaultValue: 'ALL',
        options: [
          { value: 'ALL', label: 'Tất cả trạng thái' },
          { value: 'ASSIGNED', label: 'Đã có lớp trưởng' },
          { value: 'UNASSIGNED', label: 'Chưa có lớp trưởng' },
        ],
      },
      {
        key: 'facultyName',
        label: 'Khoa quản lý',
        type: 'select',
        advanced: true,
        options: [
          { value: '', label: 'Tất cả khoa' },
          ...facultiesList.map((f) => ({ value: f, label: f })),
        ],
      },
      {
        key: 'minStudents',
        label: 'Sĩ số từ',
        type: 'number',
        min: 0,
        placeholder: 'VD: 10',
        advanced: true,
      },
      {
        key: 'maxStudents',
        label: 'Sĩ số đến',
        type: 'number',
        min: 0,
        placeholder: 'VD: 80',
        advanced: true,
      },
    ],
    [majorsList, facultiesList]
  );

  const sortOptions = [
    { value: 'className:asc', label: 'Tên lớp (A → Z)' },
    { value: 'className:desc', label: 'Tên lớp (Z → A)' },
    { value: 'studentCount:desc', label: 'Sĩ số cao → thấp' },
    { value: 'studentCount:asc', label: 'Sĩ số thấp → cao' },
    { value: 'majorName:asc', label: 'Chuyên ngành (A → Z)' },
  ];

  const totalAssigned = classes.filter((c) => Boolean(c.monitorStudentId)).length;
  const totalUnassigned = classes.length - totalAssigned;
  const coveragePct = classes.length > 0 ? Math.round((totalAssigned / classes.length) * 100) : 0;

  const totalPages = Math.ceil(filteredClasses.length / pageSize) || 1;
  const paginatedClasses = filteredClasses.slice((page - 1) * pageSize, page * pageSize);

  // Xem trước / In / PDF / Xuất Excel (.xlsx) danh sách lớp trưởng qua InAn
  const handlePrintExport = async () => {
    if (filteredClasses.length === 0) {
      setToast({ message: 'Không có dữ liệu lớp hành chính để xuất/in.', type: 'error' });
      return;
    }
    try {
      const filterDesc = [
        filters.facultyName ? `Khoa: ${filters.facultyName}` : '',
        filters.majorName && filters.majorName !== 'ALL' ? `Ngành: ${filters.majorName}` : '',
        filters.status === 'ASSIGNED'
          ? 'Trạng thái: Đã có lớp trưởng'
          : filters.status === 'UNASSIGNED'
          ? 'Trạng thái: Chưa có lớp trưởng'
          : '',
      ]
        .filter(Boolean)
        .join(' | ');

      await openInAnPreview(
        'SAM/DanhSachLopTruong',
        {
          items: filteredClasses,
          boLoc: filterDesc || 'Toàn bộ các lớp hành chính của trường',
        },
        currentSchool
      );
    } catch (err) {
      setToast({ message: err.message || 'Không thể mở cửa sổ In / Xuất Excel.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header & Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold uppercase tracking-wider mb-2">
              Ban Cán Sự Lớp & Công Tác Sinh Viên
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Quản Lý Lớp Trưởng Các Lớp Hành Chính
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Phân công, cập nhật danh sách lớp trưởng nhanh chóng bằng cách dán trực tiếp từ Excel (Ctrl+V) và in/xuất báo cáo chuẩn NĐ 30.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrintExport}
              disabled={filteredClasses.length === 0}
              className="px-3.5 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <IconDownload className="w-4 h-4 text-emerald-700" />
              <span>In / Xuất Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={handleOpenPasteExcel}
              className="px-4 py-2 rounded-md bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconUpload className="w-4 h-4" />
              <span>Thêm Lớp trưởng (Dán từ Excel)</span>
            </button>

            <button
              type="button"
              onClick={fetchClassMonitors}
              disabled={loading}
              className="px-3 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <IconRefresh className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200">
          <div className="stat-card border-l-4 border-l-[#1E3A8A]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Tổng số lớp hành chính
            </span>
            <span className="text-2xl font-extrabold text-slate-900 font-mono mt-1 block">{classes.length}</span>
            <span className="text-[11px] text-slate-500">Toàn bộ các lớp đang quản lý</span>
          </div>

          <div className="stat-card border-l-4 border-l-emerald-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Đã có Lớp trưởng
            </span>
            <span className="text-2xl font-extrabold text-emerald-700 font-mono mt-1 block">{totalAssigned}</span>
            <span className="text-[11px] text-slate-500">Lớp đã bổ nhiệm ban cán sự</span>
          </div>

          <div className="stat-card border-l-4 border-l-amber-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Chưa có Lớp trưởng
            </span>
            <span className="text-2xl font-extrabold text-amber-700 font-mono mt-1 block">{totalUnassigned}</span>
            <span className="text-[11px] text-slate-500">Cần bổ nhiệm bổ sung</span>
          </div>

          <div className="stat-card border-l-4 border-l-blue-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Tỷ lệ phủ lớp trưởng
            </span>
            <span className="text-2xl font-extrabold text-[#1E3A8A] font-mono mt-1 block">{coveragePct}%</span>
            <span className="text-[11px] text-slate-500">Tiến độ kiện toàn ban cán sự</span>
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <FilterBar
            fields={filterFields}
            values={filters}
            onApply={(next) => {
              setFilters(next);
              setPage(1);
            }}
            onReset={() => {
              setFilters(DEFAULT_FILTERS);
              setPage(1);
            }}
            sortOptions={sortOptions}
            sortValue={sortValue}
            onSortChange={(val) => {
              setSortValue(val);
              setPage(1);
            }}
            resultCount={filteredClasses.length}
            totalCount={classes.length}
            itemLabel="lớp hành chính"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center">STT</th>
                <th className="py-3 px-4">Tên Lớp</th>
                <th className="py-3 px-4">Chuyên ngành / Khoa</th>
                <th className="py-3 px-4 text-center">Sĩ số</th>
                <th className="py-3 px-4">Lớp trưởng hiện tại</th>
                <th className="py-3 px-4">Liên hệ</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Đang tải danh sách lớp hành chính...
                  </td>
                </tr>
              ) : paginatedClasses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Không có lớp hành chính nào phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                paginatedClasses.map((cls, idx) => (
                  <tr key={cls.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-4 text-center text-slate-500 font-mono">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#1E3A8A]">{cls.className}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{cls.majorName || '—'}</div>
                      {cls.facultyName && <div className="text-[11px] text-slate-500">{cls.facultyName}</div>}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-semibold text-slate-700">
                      {cls.studentCount}
                    </td>
                    <td className="py-3 px-4">
                      {cls.monitorStudentId ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                            <IconUserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            {cls.monitorFullName || 'Chưa cập nhật tên'}
                          </span>
                          <div className="text-[11px] font-mono text-slate-500">
                            MSSV: {cls.monitorStudentCode}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                          Chưa phân công
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {cls.monitorStudentId ? (
                        <div className="space-y-0.5 text-[11px]">
                          <div>{cls.monitorEmail || '—'}</div>
                          <div className="font-mono text-slate-500">{cls.monitorPhoneNumber || ''}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenAssignModal(cls)}
                          className="px-2.5 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <IconPlus className="w-3 h-3" />
                          <span>{cls.monitorStudentId ? 'Đổi lớp trưởng' : 'Chọn lớp trưởng'}</span>
                        </button>
                        {cls.monitorStudentId && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMonitor(cls)}
                            className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Gỡ lớp trưởng"
                          >
                            <IconX className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-200">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPage(1);
            }}
            totalCount={filteredClasses.length}
            itemLabel="lớp"
          />
        </div>
      </div>

      {/* Modal chọn / đổi lớp trưởng cho 1 lớp */}
      <Modal
        isOpen={Boolean(selectedClass)}
        onClose={() => setSelectedClass(null)}
        title={`Bổ nhiệm Lớp trưởng — Lớp ${selectedClass?.className || ''}`}
      >
        <form onSubmit={handleAssignSingle} className="space-y-4">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <div>
              Chuyên ngành: <strong className="text-slate-800">{selectedClass?.majorName || '—'}</strong>
            </div>
            <div className="mt-1">
              Lớp trưởng hiện tại:{' '}
              <strong className="text-slate-800">
                {selectedClass?.monitorStudentId
                  ? `${selectedClass.monitorFullName || ''} (${selectedClass.monitorStudentCode})`
                  : 'Chưa phân công'}
              </strong>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chọn sinh viên thuộc lớp {selectedClass?.className} <span className="text-rose-600">*</span>
            </label>
            {loadingStudents ? (
              <div className="text-xs text-slate-500 py-2">Đang tải danh sách sinh viên của lớp...</div>
            ) : classStudents.length === 0 ? (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Lớp này chưa có sinh viên nào được gán. Vui lòng thêm sinh viên vào lớp trước hoặc sử dụng chức năng Dán từ Excel.
              </div>
            ) : (
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="">-- Chọn sinh viên --</option>
                {classStudents.map((sv) => (
                  <option key={sv.id} value={sv.id}>
                    {sv.studentCode} — {sv.fullName || '(Chưa có họ tên)'} {sv.email ? `(${sv.email})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setSelectedClass(null)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedStudentId}
              className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Đang lưu...' : 'Xác nhận bổ nhiệm'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ClassMonitorManagement;
