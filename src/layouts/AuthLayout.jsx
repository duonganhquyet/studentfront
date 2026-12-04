import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';

// AuthLayout — shell trong suốt.
// Mỗi trang con (Login, ForgotPassword, ChangePassword) tự định nghĩa toàn bộ layout.
// Không có card, không có header gradient, không có tab nav chung.
export const AuthLayout = () => {
  const location = useLocation();

  return (
    <div className="auth-shell" data-route={location.pathname}>
      <Outlet />
    </div>
  );
};

export default AuthLayout;
