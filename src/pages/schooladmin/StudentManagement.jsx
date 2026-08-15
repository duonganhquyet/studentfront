import React, { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import { StudentStatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { Modal } from '../../components/Modal';
import { StudentDetailModal } from './StudentDetailModal';
import { Toast } from '../../components/Toast';
import { vietnamProvincesService } from '../../services/vietnamProvincesService';
import {
  IconUsers,
  IconPlus,
  IconSearch,
  IconRefresh,
  IconKey,
  IconCheckCircle,
} from '../../components/Icons';

export const StudentManagement = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Filter & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('');
  const [majorFilter, setMajorFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState({ message: '', type: 'success' });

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

  // Academic Edit Form
  const [editAcademicFaculty, setEditAcademicFaculty] = useState('');
  const [editAcademicMajor, setEditAcademicMajor] = useState('');
  const [editAcademicClass, setEditAcademicClass] = useState('');

  // Batch Import Form
  const [rawTextData, setRawTextData] = useState('');
  const [parsedItems, setParsedItems] = useState([]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  // Change Status Form
  const [newStatus, setNewStatus] = useState('Studying');
  const [statusReason, setStatusReason] = useState('');

  const fetchStudents = async (currentPage = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await studentService.getStudents({
        searchTerm,
        isActive: isActiveFilter === '' ? null : isActiveFilter === 'true',
        facultyName: facultyFilter,
        majorName: majorFilter,
        className: classFilter,
        pageNumber: currentPage,
        pageSize: 10,
      });
      setStudents(data.items || data.data || data || []);
      setTotalPages(data.totalPages || 1);
      setPage(currentPage);
    } catch (err) {
      console.error('Lỗi tải danh sách sinh viên:', err);
      setError(err.response?.data?.message || 'Không thể lấy danh sách sinh viên.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents(1);
    
    // Fetch provinces on load
    vietnamProvincesService.getProvinces()
      .then(data => setProvinces(data))
      .catch(err => console.error(err));
  }, [searchTerm, isActiveFilter, facultyFilter, majorFilter, classFilter]);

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

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-teal-500/20">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-3">
            <IconUsers className="w-6 h-6 text-teal-400" />
            <span>Quản Lý Sinh Viên Nghề Ngành</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Danh sách sinh viên toàn trường - Tự động gửi Email mật khẩu khi tạo mới</p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              setRawTextData('');
              setParsedItems([]);
              setImportResult(null);
              setIsImportModalOpen(true);
            }}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 text-xs font-semibold transition-all cursor-pointer"
          >
            <span>📁 Nhập từ Excel / CSV Batch</span>
          </button>

          <button
            onClick={() => {
              setStudentCode('');
              setEmail('');
              handleGenerateRandomPassword();
              setIsAddModalOpen(true);
            }}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 hover:opacity-95 transition-all cursor-pointer"
          >
            <IconPlus className="w-4 h-4" />
            <span>Thêm Sinh Viên Mới</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4 p-4 glass-panel rounded-2xl border border-slate-800">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 w-full">
          <div className="relative">
            <IconSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm MSSV, Email, Tên..."
              className="w-full pl-10 pr-3 py-2 rounded-xl glass-input text-xs"
            />
          </div>

          <input
            type="text"
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            placeholder="Lọc Khoa..."
            className="px-3 py-2 rounded-xl glass-input text-xs"
          />

          <input
            type="text"
            value={majorFilter}
            onChange={(e) => setMajorFilter(e.target.value)}
            placeholder="Lọc Ngành..."
            className="px-3 py-2 rounded-xl glass-input text-xs"
          />

          <input
            type="text"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            placeholder="Lọc Lớp..."
            className="px-3 py-2 rounded-xl glass-input text-xs"
          />

          <select
            value={isActiveFilter}
            onChange={(e) => setIsActiveFilter(e.target.value)}
            className="px-3 py-2 rounded-xl glass-input text-xs text-slate-300"
          >
            <option value="">Tất cả trạng thái TK</option>
            <option value="true">TK Hoạt động</option>
            <option value="false">TK Bị khóa</option>
          </select>
        </div>

        <button
          onClick={() => fetchStudents(page)}
          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors cursor-pointer self-end xl:self-auto shrink-0"
          title="Tải lại"
        >
          <IconRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Student Table */}
      <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <span className="inline-block w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin mb-2" />
            <p>Đang tải danh sách sinh viên...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Chưa tìm thấy sinh viên nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3.5">Sinh Viên</th>
                  <th className="px-6 py-3.5">Lớp / Ngành / Khoa</th>
                  <th className="px-6 py-3.5">Email Sinh Viên</th>
                  <th className="px-6 py-3.5">Đăng Nhập Lần Đầu</th>
                  <th className="px-6 py-3.5">Trạng thái Học vụ</th>
                  <th className="px-6 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        {st.avatarUrl ? (
                          <img
                            src={st.avatarUrl}
                            alt={st.fullName || st.studentCode}
                            className="w-10 h-10 rounded-full object-cover border border-teal-500/30 shadow-sm"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-teal-400 text-sm">
                            {(st.fullName || st.studentCode || 'SV').substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-white text-sm">{st.fullName || 'Chưa cập nhật tên'}</p>
                          <p className="font-mono text-xs text-teal-400 font-bold">{st.studentCode || st.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 font-medium text-[11px]">
                          Lớp: {st.className || 'N/A'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 font-medium">Ngành: {st.majorName || 'N/A'}</p>
                      <p className="text-[11px] text-slate-400">Khoa: {st.facultyName || 'N/A'}</p>
                    </td>
                    <td className="px-6 py-4 text-white font-medium">{st.email}</td>
                    <td className="px-6 py-4">
                      {st.isFirstLogin ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          ⚠️ Chưa đổi MK
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          ✓ Đã hoạt động
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <StudentStatusBadge status={st.academicStatus} />
                    </td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => openAcademicModal(st)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors border ${
                          !st.facultyName || !st.majorName || !st.className
                            ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                            : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                        }`}
                      >
                        {!st.facultyName || !st.majorName || !st.className ? '⚠️ Bổ Sung Học Vụ' : '✏️ Sửa Học Vụ'}
                      </button>

                      <button
                        onClick={() => openDetailModal(st)}
                        className="px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[11px] font-medium transition-colors"
                      >
                        Profile & Paper
                      </button>

                      <button
                        onClick={() => openStatusModal(st)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors"
                      >
                        Đổi Trạng Thái
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination currentPage={page} totalPages={totalPages} onPageChange={(p) => fetchStudents(p)} />
      </div>

      {/* Add Single Student Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Thêm Tài Khoản Sinh Viên Mới" maxWidth="max-w-3xl">
        <form onSubmit={handleCreateStudent} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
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
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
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
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Tên Khoa * (Không phân biệt hoa thường)
            </label>
            <input
              type="text"
              required
              value={facultyName}
              onChange={(e) => setFacultyName(e.target.value)}
              placeholder="VD: Khoa Công Nghệ Thông Tin"
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Tên Ngành *
              </label>
              <input
                type="text"
                required
                value={majorName}
                onChange={(e) => setMajorName(e.target.value)}
                placeholder="VD: Kỹ Thuật Phần Mềm"
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Tên Lớp Quản Lý *
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="VD: K26-KTPM01"
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm font-mono"
              />
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 mt-4">
            <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-3">Thông Tin Cá Nhân & CCCD</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Họ và Tên *</label>
                <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Nguyễn Văn A" className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Giới Tính</label>
                <select value={gender} onChange={e => setGender(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-slate-300">
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Ngày Sinh</label>
                <input type="date" value={dob} onChange={e => setDob(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Số CCCD</label>
                <input type="text" value={idNumber} onChange={e => setIdNumber(e.target.value)} placeholder="00120..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Ngày Cấp</label>
                <input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Nơi Cấp</label>
                <input type="text" value={issuePlace} onChange={e => setIssuePlace(e.target.value)} placeholder="Cục CS QLHC..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm" />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 mt-4">
            <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-3">Hộ Khẩu / Vùng Miền</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Mã Vùng Tỉnh/TP</label>
                <input type="text" value={phoneCodeInput} onChange={e => setPhoneCodeInput(e.target.value)} placeholder="Nhập mã vùng (VD: 1, 79)" className="w-full px-4 py-2.5 rounded-xl glass-input text-sm border-teal-500/30 bg-teal-900/10" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Tỉnh/Thành Phố</label>
                <input type="text" readOnly value={provinceName} placeholder="Tự động điền..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm bg-slate-800 text-slate-400" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Phường/Xã *</label>
                <select required value={wardName} onChange={e => setWardName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-slate-300">
                  <option value="">-- Chọn Phường/Xã --</option>
                  {wards.map(w => (
                    <option key={w.code} value={w.name}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Khu Vực (Loại 1,2,3)</label>
                <select value={regionType} onChange={e => setRegionType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-slate-300">
                  <option value="KV1">Khu vực 1 (KV1): Các xã thuộc vùng dân tộc và miền núi, bãi ngang ven biển, hải đảo, biên giới</option>
                  <option value="KV2-NT">Khu vực 2 - Nông thôn (KV2-NT): Nông thôn không thuộc KV1, KV2, KV3</option>
                  <option value="KV2">Khu vực 2 (KV2): Thị xã, TP trực thuộc tỉnh, huyện ngoại thành TP TTTW</option>
                  <option value="KV3">Khu vực 3 (KV3): Các quận nội thành của TP trực thuộc trung ương</option>
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 mt-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Mật khẩu Tạm thời *
              </label>
              <button
                type="button"
                onClick={handleGenerateRandomPassword}
                className="text-[11px] font-semibold text-teal-400 hover:text-teal-300 flex items-center space-x-1"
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
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm font-mono text-teal-300"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Mật khẩu này sẽ tự động được gửi tới Email của sinh viên.</p>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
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
      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title="Nhập Danh Sách Sinh Viên Từ Excel / CSV" maxWidth="max-w-4xl">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 rounded-xl bg-teal-500/10 border border-teal-500/20">
            <p className="text-xs text-teal-100">
              Hệ thống tự động sinh mật khẩu tạm thời và gửi Email. File nhập cần tuân thủ 21 cột (bao gồm Profile & Ngoại trú). 
              <br />
              Dấu phân cách: <code className="bg-slate-800 px-1.5 py-0.5 rounded text-teal-300">Dấu phẩy (,)</code> hoặc <code className="bg-slate-800 px-1.5 py-0.5 rounded text-teal-300">Tab</code>.
            </p>
            <a 
              href="/ImportSinhVienTemplate.csv" 
              download
              className="mt-2 sm:mt-0 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              ⬇️ Tải Xuống File Mẫu (.csv)
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Cách 1: Tải file (.csv / .txt)
              </label>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="w-full px-3 py-2 rounded-xl glass-input text-xs text-slate-300 file:mr-3 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:bg-teal-600 file:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Cách 2: Copy & Dán trực tiếp
              </label>
              <textarea
                rows={4}
                value={rawTextData}
                onChange={(e) => handleParseRawText(e.target.value)}
                placeholder={"SV001, Nguyễn Văn A, sv001@school.edu.vn, Khoa CNTT, Kỹ thuật Phần mềm, K26-KTPM01, Nam, 01/15/2004, Hà Nội, Kinh, Việt Nam, KV2, 0988123456, 123 Cầu Giấy, 456 Xuân Thủy, Nguyễn Văn B, 0909123456, Ba, Trọ ngoại trú, Trần Thị C, 0912345678"}
                className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono"
              />
            </div>
          </div>

          {/* Parsed Preview List */}
          {parsedItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-teal-400">Xem trước danh sách ({parsedItems.length} sinh viên):</span>
                <span className="text-slate-400 text-[11px]">Cột: MSSV | Email | Khoa | Ngành | Lớp</span>
              </div>
              <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/60 p-2 space-y-1">
                {parsedItems.map((item, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 py-1.5 rounded-lg bg-slate-800/40 text-xs gap-1">
                    <div className="flex items-center space-x-3">
                      <span className="font-mono text-teal-300 font-bold">{item.studentCode}</span>
                      <span className="text-slate-300">{item.email}</span>
                    </div>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                      <span>{item.facultyName || 'Khoa: N/A'}</span>
                      <span>•</span>
                      <span>{item.majorName || 'Ngành: N/A'}</span>
                      <span>•</span>
                      <span className="font-mono text-teal-400">{item.className || 'Lớp: N/A'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Import Result Summary */}
          {importResult && (
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-700 space-y-2 text-xs">
              <div className="font-bold text-white flex items-center space-x-2">
                <IconCheckCircle className="w-4 h-4 text-emerald-400" />
                <span>Kết Quả Nhập Lô:</span>
              </div>
              <p className="text-emerald-400 font-medium">✓ Khởi tạo thành công & đã gửi Email: {importResult.successCount} sinh viên</p>
              {importResult.failureCount > 0 && (
                <div>
                  <p className="text-rose-400 font-medium">✕ Bỏ qua {importResult.failureCount} dòng bị lỗi:</p>
                  <ul className="list-disc list-inside text-slate-400 text-[11px] mt-1 space-y-0.5">
                    {importResult.errorMessages.map((msg, idx) => (
                      <li key={idx}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={parsedItems.length === 0 || importing}
              onClick={handleRunBatchImport}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2 disabled:opacity-50"
            >
              {importing ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>⚡ Tiến Hành Nhập & Gửi Email ({parsedItems.length})</span>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Change Status Modal */}
      <Modal isOpen={isStatusModalOpen} onClose={() => setIsStatusModalOpen(false)} title={`Đổi Trạng Thái SV: ${selectedStudent?.fullName || selectedStudent?.studentCode || ''}`} maxWidth="max-w-md">
        <form onSubmit={handleChangeStatusSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Trạng thái mới
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
            >
              <option value="Studying">Đang học (Studying)</option>
              <option value="Suspended">Tạm dừng học (Suspended)</option>
              <option value="Quit">Thôi học (Quit) - Tự động khóa tài khoản</option>
              <option value="Graduated">Đã tốt nghiệp (Graduated)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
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

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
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
            <label className="block text-xs font-semibold text-teal-300 uppercase tracking-wider mb-1.5">
              Tên Khoa Quản Lý *
            </label>
            <input
              type="text"
              required
              value={editAcademicFaculty}
              onChange={(e) => setEditAcademicFaculty(e.target.value)}
              placeholder="VD: Khoa Công Nghệ Thông Tin"
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-emerald-300 uppercase tracking-wider mb-1.5">
              Tên Ngành Đào Tạo *
            </label>
            <input
              type="text"
              required
              value={editAcademicMajor}
              onChange={(e) => setEditAcademicMajor(e.target.value)}
              placeholder="VD: Kỹ Thuật Phần Mềm"
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-teal-400 uppercase tracking-wider mb-1.5">
              Tên Lớp Quản Lý *
            </label>
            <input
              type="text"
              required
              value={editAcademicClass}
              onChange={(e) => setEditAcademicClass(e.target.value)}
              placeholder="VD: K16-CNTT01"
              className="w-full px-4 py-2.5 rounded-xl glass-input text-sm font-mono"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsAcademicModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-bold text-xs shadow-lg flex items-center space-x-2 cursor-pointer"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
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
        onUpdateSuccess={() => fetchStudents(page)}
      />
    </div>
  );
};
