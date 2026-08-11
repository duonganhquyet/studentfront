import axiosInstance from '../utils/axiosInstance';

export const schoolService = {
  getCurrentSchool: async () => {
    const response = await axiosInstance.get('/schools/current');
    return response.data;
  },

  getAllSchools: async () => {
    const response = await axiosInstance.get('/schools');
    return response.data;
  },

  getSchoolById: async (id) => {
    const response = await axiosInstance.get(`/schools/${id}`);
    return response.data;
  },

  createSchool: async (formData) => {
    // formData includes name, code, logo (File)
    const response = await axiosInstance.post('/schools', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  updateSchool: async (id, formData) => {
    const response = await axiosInstance.put(`/schools/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  activateSchool: async (id) => {
    const response = await axiosInstance.patch(`/schools/${id}/activate`);
    return response.data;
  },

  deactivateSchool: async (id) => {
    const response = await axiosInstance.patch(`/schools/${id}/deactivate`);
    return response.data;
  },
};
