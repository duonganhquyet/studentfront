export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
};

export const formatDateTime = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateString;
  }
};

export const getStudentStatusBadge = (status) => {
  switch (status) {
    case 'Studying':
    case 'Đang học':
      return {
        label: 'Đang học',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'Reserved':
    case 'Bảo lưu':
      return {
        label: 'Bảo lưu',
        color: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    case 'Suspended':
    case 'Tạm dừng':
      return {
        label: 'Tạm dừng học',
        color: 'bg-orange-50 text-orange-700 border-orange-200',
      };
    case 'Quit':
    case 'Thôi học':
      return {
        label: 'Thôi học',
        color: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 'Graduated':
    case 'Đã tốt nghiệp':
      return {
        label: 'Đã tốt nghiệp',
        color: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    default:
      return {
        label: status || 'Chưa xác định',
        color: 'bg-slate-100 text-slate-600 border-slate-200',
      };
  }
};

export const getReviewStatusBadge = (status) => {
  switch (status) {
    case 'Approved':
    case 'Active':
    case 'Đã duyệt':
    case 'Đang áp dụng':
      return {
        label: status === 'Active' ? 'Đang áp dụng' : 'Đã duyệt',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'Rejected':
    case 'Inactive':
    case 'Từ chối':
    case 'Tạm ngưng':
      return {
        label: status === 'Inactive' ? 'Tạm ngưng' : 'Từ chối',
        color: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 'Pending':
    case 'Chờ duyệt':
    default:
      return {
        label: 'Chờ duyệt',
        color: 'bg-amber-50 text-amber-700 border-amber-200',
      };
  }
};

export const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5031/api';
  const serverOrigin = baseUrl.replace(/\/api\/?$/, '');
  return `${serverOrigin}${path.startsWith('/') ? '' : '/'}${path}`;
};
