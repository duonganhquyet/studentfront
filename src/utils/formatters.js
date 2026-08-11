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
  } catch (e) {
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
  } catch (e) {
    return dateString;
  }
};

export const getStudentStatusBadge = (status) => {
  switch (status) {
    case 'Studying':
    case 'Đang học':
      return { label: 'Đang học', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
    case 'Suspended':
    case 'Tạm dừng':
      return { label: 'Tạm dừng học', color: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
    case 'Quit':
    case 'Thôi học':
      return { label: 'Thôi học', color: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
    case 'Graduated':
    case 'Đã tốt nghiệp':
      return { label: 'Đã tốt nghiệp', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' };
    default:
      return { label: status || 'Chưa xác định', color: 'bg-slate-500/10 text-slate-400 border-slate-500/30' };
  }
};

export const getReviewStatusBadge = (status) => {
  switch (status) {
    case 'Approved':
    case 'Đã duyệt':
      return { label: 'Đã duyệt', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
    case 'Rejected':
    case 'Từ chối':
      return { label: 'Từ chối', color: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
    case 'Pending':
    case 'Chờ duyệt':
    default:
      return { label: 'Chờ duyệt', color: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
  }
};

export const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5031/api';
  const serverOrigin = baseUrl.replace('/api', '');
  return `${serverOrigin}${path.startsWith('/') ? '' : '/'}${path}`;
};
