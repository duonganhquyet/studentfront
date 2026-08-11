import axiosInstance from '../utils/axiosInstance';

export const authService = {
  login: async (email, password) => {
    const response = await axiosInstance.post('/auth/login', { email, password });
    return response.data;
  },

  changePassword: async (currentPassword, newPassword) => {
    const response = await axiosInstance.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },
};
