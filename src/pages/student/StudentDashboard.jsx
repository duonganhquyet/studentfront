import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { useAuth } from '../../hooks/useAuth';
import { StatCard } from '../../components/StatCard';
import { IconUserCheck, IconScan, IconFileText, IconTag, IconRefresh, IconLock } from '../../components/Icons';
import { Link } from 'react-router-dom';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [missingDocs, setMissingDocs] = useState([]);

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [result, docsResult] = await Promise.all([
        dashboardService.getStudentDashboard(),
        import('../../services/documentService').then(m => m.documentService.getMyDocuments())
      ]);
      setData(result);
      
      const requiredDocs = ['Bằng tốt nghiệp THPT', 'Học bạ THPT', 'Giấy khai sinh (Bản sao)'];
      const uploadedDocTypes = docsResult.map(d => d.documentType);
      const missing = requiredDocs.filter(req => !uploadedDocTypes.includes(req));
      setMissingDocs(missing);
    } catch (err) {
      console.error('Lỗi tải Dashboard Sinh viên:', err);
      setError(err.response?.data?.message || 'Không thể tải bảng tổng quan sinh viên.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const studentCode = data?.studentCode || user?.studentCode || 'Đang tải MSSV...';

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Welcome Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 glass-panel rounded-3xl border border-teal-500/20 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-teal-400">Cổng Thông Tin Sinh Viên</span>
            <span className="px-2.5 py-0.5 rounded-md bg-teal-500/20 border border-teal-500/40 text-teal-300 text-xs font-mono font-bold">
              MSSV: {studentCode}
            </span>
            {user?.email && (
              <span className="px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium">
                Email: {user.email}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">
            Chào mừng, {data?.fullName || 'Sinh viên'}!
          </h1>
          <p className="text-xs text-slate-400 mt-1">Quản lý hồ sơ lý lịch, xác thực CCCD/OCR, tài liệu vật lý và đăng ký ưu đãi</p>
        </div>
        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-colors"
        >
          <IconRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Missing Documents Alert Banner */}
      {!loading && missingDocs.length > 0 && (
        <div className="glass-panel p-5 rounded-3xl border border-rose-500/40 bg-rose-500/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-xl bg-rose-500/20 text-rose-400">
              <IconFileText className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-rose-300">Hồ Sơ Vật Lý Chưa Hoàn Thiện!</h3>
              <p className="text-xs text-rose-200/70 mt-1">
                Bạn bắt buộc phải tải lên các tài liệu sau: <strong className="text-rose-200">{missingDocs.join(', ')}</strong>
              </p>
            </div>
          </div>
          <Link
            to="/student/documents"
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 whitespace-nowrap transition-all"
          >
            Nộp Bổ Sung Ngay
          </Link>
        </div>
      )}

      {/* Identity Verification Alert status */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className={`p-3.5 rounded-2xl ${data?.isIdentityLocked ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'}`}>
            {data?.isIdentityLocked ? <IconLock className="w-6 h-6" /> : <IconScan className="w-6 h-6" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <span>Trạng thái Hồ sơ & Xác thực CCCD (OCR)</span>
              <span className="font-mono text-teal-300 text-xs font-semibold">[{studentCode}]</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {data?.isIdentityLocked
                ? 'Dữ liệu cá nhân của bạn đã được xác thực OCR & khóa bảo vệ an toàn.'
                : 'Bạn chưa hoàn tất xác thực CCCD qua công nghệ OCR. Vui lòng thực hiện để bảo vệ dữ liệu.'}
            </p>
          </div>
        </div>

        <Link
          to="/student/profile"
          className={`px-5 py-2.5 rounded-xl text-xs font-semibold shadow-lg transition-all flex items-center space-x-2 whitespace-nowrap ${
            data?.isIdentityLocked
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              : 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-teal-600/30 hover:opacity-95'
          }`}
        >
          <span>{data?.isIdentityLocked ? 'Xem Hồ Sơ Đã Khóa' : 'Cập Nhật Hồ Sơ & OCR'}</span>
          <span>➔</span>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Mã Số Sinh Viên (MSSV)"
          value={studentCode || 'N/A'}
          icon={IconUserCheck}
          subtitle="Mã số học vụ chính thức"
          gradient="from-teal-500/20 to-emerald-500/20"
          borderColor="border-teal-500/30"
        />
        <StatCard
          title="Tài Liệu Vật Lý Đã Nộp"
          value={data?.uploadedDocumentsCount ?? 0}
          icon={IconFileText}
          subtitle="Hồ sơ văn bản đã upload"
          gradient="from-indigo-500/20 to-blue-500/20"
          borderColor="border-indigo-500/30"
        />
        <StatCard
          title="Ưu Đãi Đối Tượng"
          value={data?.approvedSpecialCategoriesCount ?? 0}
          icon={IconTag}
          subtitle="Danh mục ưu đãi được duyệt"
          gradient="from-purple-500/20 to-pink-500/20"
          borderColor="border-purple-500/30"
        />
      </div>
    </div>
  );
};
