/**
 * Adapter tích hợp thư viện BangDanExcel (v2.0.0) vào React/StudentAcademicManagement.
 * Không sửa trực tiếp các tệp thư viện gốc trong /public/lib/bang-dan-excel/.
 */

let initialized = false;

export const initBangDanExcel = () => {
  if (initialized) return true;
  if (typeof window === 'undefined' || !window.BangDanExcel) {
    console.warn('[BangDanExcel] Thư viện chưa được nạp.');
    return false;
  }

  window.BangDanExcel.hopThoaiMacDinh({
    soDongThem: 10,
    chu: {
      them: '+ Thêm {n} dòng',
      xoaHet: 'Xóa hết',
      dong: 'Đóng',
      luu: 'Kiểm tra & Lưu',
    },
  });

  initialized = true;
  return true;
};

const isValidCalendarDate = (y, m, d) => {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};

/**
 * Chuẩn hóa chuỗi ngày (dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd) sang YYYY-MM-DD hoặc null.
 */
export const normalizeDateForApi = (raw) => {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;

  // dd/mm/yyyy hoặc dd-mm-yyyy
  const vnMatch = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (vnMatch) {
    const [, dd, mm, yyyy] = vnMatch;
    const d = Number(dd);
    const m = Number(mm);
    const y = Number(yyyy);
    if (isValidCalendarDate(y, m, d)) {
      return `${yyyy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // yyyy-mm-dd
  const isoMatch = s.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (isoMatch) {
    const [, yyyy, mm, dd] = isoMatch;
    const d = Number(dd);
    const m = Number(mm);
    const y = Number(yyyy);
    if (isValidCalendarDate(y, m, d)) {
      return `${yyyy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  return null;
};

/**
 * Tạo và mở nhanh một hộp thoại BangDanExcel.hopThoai.
 * Trả về instance hộp thoại (gọi .huy() khi unmount nếu cần).
 */
export const createPasteExcelDialog = (options) => {
  if (!initBangDanExcel()) {
    throw new Error('Thư viện BangDanExcel chưa sẵn sàng. Vui lòng tải lại trang (Ctrl+F5).');
  }
  return window.BangDanExcel.hopThoai(options);
};
