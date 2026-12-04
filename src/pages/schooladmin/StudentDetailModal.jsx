import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { studentService } from '../../services/studentService';
import { identityService } from '../../services/identityService';
import { documentService } from '../../services/documentService';
import { vietnamProvincesService } from '../../services/vietnamProvincesService';
import { academicService } from '../../services/academicService';
import { getImageUrl, formatDateTime, formatDate } from '../../utils/formatters';
import { StudentStatusBadge } from '../../components/StatusBadge';
import { IconFileText, IconDownload, IconLock, IconUnlock, IconEdit, IconEye } from '../../components/Icons';
import { DocumentLightboxModal } from '../../components/DocumentLightboxModal';

export const StudentDetailModal = ({ isOpen, onClose, student, onUpdateSuccess }) => {
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Extended Profile Info
  const [profile, setProfile] = useState(null);
  const [identityInfo, setIdentityInfo] = useState(null);
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Nam');
  const [placeOfBirth, setPlaceOfBirth] = useState('');
  const [ethnicity, setEthnicity] = useState('');
  const [nationality, setNationality] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [currentRoleInSchool, setCurrentRoleInSchool] = useState('');
  
  // Regional Info
  const [phoneCodeInput, setPhoneCodeInput] = useState('');
  const [provinceName, setProvinceName] = useState('');
  const [wardName, setWardName] = useState('');
  const [regionType, setRegionType] = useState('KV2');
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);

  // Academic attributes
  const [facultyName, setFacultyName] = useState('');
  const [majorId, setMajorId] = useState('');
  const [majorName, setMajorName] = useState('');
  const [className, setClassName] = useState('');
  const [academicStatus, setAcademicStatus] = useState('Studying');
  const [majorsList, setMajorsList] = useState([]);
  const [classesList, setClassesList] = useState([]);

  // Contact State
  const [address, setAddress] = useState('');
  const [temporaryAddress, setTemporaryAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianRelationship, setGuardianRelationship] = useState('');
  const [familyMembers, setFamilyMembers] = useState([]);
  // Ngoại trú
  const [residenceType, setResidenceType] = useState('');
  const [landlordName, setLandlordName] = useState('');
  const [landlordPhone, setLandlordPhone] = useState('');

  // Documents & Academic Summary
  const [documents, setDocuments] = useState([]);
  const [academicSummary, setAcademicSummary] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    if (isOpen && student) {
      loadStudentData();
    }
    
    vietnamProvincesService.getProvinces()
      .then(data => setProvinces(data))
      .catch(err => console.error(err));

    academicService.getMajors()
      .then(data => setMajorsList(data))
      .catch(err => console.error(err));
  }, [isOpen, student]);

  useEffect(() => {
    if (majorId) {
      academicService.getClassesByMajor(majorId)
        .then(setClassesList)
        .catch(console.error);
    } else {
      setClassesList([]);
    }
  }, [majorId]);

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

  const loadStudentData = async () => {
    if (!student) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const [profData, contData, docsData, identData, summaryData] = await Promise.allSettled([
        studentService.getProfile(student.id),
        studentService.getContact(student.id),
        documentService.getStudentDocuments(student.id),
        studentService.getIdentity(student.id),
        studentService.getAcademicSummary(student.id),
      ]);

      if (profData.status === 'fulfilled' && profData.value) {
        const val = profData.value;
        setProfile(val);
        setFullName(val.fullName || student.fullName || '');
        setDob(val.dateOfBirth ? val.dateOfBirth.substring(0, 10) : val.dob ? val.dob.substring(0, 10) : '');
        setGender(val.gender || 'Nam');
        setPlaceOfBirth(val.placeOfBirth || '');
        setEthnicity(val.ethnicity || '');
        setNationality(val.nationality || '');
        setRegionType(val.regionType || 'KV2');
        setPhoneCodeInput(val.phoneCodeInput || '');
        setProvinceName(val.provinceName || '');
        setWardName(val.wardName || '');
        setFacultyName(val.facultyName || student.facultyName || '');
        setMajorId(val.majorId || student.majorId || '');
        setMajorName(val.majorName || student.majorName || '');
        setClassName(val.className || student.className || '');
        setAcademicStatus(val.academicStatus || student.academicStatus || 'Studying');
        setCurrentRoleInSchool(val.currentRoleInSchool || '');
      } else {
        setFacultyName(student.facultyName || '');
        setMajorId(student.majorId || '');
        setMajorName(student.majorName || '');
        setClassName(student.className || '');
        setAcademicStatus(student.academicStatus || 'Studying');
      }

      if (contData.status === 'fulfilled' && contData.value) {
        setAddress(contData.value.address || '');
        setTemporaryAddress(contData.value.temporaryAddress || '');
        setPhoneNumber(contData.value.phoneNumber || '');
        setGuardianName(contData.value.guardianName || '');
        setGuardianPhone(contData.value.guardianPhoneNumber || contData.value.guardianPhone || '');
        setGuardianRelationship(contData.value.guardianRelationship || '');
        setFamilyMembers(contData.value.familyMembers || []);
        setResidenceType(contData.value.residenceType || '');
        setLandlordName(contData.value.landlordName || '');
        setLandlordPhone(contData.value.landlordPhone || '');
      }

      let docsList = docsData.status === 'fulfilled' && docsData.value ? [...docsData.value] : [];

      let ident = null;
      if (identData.status === 'fulfilled' && identData.value) {
        ident = identData.value;
        setIdentityInfo(ident);
      } else {
        setIdentityInfo(null);
      }

      setDocuments(docsList);
      if (summaryData.status === 'fulfilled' && summaryData.value) {
        setAcademicSummary(summaryData.value);
      } else {
        setAcademicSummary(null);
      }
    } catch (err) {
      console.error('Lỗi tải thông tin chi tiết sinh viên:', err);
    } finally {
      setLoading(false);
    }
  };

  const [isEditingAcademic, setIsEditingAcademic] = useState(false);

  const handleUpdateAcademic = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      await studentService.updateAcademicInfo(student.id, {
        facultyName,
        majorId: majorId ? parseInt(majorId) : null,
        majorName,
        className,
      });
      setMessage('Cập nhật thông tin Khoa / Ngành / Lớp thành công!');
      setIsEditingAcademic(false);
      if (onUpdateSuccess) onUpdateSuccess();
      loadStudentData();
    } catch (err) {
      console.error('Lỗi cập nhật học vụ:', err);
      setError(err.response?.data?.message || 'Không thể cập nhật thông tin học vụ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLockStatus = async () => {
    if (!student) return;
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const nextLocked = !(identityInfo?.isLocked ?? false);
      await identityService.toggleLockStatus(student.id, nextLocked);
      setMessage(`Đã ${nextLocked ? 'khóa bảo vệ' : 'mở đợt sửa cho'} hồ sơ sinh viên thành công!`);
      loadStudentData();
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (err) {
      console.error('Lỗi đổi trạng thái khóa hồ sơ:', err);
      setError(err.response?.data?.message || 'Không thể thay đổi trạng thái khóa hồ sơ.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const formData = new FormData();
      formData.append('FullName', fullName);
      if (dob) {
        formData.append('Dob', dob);
        formData.append('DateOfBirth', dob);
      }
      formData.append('Gender', gender);
      formData.append('PlaceOfBirth', placeOfBirth);
      formData.append('Ethnicity', ethnicity);
      formData.append('Nationality', nationality);
      formData.append('RegionType', regionType);
      formData.append('PhoneCodeInput', phoneCodeInput);
      formData.append('ProvinceName', provinceName);
      formData.append('WardName', wardName);
      formData.append('CurrentRoleInSchool', currentRoleInSchool);
      if (avatarFile) formData.append('Avatar', avatarFile);

      await studentService.updateProfile(student.id, formData);
      setMessage('Cập nhật Hồ sơ cá nhân thành công!');
      if (onUpdateSuccess) onUpdateSuccess();
      loadStudentData();
    } catch (err) {
      console.error('Lỗi cập nhật profile:', err);
      setError(err.response?.data?.message || 'Không thể cập nhật Hồ sơ sinh viên.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateContact = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      await studentService.updateContact(student.id, {
        address,
        temporaryAddress,
        phoneNumber,
        guardianName,
        guardianPhoneNumber: guardianPhone,
        guardianRelationship,
        residenceType,
        landlordName,
        landlordPhone,
        familyMembers
      });
      setMessage('Cập nhật Thông tin liên hệ thành công!');
      if (onUpdateSuccess) onUpdateSuccess();
      loadStudentData();
    } catch (err) {
      console.error('Lỗi cập nhật liên hệ:', err);
      setError(err.response?.data?.message || 'Không thể cập nhật Thông tin liên hệ.');
    } finally {
      setSubmitting(false);
    }
  };


  const handleDeleteDoc = async (docId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa tài liệu này? Hành động này không thể hoàn tác.')) return;
    try {
      await documentService.deleteDocument(docId);
      setMessage('Đã xóa tài liệu thành công.');
      loadStudentData();
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (err) {
      console.error('Lỗi xóa tài liệu:', err);
      setError('Không thể xóa tài liệu.');
    }
  };

  const handleReviewDoc = async (docId, status) => {
    let reason = '';
    if (status === 'Rejected') {
      reason = window.prompt('Nhập lý do từ chối tài liệu này:', 'Ảnh chụp mờ hoặc sai loại giấy tờ');
      if (reason === null) return;
    }
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      await documentService.reviewDocument(docId, status, reason);
      setMessage(status === 'Approved' ? 'Đã phê duyệt tài liệu thành công!' : 'Đã từ chối tài liệu.');
      loadStudentData();
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (err) {
      console.error('Lỗi xét duyệt tài liệu:', err);
      setError(err.response?.data?.message || 'Không thể xét duyệt tài liệu.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayAvatar = profile?.avatarUrl || student?.avatarUrl;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Hồ Sơ Toàn Diện Sinh Viên: ${fullName || student?.studentCode || ''}`}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6">
        {/* HERO SECTION: Avatar & Academic Information Card */}
        <div className="relative overflow-hidden p-6 rounded-3xl bg-paper border border-border shadow-xl">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Student Avatar */}
            <div className="relative group shrink-0">
              {displayAvatar ? (
                <img
                  src={getImageUrl(displayAvatar)}
                  alt={fullName}
                  className="w-28 h-28 md:w-32 md:h-32 rounded-2xl object-cover border-2 border-border shadow-lg group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-28 h-28 md:w-32 md:h-32 rounded-2xl bg-paper border border-border flex items-center justify-center font-bold text-ink text-3xl shadow-lg">
                  {(fullName || student?.studentCode || 'SV').substring(0, 2).toUpperCase()}
                </div>
              )}
              <span className="absolute -bottom-2 -right-2 px-2.5 py-1 rounded-full bg-brand text-surface shadow">
                AVATAR
              </span>
            </div>

            {/* Academic Info Header */}
            <div className="flex-1 text-center md:text-left space-y-2">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-ink tracking-wide">{fullName || 'Chưa cập nhật họ tên'}</h2>
                  <p className="text-xs font-mono text-ink font-bold tracking-wider mt-0.5">
                    MSSV: {student?.studentCode || student?.code}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <StudentStatusBadge status={academicStatus} />
                  {identityInfo && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleToggleLockStatus}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer shadow-sm flex items-center gap-1.5 ${
                        identityInfo.isLocked
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-amber-600 hover:bg-amber-700 text-white'
                      }`}
                      title={identityInfo.isLocked ? 'Bấm để mở đợt sửa cho sinh viên này' : 'Bấm để khóa bảo vệ hồ sơ sinh viên này'}
                    >
                      {identityInfo.isLocked ? (
                        <>
                          <IconUnlock className="w-3.5 h-3.5" />
                          <span>Mở Đợt Sửa Hồ Sơ</span>
                        </>
                      ) : (
                        <>
                          <IconLock className="w-3.5 h-3.5" />
                          <span>Khóa Bảo Vệ Hồ Sơ</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => setIsEditingAcademic(!isEditingAcademic)}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <IconEdit className="w-3.5 h-3.5 text-slate-500" />
                    <span>{isEditingAcademic ? 'Hủy Sửa' : 'Sửa Khoa/Ngành/Lớp'}</span>
                  </button>
                </div>
              </div>

              {/* Grid Academic Badges or Quick Edit Form */}
              {isEditingAcademic ? (
                <form onSubmit={handleUpdateAcademic} className="p-3 rounded-2xl bg-surface border border-border space-y-3 mt-2 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-ink mb-1">Khoa</label>
                      <select
                        required
                        value={facultyName}
                        onChange={(e) => {
                          setFacultyName(e.target.value);
                          setMajorId('');
                          setMajorName('');
                          setClassName('');
                        }}
                        className="w-full px-3 py-1.5 rounded-lg bg-surface border border-border text-xs text-ink"
                      >
                        <option value="">-- Chọn Khoa --</option>
                        {[...new Set(majorsList.map(m => m.facultyName).filter(f => f))].map(f => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-ink mb-1">Ngành</label>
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
                        className="w-full px-3 py-1.5 rounded-lg bg-surface border border-border text-xs text-ink disabled:opacity-50"
                      >
                        <option value="">-- Chọn Ngành --</option>
                        {majorsList.filter(m => m.facultyName === facultyName).map(m => (
                          <option key={m.id} value={m.id}>{m.majorCode} - {m.majorName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-ink mb-1">Lớp Quản Lý</label>
                      <select
                        required
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        disabled={!majorId}
                        className="w-full px-3 py-1.5 rounded-lg bg-surface border border-border text-xs text-ink font-mono disabled:opacity-50"
                      >
                        <option value="">-- Chọn Lớp --</option>
                        {classesList.map(c => (
                          <option key={c.id} value={c.className}>{c.className}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white font-bold text-xs shadow transition-all cursor-pointer"
                    >
                      {submitting ? 'Đang lưu...' : '💾 Lưu Khoa / Ngành / Lớp'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                  <div className="px-3.5 py-2 rounded-xl bg-paper/80 border border-border/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-ink-muted block">Khoa</span>
                      <span className="text-xs font-semibold text-ink truncate block">{facultyName || 'Chưa phân khoa'}</span>
                    </div>
                    {!facultyName && <span className="text-[10px] text-pending-text font-bold">⚠️ Trống</span>}
                  </div>

                  <div className="px-3.5 py-2 rounded-xl bg-paper/80 border border-border/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-ink-muted block">Ngành</span>
                      <span className="text-xs font-semibold text-ink truncate block">{majorName || 'Chưa phân ngành'}</span>
                    </div>
                    {!majorName && <span className="text-[10px] text-pending-text font-bold">⚠️ Trống</span>}
                  </div>

                  <div className="px-3.5 py-2 rounded-xl bg-paper/80 border border-border/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-ink-muted block">Lớp Quản Lý</span>
                      <span className="text-xs font-mono font-bold text-ink truncate block">{className || 'Chưa gán lớp'}</span>
                    </div>
                    {!className && <span className="text-[10px] text-pending-text font-bold">⚠️ Trống</span>}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-ink-muted pt-1">
                Email tài khoản: <span className="text-ink font-mono">{student?.email}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 space-x-2 text-xs font-semibold overflow-x-auto scrollbar-hide">
          {[
            { id: 'profile', label: 'Hồ sơ Lý lịch & Avatar' },
            { id: 'contact', label: 'Liên hệ & Gia đình' },
            { id: 'identity', label: 'CCCD / Định danh' },
            { id: 'residence', label: 'Thông tin Ngoại trú' },
            { id: 'documents', label: `Hồ sơ Minh chứng (${documents.length}/4)` },
            { id: 'grades', label: 'Bảng điểm & GPA' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 transition-colors border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#1E3A8A] text-[#1E3A8A] font-bold bg-blue-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        {message && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
            {message}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-ink-muted text-xs">
            <span className="inline-block w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin mb-2" />
            <p>Đang tải thông tin chi tiết sinh viên...</p>
          </div>
        ) : (
          <>
            {/* TAB 1: PROFILE */}
            {activeTab === 'profile' && (
              <form onSubmit={handleUpdateProfile} className="space-y-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Họ và Tên Sinh Viên
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Ngày sinh
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Giới tính
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Nơi sinh
                    </label>
                    <input
                      type="text"
                      value={placeOfBirth}
                      onChange={(e) => setPlaceOfBirth(e.target.value)}
                      placeholder="VD: Hà Nội, Đà Nẵng, TP.HCM..."
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Dân tộc
                    </label>
                    <input
                      type="text"
                      value={ethnicity}
                      onChange={(e) => setEthnicity(e.target.value)}
                      placeholder="VD: Kinh, Tày..."
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Quốc tịch
                    </label>
                    <input
                      type="text"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      placeholder="VD: Việt Nam"
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1">
                      Trường hiện đang làm (Phân công)
                    </label>
                    <select
                      value={currentRoleInSchool}
                      onChange={(e) => setCurrentRoleInSchool(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs bg-blue-50/70 border-blue-200 text-slate-900"
                    >
                      <option value="">Chưa phân công (Sinh viên thường)</option>
                      <option value="Lớp trưởng lớp">Lớp trưởng lớp</option>
                      <option value="Trợ giảng">Trợ giảng</option>
                    </select>
                  </div>
                </div>

                {/* HỘ KHẨU / VÙNG MIỀN */}
                <div className="border-t border-border pt-5 mt-2">
                  <h3 className="text-xs font-bold text-ink uppercase tracking-wider mb-4">
                    Hộ Khẩu / Vùng Miền
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-ink-muted font-medium mb-1 uppercase text-[10px] tracking-wider">Mã Vùng Tỉnh/TP</label>
                      <input type="text" value={phoneCodeInput} onChange={e => setPhoneCodeInput(e.target.value)} placeholder="Nhập mã vùng (VD: 1, 79)" className="w-full px-4 py-2.5 rounded-xl glass-input text-sm border-blue-200 bg-blue-50/40" />
                    </div>
                    <div>
                      <label className="block text-ink-muted font-medium mb-1 uppercase text-[10px] tracking-wider">Tỉnh/Thành Phố</label>
                      <input type="text" readOnly value={provinceName} placeholder="Tự động điền..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm bg-paper text-ink-muted" />
                    </div>
                    <div>
                      <label className="block text-ink-muted font-medium mb-1 uppercase text-[10px] tracking-wider">Phường/Xã</label>
                      <select value={wardName} onChange={e => setWardName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted">
                        <option value="">-- Chọn Phường/Xã --</option>
                        {wards.map(w => (
                          <option key={w.code} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-ink-muted font-medium mb-1 uppercase text-[10px] tracking-wider">Khu Vực (Loại 1,2,3)</label>
                      <select value={regionType} onChange={e => setRegionType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-ink-muted">
                        <option value="KV1">Khu vực 1 (KV1)</option>
                        <option value="KV2-NT">Khu vực 2 - NT (KV2-NT)</option>
                        <option value="KV2">Khu vực 2 (KV2)</option>
                        <option value="KV3">Khu vực 3 (KV3)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                    Cập nhật Ảnh Đại Diện (Avatar)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAvatarFile(e.target.files[0] || null)}
                    className="w-full px-3.5 py-1.5 rounded-xl glass-input text-xs text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#1E3A8A] cursor-pointer"
                  />
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-brand hover:opacity-90 text-surface text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
                  >
                    {submitting ? (
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <span>Lưu Thay Đổi Profile</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: CONTACT */}
            {activeTab === 'contact' && (
              <form onSubmit={handleUpdateContact} className="space-y-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Địa chỉ thường trú (HKTT)
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Số nhà, Đường, Phường/Xã..."
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Số Điện Thoại Sinh viên
                    </label>
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="0912345678"
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Họ Tên Người Giám Hộ / Phụ Huynh
                    </label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Nguyễn Văn B"
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      SĐT Người Giám Hộ
                    </label>
                    <input
                      type="text"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="0987654321"
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                      Mối quan hệ
                    </label>
                    <input
                      type="text"
                      value={guardianRelationship}
                      onChange={(e) => setGuardianRelationship(e.target.value)}
                      placeholder="VD: Cha, Mẹ, Anh/Chị..."
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-brand hover:opacity-90 text-surface text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
                  >
                    {submitting ? (
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <span>Lưu Thông Tin Liên Hệ</span>
                    )}
                  </button>
                </div>

                {familyMembers && familyMembers.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-border/50">
                    <h3 className="text-xs font-bold text-ink uppercase tracking-wider mb-3">Danh Sách Thành Viên Gia Đình</h3>
                    <div className="space-y-3">
                      {familyMembers.map((fm, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-surface border border-border">
                          <div className="flex justify-between items-start mb-2 border-b border-border/50 pb-2">
                            <div>
                              <span className="font-bold text-ink text-xs">{fm.fullName}</span>
                              <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-[#1E3A8A] border border-blue-200">{fm.relationship}</span>
                              {fm.isEmergencyContact && <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">Liên hệ khẩn cấp</span>}
                            </div>
                            <span className="text-ink-muted text-[11px] font-mono">{fm.phoneNumber || 'Không có SĐT'}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                            <div className="flex justify-between"><span className="text-ink-muted">Năm sinh:</span> <span className="text-ink-muted">{fm.birthYear || '---'}</span></div>
                            <div className="flex justify-between"><span className="text-ink-muted">Nghề nghiệp:</span> <span className="text-ink-muted">{fm.job || '---'}</span></div>
                            <div className="flex justify-between sm:col-span-2"><span className="text-ink-muted">Thường trú:</span> <span className="text-ink-muted">{fm.permanentAddress || '---'}</span></div>
                            <div className="flex justify-between sm:col-span-2"><span className="text-ink-muted">Nơi ở hiện tại:</span> <span className="text-ink-muted">{fm.currentAddress || '---'}</span></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* TAB 3: IDENTITY */}
            {activeTab === 'identity' && (
              <div className="space-y-4 py-2">
                {!identityInfo ? (
                  <div className="p-8 text-center text-ink-muted text-xs">
                    Sinh viên này chưa cập nhật thông tin Căn cước công dân.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Identity Card 1 */}
                    <div className="p-4 rounded-xl bg-surface border border-border space-y-3">
                      <h4 className="text-ink font-bold text-xs uppercase mb-2 flex items-center space-x-2">
                        <span>Thông tin thẻ CCCD</span>
                      </h4>
                      
                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Số CCCD:</span>
                        <span className="text-ink font-mono text-xs">{identityInfo.idNumber || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Họ và Tên:</span>
                        <span className="text-ink text-xs">{identityInfo.fullName || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Ngày sinh:</span>
                        <span className="text-ink text-xs">
                          {identityInfo.dateOfBirth ? formatDate(identityInfo.dateOfBirth) : '---'}
                        </span>
                      </div>

                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Giới tính:</span>
                        <span className="text-ink text-xs">{identityInfo.gender || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Quốc tịch:</span>
                        <span className="text-ink text-xs">{identityInfo.nationality || '---'}</span>
                      </div>
                    </div>

                    {/* Identity Card 2 */}
                    <div className="p-4 rounded-xl bg-surface border border-border space-y-3">
                      <h4 className="text-approved-text font-bold text-xs uppercase mb-2 flex items-center space-x-2">
                        <span>Thông tin Cư trú & Cấp phát</span>
                      </h4>
                      
                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Quê quán:</span>
                        <span className="text-ink text-xs text-right truncate w-2/3" title={identityInfo.placeOfOrigin}>{identityInfo.placeOfOrigin || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Thường trú:</span>
                        <span className="text-ink text-xs text-right truncate w-2/3" title={identityInfo.placeOfResidence}>{identityInfo.placeOfResidence || '---'}</span>
                      </div>

                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Ngày cấp:</span>
                        <span className="text-ink text-xs">
                          {identityInfo.issueDate ? formatDate(identityInfo.issueDate) : '---'}
                        </span>
                      </div>
                      
                      <div className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-ink-muted text-[11px]">Nơi cấp:</span>
                        <span className="text-ink text-xs text-right truncate w-2/3" title={identityInfo.issuePlace}>{identityInfo.issuePlace || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between pt-1">
                        <span className="text-ink-muted text-[11px]">Trạng thái xác thực:</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          identityInfo.verificationStatus === 'Verified' ? 'bg-emerald-500/20 text-approved-text border border-emerald-500/30' : 
                          identityInfo.verificationStatus === 'Pending' ? 'bg-amber-500/20 text-pending-text border border-amber-500/30' : 
                          'bg-slate-700/50 text-ink-muted border border-border'
                        }`}>
                          {identityInfo.verificationStatus === 'Verified' ? 'Đã xác thực' : 
                           identityInfo.verificationStatus === 'Pending' ? 'Chờ duyệt' : 'Chưa có'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-border/60 mt-2">
                        <div>
                          <span className="text-ink-muted text-[11px] block">Khóa hồ sơ (Đợt sửa):</span>
                          <span className={`text-xs font-bold ${identityInfo.isLocked ? 'text-amber-500' : 'text-emerald-500'}`}>
                            {identityInfo.isLocked ? '🔒 Đã Khóa (Chặn tự sửa)' : '🔓 Đang Mở (Cho phép tự sửa)'}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={handleToggleLockStatus}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-sm ${
                            identityInfo.isLocked
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-amber-600 hover:bg-amber-700 text-white'
                          }`}
                        >
                          {identityInfo.isLocked ? '🔓 Mở Đợt Sửa Cho SV' : '🔒 Khóa Hồ Sơ SV'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: RESIDENCE */}
            {activeTab === 'residence' && (
              <form onSubmit={handleUpdateContact} className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-surface border border-border">
                  <h3 className="text-xs font-bold text-ink uppercase tracking-wider mb-4 flex items-center space-x-2">
                    <span>🏠 Thông Tin Khai Báo Cư Trú Ngoại Trú / Ký Túc Xá</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-ink-muted font-medium mb-1">Hình thức ở</label>
                      <select
                        value={residenceType}
                        onChange={(e) => setResidenceType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                      >
                        <option value="Trọ ngoại trú">Trọ ngoại trú</option>
                        <option value="Ký túc xá">Ký túc xá trường</option>
                        <option value="Ở cùng gia đình">Ở cùng gia đình</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-ink-muted font-medium mb-1">Họ tên chủ hộ trọ / Quản lý KTX</label>
                      <input
                        type="text"
                        value={landlordName}
                        onChange={(e) => setLandlordName(e.target.value)}
                        placeholder="VD: Nguyễn Văn A"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-ink-muted font-medium mb-1">Số điện thoại chủ hộ trọ / BQL KTX</label>
                      <input
                        type="text"
                        value={landlordPhone}
                        onChange={(e) => setLandlordPhone(e.target.value)}
                        placeholder="0988xxxxxx"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-ink-muted font-medium mb-1">Địa chỉ tạm trú chi tiết</label>
                      <input
                        type="text"
                        value={temporaryAddress}
                        onChange={(e) => setTemporaryAddress(e.target.value)}
                        placeholder="Số nhà, đường, phường/xã..."
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-brand hover:opacity-90 text-surface text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
                  >
                    {submitting ? (
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <span>Lưu Cập Nhật Ngoại Trú</span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 5: DOCUMENTS (HỒ SƠ MINH CHỨNG) */}
            {activeTab === 'documents' && (
              <div className="space-y-4 py-2">
                {documents.length === 0 ? (
                  <div className="p-8 text-center text-ink-muted text-xs bg-surface rounded-2xl border border-border">
                    Sinh viên chưa tải lên tài liệu hồ sơ vật lý nào.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {documents.map((doc) => (
                      <div key={doc.id} className="p-4 rounded-2xl bg-surface border border-border flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-paper border border-border text-brand">
                              <IconFileText className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-ink">{doc.documentType}</h4>
                              <p className="text-[11px] text-ink-muted">
                                Nộp lúc: {doc.uploadedAt ? formatDateTime(doc.uploadedAt) : '—'}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              doc.status === 'Approved'
                                ? 'bg-emerald-500/20 text-approved-text border border-emerald-500/30'
                                : doc.status === 'Rejected'
                                ? 'bg-rose-500/20 text-rejected-text border border-rose-500/30'
                                : 'bg-amber-500/20 text-pending-text border border-amber-500/30'
                            }`}
                          >
                            {doc.status === 'Approved' ? 'Đã duyệt' : doc.status === 'Rejected' ? 'Từ chối' : 'Chờ duyệt'}
                          </span>
                        </div>

                        {doc.rejectionReason && doc.status === 'Rejected' && (
                          <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rejected-text">
                            Lý do từ chối: {doc.rejectionReason}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
                          >
                            <IconEye className="w-3.5 h-3.5" />
                            <span>Xem minh chứng</span>
                          </button>
                          <div className="flex items-center gap-2">
                            {doc.status !== 'Approved' && (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleReviewDoc(doc.id, 'Approved')}
                                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Duyệt
                              </button>
                            )}
                            {doc.status !== 'Rejected' && (
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleReviewDoc(doc.id, 'Rejected')}
                                className="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Từ chối
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleDeleteDoc(doc.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600/10 hover:bg-rose-600/20 text-rejected-text text-[11px] font-semibold cursor-pointer"
                            >
                              Xóa
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: GRADES (BẢNG ĐIỂM & KẾT QUẢ HỌC TẬP) */}
            {activeTab === 'grades' && (
              <div className="space-y-4 py-2">
                {!academicSummary || !academicSummary.semesters || academicSummary.semesters.length === 0 ? (
                  <div className="p-8 text-center text-ink-muted text-xs bg-surface rounded-2xl border border-border">
                    Sinh viên chưa có dữ liệu bảng điểm môn học nào được ghi nhận.
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-700">
                        Bảng điểm học tập toàn khóa của SV: <strong className="text-blue-700">{student?.fullName} ({student?.studentCode})</strong>
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const blob = await studentService.exportStudentTranscriptToExcel(student.id);
                            const url = window.URL.createObjectURL(new Blob([blob]));
                            const link = document.createElement('a');
                            link.href = url;
                            link.setAttribute('download', `BangDiem_${student.studentCode}.xlsx`);
                            document.body.appendChild(link);
                            link.click();
                            link.remove();
                            window.URL.revokeObjectURL(url);
                          } catch (e) {
                            console.error('Lỗi xuất bảng điểm:', e);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                      >
                        <IconDownload className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Xuất Bảng Điểm (Excel)</span>
                      </button>
                    </div>

                    {/* Summary Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-2xl bg-surface border border-border">
                        <span className="text-[11px] text-ink-muted block">CPA Hệ 4</span>
                        <span className="text-xl font-bold text-brand font-mono">
                          {Number(academicSummary.cpa4 ?? 0).toFixed(2)} / 4.0
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-surface border border-border">
                        <span className="text-[11px] text-ink-muted block">CPA Hệ 10</span>
                        <span className="text-xl font-bold text-ink font-mono">
                          {Number(academicSummary.cpa10 ?? 0).toFixed(2)} / 10
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-surface border border-border">
                        <span className="text-[11px] text-ink-muted block">Tín chỉ tích lũy</span>
                        <span className="text-xl font-bold text-approved-text font-mono">
                          {academicSummary.totalEarnedCredits ?? 0} / {academicSummary.totalRegisteredCredits ?? 0} TC
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-surface border border-border">
                        <span className="text-[11px] text-ink-muted block">Xếp loại học lực</span>
                        <span className="text-sm font-bold text-ink mt-1 inline-block">
                          {academicSummary.classification || 'Chưa xếp loại'}
                        </span>
                      </div>
                    </div>

                    {/* Semesters List */}
                    <div className="space-y-4">
                      {academicSummary.semesters.map((sem, idx) => (
                        <div key={sem.semester || idx} className="rounded-2xl bg-surface border border-border overflow-hidden">
                          <div className="px-4 py-2.5 bg-paper border-b border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-ink">{sem.semester}</span>
                            <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                              <span>
                                GPA (10): <strong className="text-ink font-mono">{Number(sem.gpa10 ?? 0).toFixed(2)}</strong>
                              </span>
                              <span>
                                GPA (4): <strong className="text-brand font-mono">{Number(sem.gpa4 ?? 0).toFixed(2)}</strong>
                              </span>
                              <span>
                                Tín chỉ đạt: <strong className="text-approved-text font-mono">{sem.creditsEarned}/{sem.creditsRegistered}</strong>
                              </span>
                            </div>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-surface/80 text-ink-muted uppercase text-[10px] border-b border-border">
                                <tr>
                                  <th className="px-3 py-2">Mã Môn</th>
                                  <th className="px-3 py-2">Tên Học Phần</th>
                                  <th className="px-3 py-2 text-center">TC</th>
                                  <th className="px-3 py-2 text-center">QT</th>
                                  <th className="px-3 py-2 text-center">Thi</th>
                                  <th className="px-3 py-2 text-center">Tổng (10)</th>
                                  <th className="px-3 py-2 text-center">Chữ</th>
                                  <th className="px-3 py-2 text-center">Trạng Thái</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border/50">
                                {sem.subjects?.map((sub, sIdx) => {
                                  const isStudying = sub.status === 'Đang học' || sub.status === 'Môn học dự kiến';
                                  return (
                                    <tr key={sub.subjectId || sIdx}>
                                      <td className="px-3 py-2 font-mono font-bold text-brand">{sub.subjectCode}</td>
                                      <td className="px-3 py-2 font-medium text-ink">{sub.subjectName}</td>
                                      <td className="px-3 py-2 text-center font-mono">{sub.credits}</td>
                                      <td className="px-3 py-2 text-center font-mono">
                                        {sub.midtermScore !== null && sub.midtermScore !== undefined ? Number(sub.midtermScore).toFixed(1) : '—'}
                                      </td>
                                      <td className="px-3 py-2 text-center font-mono">
                                        {sub.finalScore !== null && sub.finalScore !== undefined ? Number(sub.finalScore).toFixed(1) : '—'}
                                      </td>
                                      <td className="px-3 py-2 text-center font-mono font-bold text-ink">
                                        {isStudying ? '—' : Number(sub.score).toFixed(1)}
                                      </td>
                                      <td className="px-3 py-2 text-center font-mono font-bold">
                                        {isStudying || !sub.grade ? '—' : sub.grade}
                                      </td>
                                      <td className="px-3 py-2 text-center">
                                        <span
                                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                            sub.status === 'Đạt'
                                              ? 'bg-emerald-500/20 text-approved-text'
                                              : sub.status === 'Đang học' || sub.status === 'Môn học dự kiến'
                                              ? 'bg-blue-500/20 text-blue-600'
                                              : 'bg-rose-500/20 text-rejected-text'
                                          }`}
                                        >
                                          {sub.status}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}

        <DocumentLightboxModal
          isOpen={!!previewDoc}
          onClose={() => setPreviewDoc(null)}
          fileUrl={previewDoc?.fileUrl}
          title={previewDoc?.documentType}
          doc={previewDoc}
          onApprove={(id) => handleReviewDoc(id, 'Approved')}
          onReject={async (id, reason) => {
            await documentService.reviewDocument(id, 'Rejected', reason);
            setMessage('Đã từ chối tài liệu.');
            loadStudentData();
            if (onUpdateSuccess) onUpdateSuccess();
          }}
        />
      </div>
    </Modal>
  );
};

export default StudentDetailModal;
