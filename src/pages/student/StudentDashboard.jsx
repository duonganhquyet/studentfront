import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { useAuth } from '../../hooks/useAuth';
import { StatCard } from '../../components/StatCard';
import { IconUserCheck, IconScan, IconFileText, IconTag, IconRefresh, IconLock, IconChartBar, IconCheckCircle } from '../../components/Icons';
import { Link } from 'react-router-dom';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [missingDocs, setMissingDocs] = useState([]);
  const [rejectedDocs, setRejectedDocs] = useState([]);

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
      
      const rejected = docsResult.filter(d => d.status === 'Rejected');
      setRejectedDocs(rejected);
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
    <div className="space-y-6 animate-fade-in text-[#111827]">
      {/* Container chính chuẩn Sổ bộ Học vụ */}
      <div className="bg-white rounded border border-[#D1D5DB] p-6 sm:p-7 shadow-xs space-y-6">
        {/* VÙNG 1: HEADER */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-3 border-b border-[#E5E7EB]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">Bản Tin Học Vụ Sinh Viên</span>
              <span className="px-2 py-0.5 rounded text-xs academic-tabular font-bold bg-[#EFF6FF] text-[#1E3A8A] border border-[#BFDBFE]">
                MSSV: {studentCode}
              </span>
            </div>
            <h1 className="header-title text-[24px] font-bold text-[#111827] leading-tight mt-1">
              Hồ Sơ Học Vụ: {data?.fullName || 'Sinh viên'}
            </h1>
            <p className="header-subtitle text-[13px] text-[#6B7280] mt-1">
              Bảng theo dõi tổng quan hồ sơ sinh viên, tiến độ tích lũy tín chỉ, thủ tục hành chính và thông báo đào tạo.
            </p>
          </div>
          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="btn-academic-outline text-xs h-[38px]"
          >
            <IconRefresh className={`w-4 h-4 text-[#6B7280] ${loading ? 'animate-spin' : ''}`} />
            <span>Đối soát dữ liệu</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm">
            {error}
          </div>
        )}

        {/* VÙNG 2: THẺ CHỈ SỐ HỌC VỤ (STAT CARDS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Thẻ 1: MSSV */}
          <div className="stat-card border-t-2 border-t-[#1E3A8A] flex flex-col justify-between">
            <p className="text-[13px] text-[#4B5563] font-semibold">Mã Số Sinh Viên</p>
            <p className="text-[26px] font-bold text-[#111827] academic-tabular leading-tight mt-2">
              {studentCode}
            </p>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5">Mã định danh sổ bộ chính thức</p>
          </div>

          {/* Thẻ 2: Tài Liệu Vật Lý */}
          <div className="stat-card border-t-2 border-t-[#065F46] flex flex-col justify-between">
            <p className="text-[13px] text-[#4B5563] font-semibold">Hồ Sơ Giấy Tờ Đã Nộp</p>
            <p className="text-[28px] font-bold text-[#065F46] academic-tabular leading-tight mt-2">
              {data?.uploadedDocumentsCount ?? 0}
            </p>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5">Bằng THPT, Học bạ, Giấy khai sinh</p>
          </div>

          {/* Thẻ 3: Đối Tượng Ưu Đãi */}
          <div className="stat-card border-t-2 border-t-[#475569] flex flex-col justify-between">
            <p className="text-[13px] text-[#4B5563] font-semibold">Ưu Đãi & Miễn Giảm</p>
            <div className="flex items-baseline justify-between gap-2 mt-2">
              <p className="text-[28px] font-bold text-[#111827] academic-tabular leading-tight">
                {data?.approvedSpecialCategoriesCount ?? 0}
              </p>
              {(data?.approvedSpecialCategoriesCount ?? 0) > 0 && (
                <span className="text-xs font-semibold text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded">
                  Đã duyệt
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5">Chính sách ưu đãi học phí</p>
          </div>

          {/* Thẻ 4: Trạng Thái Xác Thực CCCD */}
          <div className="stat-card border-t-2 border-t-[#92400E] flex flex-col justify-between">
            <p className="text-[13px] text-[#4B5563] font-semibold">Xác Thực CCCD (OCR)</p>
            <p className="text-[18px] font-bold leading-tight mt-2 flex items-center gap-1.5">
              {data?.isIdentityLocked ? (
                <span className="text-[#065F46] flex items-center gap-1">
                  <IconCheckCircle className="w-4 h-4" /> Đã Khóa Bảo Vệ
                </span>
              ) : (
                <span className="text-[#92400E] flex items-center gap-1">
                  Chưa Xác Thực
                </span>
              )}
            </p>
            <p className="text-xs text-[#6B7280] mt-2 border-t border-[#E5E7EB] pt-1.5">
              {data?.isIdentityLocked ? 'Dữ liệu nhân thân an toàn' : 'Cần đối soát ảnh 2 mặt CCCD'}
            </p>
          </div>
        </div>

        {/* Missing Documents Alert Banner */}
        {!loading && missingDocs.length > 0 && (
          <div className="p-4 sm:p-5 rounded border border-[#FDE68A] bg-[#FFFBEB] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded bg-[#FEF3C7] text-[#92400E]">
                <IconFileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#78350F]">Hồ Sơ Giấy Tờ Lưu Chiểu Chưa Đầy Đủ</h3>
                <p className="text-xs text-[#92400E] mt-0.5">
                  Sinh viên cần nộp bổ sung các văn bản: <strong>{missingDocs.join(', ')}</strong>
                </p>
              </div>
            </div>
            <Link
              to="/student/documents"
              className="btn-academic-primary text-xs h-[36px] whitespace-nowrap"
            >
              <span>Nộp bổ sung văn bản</span>
            </Link>
          </div>
        )}

        {/* Rejected Documents Alert Banner */}
        {!loading && rejectedDocs.length > 0 && (
          <div className="p-4 sm:p-5 rounded border border-[#FECACA] bg-[#FEF2F2] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded bg-[#FEE2E2] text-[#991B1B]">
                <IconFileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#991B1B] uppercase">Văn bản cần nộp lại</h3>
                <p className="text-xs text-[#991B1B] mt-0.5">
                  Phòng Đào tạo đã từ chối một số bản chụp tài liệu do mờ hoặc không hợp lệ. Vui lòng đối soát và gửi lại bản chụp rõ nét.
                </p>
              </div>
            </div>
            <Link
              to="/student/documents"
              className="px-3.5 py-1.5 rounded bg-[#991B1B] text-white text-xs font-semibold hover:bg-[#7F1D1D] transition-colors whitespace-nowrap"
            >
              <span>Gửi lại văn bản</span>
            </Link>
          </div>
        )}

        {/* Quick Action to Grades & Academic Records */}
        <div className="p-5 rounded border border-[#D1D5DB] bg-white border-l-4 border-l-[#1E3A8A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 rounded bg-[#EFF6FF] text-[#1E3A8A]">
              <IconChartBar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Sổ Bộ Kết Quả Học Tập & Bảng Điểm Tích Lũy</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Tra cứu điểm thi các học phần, GPA từng học kỳ, CPA tích lũy toàn khóa và tiến độ tốt nghiệp
              </p>
            </div>
          </div>
          <Link
            to="/student/grades"
            className="btn-academic-primary text-xs h-[36px] whitespace-nowrap"
          >
            <span>Mở Bảng Điểm</span>
          </Link>
        </div>

        {/* Identity Verification Alert status Card */}
        <div className="p-5 rounded border border-[#D1D5DB] bg-[#F9FAFB] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center space-x-4">
            <div className={`p-2.5 rounded ${data?.isIdentityLocked ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-[#FFFBEB] text-[#92400E]'}`}>
              {data?.isIdentityLocked ? <IconLock className="w-5 h-5" /> : <IconScan className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111827] flex items-center space-x-2">
                <span>Tình trạng Hồ sơ & Nhận diện Căn Cước Công Dân</span>
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {data?.isIdentityLocked
                  ? 'Dữ liệu nhân thân của bạn đã được xác thực qua công nghệ OCR và khóa bảo vệ trong sổ bộ.'
                  : 'Chưa hoàn tất xác thực thông tin căn cước công dân qua OCR. Vui lòng cập nhật để đảm bảo tính pháp lý hồ sơ.'}
              </p>
            </div>
          </div>

          <Link
            to="/student/profile"
            className={`h-[36px] px-3.5 py-1.5 rounded text-xs font-semibold transition-colors flex items-center whitespace-nowrap ${
              data?.isIdentityLocked
                ? 'bg-white hover:bg-slate-50 text-[#111827] border border-[#D1D5DB]'
                : 'btn-academic-primary'
            }`}
          >
            <span>{data?.isIdentityLocked ? 'Xem Hồ Sơ Sổ Bộ' : 'Cập Nhật Hồ Sơ & OCR'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
