import axiosInstance from '../utils/axiosInstance';

export const identityService = {
  getMyIdentity: async () => {
    const response = await axiosInstance.get('/student-identities/my');
    return response.data;
  },

  processOcr: async (formData) => {
    // formData: cccdFront, cccdBack
    const response = await axiosInstance.post('/student-identities/process-ocr', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  confirmIdentity: async (confirmData) => {
    const response = await axiosInstance.post('/student-identities/confirm', confirmData);
    return response.data;
  },

  createEditRequest: async (requestData) => {
    const response = await axiosInstance.post('/student-identities/my/edit-requests', requestData);
    return response.data;
  },

  getMyPendingEditRequest: async () => {
    const response = await axiosInstance.get('/student-identities/my/edit-requests/pending');
    return response.data;
  },

  getPendingEditRequests: async () => {
    const response = await axiosInstance.get('/student-identities/edit-requests');
    return response.data;
  },

  reviewEditRequest: async (id, isApproved, adminNote) => {
    const response = await axiosInstance.patch(`/student-identities/edit-requests/${id}/review`, {
      status: isApproved ? 'Approved' : 'Rejected',
      adminComment: adminNote,
    });
    return response.data;
  },

  toggleLockStatus: async (studentId, isLocked) => {
    const response = await axiosInstance.patch(`/student-identities/${studentId}/lock-status`, { isLocked });
    return response.data;
  },

  getSchoolLockStatus: async () => {
    const response = await axiosInstance.get('/student-identities/school-lock-status');
    return response.data;
  },

  toggleSchoolLockStatus: async (isLocked) => {
    const response = await axiosInstance.patch('/student-identities/school-lock-status', { isLocked });
    return response.data;
  },
};
