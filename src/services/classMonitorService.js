import axiosInstance from '../utils/axiosInstance';

export const classMonitorService = {
  getAll: async () => {
    const response = await axiosInstance.get('/class-monitors');
    return response.data;
  },

  getStudentsByClass: async (classId) => {
    const response = await axiosInstance.get(`/class-monitors/class/${classId}/students`);
    return response.data;
  },

  assign: async (academicClassId, studentId) => {
    const response = await axiosInstance.post('/class-monitors/assign', {
      academicClassId,
      studentId,
    });
    return response.data;
  },

  remove: async (classId) => {
    const response = await axiosInstance.delete(`/class-monitors/${classId}`);
    return response.data;
  },

  batchAssign: async (items) => {
    const response = await axiosInstance.post('/class-monitors/batch-assign', items);
    return response.data;
  },
};
