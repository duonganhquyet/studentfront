import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { identityService } from '../../services/identityService';
import { studentService } from '../../services/studentService';
import { specialCategoryService } from '../../services/specialCategoryService';
import { vietnamProvincesService } from '../../services/vietnamProvincesService';
import { getImageUrl, formatDate } from '../../utils/formatters';
import { Toast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import {
  IconUsers,
  IconLock,
  IconCheckCircle,
  IconPlus,
  IconFileText,
  IconUpload,
  IconScan,
  IconRefresh,
  IconTag,
  IconBuilding,
  IconKey,
  IconLogOut
} from '../../components/Icons';

export const FIELD_LABELS = {
  UnlockProfile: '🔓 Xin mở khóa bảo vệ hồ sơ (Cho phép tự chỉnh sửa trực tiếp trên giao diện)',
  FullName: 'Họ và Tên (*)',
  Dob: 'Ngày sinh (*)',
  Gender: 'Giới tính',
  Ethnicity: 'Dân tộc',
  Religion: 'Tôn giáo',
  Nationality: 'Quốc tịch',
  IdNumber: 'Số CCCD (*)',
  IdIssueDate: 'Ngày cấp CCCD (*)',
  IdIssuePlace: 'Nơi cấp CMND/CCCD',
  Hometown: 'Quê quán (*)',
  PermanentAddress: 'Nơi thường trú (Địa chỉ CCCD)',
  Avatar: 'Ảnh thẻ / Avatar sinh viên',
  PersonalEmail: 'Email cá nhân',
  PhoneNumber: 'Số điện thoại di động',
  FamilyMember_Name: 'Họ tên phụ huynh / người thân',
  FamilyMember_Relationship: 'Mối quan hệ gia đình',
  FamilyMember_Phone: 'Số điện thoại người thân',
  FamilyMember_Job: 'Nghề nghiệp người thân',
  FamilyMember_Address: 'Nơi ở hiện tại của gia đình',
  HighSchool: 'Trường THPT đã học',
  GraduationYear: 'Năm tốt nghiệp THPT',
  AcademicRecord: 'Điểm số / Học bạ THPT',
  ResidenceType: 'Loại hình cư trú (Trọ/KTX/Gia đình)',
  LandlordName: 'Họ tên chủ hộ trọ / BQL KTX',
  LandlordPhone: 'SĐT chủ hộ trọ / BQL KTX',
  TemporaryAddress: 'Địa chỉ tạm trú chi tiết',
  SpecialPolicyCategory: 'Diện đối tượng ưu tiên / Miễn giảm học phí',
};

export const MyProfile = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('personal'); // personal | academic | family | residence
  const [identity, setIdentity] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [myPolicyRegs, setMyPolicyRegs] = useState([]);
  const [pendingEditReq, setPendingEditReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [processingOcr, setProcessingOcr] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Avatar Upload State
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Create instant local preview
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
    setAvatarFile(file);

    // Auto upload to server immediately
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('FullName', fullName || identity?.fullName || 'Sinh viên');
      if (dob) formData.append('DateOfBirth', dob);
      if (gender) formData.append('Gender', gender);
      if (ethnicity) formData.append('Ethnicity', ethnicity);
      if (nationality) formData.append('Nationality', nationality);
      if (birthProvince) formData.append('PlaceOfBirth', birthProvince);
      formData.append('AvatarFile', file);
      formData.append('Avatar', file);
      formData.append('File', file);

      const targetStudentId = profileData?.studentId || user?.studentId || user?.id;
      if (targetStudentId) {
        await studentService.updateProfile(targetStudentId, formData);
        setToast({ message: '📸 Tải lên và cập nhật ảnh chân dung sinh viên thành công!', type: 'success' });
        fetchProfileData();
      }
    } catch (err) {
      console.error('Lỗi tải ảnh đại diện:', err);
      setToast({ message: 'Không thể cập nhật ảnh thẻ sinh viên.', type: 'error' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  // --- TAB 1: THÔNG TIN CÁ NHÂN ---
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [ethnicity, setEthnicity] = useState('Kinh');
  const [religion, setReligion] = useState('Không');
  const [gender, setGender] = useState('Nam');
  const [birthProvince, setBirthProvince] = useState('');
  const [birthWard, setBirthWard] = useState('');
  const [idIssuePlace, setIdIssuePlace] = useState('');
  const [nationality, setNationality] = useState('Việt Nam');
  const [idNumber, setIdNumber] = useState('');
  const [idIssueDate, setIdIssueDate] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [hometown, setHometown] = useState('');
  const [residenceProvince, setResidenceProvince] = useState('');
  const [residenceWard, setResidenceWard] = useState('');
  const [residenceStreet, setResidenceStreet] = useState('');
  const [doanDate, setDoanDate] = useState('');
  const [dangDate, setDangDate] = useState('');
  
  // Regional Info
  const [phoneCodeInput, setPhoneCodeInput] = useState('');
  const [provinceName, setProvinceName] = useState('');
  const [wardName, setWardName] = useState('');
  const [admissionArea, setAdmissionArea] = useState('KV2');
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);

  const [priorityGroup, setPriorityGroup] = useState('Không');
  const [parentEmail, setParentEmail] = useState('');
  const [highSchoolGradYear, setHighSchoolGradYear] = useState('');
  const [highSchoolName, setHighSchoolName] = useState('');
  const [bhytNumber, setBhytNumber] = useState('');
  const [bhxhNumber, setBhxhNumber] = useState('');

  // CCCD Files
  const [cccdFrontFile, setCccdFrontFile] = useState(null);
  const [cccdBackFile, setCccdBackFile] = useState(null);

  // --- TAB 2: THÔNG TIN GIA ĐÌNH ---
  const [familyMembers, setFamilyMembers] = useState([
    {
      id: 1,
      fullName: '',
      relationship: 'Cha',
      nationality: 'Việt Nam',
      birthYear: '',
      job: '',
      position: '',
      company: '',
      ethnicity: 'Kinh',
      religion: 'Không',
      phoneNumber: '',
      permanentAddress: '',
      currentAddress: '',
      isEmergencyContact: true,
      isAlumni: false,
    },
  ]);

  // --- TAB 3: QUÁ TRÌNH HỌC TẬP ---
  const [academicHistory, setAcademicHistory] = useState([]);
  const [hasBeenClassMonitor, setHasBeenClassMonitor] = useState(false);
  const [hasBeenYouthUnionOfficer, setHasBeenYouthUnionOfficer] = useState(false);
  const [hasParticipatedInExcellentStudentTeam, setHasParticipatedInExcellentStudentTeam] = useState(false);
  const [awardDetails, setAwardDetails] = useState('');
  const [currentRoleInSchool, setCurrentRoleInSchool] = useState('');

  // --- TAB 4: THÔNG TIN NGOẠI TRÚ ---
  const [residenceType, setResidenceType] = useState('Trọ ngoại trú');
  const [landlordName, setLandlordName] = useState('');
  const [landlordPhone, setLandlordPhone] = useState('');
  const [temporaryAddress, setTemporaryAddress] = useState('');

  // Modal Request Edit Data (When Locked)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEditFields, setSelectedEditFields] = useState(['Dob']);
  const [editFieldValues, setEditFieldValues] = useState({});
  const [editReason, setEditReason] = useState('');
  const [submittingEditReq, setSubmittingEditReq] = useState(false);

  // Academic & Avatar State

  useEffect(() => {
    fetchProfileData();
    // Fetch provinces on load
    vietnamProvincesService.getProvinces()
      .then(data => setProvinces(data))
      .catch(err => console.error(err));
  }, []);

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

  const fetchProfileData = async () => {
    setLoading(true);
    setError('');
    try {
      const studentProfileId = user?.studentId || user?.id || user?.sub;

      const [identData, catsData, regsData, myProf, contactData] = await Promise.all([
        identityService.getMyIdentity().catch(() => null),
        specialCategoryService.getActiveCategories().catch(() => []),
        specialCategoryService.getMyRegistrations().catch(() => []),
        studentProfileId ? studentService.getProfile(studentProfileId).catch(() => null) : Promise.resolve(null),
        studentProfileId ? studentService.getContact(studentProfileId).catch(() => null) : Promise.resolve(null),
      ]);

      if (myProf) {
        setProfileData(myProf);
        if (myProf.fullName) setFullName(myProf.fullName);
        const pDob = myProf.dateOfBirth || myProf.dob;
        if (pDob) setDob(String(pDob).substring(0, 10));
        if (myProf.gender) setGender(myProf.gender);
        if (myProf.ethnicity) setEthnicity(myProf.ethnicity);
        if (myProf.nationality) setNationality(myProf.nationality);
        if (myProf.placeOfBirth) setBirthProvince(myProf.placeOfBirth);
        if (myProf.email) setPersonalEmail(myProf.email);

        if (myProf.academicHistories && myProf.academicHistories.length > 0) {
          setAcademicHistory(myProf.academicHistories);
        }
        if (myProf.regionType) setAdmissionArea(myProf.regionType);
        setHasBeenClassMonitor(myProf.hasBeenClassMonitor || false);
        setHasBeenYouthUnionOfficer(myProf.hasBeenYouthUnionOfficer || false);
        setHasParticipatedInExcellentStudentTeam(myProf.hasParticipatedInExcellentStudentTeam || false);
        setAwardDetails(myProf.awardDetails || '');
        setCurrentRoleInSchool(myProf.currentRoleInSchool || '');
      }

      if (contactData) {
        if (contactData.phoneNumber) setPhoneNumber(contactData.phoneNumber);
        if (contactData.temporaryAddress) setTemporaryAddress(contactData.temporaryAddress);
        if (contactData.address) setResidenceStreet(contactData.address);
        if (contactData.residenceType) setResidenceType(contactData.residenceType);
        if (contactData.landlordName) setLandlordName(contactData.landlordName);
        if (contactData.landlordPhone) setLandlordPhone(contactData.landlordPhone);
        if (contactData.familyMembers && contactData.familyMembers.length > 0) {
          setFamilyMembers(contactData.familyMembers);
        } else if (contactData.guardianName || contactData.guardianPhoneNumber || contactData.guardianRelationship) {
          setFamilyMembers([
            {
              id: 1,
              relationship: contactData.guardianRelationship || 'Phụ huynh',
              fullName: contactData.guardianName || '',
              job: '',
              phoneNumber: contactData.guardianPhoneNumber || '',
              permanentAddress: '',
              currentAddress: '',
              isEmergencyContact: true,
              isAlumni: false,
            }
          ]);
        }
      }

      if (identData) {
        setIdentity(identData);
        if (identData.fullName) setFullName(identData.fullName);
        if (identData.idNumber) setIdNumber(identData.idNumber);
        const iDob = identData.dateOfBirth || identData.dob;
        if (iDob) setDob(String(iDob).substring(0, 10));
        if (identData.gender) setGender(identData.gender);
        if (identData.placeOfOrigin) setHometown(identData.placeOfOrigin);
        if (identData.placeOfResidence) setResidenceStreet(identData.placeOfResidence);
        if (identData.issuePlace) setIdIssuePlace(identData.issuePlace);
        const iIssue = identData.issueDate || identData.idIssueDate;
        if (iIssue) setIdIssueDate(String(iIssue).substring(0, 10));

        if (identData.isLocked) {
          try {
            const req = await identityService.getMyPendingEditRequest();
            setPendingEditReq(req);
          } catch (e) {
            setPendingEditReq(null);
          }
        }
      }

      setCategories(catsData || []);
      setMyPolicyRegs(regsData || []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu hồ sơ:', err);
      setError('Không thể kết nối đến máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  // OCR Auto Extraction directly inside Profile Form
  const handleProcessOcr = async () => {
    if (!cccdFrontFile || !cccdBackFile) {
      setToast({ message: 'Vui lòng chọn đủ 2 mặt ảnh CCCD (Mặt trước & Mặt sau) trước khi trích xuất OCR.', type: 'warning' });
      return;
    }

    setProcessingOcr(true);
    try {
      const formData = new FormData();
      formData.append('FrontImage', cccdFrontFile);
      formData.append('BackImage', cccdBackFile);

      const result = await identityService.processOcr(formData);
      const ocr = result.ocrData;
      
      // Auto-fill all extracted CCCD fields into the form!
      if (ocr?.idNumber) setIdNumber(ocr.idNumber);
      if (ocr?.fullName) setFullName(ocr.fullName);
      if (ocr?.dateOfBirth) setDob(ocr.dateOfBirth.substring(0, 10));
      if (ocr?.gender) setGender(ocr.gender);
      if (ocr?.issueDate) setIdIssueDate(ocr.issueDate.substring(0, 10));
      if (ocr?.issuePlace) setIdIssuePlace(ocr.issuePlace);
      if (ocr?.placeOfResidence) setResidenceStreet(ocr.placeOfResidence);
      if (ocr?.placeOfOrigin) setHometown(ocr.placeOfOrigin);

      setToast({
        message: '⚡ Trích xuất dữ liệu từ ảnh CCCD thành công! Các ô thông tin đã được tự động điền.',
        type: 'success',
      });
    } catch (err) {
      console.error('Lỗi xử lý OCR CCCD:', err);
      const serverMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : (err.response?.data?.details ? `Lỗi: ${err.response.data.details}` : err.response?.data?.message) || err.message || 'Không thể đọc dữ liệu OCR từ ảnh CCCD.';
      setToast({ message: serverMsg, type: 'error' });
    } finally {
      setProcessingOcr(false);
    }
  };

  // Academic History Management Handlers
  const handleAddAcademicHistory = () => {
    setAcademicHistory((prev) => [
      ...prev,
      {
        id: Math.floor(Math.random() * 1000000),
        fromTime: '',
        toTime: '',
        schoolName: '',
        notes: ''
      }
    ]);
  };

  const handleUpdateAcademicHistory = (id, field, value) => {
    setAcademicHistory((prev) => prev.map((h) => (h.id === id ? { ...h, [field]: value } : h)));
  };

  const handleRemoveAcademicHistory = (id) => {
    setAcademicHistory((prev) => prev.filter((h) => h.id !== id));
  };

  // Family Member Management Handlers
  const handleAddFamilyMember = () => {
    const newMember = {
      id: Math.floor(Math.random() * 1000000), // Random ID that fits in C# int
      fullName: '',
      relationship: 'Cha',
      nationality: 'Việt Nam',
      birthYear: '',
      job: '',
      position: '',
      company: '',
      ethnicity: 'Kinh',
      religion: 'Không',
      phoneNumber: '',
      permanentAddress: '',
      currentAddress: '',
      isEmergencyContact: false,
      isAlumni: false,
    };
    setFamilyMembers([...familyMembers, newMember]);
  };

  const handleRemoveFamilyMember = (id) => {
    if (familyMembers.length === 1) {
      setToast({ message: 'Vui lòng giữ lại ít nhất 1 thông tin nhân thân gia đình.', type: 'warning' });
      return;
    }
    setFamilyMembers(familyMembers.filter((m) => m.id !== id));
  };

  const handleUpdateFamilyMember = (id, field, value) => {
    if (field === 'fullName') {
      const isDuplicate = familyMembers.some((m) => m.id !== id && m.fullName.trim().toLowerCase() === value.trim().toLowerCase() && value.trim() !== '');
      if (isDuplicate) {
        setToast({ message: `Người thân tên "${value}" đã có trong danh sách! Hệ thống sẽ tự động chỉ giữ lại thông tin mới nhất.`, type: 'warning' });
      }
    }
    setFamilyMembers(
      familyMembers.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  // Modal Confirmation before Locking Profile
  const [isConfirmSubmitModalOpen, setIsConfirmSubmitModalOpen] = useState(false);

  // Trigger Confirmation Modal before executing proposal submission
  const handleOpenConfirmSubmit = (e) => {
    e.preventDefault();
    if (identity?.isLocked) {
      setToast({ message: 'Hồ sơ đã được khóa bảo vệ. Vui lòng gửi Yêu cầu xin sửa nếu muốn điều chỉnh!', type: 'error' });
      return;
    }

    // CHECK ALL MANDATORY REQUIRED FIELDS (*)
    const missingFields = [];
    if (!fullName?.trim()) missingFields.push('Họ và Tên (*)');
    if (!dob?.trim()) missingFields.push('Ngày sinh (*)');
    if (!idNumber?.trim()) missingFields.push('Số CCCD (*)');
    if (!idIssueDate?.trim()) missingFields.push('Ngày cấp CCCD (*)');
    if (!hometown?.trim()) missingFields.push('Quê quán (*)');

    if (missingFields.length > 0) {
      setToast({
        message: `⚠️ Không thể gửi & khóa bảo vệ! Vui lòng điền đầy đủ các mục bắt buộc (*): ${missingFields.join(', ')}`,
        type: 'warning'
      });
      return;
    }

    if (!identity?.frontImageUrl && (!cccdFrontFile || !cccdBackFile)) {
      setToast({ message: 'Vui lòng đính kèm đủ 2 mặt ảnh CCCD (Mặt trước & Mặt sau).', type: 'warning' });
      return;
    }

    setIsConfirmSubmitModalOpen(true);
  };

  // Execution function when student confirms "Tôi đã kiểm tra kỹ & Tiếp tục gửi"
  const executeSubmitProposal = async () => {
    setIsConfirmSubmitModalOpen(false);
    setSubmitting(true);
    try {
      // 1. Tải 2 mặt ảnh CCCD lên máy chủ cho OCR (Chỉ lưu vào Hồ sơ CCCD cá nhân, không lưu vào Tài liệu vật lý)
      if (cccdFrontFile && cccdBackFile) {
        const ocrFormData = new FormData();
        ocrFormData.append('FrontImage', cccdFrontFile);
        ocrFormData.append('BackImage', cccdBackFile);
        await identityService.processOcr(ocrFormData);
      }

      // 2. Lưu thông tin lý lịch cá nhân & Ảnh thẻ vào cơ sở dữ liệu StudentProfile
      const profFormData = new FormData();
      profFormData.append('FullName', fullName || identity?.fullName || 'Sinh viên');
      if (dob) profFormData.append('DateOfBirth', dob);
      if (gender) profFormData.append('Gender', gender);
      if (ethnicity) profFormData.append('Ethnicity', ethnicity);
      if (nationality) profFormData.append('Nationality', nationality);
      if (birthProvince) profFormData.append('PlaceOfBirth', birthProvince);
      if (admissionArea) profFormData.append('RegionType', admissionArea);
      
      profFormData.append('HasBeenClassMonitor', hasBeenClassMonitor);
      profFormData.append('HasBeenYouthUnionOfficer', hasBeenYouthUnionOfficer);
      profFormData.append('HasParticipatedInExcellentStudentTeam', hasParticipatedInExcellentStudentTeam);
      profFormData.append('AwardDetails', awardDetails || '');
      profFormData.append('CurrentRoleInSchool', currentRoleInSchool || '');
      profFormData.append('AcademicHistoriesJson', JSON.stringify(academicHistory));

      if (avatarFile) {
        profFormData.append('AvatarFile', avatarFile);
        profFormData.append('Avatar', avatarFile);
      }

      const targetStudentId = profileData?.studentId || user?.studentId || user?.id;
      if (targetStudentId) {
        await studentService.updateProfile(targetStudentId, profFormData).catch((e) => console.warn('Lỗi lưu StudentProfile:', e));
      }

      // 3. Lưu thông tin ngoại trú vào student contact TRƯỚC khi khóa
      const resStudentId = profileData?.studentId || user?.studentId || user?.id;
      if (resStudentId) {
        await studentService.updateContact(resStudentId, {
          phoneNumber,
          temporaryAddress,
          residenceType,
          landlordName,
          landlordPhone,
          address: residenceStreet,
          guardianName: familyMembers.length > 0 ? familyMembers[0].fullName : '',
          guardianPhoneNumber: familyMembers.length > 0 ? familyMembers[0].phoneNumber : '',
          guardianRelationship: familyMembers.length > 0 ? familyMembers[0].relationship : '',
          familyMembers: familyMembers.map(m => ({ ...m, id: typeof m.id === 'number' && m.id > 2000000000 ? 0 : (m.id || 0) }))
        }).catch((e) => console.warn('Lỗi lưu thông tin ngoại trú:', e));
      }

      // 4. Chốt xác nhận thông tin nhân thân & khóa dữ liệu (IsLocked = true)
      await identityService.confirmIdentity({
        idNumber,
        fullName: fullName || identity?.fullName || 'Sinh viên',
        dob,
        gender,
        placeOfOrigin: hometown,
        issueDate: idIssueDate,
        issuePlace: idIssuePlace,
        address: residenceStreet ? `${residenceStreet}, ${wardName}, ${provinceName}`.replace(/, ,/g, ',').replace(/, $/g, '') : hometown,
        familyMembers,
      });

      setToast({
        message: 'Cập nhật & Đề xuất hồ sơ thành công! Dữ liệu của bạn đã được KHÓA BẢO VỆ an toàn.',
        type: 'success',
      });

      fetchProfileData();
    } catch (err) {
      console.error('Lỗi gửi cập nhật hồ sơ:', err);
      setToast({ message: err.response?.data?.message || 'Không thể cập nhật hồ sơ.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const toSafeIsoString = (val) => {
    if (!val) return null;
    try {
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toISOString();
      }
    } catch (e) {}
    return null;
  };

  // Create Edit Request when profile is locked
  const handleCreateEditRequest = async (e) => {
    e.preventDefault();
    if (!selectedEditFields || selectedEditFields.length === 0) {
      setToast({ message: 'Vui lòng chọn ít nhất 1 trường thông tin cần xin chỉnh sửa.', type: 'warning' });
      return;
    }

    setSubmittingEditReq(true);
    try {
      const reqFullName = selectedEditFields.includes('FullName') && editFieldValues['FullName']
        ? editFieldValues['FullName']
        : (fullName || identity?.fullName || profileData?.fullName || user?.fullName || 'Sinh viên');

      let reqDob = null;
      if (selectedEditFields.includes('Dob') && editFieldValues['Dob']) {
        reqDob = toSafeIsoString(editFieldValues['Dob']);
      } else if (dob) {
        reqDob = toSafeIsoString(dob);
      }

      const reqGender = selectedEditFields.includes('Gender') && editFieldValues['Gender']
        ? editFieldValues['Gender']
        : (gender || null);

      const changesSummary = selectedEditFields.map((key) => {
        const labelName = FIELD_LABELS[key] || key;
        const val = editFieldValues[key] || 'Chưa nhập giá trị mới';
        return `• ${labelName} => Giá trị đề xuất mới: ${val}`;
      }).join('\n');

      const formattedReason = `[YÊU CẦU CHỈNH SỬA ${selectedEditFields.length} MỤC HỒ SƠ]\n${changesSummary}\n----------------------------------\n📝 LÝ DO XIN SỬA: ${editReason}`;

      await identityService.createEditRequest({
        requestedFullName: reqFullName,
        requestedDateOfBirth: reqDob,
        requestedGender: reqGender,
        reason: formattedReason,
      });

      setToast({ message: 'Gửi yêu cầu xin chỉnh sửa thành công! Đang chờ AdminSchool duyệt.', type: 'success' });
      setIsEditModalOpen(false);
      setEditReason('');
      setEditFieldValues({});
      setSelectedEditFields(['Dob']);
      fetchProfileData();
    } catch (err) {
      console.error('Lỗi gửi yêu cầu:', err);
      const errMsg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(' | ')
        : (err.response?.data?.message || 'Không thể gửi yêu cầu xin sửa.');
      setToast({ message: errMsg, type: 'error' });
    } finally {
      setSubmittingEditReq(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400 text-xs">
        <span className="inline-block w-6 h-6 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin mb-2" />
        <p>Đang kết nối cơ sở dữ liệu và tải hồ sơ sinh viên...</p>
      </div>
    );
  }

  const isLocked = identity?.isLocked;

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Main Top Header */}
      <div className="p-6 glass-panel rounded-3xl border border-teal-500/20 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-5">
            {/* Interactive Avatar Upload Box */}
            <div className="relative group cursor-pointer flex-shrink-0">
              {avatarPreview || profileData?.avatarUrl ? (
                <img
                  src={avatarPreview || getImageUrl(profileData?.avatarUrl)}
                  alt={fullName || 'Avatar'}
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-teal-500/40 shadow-lg group-hover:opacity-75 transition-all"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-slate-800 border-2 border-teal-500/30 flex flex-col items-center justify-center font-bold text-teal-400 shadow-lg group-hover:bg-slate-700 transition-all">
                  <span className="text-xl">📷</span>
                  <span className="text-[10px] mt-1 font-normal text-slate-300">Tải ảnh thẻ</span>
                </div>
              )}

              {/* Hover Overlay Button */}
              <label className="absolute inset-0 bg-slate-950/80 rounded-2xl flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer text-white text-[10px] font-bold p-1 text-center border border-teal-400/50">
                <span className="text-base mb-0.5">📷</span>
                <span>{uploadingAvatar ? '⏳ Đang tải...' : 'Tải / Đổi ảnh thẻ'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={uploadingAvatar}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <h1 className="text-xl font-bold text-white">{fullName || user?.email || 'Sinh Viên'}</h1>
                {(identity?.studentCode || user?.studentCode) && (
                  <span className="px-3 py-0.5 rounded-lg bg-teal-500/20 border border-teal-500/40 text-teal-300 font-mono font-bold text-xs">
                    MSSV: {identity?.studentCode || user?.studentCode}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-teal-300 font-medium text-xs">
                  Khoa: {profileData?.facultyName || 'Chưa cập nhật'}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-emerald-300 font-medium text-xs">
                  Ngành: {profileData?.majorName || 'Chưa cập nhật'}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-teal-400 font-mono font-bold text-xs">
                  Lớp: {profileData?.className || 'Chưa cập nhật'}
                </span>
              </div>
            </div>
          </div>

          {isLocked ? (
            <div className="flex items-center space-x-3 self-center md:self-auto">
              <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                <IconLock className="w-4 h-4" />
                <span>Dữ Liệu Đã Khóa Bảo Vệ</span>
              </div>
              <button
                onClick={() => setIsEditModalOpen(true)}
                disabled={!!pendingEditReq}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-lg shadow-amber-600/30 disabled:opacity-50 transition-all cursor-pointer"
              >
                Xin Sửa Dữ Liệu
              </button>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold self-center md:self-auto">
              📝 Đang Mở Đợt Cập Nhật Thông Tin
            </div>
          )}
        </div>
      </div>

      {/* Policy Registration Status Alert Banner */}
      {myPolicyRegs.length > 0 && (() => {
        const approvedReg = myPolicyRegs.find(r => {
          const st = String(r.reviewStatus || r.status || '').toLowerCase();
          return st === 'approved' || st === 'daduyet' || st.includes('duyệt');
        });
        const latestReg = approvedReg || myPolicyRegs[0];
        const isApproved = !!approvedReg;
        const isRejected = String(latestReg.reviewStatus || latestReg.status || '').toLowerCase().includes('reject') || String(latestReg.reviewStatus || latestReg.status || '').toLowerCase().includes('từ chối');

        return (
          <div className={`p-4 rounded-2xl border text-xs flex items-center justify-between ${
            isApproved 
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' 
              : isRejected 
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' 
              : 'bg-purple-500/10 border-purple-500/30 text-purple-200'
          }`}>
            <div className="flex items-center space-x-3">
              <IconCheckCircle className={`w-5 h-5 flex-shrink-0 ${isApproved ? 'text-emerald-400' : 'text-purple-400'}`} />
              <div>
                <span className="font-bold">Trạng thái Đăng ký Đối tượng Ưu tiên / Miễn giảm học phí: </span>
                <span className="font-semibold text-white">{latestReg.categoryName || latestReg.specialCategoryName}</span> —{' '}
                <strong className={isApproved ? 'text-emerald-300' : isRejected ? 'text-rose-300' : 'text-amber-300'}>
                  {isApproved
                    ? '✅ Đã được AdminSchool phê duyệt chính thức & tự động cập nhật vào Hồ sơ!'
                    : isRejected
                    ? '❌ Đơn đăng ký bị từ chối'
                    : '⏳ Đang chờ AdminSchool kiểm tra file minh chứng...'}
                </strong>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Tabs Navigation (Matching Image 1) */}
      <div className="glass-panel p-2 rounded-2xl border border-slate-800 flex flex-wrap gap-2 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('personal')}
          className={`px-5 py-2.5 rounded-xl transition-all ${
            activeTab === 'personal'
              ? 'bg-gradient-to-r from-teal-600 to-indigo-600 text-white shadow-lg shadow-teal-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          Thông Tin Cá Nhân & CCCD (OCR)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('family')}
          className={`px-5 py-2.5 rounded-xl transition-all ${
            activeTab === 'family'
              ? 'bg-gradient-to-r from-teal-600 to-indigo-600 text-white shadow-lg shadow-teal-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          Thông Tin Gia Đình ({familyMembers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('academic')}
          className={`px-5 py-2.5 rounded-xl transition-all ${
            activeTab === 'academic'
              ? 'bg-gradient-to-r from-teal-600 to-indigo-600 text-white shadow-lg shadow-teal-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          Quá Trình Học Tập
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('residence')}
          className={`px-5 py-2.5 rounded-xl transition-all ${
            activeTab === 'residence'
              ? 'bg-gradient-to-r from-teal-600 to-indigo-600 text-white shadow-lg shadow-teal-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          Thông Tin Ngoại Trú
        </button>
      </div>

      <form onSubmit={handleOpenConfirmSubmit} className="space-y-6">
        {/* =========================================================================
            TAB 1: THÔNG TIN CÁ NHÂN & OCR CCCD
        ========================================================================= */}
        {activeTab === 'personal' && (
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-6">
            {/* INTEGRATED OCR UPLOAD & AUTO-EXTRACT SECTION */}
            {!isLocked && (
              <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-950/60 to-slate-900 border border-teal-500/30 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-teal-500/20 pb-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2.5 rounded-xl bg-teal-500/20 text-teal-400">
                      <IconScan className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">Xác Thực CCCD Tự Động (OCR)</h3>
                      <p className="text-[11px] text-slate-400">
                        Tải lên ảnh 2 mặt CCCD và nhấn "Trích xuất OCR" để tự động điền các ô bên dưới
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleProcessOcr}
                    disabled={processingOcr}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:opacity-95 text-white text-xs font-bold shadow-lg shadow-teal-600/30 flex items-center space-x-2 transition-all whitespace-nowrap cursor-pointer"
                  >
                    {processingOcr ? (
                      <>
                        <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Đang đọc dữ liệu OCR...</span>
                      </>
                    ) : (
                      <>
                        <IconScan className="w-4 h-4" />
                        <span>⚡ Trích Xuất OCR Tự Động</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-teal-300 font-bold mb-1.5 flex items-center space-x-1">
                      <IconUpload className="w-4 h-4" />
                      <span>Ảnh CCCD Mặt Trước (*)</span>
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCccdFrontFile(e.target.files[0] || null)}
                      className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-teal-600 file:text-white"
                    />
                    {identity?.frontImageUrl && !cccdFrontFile && (
                      <p className="text-[10px] text-emerald-400 mt-1">✓ Đã có ảnh mặt trước lưu trữ vật lý trên hệ thống</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-teal-300 font-bold mb-1.5 flex items-center space-x-1">
                      <IconUpload className="w-4 h-4" />
                      <span>Ảnh CCCD Mặt Sau (*)</span>
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCccdBackFile(e.target.files[0] || null)}
                      className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-teal-600 file:text-white"
                    />
                    {identity?.backImageUrl && !cccdBackFile && (
                      <p className="text-[10px] text-emerald-400 mt-1">✓ Đã có ảnh mặt sau lưu trữ vật lý trên hệ thống</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              {/* Họ tên */}
              <div className="md:col-span-2">
                <label className="block text-slate-300 font-medium mb-1">
                  Họ và Tên (*) {!fullName && <span className="text-rose-400 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="text"
                  required
                  disabled={isLocked}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="VD: NGUYỄN VĂN A"
                  className={`w-full px-3 py-2 rounded-xl glass-input text-xs font-bold text-white uppercase disabled:opacity-60 ${
                    !fullName ? 'border-rose-500/80 bg-rose-950/20' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Ngày sinh (*) {!dob && <span className="text-rose-400 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60 ${
                    !dob ? 'border-rose-500/80 bg-rose-950/20' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Giới tính</label>
                <div className="flex items-center space-x-4 pt-2">
                  <label className="inline-flex items-center space-x-1 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      disabled={isLocked}
                      checked={gender?.toLowerCase() === 'nam'}
                      onChange={() => setGender('Nam')}
                      className="accent-teal-500"
                    />
                    <span>Nam</span>
                  </label>
                  <label className="inline-flex items-center space-x-1 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      disabled={isLocked}
                      checked={gender?.toLowerCase() === 'nữ'}
                      onChange={() => setGender('Nữ')}
                      className="accent-teal-500"
                    />
                    <span>Nữ</span>
                  </label>
                </div>
              </div>

              {/* Dân tộc & Tôn giáo */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">Dân tộc</label>
                <select
                  disabled={isLocked}
                  value={ethnicity}
                  onChange={(e) => setEthnicity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                >
                  <option value="Kinh">Kinh</option>
                  <option value="Tày">Tày</option>
                  <option value="Thái">Thái</option>
                  <option value="Mường">Mường</option>
                  <option value="H'Mông">H'Mông</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Tôn giáo</label>
                <select
                  disabled={isLocked}
                  value={religion}
                  onChange={(e) => setReligion(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                >
                  <option value="Không">Không</option>
                  <option value="Phật giáo">Phật giáo</option>
                  <option value="Công giáo">Công giáo</option>
                  <option value="Tin lành">Tin lành</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-slate-300 font-medium mb-1">Quốc tịch</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                />
              </div>

              {/* CCCD Detail */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Số CCCD (*) {!idNumber && <span className="text-rose-400 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="text"
                  required
                  disabled={isLocked}
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="VD: 038204023088"
                  className={`w-full px-3 py-2 rounded-xl glass-input text-xs font-mono font-bold text-teal-300 disabled:opacity-60 ${
                    !idNumber ? 'border-rose-500/80 bg-rose-950/20' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Ngày cấp (*) {!idIssueDate && <span className="text-rose-400 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={idIssueDate}
                  onChange={(e) => setIdIssueDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60 ${
                    !idIssueDate ? 'border-rose-500/80 bg-rose-950/20' : ''
                  }`}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-slate-300 font-medium mb-1">Nơi cấp CMND/CCCD</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={idIssuePlace}
                  onChange={(e) => setIdIssuePlace(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                />
              </div>

              {/* Quê quán & Thường trú */}
              <div className="md:col-span-4">
                <label className="block text-slate-300 font-medium mb-1">
                  Quê quán (*) {!hometown && <span className="text-rose-400 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={hometown}
                  onChange={(e) => setHometown(e.target.value)}
                  placeholder="Xã/Phường, Huyện/Quận, Tỉnh/Thành phố..."
                  className={`w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60 ${
                    !hometown ? 'border-rose-500/80 bg-rose-950/20' : ''
                  }`}
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-slate-300 font-medium mb-1">Nơi thường trú (Địa chỉ theo CCCD)</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={residenceStreet}
                  onChange={(e) => setResidenceStreet(e.target.value)}
                  placeholder="Thôn/Xóm/Số nhà, Đường/Phố, Phường/Xã..."
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                />
              </div>

              {/* HỘ KHẨU / VÙNG MIỀN */}
              <div className="md:col-span-4 border-t border-slate-800 pt-5 mt-2">
                <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider mb-4 flex items-center space-x-2">
                  <IconBuilding className="w-4 h-4" />
                  <span>Hộ Khẩu / Vùng Miền</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Mã Vùng Tỉnh/TP</label>
                    <input type="text" disabled={isLocked} value={phoneCodeInput} onChange={e => setPhoneCodeInput(e.target.value)} placeholder="Nhập mã vùng (VD: 1, 79)" className="w-full px-4 py-2.5 rounded-xl glass-input text-sm border-teal-500/30 bg-teal-900/10 disabled:opacity-60" />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Tỉnh/Thành Phố</label>
                    <input type="text" readOnly disabled={isLocked} value={provinceName} placeholder="Tự động điền..." className="w-full px-4 py-2.5 rounded-xl glass-input text-sm bg-slate-800 text-slate-400 disabled:opacity-60" />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Phường/Xã *</label>
                    <select required disabled={isLocked} value={wardName} onChange={e => setWardName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-slate-300 disabled:opacity-60">
                      <option value="">-- Chọn Phường/Xã --</option>
                      {wards.map(w => (
                        <option key={w.code} value={w.name}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-medium mb-1 uppercase text-[10px] tracking-wider">Khu Vực (Loại 1,2,3)</label>
                    <select disabled={isLocked} value={admissionArea} onChange={e => setAdmissionArea(e.target.value)} className="w-full px-4 py-2.5 rounded-xl glass-input text-sm text-slate-300 disabled:opacity-60">
                      <option value="KV1">Khu vực 1 (KV1): Các xã thuộc vùng dân tộc và miền núi, bãi ngang ven biển, hải đảo, biên giới</option>
                      <option value="KV2-NT">Khu vực 2 - Nông thôn (KV2-NT): Nông thôn không thuộc KV1, KV2, KV3</option>
                      <option value="KV2">Khu vực 2 (KV2): Thị xã, TP trực thuộc tỉnh, huyện ngoại thành TP TTTW</option>
                      <option value="KV3">Khu vực 3 (KV3): Các quận nội thành của TP trực thuộc trung ương</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SPECIAL POLICY / TUITION FEE EXEMPTION CATEGORY (READ-ONLY) */}
              <div className="md:col-span-4 p-5 rounded-3xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-slate-900 border border-purple-500/30 space-y-4">
                <div className="flex items-center justify-between border-b border-purple-500/20 pb-2.5">
                  <div className="flex items-center space-x-2">
                    <IconTag className="w-5 h-5 text-purple-400" />
                    <label className="block text-purple-300 font-bold text-xs uppercase tracking-wider">
                      Danh Mục Ưu Đãi Miễn Giảm Học Phí & Đối Tượng Đặc Biệt
                    </label>
                  </div>
                  <span className="text-[10px] px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Đăng ký tại mục Đăng ký Ưu đãi
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Diện đối tượng ưu tiên / mức miễn giảm học phí của bạn:
                    </label>
                    <div className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/50 border border-slate-700 text-xs font-semibold text-purple-300 opacity-80 cursor-not-allowed flex items-center justify-between">
                      {(() => {
                        const approved = myPolicyRegs?.find(r => {
                          const st = String(r.reviewStatus || r.status || '').toLowerCase();
                          return st === 'approved' || st === 'daduyet' || st.includes('duyệt');
                        });
                        const pending = myPolicyRegs?.find(r => {
                          const st = String(r.reviewStatus || r.status || '').toLowerCase();
                          return st === 'pending' || st === 'chờ' || st.includes('chờ');
                        });

                        if (approved) {
                          const catTitle = approved.categoryName || approved.specialCategoryName || approved.specialCategory?.name || 'Miễn giảm học phí';
                          return (
                            <span className="text-emerald-300 font-bold flex items-center space-x-2">
                              <span>✅ {catTitle}</span>
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] uppercase font-mono">
                                ĐÃ DUYỆT CẬP NHẬT TỰ ĐỘNG
                              </span>
                            </span>
                          );
                        }

                        if (pending) {
                          const catTitle = pending.categoryName || pending.specialCategoryName || pending.specialCategory?.name || 'Miễn giảm học phí';
                          return (
                            <span className="text-amber-300 font-semibold flex items-center space-x-2">
                              <span>⏳ {catTitle}</span>
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] uppercase font-mono">
                                ĐANG CHỜ ADMIN DUYỆT
                              </span>
                            </span>
                          );
                        }

                        return <span className="text-slate-400">-- Không thuộc diện ưu tiên miễn giảm học phí --</span>;
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: THÔNG TIN GIA ĐÌNH (MATCHING IMAGE 2)
        ========================================================================= */}
        {activeTab === 'family' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <span>Thông Tin Nhân Thân Gia Đình</span>
              </h3>
              {!isLocked && (
                <button
                  type="button"
                  onClick={handleAddFamilyMember}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-semibold shadow-md hover:bg-teal-500 transition-all cursor-pointer"
                >
                  <IconPlus className="w-4 h-4" />
                  <span>Thêm nhân thân</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {familyMembers.map((member) => (
                <div
                  key={member.id}
                  className="glass-panel p-5 rounded-3xl border border-slate-800 relative space-y-3 text-xs"
                >
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => handleRemoveFamilyMember(member.id)}
                      className="absolute top-4 right-4 p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white transition-all cursor-pointer"
                      title="Xóa nhân thân"
                    >
                      <span className="font-bold text-xs">✕</span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">Họ và tên nhân thân (*)</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.fullName}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'fullName', e.target.value)}
                        placeholder="VD: NGUYỄN VĂN A"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs font-bold text-white uppercase disabled:opacity-60"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Mối quan hệ (*)</label>
                        <select
                          disabled={isLocked}
                          value={member.relationship}
                          onChange={(e) => handleUpdateFamilyMember(member.id, 'relationship', e.target.value)}
                          className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                        >
                          <option value="Cha">Cha</option>
                          <option value="Mẹ">Mẹ</option>
                          <option value="Anh">Anh</option>
                          <option value="Chị">Chị</option>
                          <option value="Em">Em</option>
                          <option value="Người giám hộ">Người giám hộ</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1">Năm sinh (*)</label>
                        <input
                          type="text"
                          disabled={isLocked}
                          value={member.birthYear}
                          onChange={(e) => handleUpdateFamilyMember(member.id, 'birthYear', e.target.value)}
                          placeholder="1963"
                          className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Nghề nghiệp (*)</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.job}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'job', e.target.value)}
                        placeholder="VD: Tự do"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Số điện thoại di động (*)</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.phoneNumber}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'phoneNumber', e.target.value)}
                        placeholder="0987654321"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Hộ khẩu thường trú</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.permanentAddress}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'permanentAddress', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Địa chỉ nơi đang cư trú (*)</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.currentAddress}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'currentAddress', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <label className="inline-flex items-center space-x-2 text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isLocked}
                          checked={member.isEmergencyContact}
                          onChange={(e) => handleUpdateFamilyMember(member.id, 'isEmergencyContact', e.target.checked)}
                          className="accent-teal-500"
                        />
                        <span>Chọn làm địa chỉ báo tin khi cần thiết</span>
                      </label>

                      <div>
                        <span className="block text-slate-400 text-[11px] mb-1">
                          {member.relationship} của bạn có là cựu sinh viên của trường không? (*)
                        </span>
                        <div className="flex space-x-4">
                          <label className="inline-flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`alumni_${member.id}`}
                              disabled={isLocked}
                              checked={member.isAlumni === true}
                              onChange={() => handleUpdateFamilyMember(member.id, 'isAlumni', true)}
                              className="accent-teal-500"
                            />
                            <span>Có</span>
                          </label>
                          <label className="inline-flex items-center space-x-1 cursor-pointer">
                            <input
                              type="radio"
                              name={`alumni_${member.id}`}
                              disabled={isLocked}
                              checked={member.isAlumni === false}
                              onChange={() => handleUpdateFamilyMember(member.id, 'isAlumni', false)}
                              className="accent-teal-500"
                            />
                            <span>Không</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: QUÁ TRÌNH HỌC TẬP
        ========================================================================= */}
        {activeTab === 'academic' && (
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white">Quá trình học tập (ghi rõ thời gian/trường học PTTH) (*)</h3>
              {!isLocked && (
                <button
                  type="button"
                  onClick={handleAddAcademicHistory}
                  className="px-3 py-1 bg-teal-500/20 text-teal-400 rounded-lg text-xs hover:bg-teal-500/30 transition-colors"
                >
                  + Thêm dòng
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-800/50 text-teal-400">
                  <tr>
                    <th className="p-3 rounded-tl-xl w-12 text-center">STT</th>
                    <th className="p-3 w-32">Từ</th>
                    <th className="p-3 w-32">Đến</th>
                    <th className="p-3">Trường</th>
                    <th className="p-3 rounded-tr-xl">Ghi chú</th>
                    {!isLocked && <th className="p-3 w-12"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 bg-slate-900/30">
                  {academicHistory.length === 0 ? (
                    <tr>
                      <td colSpan={isLocked ? 5 : 6} className="p-6 text-center text-slate-500 italic">
                        Không có dữ liệu để hiển thị
                      </td>
                    </tr>
                  ) : (
                    academicHistory.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-800/20 transition-colors">
                        <td className="p-3 text-center">{idx + 1}</td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.fromTime || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'fromTime', e.target.value)}
                            placeholder="VD: 9/2020"
                            className="w-full px-2 py-1.5 rounded-lg glass-input text-xs disabled:opacity-60"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.toTime || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'toTime', e.target.value)}
                            placeholder="VD: 5/2023"
                            className="w-full px-2 py-1.5 rounded-lg glass-input text-xs disabled:opacity-60"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.schoolName || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'schoolName', e.target.value)}
                            placeholder="Tên trường PTTH"
                            className="w-full px-2 py-1.5 rounded-lg glass-input text-xs disabled:opacity-60"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.notes || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'notes', e.target.value)}
                            placeholder="Ghi chú"
                            className="w-full px-2 py-1.5 rounded-lg glass-input text-xs disabled:opacity-60"
                          />
                        </td>
                        {!isLocked && (
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveAcademicHistory(item.id)}
                              className="p-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                              title="Xóa"
                            >
                              ✕
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-6 border-t border-slate-800 space-y-4 text-xs text-slate-300">
              <h4 className="font-bold text-white mb-3">Các hoạt động tham gia</h4>
              
              <label className="flex items-center space-x-2 cursor-pointer w-fit">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={hasBeenClassMonitor}
                  onChange={(e) => setHasBeenClassMonitor(e.target.checked)}
                  className="accent-teal-500 rounded bg-slate-800 border-slate-700"
                />
                <span>Đã từng làm cán bộ lớp</span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer w-fit">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={hasBeenYouthUnionOfficer}
                  onChange={(e) => setHasBeenYouthUnionOfficer(e.target.checked)}
                  className="accent-teal-500 rounded bg-slate-800 border-slate-700"
                />
                <span>Đã từng làm cán bộ Đoàn</span>
              </label>

              <label className="flex items-center space-x-2 cursor-pointer w-fit">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={hasParticipatedInExcellentStudentTeam}
                  onChange={(e) => setHasParticipatedInExcellentStudentTeam(e.target.checked)}
                  className="accent-teal-500 rounded bg-slate-800 border-slate-700"
                />
                <span>Đã tham gia đội tuyển thi HSG</span>
              </label>

              <div className="pt-2">
                <label className="block font-medium mb-1 text-slate-400">Liệt kê chi tiết giải thưởng (Cấp thi? Môn thi nào? Đạt giải gì?)</label>
                <textarea
                  disabled={isLocked}
                  value={awardDetails}
                  onChange={(e) => setAwardDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60 min-h-[60px]"
                  placeholder="Nhập chi tiết giải thưởng..."
                />
              </div>

              <div className="pt-2">
                <label className="block font-medium mb-1 text-slate-400">Trường hiện đang làm (Do Admin cấp)</label>
                <div className="px-3 py-2 rounded-xl bg-slate-900/50 border border-slate-700 text-teal-400 font-semibold min-h-[34px] flex items-center">
                  {currentRoleInSchool || 'Chưa phân công'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: THÔNG TIN NGOẠI TRÚ
        ========================================================================= */}
        {activeTab === 'residence' && (
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-6 text-xs">
            <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-3">
              Thông Tin Khai Báo Cư Trú Ngoại Trú / Ký Túc Xá
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Hình thức ở</label>
                <select
                  disabled={isLocked}
                  value={residenceType}
                  onChange={(e) => setResidenceType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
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
                  disabled={isLocked}
                  value={landlordName}
                  onChange={(e) => setLandlordName(e.target.value)}
                  placeholder="VD: Nguyễn Văn A"
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Số điện thoại chủ hộ trọ / BQL KTX</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={landlordPhone}
                  onChange={(e) => setLandlordPhone(e.target.value)}
                  placeholder="0988xxxxxx"
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Địa chỉ tạm trú chi tiết</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={temporaryAddress}
                  onChange={(e) => setTemporaryAddress(e.target.value)}
                  placeholder="Số nhà, đường, phường/xã..."
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                />
              </div>
            </div>
          </div>
        )}

        {/* Submit Form Button (Only shown when not locked) */}
        {!isLocked && (
          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-600 text-white text-xs font-bold shadow-xl shadow-teal-600/30 hover:opacity-95 transition-all flex items-center space-x-2 cursor-pointer"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <IconCheckCircle className="w-4 h-4" />
                  <span>Gửi Đề Xuất Cập Nhật Thông Tin & Khóa Bảo Vệ</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>

      {/* Modal Request Edit Data (When Locked) */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Gửi Yêu Cầu Xin Chỉnh Sửa Dữ Liệu Đã Khóa" maxWidth="max-w-xl">
        <form onSubmit={handleCreateEditRequest} className="space-y-5 text-xs">
          <div>
            <label className="block font-bold text-slate-200 uppercase tracking-wider mb-2">
              1. Chọn các trường thông tin cần xin chỉnh sửa (Có thể chọn nhiều mục):
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 rounded-2xl bg-slate-900/80 border border-slate-800 custom-scrollbar">
              {Object.entries(FIELD_LABELS).map(([key, label]) => {
                const isChecked = selectedEditFields.includes(key);
                return (
                  <label
                    key={key}
                    className={`flex items-center space-x-2.5 p-2 rounded-xl border transition-all cursor-pointer select-none ${
                      isChecked
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 font-semibold'
                        : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedEditFields((prev) => [...prev, key]);
                        } else {
                          setSelectedEditFields((prev) => prev.filter((k) => k !== key));
                          setEditFieldValues((prev) => {
                            const copy = { ...prev };
                            delete copy[key];
                            return copy;
                          });
                        }
                      }}
                      className="w-4 h-4 rounded border-slate-700 text-amber-500 focus:ring-amber-500/30"
                    />
                    <span className="text-[11px] truncate">{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Dynamic Inputs for Checked Fields */}
          {selectedEditFields.length > 0 && (
            <div className="space-y-3 p-4 rounded-2xl bg-slate-900/50 border border-amber-500/20">
              <label className="block font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                2. Nhập giá trị mới đề xuất cho {selectedEditFields.length} mục đã chọn:
              </label>

              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {selectedEditFields.map((fieldKey) => (
                  <div key={fieldKey} className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-300 flex items-center space-x-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      <span>{FIELD_LABELS[fieldKey] || fieldKey}:</span>
                    </span>
                    {fieldKey === 'UnlockProfile' ? (
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px]">
                        ℹ️ Sau khi AdminSchool phê duyệt, hệ thống sẽ mở khóa để bạn có thể tự chỉnh sửa dữ liệu trên giao diện.
                      </div>
                    ) : fieldKey === 'Dob' || fieldKey === 'IdIssueDate' ? (
                      <input
                        type="date"
                        required
                        value={editFieldValues[fieldKey] || ''}
                        onChange={(e) =>
                          setEditFieldValues((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                      />
                    ) : fieldKey === 'Gender' ? (
                      <select
                        value={editFieldValues[fieldKey] || 'Nam'}
                        onChange={(e) =>
                          setEditFieldValues((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                      >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        placeholder={`Nhập giá trị mới cho ${FIELD_LABELS[fieldKey]}...`}
                        value={editFieldValues[fieldKey] || ''}
                        onChange={(e) =>
                          setEditFieldValues((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-200 uppercase tracking-wider mb-1.5">
              3. Lý do chi tiết xin điều chỉnh (*):
            </label>
            <textarea
              required
              rows={3}
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="VD: Do sơ suất trích xuất OCR bị thiếu hoặc cần cập nhật mới..."
              className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium cursor-pointer hover:bg-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingEditReq}
              className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg shadow-amber-600/30 flex items-center space-x-2 cursor-pointer transition-all"
            >
              {submittingEditReq ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>🚀 Gửi Yêu Cầu Xin Sửa ({selectedEditFields.length} mục)</span>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL CẢNH BÁO XÁC NHẬN KHÓA BẢO VỆ HỒ SƠ */}
      <Modal
        isOpen={isConfirmSubmitModalOpen}
        onClose={() => setIsConfirmSubmitModalOpen(false)}
        title="⚠️ XÁC NHẬN GỬI ĐỀ XUẤT & KHÓA BẢO VỆ HỒ SƠ"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-2">
            <div className="flex items-center space-x-2 text-sm font-bold text-amber-400">
              <span>🛡️</span>
              <h4>Lưu Ý Quan Trọng Trước Khi Gửi Đề Xuất</h4>
            </div>
            <p className="leading-relaxed">
              Hãy kiểm tra lại toàn bộ thông tin cá nhân (Họ tên, Ngày sinh, CCCD, Quê quán, Gia đình) <strong>1 lần nữa</strong> trước khi tiếp tục.
            </p>
            <p className="text-amber-300 font-semibold pt-1 border-t border-amber-500/20">
              🔒 Sau khi gửi đề xuất thành công, toàn bộ dữ liệu của bạn sẽ được KHÓA BẢO VỆ và bạn sẽ KHÔNG THỂ tự do chỉnh sửa các thông tin này nữa. Nếu muốn sửa đổi sau khi khóa, bạn sẽ phải gửi Yêu cầu xin mở khóa để Admin phê duyệt.
            </p>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-slate-300">
            <span className="font-semibold text-slate-200">MSSV: </span>
            <span className="font-mono text-purple-300">{profileData?.studentCode || user?.username}</span>
            <span className="ml-4 font-semibold text-slate-200">Họ và Tên: </span>
            <span className="font-bold text-white">{fullName || identity?.fullName}</span>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsConfirmSubmitModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
            >
              Hủy / Kiểm Tra Lại
            </button>
            <button
              type="button"
              onClick={executeSubmitProposal}
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-600 hover:opacity-90 text-white font-bold shadow-lg shadow-purple-600/30 flex items-center space-x-2 cursor-pointer"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Tôi Đã Kiểm Tra Kỹ & Tiếp Tục Gửi</span>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
