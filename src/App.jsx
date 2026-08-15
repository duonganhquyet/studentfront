import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SchoolProvider } from './contexts/SchoolContext';
import { useAuth } from './hooks/useAuth';

// Layouts
import { AuthLayout } from './layouts/AuthLayout';
import { SuperAdminLayout } from './layouts/SuperAdminLayout';
import { SchoolLayout } from './layouts/SchoolLayout';

// Auth Pages
import { Login } from './pages/auth/Login';
import { ChangePassword } from './pages/auth/ChangePassword';

// SuperAdmin Pages
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard';
import { ManageSchools } from './pages/superadmin/ManageSchools';
import { SystemAuditLogs } from './pages/superadmin/SystemAuditLogs';

// SchoolAdmin Pages
import { SchoolAdminDashboard } from './pages/schooladmin/SchoolAdminDashboard';
import { StudentManagement } from './pages/schooladmin/StudentManagement';
import { IdentityEditRequests } from './pages/schooladmin/IdentityEditRequests';
import { SpecialCategoriesAdmin } from './pages/schooladmin/SpecialCategoriesAdmin';
import { SchoolAuditLogs } from './pages/schooladmin/SchoolAuditLogs';
import { AdminPaperRequests } from './pages/school-admin/AdminPaperRequests';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { MyProfile } from './pages/student/MyProfile';
import { OcrIdentityVerification } from './pages/student/OcrIdentityVerification';
import { MyDocuments } from './pages/student/MyDocuments';
import { SpecialCategoryRegistration } from './pages/student/SpecialCategoryRegistration';
import { StudentPaperRequests } from './pages/student/StudentPaperRequests';

// Guard Component for Protected Routes
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs">
        <span className="inline-block w-6 h-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mr-3" />
        <span>Đang kiểm tra quyền truy cập...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Nếu user mới đăng nhập lần đầu và chưa đổi MK (và hiện ko ở trang change-password) -> bắt buộc chuyển sang /change-password
  if (user.isFirstLogin && window.location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect về trang chủ tương ứng của role
    if (user.role === 'SuperAdmin') return <Navigate to="/superadmin" replace />;
    if (user.role === 'SchoolAdmin') return <Navigate to="/schooladmin" replace />;
    if (user.role === 'Student') return <Navigate to="/student" replace />;
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Root Redirector based on user role
const RootRedirector = () => {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.isFirstLogin) return <Navigate to="/change-password" replace />;

  if (user.role === 'SuperAdmin') return <Navigate to="/superadmin" replace />;
  if (user.role === 'SchoolAdmin') return <Navigate to="/schooladmin" replace />;
  if (user.role === 'Student') return <Navigate to="/student" replace />;

  return <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <SchoolProvider>
          <Routes>
            {/* Root Route Redirector */}
            <Route path="/" element={<RootRedirector />} />

            {/* Auth Layout & Pages */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route
                path="/change-password"
                element={
                  <ProtectedRoute>
                    <ChangePassword />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* SuperAdmin Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['SuperAdmin']}>
                  <SuperAdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/superadmin" element={<SuperAdminDashboard />} />
              <Route path="/superadmin/schools" element={<ManageSchools />} />
              <Route path="/superadmin/audit-logs" element={<SystemAuditLogs />} />
            </Route>

            {/* SchoolAdmin Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['SchoolAdmin']}>
                  <SchoolLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/schooladmin" element={<SchoolAdminDashboard />} />
              <Route path="/schooladmin/students" element={<StudentManagement />} />
              <Route path="/schooladmin/edit-requests" element={<IdentityEditRequests />} />
              <Route path="/schooladmin/special-categories" element={<SpecialCategoriesAdmin />} />
              <Route path="/schooladmin/paper-requests" element={<AdminPaperRequests />} />
              <Route path="/schooladmin/audit-logs" element={<SchoolAuditLogs />} />
            </Route>

            {/* Student Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['Student']}>
                  <SchoolLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/student" element={<StudentDashboard />} />
              <Route path="/student/profile" element={<MyProfile />} />
              <Route path="/student/ocr-identity" element={<OcrIdentityVerification />} />
              <Route path="/student/documents" element={<MyDocuments />} />
              <Route path="/student/special-categories" element={<SpecialCategoryRegistration />} />
              <Route path="/student/paper-requests" element={<StudentPaperRequests />} />
            </Route>

            {/* Fallback Catch-All Route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SchoolProvider>
      </AuthProvider>
    </Router>
  );
}
