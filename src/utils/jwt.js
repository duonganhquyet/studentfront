import { jwtDecode } from 'jwt-decode';

export const parseJwt = (token) => {
  if (!token) return null;
  try {
    const decoded = jwtDecode(token);
    
    const role = decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || decoded.role || '';
    const userId = decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] || decoded.nameid || decoded.sub || '';
    const email = decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || decoded.email || '';
    const studentCode = decoded.StudentCode || decoded.studentCode || '';
    const studentIdStr = decoded.StudentId || decoded.studentId;
    const studentId = studentIdStr ? parseInt(studentIdStr, 10) : null;
    const teacherCode = decoded.TeacherCode || decoded.teacherCode || '';
    const teacherIdStr = decoded.TeacherId || decoded.teacherId;
    const teacherId = teacherIdStr ? parseInt(teacherIdStr, 10) : null;
    const fullName = decoded.FullName || decoded.fullName || '';
    const schoolIdStr = decoded.SchoolId || decoded.schoolId;
    const schoolId = schoolIdStr ? parseInt(schoolIdStr, 10) : null;
    const isFirstLoginStr = decoded.IsFirstLogin || decoded.isFirstLogin;

    // Kiểm tra cờ ghi nhớ đổi mật khẩu trong localStorage
    const overrideKey = `isFirstLoginDone_${userId}`;
    const override = localStorage.getItem(overrideKey);
    const isFirstLogin = override === 'true' ? false : String(isFirstLoginStr).toLowerCase() === 'true';

    return {
      userId,
      email,
      studentCode,
      studentId,
      teacherCode,
      teacherId,
      fullName,
      role,
      schoolId,
      isFirstLogin,
      exp: decoded.exp,
    };
  } catch (error) {
    console.error('Lỗi decode JWT token:', error);
    return null;
  }
};

export const isTokenExpired = (token) => {
  const parsed = parseJwt(token);
  if (!parsed || !parsed.exp) return true;
  return Date.now() >= parsed.exp * 1000;
};
