import axiosInstance from '../utils/axiosInstance';

export const paperRequestService = {
  // Sinh viên
  getMyRequests: async () => {
    const response = await axiosInstance.get('/paper-requests/my');
    return response.data;
  },

  createRequest: async (data) => {
    const response = await axiosInstance.post('/paper-requests/my', data);
    return response.data;
  },

  deleteRequest: async (id) => {
    const response = await axiosInstance.delete(`/paper-requests/my/${id}`);
    return response.data;
  },

  // Admin
  getAllRequests: async () => {
    const response = await axiosInstance.get('/paper-requests');
    return response.data;
  },

  reviewRequest: async (id, data) => {
    const response = await axiosInstance.patch(`/paper-requests/${id}/review`, data);
    return response.data;
  },

  exportRequestsToExcel: async () => {
    const response = await axiosInstance.get('/paper-requests/export-excel', {
      responseType: 'blob',
    });
    return response.data;
  },
};
