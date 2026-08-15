import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/Modal';
import { studentService } from '../../services/studentService';
import { documentService } from '../../services/documentService';
import { vietnamProvincesService } from '../../services/vietnamProvincesService';
import { getImageUrl, formatDateTime, formatDate } from '../../utils/formatters';
import { StudentStatusBadge } from '../../components/StatusBadge';
import { IconFileText } from '../../components/Icons';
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
  const [majorName, setMajorName] = useState('');
  const [className, setClassName] = useState('');
  const [academicStatus, setAcademicStatus] = useState('Studying');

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

  // Documents & Pinned Quick Preview
  const [documents, setDocuments] = useState([]);
  const [selectedPreviewDoc, setSelectedPreviewDoc] = useState(null);

  useEffect(() => {
    if (isOpen && student) {
      loadStudentData();
    }
    
    vietnamProvincesService.getProvinces()
      .then(data => setProvinces(data))
      .catch(err => console.error(err));
  }, [isOpen, student]);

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
      const [profData, contData, docsData, identData] = await Promise.allSettled([
        studentService.getProfile(student.id),
        studentService.getContact(student.id),
        documentService.getStudentDocuments(student.id),
        studentService.getIdentity(student.id),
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
        setFacultyName(val.facultyName || student.facultyName || '');
        setMajorName(val.majorName || student.majorName || '');
        setClassName(val.className || student.className || '');
        setAcademicStatus(val.academicStatus || student.academicStatus || 'Studying');
        setCurrentRoleInSchool(val.currentRoleInSchool || '');
      } else {
        setFacultyName(student.facultyName || '');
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

      if (ident?.frontImageUrl && !docsList.some((d) => d.fileUrl === ident.frontImageUrl)) {
        docsList.push({
          id: 'cccd-front',
          documentName: 'Ảnh CCCD (Mặt trước)',
          documentType: 'Identity',
          fileUrl: ident.frontImageUrl,
          status: 'Approved',
        });
      }
      if (ident?.backImageUrl && !docsList.some((d) => d.fileUrl === ident.backImageUrl)) {
        docsList.push({
          id: 'cccd-back',
          documentName: 'Ảnh CCCD (Mặt sau)',
          documentType: 'Identity',
          fileUrl: ident.backImageUrl,
          status: 'Approved',
        });
      }

      setDocuments(docsList);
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

  const handleReviewDoc = async (docId, isApproved) => {
    try {
      await documentService.reviewDocument(docId, isApproved, isApproved ? '' : 'Tài liệu không hợp lệ');
      setMessage(`Đã ${isApproved ? 'chấp nhận' : 'từ chối'} tài liệu.`);
      loadStudentData();
    } catch (err) {
      console.error('Lỗi duyệt tài liệu:', err);
      setError('Không thể xử lý tài liệu.');
    }
  };

  const handleDeleteDoc = async (docId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa tài liệu này? Hành động này không thể hoàn tác.')) return;
    try {
      await documentService.deleteDocument(docId);
      setMessage('Đã xóa tài liệu thành công.');
      loadStudentData();
    } catch (err) {
      console.error('Lỗi xóa tài liệu:', err);
      setError('Không thể xóa tài liệu.');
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
        <div className="relative overflow-hidden p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-teal-950/40 border border-teal-500/20 shadow-xl">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Student Avatar */}
            <div className="relative group shrink-0">
              {displayAvatar ? (
                <img
                  src={getImageUrl(displayAvatar)}
                  alt={fullName}
                  className="w-28 h-28 md:w-32 md:h-32 rounded-2xl object-cover border-2 border-teal-400/40 shadow-lg group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-28 h-28 md:w-32 md:h-32 rounded-2xl bg-slate-800 border-2 border-teal-500/30 flex items-center justify-center font-bold text-teal-400 text-3xl shadow-lg">
                  {(fullName || student?.studentCode || 'SV').substring(0, 2).toUpperCase()}
                </div>
              )}
              <span className="absolute -bottom-2 -right-2 px-2.5 py-1 rounded-full bg-teal-600 text-[10px] font-bold text-white shadow">
                AVATAR
              </span>
            </div>

            {/* Academic Info Header */}
            <div className="flex-1 text-center md:text-left space-y-2">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold text-white tracking-wide">{fullName || 'Chưa cập nhật họ tên'}</h2>
                  <p className="text-xs font-mono text-teal-400 font-bold tracking-wider mt-0.5">
                    MSSV: {student?.studentCode || student?.code}
                  </p>
                </div>
                <div className="flex items-center justify-center md:justify-start space-x-2">
                  <StudentStatusBadge status={academicStatus} />
                  <button
                    onClick={() => setIsEditingAcademic(!isEditingAcademic)}
                    className="px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-[11px] font-semibold transition-all cursor-pointer"
                  >
                    {isEditingAcademic ? '✖ Hủy Sửa' : '✏️ Sửa Khoa/Ngành/Lớp'}
                  </button>
                </div>
              </div>

              {/* Grid Academic Badges or Quick Edit Form */}
              {isEditingAcademic ? (
                <form onSubmit={handleUpdateAcademic} className="p-3 rounded-2xl bg-slate-950/80 border border-teal-500/40 space-y-3 mt-2 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-teal-300 mb-1">Khoa</label>
                      <input
                        type="text"
                        value={facultyName}
                        onChange={(e) => setFacultyName(e.target.value)}
                        placeholder="VD: Khoa CNTT"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-emerald-300 mb-1">Ngành</label>
                      <input
                        type="text"
                        value={majorName}
                        onChange={(e) => setMajorName(e.target.value)}
                        placeholder="VD: Công Nghệ Thông Tin"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-teal-400 mb-1">Lớp Quản Lý</label>
                      <input
                        type="text"
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        placeholder="VD: CNTT K16A"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-bold text-xs shadow transition-all cursor-pointer"
                    >
                      {submitting ? 'Đang lưu...' : '💾 Lưu Khoa / Ngành / Lớp'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                  <div className="px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Khoa</span>
                      <span className="text-xs font-semibold text-teal-300 truncate block">{facultyName || 'Chưa phân khoa'}</span>
                    </div>
                    {!facultyName && <span className="text-[10px] text-amber-400 font-bold">⚠️ Trống</span>}
                  </div>

                  <div className="px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Ngành</span>
                      <span className="text-xs font-semibold text-emerald-300 truncate block">{majorName || 'Chưa phân ngành'}</span>
                    </div>
                    {!majorName && <span className="text-[10px] text-amber-400 font-bold">⚠️ Trống</span>}
                  </div>

                  <div className="px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Lớp Quản Lý</span>
                      <span className="text-xs font-mono font-bold text-teal-400 truncate block">{className || 'Chưa gán lớp'}</span>
                    </div>
                    {!className && <span className="text-[10px] text-amber-400 font-bold">⚠️ Trống</span>}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-400 pt-1">
                Email tài khoản: <span className="text-white font-mono">{student?.email}</span>
              </p>
            </div>
          </div>
        </div>

        {/* PINNED DOCUMENTS SECTION ("Giấy tờ ghim nhỏ") */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center space-x-2">
              <span>📌 Giấy Tờ Ghim Nhỏ (Pinned Documentation Preview)</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-teal-500/20 text-teal-300 font-mono">
                {documents.length} File
              </span>
            </h3>
            <span className="text-[11px] text-slate-400">Nhấp để xem trước nhanh</span>
          </div>

          {documents.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-slate-500 text-xs">
              Chưa có giấy tờ/tài liệu nào được ghim cho sinh viên này.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {documents.map((doc) => {
                const isImg = doc.fileUrl && /\.(jpe?g|png|gif|webp)$/i.test(doc.fileUrl);
                const isPdf = doc.fileUrl && /\.pdf$/i.test(doc.fileUrl);
                return (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedPreviewDoc(doc)}
                    className="relative group cursor-pointer p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 hover:border-teal-500/50 transition-all flex flex-col items-center text-center shadow"
                  >
                    {/* Pin Icon decoration */}
                    <span className="absolute -top-1.5 -right-1.5 text-xs">📌</span>

                    {/* Thumbnail preview */}
                    <div className="w-full h-16 rounded-lg bg-slate-900 overflow-hidden flex items-center justify-center mb-1.5 border border-slate-700/50">
                      {isImg ? (
                        <img
                          src={getImageUrl(doc.fileUrl)}
                          alt={doc.documentName || doc.documentType}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                        />
                      ) : isPdf ? (
                        <span className="text-rose-400 text-xs font-bold font-mono">📄 PDF</span>
                      ) : (
                        <IconFileText className="w-6 h-6 text-teal-400" />
                      )}
                    </div>

                    <span className="text-[11px] font-semibold text-slate-200 truncate w-full">
                      {doc.documentName || doc.documentType || 'Giấy tờ'}
                    </span>
                    <span className="text-[9px] text-emerald-400 font-mono">
                      Đã nộp
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 space-x-6 text-xs font-semibold overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => setActiveTab('profile')}
            className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-teal-500 text-teal-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Hồ sơ Lý lịch & Avatar
          </button>
          <button
            onClick={() => setActiveTab('contact')}
            className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'contact'
                ? 'border-teal-500 text-teal-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Liên hệ & Phụ Huynh
          </button>
          <button
            onClick={() => setActiveTab('identity')}
            className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'identity'
                ? 'border-teal-500 text-teal-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Thông tin CCCD/Định danh
          </button>
          <button
            onClick={() => setActiveTab('residence')}
            className={`pb-3 transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'residence'
                ? 'border-teal-500 text-teal-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Thông Tin Ngoại Trú
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        {message && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
            {message}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-teal-300 uppercase tracking-wider mb-1">
                      Trường hiện đang làm (Phân công)
                    </label>
                    <select
                      value={currentRoleInSchool}
                      onChange={(e) => setCurrentRoleInSchool(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl glass-input text-xs bg-teal-900/20 border-teal-500/30 text-teal-100"
                    >
                      <option value="">Chưa phân công (Sinh viên thường)</option>
                      <option value="Lớp trưởng lớp">Lớp trưởng lớp</option>
                      <option value="Trợ giảng">Trợ giảng</option>
                    </select>
                  </div>
                </div>

                {/* HỘ KHẨU / VÙNG MIỀN */}
                <div className="border-t border-slate-800 pt-5 mt-2">
                  <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-4">
                    Hộ Khẩu / Vùng Miền
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Mã Vùng Tỉnh/TP</label>
                      <input type="text" value={phoneCodeInput} onChange={e => setPhoneCodeInput(e.target.value)} placeholder="Nhập mã vùng (VD: 1, 79)" className="w-full px-4 py-2.5 rounded-xl glass-input text-sm border-teal-500/30 bg-teal-900/10" />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Tỉnh/Thành Phố</label>
                      <input type="text" readOnly value={provinceName} placeholder="Tự động điền..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm bg-slate-800 text-slate-400" />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Phường/Xã</label>
                      <select value={wardName} onChange={e => setWardName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-slate-300">
                        <option value="">-- Chọn Phường/Xã --</option>
                        {wards.map(w => (
                          <option key={w.code} value={w.name}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Khu Vực (Loại 1,2,3)</label>
                      <select value={regionType} onChange={e => setRegionType(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-slate-300">
                        <option value="KV1">Khu vực 1 (KV1)</option>
                        <option value="KV2-NT">Khu vực 2 - NT (KV2-NT)</option>
                        <option value="KV2">Khu vực 2 (KV2)</option>
                        <option value="KV3">Khu vực 3 (KV3)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Cập nhật Ảnh Đại Diện (Avatar)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAvatarFile(e.target.files[0] || null)}
                    className="w-full px-3.5 py-1.5 rounded-xl glass-input text-xs text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-teal-600 file:text-white"
                  />
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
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
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
                  >
                    {submitting ? (
                      <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <span>Lưu Thông Tin Liên Hệ</span>
                    )}
                  </button>
                </div>

                {familyMembers && familyMembers.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-slate-700/50">
                    <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-3">Danh Sách Thành Viên Gia Đình</h3>
                    <div className="space-y-3">
                      {familyMembers.map((fm, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60">
                          <div className="flex justify-between items-start mb-2 border-b border-slate-700/50 pb-2">
                            <div>
                              <span className="font-bold text-emerald-300 text-xs">{fm.fullName}</span>
                              <span className="ml-2 px-2 py-0.5 rounded text-[10px] bg-slate-700 text-slate-300">{fm.relationship}</span>
                              {fm.isEmergencyContact && <span className="ml-2 px-2 py-0.5 rounded text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30">Khẩn cấp</span>}
                            </div>
                            <span className="text-slate-400 text-[11px] font-mono">{fm.phoneNumber || 'Không có SĐT'}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                            <div className="flex justify-between"><span className="text-slate-400">Năm sinh:</span> <span className="text-slate-200">{fm.birthYear || '---'}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Nghề nghiệp:</span> <span className="text-slate-200">{fm.job || '---'}</span></div>
                            <div className="flex justify-between sm:col-span-2"><span className="text-slate-400">Thường trú:</span> <span className="text-slate-200">{fm.permanentAddress || '---'}</span></div>
                            <div className="flex justify-between sm:col-span-2"><span className="text-slate-400">Nơi ở hiện tại:</span> <span className="text-slate-200">{fm.currentAddress || '---'}</span></div>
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
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Sinh viên này chưa cập nhật thông tin Căn cước công dân.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Identity Card 1 */}
                    <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 space-y-3">
                      <h4 className="text-teal-400 font-bold text-xs uppercase mb-2 flex items-center space-x-2">
                        <span>Thông tin thẻ CCCD</span>
                      </h4>
                      
                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Số CCCD:</span>
                        <span className="text-white font-mono text-xs">{identityInfo.idNumber || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Họ và Tên:</span>
                        <span className="text-white text-xs">{identityInfo.fullName || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Ngày sinh:</span>
                        <span className="text-white text-xs">
                          {identityInfo.dateOfBirth ? formatDate(identityInfo.dateOfBirth) : '---'}
                        </span>
                      </div>

                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Giới tính:</span>
                        <span className="text-white text-xs">{identityInfo.gender || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Quốc tịch:</span>
                        <span className="text-white text-xs">{identityInfo.nationality || '---'}</span>
                      </div>
                    </div>

                    {/* Identity Card 2 */}
                    <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700 space-y-3">
                      <h4 className="text-emerald-400 font-bold text-xs uppercase mb-2 flex items-center space-x-2">
                        <span>Thông tin Cư trú & Cấp phát</span>
                      </h4>
                      
                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Quê quán:</span>
                        <span className="text-white text-xs text-right truncate w-2/3" title={identityInfo.placeOfOrigin}>{identityInfo.placeOfOrigin || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Thường trú:</span>
                        <span className="text-white text-xs text-right truncate w-2/3" title={identityInfo.placeOfResidence}>{identityInfo.placeOfResidence || '---'}</span>
                      </div>

                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Ngày cấp:</span>
                        <span className="text-white text-xs">
                          {identityInfo.issueDate ? formatDate(identityInfo.issueDate) : '---'}
                        </span>
                      </div>
                      
                      <div className="flex justify-between border-b border-slate-700/50 pb-2">
                        <span className="text-slate-400 text-[11px]">Nơi cấp:</span>
                        <span className="text-white text-xs text-right truncate w-2/3" title={identityInfo.issuePlace}>{identityInfo.issuePlace || '---'}</span>
                      </div>
                      
                      <div className="flex justify-between pt-1">
                        <span className="text-slate-400 text-[11px]">Trạng thái xác thực:</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          identityInfo.verificationStatus === 'Verified' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 
                          identityInfo.verificationStatus === 'Pending' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 
                          'bg-slate-700/50 text-slate-300 border border-slate-600'
                        }`}>
                          {identityInfo.verificationStatus === 'Verified' ? 'Đã xác thực' : 
                           identityInfo.verificationStatus === 'Pending' ? 'Chờ duyệt' : 'Chưa có'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: RESIDENCE */}
            {activeTab === 'residence' && (
              <form onSubmit={handleUpdateContact} className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-slate-900/60 border border-teal-500/20">
                  <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-4 flex items-center space-x-2">
                    <span>🏠 Thông Tin Khai Báo Cư Trú Ngoại Trú / Ký Túc Xá</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Hình thức ở</label>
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
                      <label className="block text-slate-300 font-medium mb-1">Họ tên chủ hộ trọ / Quản lý KTX</label>
                      <input
                        type="text"
                        value={landlordName}
                        onChange={(e) => setLandlordName(e.target.value)}
                        placeholder="VD: Nguyễn Văn A"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Số điện thoại chủ hộ trọ / BQL KTX</label>
                      <input
                        type="text"
                        value={landlordPhone}
                        onChange={(e) => setLandlordPhone(e.target.value)}
                        placeholder="0988xxxxxx"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Địa chỉ tạm trú chi tiết</label>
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
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-lg shadow-teal-600/30 flex items-center space-x-2"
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
          </>
        )}
      </div>

      {/* QUICK LIGHTBOX MODAL FOR PINNED DOCUMENT */}
      <DocumentLightboxModal
        isOpen={!!selectedPreviewDoc}
        onClose={() => setSelectedPreviewDoc(null)}
        fileUrl={selectedPreviewDoc?.fileUrl}
        title={selectedPreviewDoc ? `Tài liệu ghim: ${selectedPreviewDoc.documentName || selectedPreviewDoc.documentType}` : ''}
      />
    </Modal>
  );
};
