import axiosInstance from '../utils/axiosInstance';

export const academicService = {
  getMajors: async () => {
    const response = await axiosInstance.get('/majors');
    return response.data;
  },

  createMajor: async (data) => {
    const response = await axiosInstance.post('/majors', data);
    return response.data;
  },

  updateMajor: async (id, data) => {
    const response = await axiosInstance.put(`/majors/${id}`, data);
    return response.data;
  },

  deleteMajor: async (id) => {
    const response = await axiosInstance.delete(`/majors/${id}`);
    return response.data;
  },

  getSubjectsByMajor: async (majorId) => {
    const response = await axiosInstance.get(`/majors/${majorId}/subjects`);
    return response.data;
  },

  createSubject: async (data) => {
    const response = await axiosInstance.post('/subjects', data);
    return response.data;
  },

  updateSubject: async (id, data) => {
    const response = await axiosInstance.put(`/subjects/${id}`, data);
    return response.data;
  },

  deleteSubject: async (id) => {
    const response = await axiosInstance.delete(`/subjects/${id}`);
    return response.data;
  },

  // --- Classes ---
  getClassesByMajor: async (majorId) => {
    const response = await axiosInstance.get(`/majors/${majorId}/classes`);
    return response.data;
  },

  createClass: async (majorId, data) => {
    const response = await axiosInstance.post(`/majors/${majorId}/classes`, data);
    return response.data;
  },

  deleteClass: async (classId) => {
    const response = await axiosInstance.delete(`/majors/classes/${classId}`);
    return response.data;
  },

  getStudentGrades: async (studentId) => {
    const response = await axiosInstance.get(`/students/${studentId}/grades`);
    return response.data;
  },

  createOrUpdateGrade: async (studentId, data) => {
    const response = await axiosInstance.post(`/students/${studentId}/grades`, data);
    return response.data;
  },

  deleteGrade: async (studentId, gradeId) => {
    const response = await axiosInstance.delete(`/students/${studentId}/grades/${gradeId}`);
    return response.data;
  },

  getStudentGpa: async (studentId) => {
    const response = await axiosInstance.get(`/students/${studentId}/gpa`);
    return response.data;
  },

  // --- Grade Appeals ---
  createGradeAppeal: async (data) => {
    const response = await axiosInstance.post('/grade-appeals', data);
    return response.data;
  },

  getMyGradeAppeals: async () => {
    const response = await axiosInstance.get('/grade-appeals/my');
    return response.data;
  },

  getPendingGradeAppeals: async () => {
    const response = await axiosInstance.get('/grade-appeals/pending');
    return response.data;
  },

  reviewGradeAppeal: async (id, data) => {
    const response = await axiosInstance.patch(`/grade-appeals/${id}/review`, data);
    return response.data;
  }
};
