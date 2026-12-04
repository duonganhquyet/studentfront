import axiosInstance from '../utils/axiosInstance';

export const teacherService = {
  // ==========================================
  // DÀNH CHO SCHOOL ADMIN
  // ==========================================

  // Lấy danh sách giảng viên của trường
  getTeachers: async () => {
    const response = await axiosInstance.get('/teachers');
    return response.data;
  },

  // Tạo mới tài khoản giảng viên
  createTeacher: async (data) => {
    const response = await axiosInstance.post('/teachers', data);
    return response.data;
  },

  // Phân công giảng dạy (Gán GV - Môn - Lớp - Học kỳ)
  assignTeaching: async (data) => {
    const response = await axiosInstance.post('/teachers/assignments', data);
    return response.data;
  },

  // Lấy danh sách tất cả phân công giảng dạy của trường
  getSchoolAssignments: async (semester = '') => {
    const params = semester ? { semester } : {};
    const response = await axiosInstance.get('/teachers/assignments', { params });
    return response.data;
  },

  // Cập nhật trạng thái khóa sổ điểm / hạn nộp điểm
  updateAssignmentLockStatus: async (assignmentId, data) => {
    const response = await axiosInstance.patch(`/teachers/assignments/${assignmentId}/lock-status`, data);
    return response.data;
  },

  // Mở / Khóa đợt chấm điểm cho toàn bộ học kỳ
  updateSemesterLockStatus: async (data) => {
    const response = await axiosInstance.post('/teachers/assignments/bulk-semester-lock-status', data);
    return response.data;
  },

  // Hủy phân công giảng dạy
  deleteAssignment: async (assignmentId) => {
    const response = await axiosInstance.delete(`/teachers/assignments/${assignmentId}`);
    return response.data;
  },

  // ==========================================
  // DÀNH CHO GIẢNG VIÊN (TEACHER)
  // ==========================================

  // Lấy danh sách lớp & môn mà giảng viên hiện tại được phân công
  getMyAssignments: async (semester = '') => {
    const params = semester ? { semester } : {};
    const response = await axiosInstance.get('/teachers/my-assignments', { params });
    return response.data;
  },

  // Lấy danh sách sinh viên của lớp để chấm điểm
  getClassStudentsForGrading: async (classId, subjectId, semester) => {
    const response = await axiosInstance.get(`/teachers/classes/${classId}/subjects/${subjectId}/students`, {
      params: { semester },
    });
    return response.data;
  },

  // Giảng viên nộp bảng điểm lớp (quá trình + cuối kỳ)
  submitClassGrades: async (data) => {
    const response = await axiosInstance.post('/teachers/submit-grades', data);
    return response.data;
  },

  // Xuất bảng điểm ra file Excel
  exportGradesToExcel: async (assignmentId) => {
    const response = await axiosInstance.get(`/teachers/assignments/${assignmentId}/export-grades`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Tải file Excel mẫu để nhập điểm lớp học phần
  downloadGradeImportTemplate: async (assignmentId) => {
    const response = await axiosInstance.get(`/teachers/assignments/${assignmentId}/grade-template`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Xuất danh sách giảng viên ra Excel
  exportTeachersToExcel: async () => {
    const response = await axiosInstance.get('/teachers/export-excel', {
      responseType: 'blob',
    });
    return response.data;
  },

  // Xuất danh sách phân công giảng dạy ra Excel
  exportAssignmentsToExcel: async (semester = '') => {
    const params = semester ? { semester } : {};
    const response = await axiosInstance.get('/teachers/assignments/export-excel', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },

  // Nhập bảng điểm từ file Excel
  importGradesFromExcel: async (assignmentId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post(`/teachers/assignments/${assignmentId}/import-grades`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};

export default teacherService;
