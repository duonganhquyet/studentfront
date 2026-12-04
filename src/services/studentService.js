import axiosInstance from '../utils/axiosInstance';

export const studentService = {
  createStudent: async (data) => {
    const response = await axiosInstance.post('/students', data);
    return response.data;
  },

  importBatchStudents: async (items) => {
    const response = await axiosInstance.post('/students/import-batch', items);
    return response.data;
  },

  getStudents: async (params = {}) => {
    // Lọc bỏ các giá trị null/undefined để tránh lỗi backend
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== '')
    );
    const response = await axiosInstance.get('/students', { params: filteredParams });
    return response.data;
  },

  getStudentDocumentStatuses: async (params = {}) => {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== '')
    );
    const response = await axiosInstance.get('/students/document-statuses', { params: filteredParams });
    return response.data;
  },

  changeStatus: async (studentId, newStatus, reason) => {
    const response = await axiosInstance.patch(`/students/${studentId}/status`, { newStatus, reason });
    return response.data;
  },

  getProfile: async (studentId) => {
    const response = await axiosInstance.get(`/student-profiles/${studentId}`);
    return response.data;
  },

  updateProfile: async (studentId, formData) => {
    const response = await axiosInstance.put(`/student-profiles/${studentId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getContact: async (studentId) => {
    const response = await axiosInstance.get(`/student-contacts/${studentId}`);
    return response.data;
  },

  updateContact: async (studentId, contactData) => {
    const response = await axiosInstance.put(`/student-contacts/${studentId}`, contactData);
    return response.data;
  },

  getIdentity: async (studentId) => {
    const response = await axiosInstance.get(`/student-identities/${studentId}`);
    return response.data;
  },

  updateAcademicInfo: async (studentId, academicData) => {
    const response = await axiosInstance.put(`/students/${studentId}/academic-info`, academicData);
    return response.data;
  },

  remindDocuments: async (studentId) => {
    const response = await axiosInstance.post(`/students/${studentId}/remind-documents`);
    return response.data;
  },

  bulkApproveDocuments: async (studentIds) => {
    const response = await axiosInstance.post('/students/bulk-approve-documents', studentIds);
    return response.data;
  },

  bulkRemindDocuments: async (studentIds) => {
    const response = await axiosInstance.post('/students/bulk-remind-documents', studentIds);
    return response.data;
  },

  exportStudentsToExcel: async (params = {}) => {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== null && v !== undefined && v !== '')
    );
    const response = await axiosInstance.get('/students/export-excel', {
      params: filteredParams,
      responseType: 'blob',
    });
    return response.data;
  },

  downloadStudentImportTemplate: async () => {
    const response = await axiosInstance.get('/students/import-template', {
      responseType: 'blob',
    });
    return response.data;
  },

  exportStudentTranscriptToExcel: async (studentId) => {
    const response = await axiosInstance.get(`/students/${studentId}/export-excel`, {
      responseType: 'blob',
    });
    return response.data;
  },

  importStudentsFromExcel: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post('/students/import-excel', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getImportJobStatus: async (jobId) => {
    const response = await axiosInstance.get(`/students/import-excel/jobs/${jobId}`);
    return response.data;
  },

  getAcademicSummary: async (studentId) => {
    const response = await axiosInstance.get(`/students/${studentId}/academic-summary`);
    return response.data;
  },

  resetStudentPassword: async (studentId, newPassword = null) => {
    const response = await axiosInstance.post(`/students/${studentId}/reset-password`, { newPassword });
    return response.data;
  },

  deleteStudent: async (studentId) => {
    const response = await axiosInstance.delete(`/students/${studentId}`);
    return response.data;
  },
};
