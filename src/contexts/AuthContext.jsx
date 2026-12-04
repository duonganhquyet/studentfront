import React, { createContext, useState } from 'react';
import { parseJwt, isTokenExpired } from '../utils/jwt';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken && !isTokenExpired(savedToken)) {
      return parseJwt(savedToken);
    }
    return null;
  });
  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login(email, password);
      if (data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        const parsed = parseJwt(data.token);
        const updatedUser = {
          ...parsed,
          email: data.email || parsed?.email,
          studentCode: data.studentCode || parsed?.studentCode || parsed?.StudentCode,
          studentId: data.studentId || parsed?.studentId || parsed?.StudentId,
          teacherCode: data.teacherCode || parsed?.teacherCode || parsed?.TeacherCode,
          teacherId: data.teacherId || parsed?.teacherId || parsed?.TeacherId,
          fullName: data.fullName || parsed?.fullName || parsed?.FullName,
          role: data.role || parsed?.role || parsed?.Role,
          schoolId: data.schoolId !== undefined ? data.schoolId : (parsed?.schoolId || parsed?.SchoolId),
          isFirstLogin: data.isFirstLogin !== undefined ? data.isFirstLogin : parsed?.isFirstLogin,
        };

        // Nếu backend đã ghi nhận isFirstLogin = false -> lưu luôn cờ override
        if (!updatedUser.isFirstLogin && updatedUser.userId) {
          localStorage.setItem(`isFirstLoginDone_${updatedUser.userId}`, 'true');
        }

        setUser(updatedUser);
        return updatedUser;
      }
      throw new Error('Không nhận được chuỗi Token từ hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const changePassword = async (oldPassword, newPassword) => {
    const res = await authService.changePassword(oldPassword, newPassword);
    
    if (user?.userId) {
      localStorage.setItem(`isFirstLoginDone_${user.userId}`, 'true');
    }
    if (res?.token) {
      localStorage.setItem('token', res.token);
      setToken(res.token);
    }
    
    setUser((prev) => (prev ? { ...prev, isFirstLogin: false } : null));
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        logout,
        changePassword,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
