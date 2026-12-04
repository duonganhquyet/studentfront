import { openInAnPreview } from './inAnSetup';

/**
 * Tiện ích hỗ trợ tải xuống file Excel (.xlsx từ Backend) và mở Xem trước / In / Lưu PDF / Xuất Excel (.xlsx) bằng thư viện InAn (NĐ 30).
 */

export const downloadBlobFile = (blobData, fileName, mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') => {
  const blob = blobData instanceof Blob ? blobData : new Blob([blobData], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Mở modal InAn (xem trước chuẩn NĐ 30, in, lưu PDF và xuất file Excel .xlsx thật qua ExcelJS)
 * từ dữ liệu mảng { title, subtitle, headers, rows, fileName, sheetName, school }.
 */
export const exportDataToExcel = ({
  title = 'BÁO CÁO DỮ LIỆU',
  subtitle = '',
  headers = [],
  rows = [],
  fileName = 'BaoCao',
  school = null,
}) => {
  const cleanTitle = String(title || 'BÁO CÁO DỮ LIỆU');
  const docTitle = String(fileName || cleanTitle).replace(/\.(xlsx|xls)$/i, '');

  if (typeof window !== 'undefined' && window.InAn) {
    openInAnPreview(
      'SAM/BangDuLieu',
      {
        tieuDe: docTitle,
        title: cleanTitle,
        subtitle,
        headers,
        rows,
      },
      school
    );
    return;
  }

  // Fallback CSV UTF-8 nếu thư viện InAn không tải được
  const csvLines = [
    headers.map((h) => `"${String(h ?? '').replace(/"/g, '""')}"`).join(','),
    ...rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8' });
  downloadBlobFile(blob, `${docTitle}.csv`, 'text/csv;charset=utf-8');
};
