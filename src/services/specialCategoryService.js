import axiosInstance from '../utils/axiosInstance';

export const specialCategoryService = {
  getCategories: async () => {
    const response = await axiosInstance.get('/special-categories');
    return response.data;
  },

  getActiveCategories: async () => {
    const response = await axiosInstance.get('/special-categories');
    return response.data;
  },

  createCategory: async (categoryData) => {
    const response = await axiosInstance.post('/special-categories', categoryData);
    return response.data;
  },

  toggleCategoryStatus: async (id) => {
    const response = await axiosInstance.patch(`/special-categories/${id}/toggle-status`);
    return response.data;
  },

  getPendingRegistrations: async () => {
    const response = await axiosInstance.get('/special-categories/registrations/pending');
    return response.data;
  },

  reviewRegistration: async (id, isApproved, rejectionReason = '') => {
    const response = await axiosInstance.patch(`/special-categories/registrations/${id}/review`, {
      status: isApproved ? 'Approved' : 'Rejected',
      rejectionReason: rejectionReason,
    });
    return response.data;
  },

  registerCategory: async (formData) => {
    const response = await axiosInstance.post('/special-categories/my-registrations', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getMyRegistrations: async () => {
    const response = await axiosInstance.get('/special-categories/my-registrations');
    return response.data;
  },
};
