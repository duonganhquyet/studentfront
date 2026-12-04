import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { identityService } from '../../services/identityService';
import { studentService } from '../../services/studentService';
import { specialCategoryService } from '../../services/specialCategoryService';
import { vietnamProvincesService } from '../../services/vietnamProvincesService';
import { getImageUrl, formatDate, formatDateTime } from '../../utils/formatters';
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
  PermanentAddress: 'Nơi thường trú (Có thể cập nhật khác địa chỉ CCCD)',
  PhoneNumber: 'Số điện thoại di động',
  PersonalEmail: 'Email cá nhân',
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
  const [selectedEditFields, setSelectedEditFields] = useState(['UnlockProfile']);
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
        studentProfileId ? studentService.getContact(studentProfileId).catch(() => null) : Promise.resolve(null)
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
        if (myProf.phoneCodeInput) setPhoneCodeInput(myProf.phoneCodeInput);
        if (myProf.provinceName) setProvinceName(myProf.provinceName);
        if (myProf.wardName) setWardName(myProf.wardName);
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
        if (!contactData?.address && identData.placeOfResidence) setResidenceStreet(identData.placeOfResidence);
        if (identData.issuePlace) setIdIssuePlace(identData.issuePlace);
        const iIssue = identData.issueDate || identData.idIssueDate;
        if (iIssue) setIdIssueDate(String(iIssue).substring(0, 10));

        try {
          const req = await identityService.getMyPendingEditRequest();
          setPendingEditReq(req);
        } catch (e) {
          setPendingEditReq(null);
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
      if (ocr?.fullName) setFullName(ocr.fullName.toUpperCase());
      if (ocr?.dateOfBirth) setDob(ocr.dateOfBirth.substring(0, 10));
      if (ocr?.gender) setGender(ocr.gender);
      if (ocr?.issueDate) setIdIssueDate(ocr.issueDate.substring(0, 10));
      if (ocr?.issuePlace) setIdIssuePlace(ocr.issuePlace);
      if (ocr?.placeOfResidence && !residenceStreet) setResidenceStreet(ocr.placeOfResidence);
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
      if (phoneCodeInput) profFormData.append('PhoneCodeInput', phoneCodeInput);
      if (provinceName) profFormData.append('ProvinceName', provinceName);
      if (wardName) profFormData.append('WardName', wardName);
      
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
        dob: dob || null,
        gender,
        placeOfOrigin: hometown,
        issueDate: idIssueDate || null,
        issuePlace: idIssuePlace,
        address: residenceStreet || hometown,
        familyMembers,
      });

      setToast({
        message: 'Cập nhật thông tin hồ sơ sinh viên thành công!',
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
      <div className="p-12 text-center text-[#64748B] text-sm">
        <span className="inline-block w-6 h-6 border-2 border-emerald-500/30 border-t-emerald-600 rounded-full animate-spin mb-2" />
        <p>Đang kết nối cơ sở dữ liệu và tải hồ sơ sinh viên...</p>
      </div>
    );
  }

  const isLocked = identity?.isLocked ?? false;

  return (
    <div className="animate-fade-in text-[#111827] space-y-6">
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      {/* Main Top Header: Thẻ định danh hồ sơ lưu chiểu */}
      <div className="bg-white rounded border border-[#D1D5DB] border-t-4 border-t-[#1E3A8A] p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-5">
            {/* Ảnh thẻ 3x4 dập mộc thị thực */}
            <div className="relative group cursor-pointer flex-shrink-0">
              <div className="student-portrait-box w-24 h-32 rounded border border-[#D1D5DB] bg-[#F3F4F6] relative overflow-hidden">
                {avatarPreview || profileData?.avatarUrl ? (
                  <img
                    src={avatarPreview || getImageUrl(profileData?.avatarUrl)}
                    alt={fullName || 'Avatar'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center font-semibold text-[#111827]">
                    <span className="text-xl">📷</span>
                    <span className="text-[10px] mt-1 text-[#6B7280]">Ảnh 3x4</span>
                  </div>
                )}
                <div className="portrait-embossed-stamp">
                  KIỂM TRA
                </div>
              </div>

              {/* Hover Overlay Button */}
              <label className="absolute inset-0 bg-slate-900/80 rounded flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer text-white text-[10px] font-bold p-1 text-center">
                <span className="text-sm mb-0.5">📷</span>
                <span>{uploadingAvatar ? 'Đang tải...' : 'Thay ảnh thẻ'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={uploadingAvatar}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-1.5 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                <h1 className="header-title text-[22px] font-bold text-[#111827] leading-tight">
                  {fullName || user?.email || 'Sinh Viên'}
                </h1>
                {(identity?.studentCode || user?.studentCode) && (
                  <span className="px-2.5 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A] academic-tabular font-bold text-xs">
                    MSSV: {identity?.studentCode || user?.studentCode}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                <span className="px-2.5 py-0.5 rounded bg-[#F9FAFB] border border-[#D1D5DB] text-[#374151] font-medium text-xs">
                  Khoa: {profileData?.facultyName || 'Chưa cập nhật'}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A] font-medium text-xs">
                  Ngành: {profileData?.majorName || 'Chưa cập nhật'}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-[#F9FAFB] border border-[#D1D5DB] text-[#111827] academic-tabular font-semibold text-xs">
                  Lớp: {profileData?.className || 'Chưa cập nhật'}
                </span>
              </div>
            </div>
          </div>

          {isLocked ? (
            <div className="flex flex-col sm:flex-row items-center gap-2 self-center md:self-auto">
              <div className="px-3 py-1.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-semibold flex items-center gap-2">
                <IconLock className="w-4 h-4 text-[#92400E]" />
                <span>Hồ Sơ Đã Khóa Bảo Vệ</span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                disabled={!!pendingEditReq}
                className="btn-academic-outline text-xs h-[36px]"
              >
                <span>📝 {pendingEditReq ? 'Đang Chờ Duyệt' : 'Yêu Cầu Chỉnh Sửa'}</span>
              </button>
            </div>
          ) : (
            <div className="px-3 py-1.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-semibold self-center md:self-auto flex items-center gap-2">
              <IconCheckCircle className="w-4 h-4 text-[#065F46]" />
              <span>Đang Mở Đợt Cập Nhật Hồ Sơ</span>
            </div>
          )}
        </div>
      </div>

      {/* Pending Edit Request Banner */}
      {pendingEditReq && (
        <div className="p-4 rounded bg-[#FFFBEB] border-l-4 border-l-[#92400E] border border-[#FDE68A] text-[#92400E] text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <span className="text-xl mt-0.5">⏳</span>
            <div>
              <div className="font-bold text-sm text-[#78350F] flex items-center gap-2">
                <span>Đơn đề nghị điều chỉnh thông tin hồ sơ đang chờ xét duyệt</span>
                <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] academic-tabular text-[10px] font-bold border border-[#FDE68A]">Chờ duyệt</span>
              </div>
              <div className="text-[#92400E] mt-1.5 text-xs whitespace-pre-line bg-white/90 p-2.5 rounded border border-[#FDE68A]">
                {pendingEditReq.reason}
              </div>
              <div className="text-[11px] text-[#B45309] mt-1.5 flex items-center gap-2">
                <span>Ngày gửi: {formatDateTime(pendingEditReq.createdAt || pendingEditReq.requestedAt)}</span>
                <span>•</span>
                <span className="italic">Chuyên viên phòng đào tạo sẽ thẩm tra và áp dụng thay đổi vào hồ sơ gốc.</span>
              </div>
            </div>
          </div>
        </div>
      )}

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
          <div className={`p-4 rounded border text-xs flex items-center justify-between ${
            isApproved 
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]' 
              : isRejected 
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' 
              : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]'
          }`}>
            <div className="flex items-center gap-3">
              <IconCheckCircle className={`w-5 h-5 flex-shrink-0 ${isApproved ? 'text-[#065F46]' : 'text-[#1E3A8A]'}`} />
              <div>
                <span className="font-bold">Trạng thái Đăng ký Đối tượng Ưu tiên / Miễn giảm học phí: </span>
                <span className="font-semibold text-[#111827]">{latestReg.categoryName || latestReg.specialCategoryName}</span> —{' '}
                <strong className={isApproved ? 'text-[#065F46]' : isRejected ? 'text-[#991B1B]' : 'text-[#92400E]'}>
                  {isApproved
                    ? 'Đã được phê duyệt chính thức và cập nhật vào Sổ bộ hồ sơ'
                    : isRejected
                    ? 'Hồ sơ chưa đạt yêu cầu'
                    : 'Đang chờ thẩm định tệp minh chứng...'}
                </strong>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Drawer Tabs Navigation (Phong cách ngăn kéo hồ sơ lưu chiểu) */}
      <div className="bg-white border border-[#D1D5DB] rounded-t flex flex-wrap text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('personal')}
          className={`drawer-tab-button ${
            activeTab === 'personal'
              ? 'active bg-white text-[#1E3A8A] border-t-2 border-t-[#1E3A8A] font-bold'
              : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          Thông Tin Cá Nhân & CCCD (OCR)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('family')}
          className={`drawer-tab-button ${
            activeTab === 'family'
              ? 'active bg-white text-[#1E3A8A] border-t-2 border-t-[#1E3A8A] font-bold'
              : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          Thông Tin Gia Đình ({familyMembers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('academic')}
          className={`drawer-tab-button ${
            activeTab === 'academic'
              ? 'active bg-white text-[#1E3A8A] border-t-2 border-t-[#1E3A8A] font-bold'
              : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          Quá Trình Học Tập
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('residence')}
          className={`drawer-tab-button ${
            activeTab === 'residence'
              ? 'active bg-white text-[#1E3A8A] border-t-2 border-t-[#1E3A8A] font-bold'
              : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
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
          <div className="bg-white rounded border border-[#D1D5DB] border-t-0 p-6 sm:p-8 space-y-6 shadow-xs">
            {/* INTEGRATED OCR UPLOAD & AUTO-EXTRACT SECTION */}
            {!isLocked && (
              <div className="p-4 rounded bg-[#F9FAFB] border border-[#D1D5DB] space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded bg-[#EFF6FF] text-[#1E3A8A]">
                      <IconScan className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#111827]">Thị Thực Nhận Diện Căn Cước Công Dân (OCR)</h3>
                      <p className="text-xs text-[#6B7280]">
                        Tải lên ảnh 2 mặt CCCD và nhấn "Trích xuất thông tin" để đối soát và tự động điền các mục
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleProcessOcr}
                    disabled={processingOcr}
                    className="btn-academic-primary text-xs h-[36px] whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {processingOcr ? (
                      <>
                        <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Đang đọc dữ liệu OCR...</span>
                      </>
                    ) : (
                      <>
                        <IconScan className="w-4 h-4" />
                        <span>Trích Xuất Thông Tin OCR</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-[#0F172A] font-bold mb-1.5 flex items-center gap-1">
                      <IconUpload className="w-4 h-4 text-emerald-600" />
                      <span>Ảnh CCCD Mặt Trước (*)</span>
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCccdFrontFile(e.target.files[0] || null)}
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700"
                    />
                    {identity?.frontImageUrl && !cccdFrontFile && (
                      <p className="text-[11px] text-emerald-700 mt-1 font-medium">✓ Đã có ảnh mặt trước lưu trữ vật lý trên hệ thống</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[#0F172A] font-bold mb-1.5 flex items-center gap-1">
                      <IconUpload className="w-4 h-4 text-emerald-600" />
                      <span>Ảnh CCCD Mặt Sau (*)</span>
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCccdBackFile(e.target.files[0] || null)}
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700"
                    />
                    {identity?.backImageUrl && !cccdBackFile && (
                      <p className="text-[11px] text-emerald-700 mt-1 font-medium">✓ Đã có ảnh mặt sau lưu trữ vật lý trên hệ thống</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              {/* Họ tên */}
              <div className="md:col-span-2">
                <label className="block text-[#64748B] font-medium mb-1">
                  Họ và Tên (*) {!fullName && <span className="text-rose-600 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="text"
                  required
                  disabled={isLocked}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value.toUpperCase())}
                  placeholder="VD: NGUYỄN VĂN A"
                  className={`w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold text-[#0F172A] uppercase disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 ${
                    !fullName ? 'border-rose-400 bg-rose-50' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-[#64748B] font-medium mb-1">
                  Ngày sinh (*) {!dob && <span className="text-rose-600 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 ${
                    !dob ? 'border-rose-400 bg-rose-50' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-[#64748B] font-medium mb-1">Giới tính</label>
                <div className="flex items-center gap-4 pt-2">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      disabled={isLocked}
                      checked={gender?.toLowerCase() === 'nam'}
                      onChange={() => setGender('Nam')}
                      className="accent-emerald-600"
                    />
                    <span>Nam</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      disabled={isLocked}
                      checked={gender?.toLowerCase() === 'nữ'}
                      onChange={() => setGender('Nữ')}
                      className="accent-emerald-600"
                    />
                    <span>Nữ</span>
                  </label>
                </div>
              </div>

              {/* Dân tộc & Tôn giáo */}
              <div>
                <label className="block text-ink-muted font-medium mb-1">Dân tộc</label>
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
                <label className="block text-ink-muted font-medium mb-1">Tôn giáo</label>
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
                <label className="block text-ink-muted font-medium mb-1">Quốc tịch</label>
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
                <label className="block text-ink-muted font-medium mb-1">
                  Số CCCD (*) {!idNumber && <span className="text-rose-600 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="text"
                  required
                  disabled={isLocked}
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  placeholder="VD: 038204023088"
                  className={`w-full px-3 py-2 rounded-lg glass-input text-xs font-mono font-bold text-ink disabled:opacity-60 ${
                    !idNumber ? 'border-rose-400 bg-rose-50' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-ink-muted font-medium mb-1">
                  Ngày cấp (*) {!idIssueDate && <span className="text-rose-600 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="date"
                  disabled={isLocked}
                  value={idIssueDate}
                  onChange={(e) => setIdIssueDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg glass-input text-xs disabled:opacity-60 ${
                    !idIssueDate ? 'border-rose-400 bg-rose-50' : ''
                  }`}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-ink-muted font-medium mb-1">Nơi cấp CMND/CCCD</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={idIssuePlace}
                  onChange={(e) => setIdIssuePlace(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg glass-input text-xs disabled:opacity-60"
                />
              </div>

              {/* Quê quán & Thường trú */}
              <div className="md:col-span-4">
                <label className="block text-ink-muted font-medium mb-1">
                  Quê quán (*) {!hometown && <span className="text-rose-600 font-normal text-[10px]">(Chưa điền)</span>}
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={hometown}
                  onChange={(e) => setHometown(e.target.value)}
                  placeholder="Xã/Phường, Huyện/Quận, Tỉnh/Thành phố..."
                  className={`w-full px-3 py-2 rounded-lg glass-input text-xs disabled:opacity-60 ${
                    !hometown ? 'border-rose-400 bg-rose-50' : ''
                  }`}
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-ink-muted font-medium text-xs mb-1">
                  Nơi thường trú <span className="text-[11px] text-[#64748B] font-normal">(Có thể chỉnh sửa nếu khác địa chỉ CCCD)</span>
                </label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={residenceStreet}
                  onChange={(e) => setResidenceStreet(e.target.value)}
                  placeholder="Thôn/Xóm/Số nhà, Đường/Phố, Phường/Xã, Tỉnh/TP..."
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                />
              </div>

              {/* HỘ KHẨU / VÙNG MIỀN */}
              <div className="md:col-span-4 border-t border-border pt-5 mt-2">
                <h3 className="text-xs font-bold text-ink uppercase tracking-wider mb-4 flex items-center space-x-2">
                  <IconBuilding className="w-4 h-4" />
                  <span>Hộ Khẩu / Vùng Miền</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#64748B] font-medium mb-1 uppercase text-[10px] tracking-wider">Mã Vùng Tỉnh/TP</label>
                    <input type="text" disabled={isLocked} value={phoneCodeInput} onChange={e => setPhoneCodeInput(e.target.value)} placeholder="Nhập mã vùng (VD: 1, 79)" className="w-full px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-emerald-50/30 text-sm text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-[#64748B] font-medium mb-1 uppercase text-[10px] tracking-wider">Tỉnh/Thành Phố</label>
                    <input type="text" readOnly disabled={isLocked} value={provinceName} placeholder="Tự động điền..." className="w-full px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-slate-100 text-sm text-[#0F172A] disabled:opacity-60" />
                  </div>
                  <div>
                    <label className="block text-[#64748B] font-medium mb-1 uppercase text-[10px] tracking-wider">Phường/Xã *</label>
                    <select required disabled={isLocked} value={wardName} onChange={e => setWardName(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500">
                      <option value="">-- Chọn Phường/Xã --</option>
                      {wards.map(w => (
                        <option key={w.code} value={w.name}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#64748B] font-medium mb-1 uppercase text-[10px] tracking-wider">Khu Vực (Loại 1,2,3)</label>
                    <select disabled={isLocked} value={admissionArea} onChange={e => setAdmissionArea(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500">
                      <option value="KV1">Khu vực 1 (KV1): Các xã thuộc vùng dân tộc và miền núi, bãi ngang ven biển, hải đảo, biên giới</option>
                      <option value="KV2-NT">Khu vực 2 - Nông thôn (KV2-NT): Nông thôn không thuộc KV1, KV2, KV3</option>
                      <option value="KV2">Khu vực 2 (KV2): Thị xã, TP trực thuộc tỉnh, huyện ngoại thành TP TTTW</option>
                      <option value="KV3">Khu vực 3 (KV3): Các quận nội thành của TP trực thuộc trung ương</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SPECIAL POLICY / TUITION FEE EXEMPTION CATEGORY (READ-ONLY) */}
              <div className="md:col-span-4 p-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-4">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                  <div className="flex items-center gap-2">
                    <IconTag className="w-5 h-5 text-emerald-600" />
                    <label className="block text-[#0F172A] font-bold text-xs uppercase tracking-wider">
                      Danh Mục Ưu Đãi Miễn Giảm Học Phí & Đối Tượng Đặc Biệt
                    </label>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                    Đăng ký tại mục Đăng ký Ưu đãi
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-ink-muted font-medium mb-1">
                      Diện đối tượng ưu tiên / mức miễn giảm học phí của bạn:
                    </label>
                    <div className="w-full px-3.5 py-2.5 rounded-xl bg-brand-light border border-border text-xs font-semibold text-brand opacity-80 cursor-not-allowed flex items-center justify-between">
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
                            <span className="text-approved-text font-bold flex items-center space-x-2">
                              <span>✅ {catTitle}</span>
                              <span className="px-2 py-0.5 rounded-full bg-approved-bg text-approved-text border border-emerald-500/40 text-[10px] uppercase font-mono">
                                ĐÃ DUYỆT CẬP NHẬT TỰ ĐỘNG
                              </span>
                            </span>
                          );
                        }

                        if (pending) {
                          const catTitle = pending.categoryName || pending.specialCategoryName || pending.specialCategory?.name || 'Miễn giảm học phí';
                          return (
                            <span className="text-pending-text font-semibold flex items-center space-x-2">
                              <span>⏳ {catTitle}</span>
                              <span className="px-2 py-0.5 rounded-full bg-pending-bg text-pending-text border border-amber-500/40 text-[10px] uppercase font-mono">
                                ĐANG CHỜ ADMIN DUYỆT
                              </span>
                            </span>
                          );
                        }

                        return <span className="text-ink-muted">-- Không thuộc diện ưu tiên miễn giảm học phí --</span>;
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: THÔNG TIN GIA ĐÌNH
        ========================================================================= */}
        {activeTab === 'family' && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#E2E8F0] space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <span>Thông Tin Nhân Thân Gia Đình ({familyMembers.length})</span>
              </h3>
              {!isLocked && (
                <button
                  type="button"
                  onClick={handleAddFamilyMember}
                  className="h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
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
                  className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 rounded-xl relative space-y-3 text-xs shadow-xs"
                >
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => handleRemoveFamilyMember(member.id)}
                      className="absolute top-4 right-4 p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                      title="Xóa nhân thân"
                    >
                      <span className="font-bold text-xs">✕</span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="block text-ink-muted mb-1">Họ và tên nhân thân (*)</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.fullName}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'fullName', e.target.value)}
                        placeholder="VD: NGUYỄN VĂN A"
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs font-bold text-ink uppercase disabled:opacity-60"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-ink-muted mb-1">Mối quan hệ (*)</label>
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
                        <label className="block text-ink-muted mb-1">Năm sinh (*)</label>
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
                      <label className="block text-ink-muted mb-1">Nghề nghiệp (*)</label>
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
                      <label className="block text-ink-muted mb-1">Số điện thoại di động (*)</label>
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
                      <label className="block text-ink-muted mb-1">Hộ khẩu thường trú</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.permanentAddress}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'permanentAddress', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block text-ink-muted mb-1">Địa chỉ nơi đang cư trú (*)</label>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={member.currentAddress}
                        onChange={(e) => handleUpdateFamilyMember(member.id, 'currentAddress', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl glass-input text-xs disabled:opacity-60"
                      />
                    </div>

                    <div className="pt-2 border-t border-border space-y-2">
                      <label className="inline-flex items-center space-x-2 text-[#64748B] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isLocked}
                          checked={member.isEmergencyContact}
                          onChange={(e) => handleUpdateFamilyMember(member.id, 'isEmergencyContact', e.target.checked)}
                          className="accent-emerald-600"
                        />
                        <span>Chọn làm địa chỉ báo tin khi cần thiết</span>
                      </label>

                      <div>
                        <span className="block text-[#64748B] text-[11px] mb-1">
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
                              className="accent-emerald-600"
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
                              className="accent-emerald-600"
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
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#E2E8F0] space-y-6">
            <div className="flex justify-between items-center border-b border-[#E2E8F0] pb-3">
              <h3 className="text-base font-bold text-[#0F172A]">Quá trình học tập (ghi rõ thời gian/trường học PTTH) (*)</h3>
              {!isLocked && (
                <button
                  type="button"
                  onClick={handleAddAcademicHistory}
                  className="h-[36px] px-3.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <IconPlus className="w-3.5 h-3.5" />
                  <span>Thêm dòng</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
              <table className="w-full text-left text-sm text-[#0F172A]">
                <thead className="bg-[#F8FAFC] text-[#64748B] text-xs font-semibold uppercase tracking-wider border-b border-[#E2E8F0]">
                  <tr>
                    <th className="p-3 w-12 text-center">STT</th>
                    <th className="p-3 w-32">Từ</th>
                    <th className="p-3 w-32">Đến</th>
                    <th className="p-3">Trường</th>
                    <th className="p-3">Ghi chú</th>
                    {!isLocked && <th className="p-3 w-12"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] bg-white">
                  {academicHistory.length === 0 ? (
                    <tr>
                      <td colSpan={isLocked ? 5 : 6} className="p-6 text-center text-[#64748B] italic">
                        Không có dữ liệu để hiển thị
                      </td>
                    </tr>
                  ) : (
                    academicHistory.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="p-3 text-center text-xs text-[#64748B] font-medium">{idx + 1}</td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.fromTime || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'fromTime', e.target.value)}
                            placeholder="VD: 9/2020"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.toTime || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'toTime', e.target.value)}
                            placeholder="VD: 5/2023"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.schoolName || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'schoolName', e.target.value)}
                            placeholder="Tên trường PTTH"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            disabled={isLocked}
                            value={item.notes || ''}
                            onChange={(e) => handleUpdateAcademicHistory(item.id, 'notes', e.target.value)}
                            placeholder="Ghi chú"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                          />
                        </td>
                        {!isLocked && (
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveAcademicHistory(item.id)}
                              className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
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

            <div className="pt-6 border-t border-[#E2E8F0] space-y-4 text-xs text-[#64748B]">
              <h4 className="font-bold text-[#0F172A] mb-3 text-sm">Các hoạt động tham gia</h4>
              
              <label className="flex items-center gap-2 cursor-pointer w-fit text-[#0F172A]">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={hasBeenClassMonitor}
                  onChange={(e) => setHasBeenClassMonitor(e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                <span>Đã từng làm cán bộ lớp</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer w-fit text-[#0F172A]">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={hasBeenYouthUnionOfficer}
                  onChange={(e) => setHasBeenYouthUnionOfficer(e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                <span>Đã từng làm cán bộ Đoàn</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer w-fit text-[#0F172A]">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  checked={hasParticipatedInExcellentStudentTeam}
                  onChange={(e) => setHasParticipatedInExcellentStudentTeam(e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                <span>Đã tham gia đội tuyển thi HSG</span>
              </label>

              <div className="pt-2">
                <label className="block font-medium mb-1 text-[#64748B]">Liệt kê chi tiết giải thưởng (Cấp thi? Môn thi nào? Đạt giải gì?)</label>
                <textarea
                  disabled={isLocked}
                  value={awardDetails}
                  onChange={(e) => setAwardDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 min-h-[60px] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  placeholder="Nhập chi tiết giải thưởng..."
                />
              </div>

              <div className="pt-2">
                <label className="block font-medium mb-1 text-[#64748B]">Trường hiện đang làm (Do Admin cấp)</label>
                <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] font-semibold min-h-[34px] flex items-center">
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
          <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#E2E8F0] space-y-6 text-sm">
            <h3 className="text-base font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-3">
              Thông Tin Khai Báo Cư Trú Ngoại Trú / Ký Túc Xá
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[#64748B] font-medium mb-1 text-xs">Hình thức ở</label>
                <select
                  disabled={isLocked}
                  value={residenceType}
                  onChange={(e) => setResidenceType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Trọ ngoại trú">Trọ ngoại trú</option>
                  <option value="Ký túc xá">Ký túc xá trường</option>
                  <option value="Ở cùng gia đình">Ở cùng gia đình</option>
                </select>
              </div>

              <div>
                <label className="block text-[#64748B] font-medium mb-1 text-xs">Họ tên chủ hộ trọ / Quản lý KTX</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={landlordName}
                  onChange={(e) => setLandlordName(e.target.value)}
                  placeholder="VD: Nguyễn Văn A"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[#64748B] font-medium mb-1 text-xs">Số điện thoại chủ hộ trọ / BQL KTX</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={landlordPhone}
                  onChange={(e) => setLandlordPhone(e.target.value)}
                  placeholder="0988xxxxxx"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-mono text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[#64748B] font-medium mb-1 text-xs">Địa chỉ tạm trú chi tiết</label>
                <input
                  type="text"
                  disabled={isLocked}
                  value={temporaryAddress}
                  onChange={(e) => setTemporaryAddress(e.target.value)}
                  placeholder="Số nhà, đường, phường/xã..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] disabled:opacity-60 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Bottom Actions based on isLocked */}
        {isLocked ? (
          <div className="mt-6 p-5 rounded bg-[#FFFBEB] border border-[#FDE68A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-[#78350F] text-sm">
                <IconLock className="w-5 h-5 text-[#92400E] flex-shrink-0" />
                <span>Hồ Sơ Đang Trong Trạng Thái Khóa Bảo Vệ</span>
              </div>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Dữ liệu hồ sơ gốc của sinh viên được bảo hộ an toàn. Để thay đổi các mục quan trọng ngoài thời hạn, vui lòng gửi đơn đề nghị để chuyên viên phòng đào tạo tiếp nhận và xác thực.
              </p>
            </div>
            <button
              type="button"
              disabled={!!pendingEditReq}
              onClick={() => setIsEditModalOpen(true)}
              className="btn-academic-outline text-xs h-[38px] whitespace-nowrap cursor-pointer flex-shrink-0"
            >
              <span>📝 {pendingEditReq ? 'Đang Chờ Phê Duyệt' : 'Đề Nghị Điều Chỉnh Hồ Sơ'}</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded bg-[#ECFDF5] border border-[#A7F3D0] shadow-xs">
            <div className="text-xs text-[#065F46]">
              <span className="font-bold">Đang mở đợt đối chiếu:</span> Sinh viên kiểm tra thông tin và nhấn Lưu để ghi nhận vào sổ bộ học vụ.
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="btn-academic-primary text-xs h-[40px] px-6 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <IconCheckCircle className="w-4 h-4" />
                  <span>Lưu Hồ Sơ Vào Sổ Bộ</span>
                </>
              )}
            </button>
          </div>
        )}
      </form>

      {/* Modal Request Edit Data (When Locked) */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="ĐƠN XIN PHÉP CHỈNH SỬA HỒ SƠ (GỬI TỚI ADMIN)" maxWidth="max-w-2xl">
        <form onSubmit={handleCreateEditRequest} className="space-y-5 text-xs">
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs leading-relaxed">
            💡 <strong>Quy định hồ sơ:</strong> Thông tin nhân thân của sinh viên đã được khóa bảo vệ. Sinh viên không được tự sửa liên tục mà phải chờ đợt mở sửa. Để điều chỉnh trước thời hạn (như Nơi thường trú không phụ thuộc CCCD, Số điện thoại, Quê quán...), bạn vui lòng chọn các mục cần sửa bên dưới và nêu rõ lý do để Admin nhà trường duyệt.
          </div>
          <div>
            <label className="block font-bold text-[#0F172A] uppercase tracking-wider mb-2">
              1. Chọn các mục thông tin cần xin chỉnh sửa (Có thể chọn nhiều mục):
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 rounded-xl bg-white border border-[#E2E8F0]">
              {Object.entries(FIELD_LABELS).map(([key, label]) => {
                const isChecked = selectedEditFields.includes(key);
                return (
                  <label
                    key={key}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer select-none ${
                      isChecked
                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                        : 'bg-white border-[#E2E8F0] text-[#64748B] hover:border-slate-300'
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
                      className="w-4 h-4 rounded border-[#CBD5E1] text-amber-600 focus:ring-amber-500"
                    />
                    <span className="text-xs truncate">{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Dynamic Inputs for Checked Fields */}
          {selectedEditFields.length > 0 && (
            <div className="space-y-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <label className="block font-bold text-amber-800 uppercase tracking-wider text-xs">
                2. Nhập giá trị mới đề xuất cho {selectedEditFields.length} mục đã chọn:
              </label>

              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {selectedEditFields.map((fieldKey) => (
                  <div key={fieldKey} className="space-y-1">
                    <span className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <span>{FIELD_LABELS[fieldKey] || fieldKey}:</span>
                    </span>
                    {fieldKey === 'UnlockProfile' ? (
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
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
                        className="w-full px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                      />
                    ) : fieldKey === 'Gender' ? (
                      <select
                        value={editFieldValues[fieldKey] || 'Nam'}
                        onChange={(e) =>
                          setEditFieldValues((prev) => ({ ...prev, [fieldKey]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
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
                        className="w-full px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block font-bold text-[#0F172A] uppercase tracking-wider mb-1.5">
              3. Lý do chi tiết xin điều chỉnh (*):
            </label>
            <textarea
              required
              rows={3}
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="VD: Do sơ suất trích xuất OCR bị thiếu hoặc cần cập nhật mới..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0F172A] focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="h-[40px] px-4 py-2 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-slate-50 text-sm font-medium cursor-pointer shadow-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingEditReq}
              className="h-[40px] px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold shadow-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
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

      {/* MODAL XÁC NHẬN LƯU HỒ SƠ */}
      <Modal
        isOpen={isConfirmSubmitModalOpen}
        onClose={() => setIsConfirmSubmitModalOpen(false)}
        title="XÁC NHẬN CẬP NHẬT HỒ SƠ SINH VIÊN"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <IconCheckCircle className="w-5 h-5 text-emerald-600" />
              <h4>Lưu Thông Tin Hồ Sơ</h4>
            </div>
            <p className="leading-relaxed text-[#0F172A]">
              Thông tin sẽ được cập nhật trực tiếp vào hệ thống. Bạn có thể tự do quay lại chỉnh sửa bất cứ lúc nào (nơi thường trú, số điện thoại, thông tin cá nhân,...) mà không bị khóa dữ liệu.
            </p>
          </div>

          <div className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-[#0F172A] text-sm">
            <span className="font-semibold text-[#64748B]">MSSV: </span>
            <span className="font-mono font-bold text-emerald-700">{profileData?.studentCode || user?.username}</span>
            <span className="ml-6 font-semibold text-[#64748B]">Họ và Tên: </span>
            <span className="font-bold text-[#0F172A]">{fullName || identity?.fullName}</span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setIsConfirmSubmitModalOpen(false)}
              className="h-[40px] px-4 py-2 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-slate-50 text-sm font-medium cursor-pointer shadow-sm"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={executeSubmitProposal}
              disabled={submitting}
              className="h-[40px] px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Lưu Thông Tin Ngay</span>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
