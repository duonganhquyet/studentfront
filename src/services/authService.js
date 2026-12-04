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

  forgotPassword: async (emailOrCode) => {
    const response = await axiosInstance.post('/auth/forgot-password', { emailOrCode });
    return response.data;
  },

  resetPassword: async (emailOrCode, otp, newPassword) => {
    const response = await axiosInstance.post('/auth/reset-password', {
      emailOrCode,
      otp,
      newPassword,
    });
    return response.data;
  },

  register: async (registerData) => {
    const response = await axiosInstance.post('/auth/register', registerData);
    return response.data;
  },

  getPublicSchools: async () => {
    const response = await axiosInstance.get('/schools/public');
    return response.data;
  },

  refreshToken: async (refreshToken) => {
    const response = await axiosInstance.post('/auth/refresh-token', { refreshToken });
    return response.data;
  },

  revokeToken: async (refreshToken) => {
    const response = await axiosInstance.post('/auth/revoke-token', { refreshToken });
    return response.data;
  },
};
