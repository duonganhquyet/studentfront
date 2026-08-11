import axiosInstance from '../utils/axiosInstance';

export const schoolAdminService = {
  createSchoolAdmin: async (data) => {
    const response = await axiosInstance.post('/school-admins', data);
    return response.data;
  },

  getAllSchoolAdmins: async () => {
    const response = await axiosInstance.get('/school-admins');
    return response.data;
  },
};
