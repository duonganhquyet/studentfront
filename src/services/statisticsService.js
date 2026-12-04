import axiosInstance from '../utils/axiosInstance';

export const statisticsService = {
  getSuperAdminStatistics: async (period = 'month') => {
    const response = await axiosInstance.get('/statistics/superadmin', {
      params: { period },
    });
    return response.data;
  },

  getSchoolAdminStatistics: async (period = 'month') => {
    const response = await axiosInstance.get('/statistics/schooladmin', {
      params: { period },
    });
    return response.data;
  },

  getTeacherStatistics: async (period = 'month', semester = '') => {
    const params = { period };
    if (semester) params.semester = semester;
    const response = await axiosInstance.get('/statistics/teacher', { params });
    return response.data;
  },
};

export default statisticsService;
