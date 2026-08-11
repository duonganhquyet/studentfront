import axiosInstance from '../utils/axiosInstance';

export const dashboardService = {
  getSuperAdminDashboard: async () => {
    const response = await axiosInstance.get('/dashboards/superadmin');
    return response.data;
  },

  getSchoolAdminDashboard: async () => {
    const response = await axiosInstance.get('/dashboards/schooladmin');
    return response.data;
  },

  getStudentDashboard: async () => {
    const response = await axiosInstance.get('/dashboards/student');
    return response.data;
  },
};
