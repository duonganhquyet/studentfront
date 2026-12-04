import React, { createContext, useState, useEffect, useCallback } from 'react';
import { schoolService } from '../services/schoolService';
import { useAuth } from '../hooks/useAuth';
import { syncSchoolToInAn } from '../utils/inAnSetup';

export const SchoolContext = createContext(null);

export const SchoolProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [currentSchool, setCurrentSchool] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchCurrentSchool = useCallback(async () => {
    if (!isAuthenticated || !user || user.role === 'SuperAdmin') {
      setCurrentSchool(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await schoolService.getCurrentSchool();
      setCurrentSchool(data);
      syncSchoolToInAn(data);
    } catch (err) {
      console.error('Lỗi lấy thông tin trường hiện tại:', err);
      setError(err.response?.data?.message || 'Không thể tải thông tin trường học');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchCurrentSchool();
  }, [fetchCurrentSchool]);

  return (
    <SchoolContext.Provider
      value={{
        currentSchool,
        loading,
        error,
        refreshSchool: fetchCurrentSchool,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
};
