import axiosInstance from '../utils/axiosInstance';

export const auditLogService = {
  getSystemAuditLogs: async (params = {}) => {
    const response = await axiosInstance.get('/audit-logs/system', { params });
    return response.data;
  },

  getSchoolAuditLogs: async (params = {}) => {
    const response = await axiosInstance.get('/audit-logs/school', { params });
    return response.data;
  },

  exportSchoolAuditLogsToExcel: async (params = {}) => {
    const response = await axiosInstance.get('/audit-logs/school/export-excel', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },
};
