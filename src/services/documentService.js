import axiosInstance from '../utils/axiosInstance';

export const documentService = {
  uploadMyDocument: async (formData) => {
    // formData: documentType, file
    const response = await axiosInstance.post('/student-documents/my', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getMyDocuments: async () => {
    const response = await axiosInstance.get('/student-documents/my');
    return response.data;
  },

  deleteMyDocument: async (documentId) => {
    const response = await axiosInstance.delete(`/student-documents/my/${documentId}`);
    return response.data;
  },

  getStudentDocuments: async (studentId) => {
    const response = await axiosInstance.get(`/student-documents/student/${studentId}`);
    return response.data;
  },

  reviewDocument: async (documentId, status, rejectionReason = '') => {
    const response = await axiosInstance.patch(`/student-documents/${documentId}/review`, {
      Status: status,
      RejectionReason: rejectionReason,
    });
    return response.data;
  },

  deleteDocument: async (documentId) => {
    const response = await axiosInstance.delete(`/student-documents/${documentId}`);
    return response.data;
  },
};
