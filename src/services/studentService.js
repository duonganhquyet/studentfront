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
    const response = await axiosInstance.get('/students', { params });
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

  updateContact: async (studentId, contactData) => {
    const response = await axiosInstance.put(`/student-contacts/${studentId}`, contactData);
    return response.data;
  },

  updateAcademicInfo: async (studentId, academicData) => {
    const response = await axiosInstance.put(`/students/${studentId}/academic-info`, academicData);
    return response.data;
  },
};
