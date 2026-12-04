import React, { Suspense, lazy, Component } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Đã xảy ra lỗi không mong muốn.' };
  }

  componentDidCatch(error, info) {
    console.error('[AppErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto font-bold text-xl">
              !
            </div>
            <h1 className="text-lg font-bold text-slate-900">Trang gặp sự cố hiển thị</h1>
            <p className="text-xs text-slate-600">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172554] text-white text-xs font-semibold cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
import { AuthProvider } from './contexts/AuthContext';
import { SchoolProvider } from './contexts/SchoolContext';
import { useAuth } from './hooks/useAuth';

// Layouts
const AuthLayout = lazy(() => import('./layouts/AuthLayout').then(m => ({ default: m.AuthLayout || m.default })));
const SuperAdminLayout = lazy(() => import('./layouts/SuperAdminLayout').then(m => ({ default: m.SuperAdminLayout || m.default })));
const SchoolAdminLayout = lazy(() => import('./layouts/SchoolAdminLayout').then(m => ({ default: m.SchoolAdminLayout || m.default })));
const TeacherLayout = lazy(() => import('./layouts/TeacherLayout').then(m => ({ default: m.TeacherLayout || m.default })));
const StudentLayout = lazy(() => import('./layouts/StudentLayout').then(m => ({ default: m.StudentLayout || m.default })));

// Auth Pages
const Login = lazy(() => import('./pages/auth/Login').then(m => ({ default: m.Login || m.default })));
const Register = lazy(() => import('./pages/auth/Register').then(m => ({ default: m.Register || m.default })));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword').then(m => ({ default: m.ForgotPassword || m.default })));
const ChangePassword = lazy(() => import('./pages/auth/ChangePassword').then(m => ({ default: m.ChangePassword || m.default })));

// SuperAdmin Pages
const SuperAdminDashboard = lazy(() => import('./pages/superadmin/SuperAdminDashboard').then(m => ({ default: m.SuperAdminDashboard || m.default })));
const SuperAdminStatistics = lazy(() => import('./pages/superadmin/SuperAdminStatistics').then(m => ({ default: m.SuperAdminStatistics || m.default })));
const ManageSchools = lazy(() => import('./pages/superadmin/ManageSchools').then(m => ({ default: m.ManageSchools || m.default })));
const SystemAuditLogs = lazy(() => import('./pages/superadmin/SystemAuditLogs').then(m => ({ default: m.SystemAuditLogs || m.default })));

// SchoolAdmin Pages
const SchoolAdminDashboard = lazy(() => import('./pages/schooladmin/SchoolAdminDashboard').then(m => ({ default: m.SchoolAdminDashboard || m.default })));
const SchoolAdminStatistics = lazy(() => import('./pages/schooladmin/SchoolAdminStatistics').then(m => ({ default: m.SchoolAdminStatistics || m.default })));
const StudentManagement = lazy(() => import('./pages/schooladmin/StudentManagement').then(m => ({ default: m.StudentManagement || m.default })));
const IdentityEditRequests = lazy(() => import('./pages/schooladmin/IdentityEditRequests').then(m => ({ default: m.IdentityEditRequests || m.default })));
const SpecialCategoriesAdmin = lazy(() => import('./pages/schooladmin/SpecialCategoriesAdmin').then(m => ({ default: m.SpecialCategoriesAdmin || m.default })));
const SchoolAuditLogs = lazy(() => import('./pages/schooladmin/SchoolAuditLogs').then(m => ({ default: m.SchoolAuditLogs || m.default })));
const AdminPaperRequests = lazy(() => import('./pages/schooladmin/AdminPaperRequests').then(m => ({ default: m.AdminPaperRequests || m.default })));
const ManageSubjects = lazy(() => import('./pages/schooladmin/ManageSubjects').then(m => ({ default: m.ManageSubjects || m.default })));
const TeacherManagement = lazy(() => import('./pages/schooladmin/TeacherManagement').then(m => ({ default: m.TeacherManagement || m.default })));
const SchoolAdminGradeManagement = lazy(() => import('./pages/schooladmin/SchoolAdminGradeManagement').then(m => ({ default: m.SchoolAdminGradeManagement || m.default })));
const ClassMonitorManagement = lazy(() => import('./pages/schooladmin/ClassMonitorManagement').then(m => ({ default: m.ClassMonitorManagement || m.default })));
const GradeAppealsAdmin = lazy(() => import('./pages/schooladmin/GradeAppealsAdmin').then(m => ({ default: m.GradeAppealsAdmin || m.default })));

// Teacher Pages
const TeacherDashboard = lazy(() => import('./pages/teacher/TeacherDashboard').then(m => ({ default: m.TeacherDashboard || m.default })));
const TeacherStatistics = lazy(() => import('./pages/teacher/TeacherStatistics').then(m => ({ default: m.TeacherStatistics || m.default })));
const TeacherGradeEntry = lazy(() => import('./pages/teacher/TeacherGradeEntry').then(m => ({ default: m.TeacherGradeEntry || m.default })));

// Student Pages
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard').then(m => ({ default: m.StudentDashboard || m.default })));
const MyGrades = lazy(() => import('./pages/student/MyGrades').then(m => ({ default: m.MyGrades || m.default })));
const MyProfile = lazy(() => import('./pages/student/MyProfile').then(m => ({ default: m.MyProfile || m.default })));
const OcrIdentityVerification = lazy(() => import('./pages/student/OcrIdentityVerification').then(m => ({ default: m.OcrIdentityVerification || m.default })));
const MyDocuments = lazy(() => import('./pages/student/MyDocuments').then(m => ({ default: m.MyDocuments || m.default })));
const SpecialCategoryRegistration = lazy(() => import('./pages/student/SpecialCategoryRegistration').then(m => ({ default: m.SpecialCategoryRegistration || m.default })));
const StudentPaperRequests = lazy(() => import('./pages/student/StudentPaperRequests').then(m => ({ default: m.StudentPaperRequests || m.default })));


// Guard Component for Protected Routes
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center text-ink-muted text-xs">
        <span className="inline-block w-6 h-6 border-2 border-brand-light border-t-brand rounded-full animate-spin mr-3" />
        <span>Đang kiểm tra quyền truy cập...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Nếu user mới đăng nhập lần đầu và chưa đổi MK (và hiện ko ở trang change-password) -> bắt buộc chuyển sang /change-password
  if (user.isFirstLogin && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect về trang chủ tương ứng của role
    if (user.role === 'SuperAdmin') return <Navigate to="/superadmin" replace />;
    if (user.role === 'SchoolAdmin') return <Navigate to="/schooladmin" replace />;
    if (user.role === 'Teacher') return <Navigate to="/teacher" replace />;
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
  if (user.role === 'Teacher') return <Navigate to="/teacher" replace />;
  if (user.role === 'Student') return <Navigate to="/student" replace />;

  return <Navigate to="/login" replace />;
};

// Loader UI Component
const PageLoader = () => (
  <div className="min-h-screen bg-paper flex items-center justify-center">
    <div className="text-ink-muted text-sm flex flex-col items-center">
      <span className="inline-block w-8 h-8 border-2 border-brand-light border-t-brand rounded-full animate-spin mb-4" />
      <span>Đang tải dữ liệu...</span>
    </div>
  </div>
);

export default function App() {
  return (
    <AppErrorBoundary>
      <Router>
        <AuthProvider>
          <SchoolProvider>
            <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Root Route Redirector */}
              <Route path="/" element={<RootRedirector />} />

              {/* Auth Layout & Pages */}
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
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
                <Route path="/superadmin/statistics" element={<SuperAdminStatistics />} />
                <Route path="/superadmin/schools" element={<ManageSchools />} />
                <Route path="/superadmin/audit-logs" element={<SystemAuditLogs />} />
              </Route>

              {/* SchoolAdmin Routes */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={['SchoolAdmin']}>
                    <SchoolAdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/schooladmin" element={<SchoolAdminDashboard />} />
                <Route path="/schooladmin/statistics" element={<SchoolAdminStatistics />} />
                <Route path="/schooladmin/students" element={<StudentManagement />} />
                <Route path="/schooladmin/edit-requests" element={<IdentityEditRequests />} />
                <Route path="/schooladmin/special-categories" element={<SpecialCategoriesAdmin />} />
                <Route path="/schooladmin/paper-requests" element={<AdminPaperRequests />} />
                <Route path="/schooladmin/audit-logs" element={<SchoolAuditLogs />} />
                <Route path="/schooladmin/subjects" element={<ManageSubjects />} />
                <Route path="/schooladmin/teachers" element={<TeacherManagement />} />
                <Route path="/schooladmin/grades" element={<SchoolAdminGradeManagement />} />
                <Route path="/schooladmin/grade-appeals" element={<GradeAppealsAdmin />} />
                <Route path="/schooladmin/class-monitors" element={<ClassMonitorManagement />} />
              </Route>

              {/* Teacher Routes */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={['Teacher']}>
                    <TeacherLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/teacher" element={<TeacherDashboard />} />
                <Route path="/teacher/statistics" element={<TeacherStatistics />} />
                <Route path="/teacher/grades" element={<TeacherGradeEntry />} />
              </Route>

              {/* Student Routes */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={['Student']}>
                    <StudentLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/student" element={<StudentDashboard />} />
                <Route path="/student/grades" element={<MyGrades />} />
                <Route path="/student/profile" element={<MyProfile />} />
                <Route path="/student/ocr-identity" element={<OcrIdentityVerification />} />
                <Route path="/student/documents" element={<MyDocuments />} />
                <Route path="/student/special-categories" element={<SpecialCategoryRegistration />} />
                <Route path="/student/paper-requests" element={<StudentPaperRequests />} />
              </Route>

              {/* Fallback Catch-All Route */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </SchoolProvider>
        </AuthProvider>
      </Router>
    </AppErrorBoundary>
  );
}
