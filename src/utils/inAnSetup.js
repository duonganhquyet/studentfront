/**
 * Adapter tích hợp thư viện InAn (v2.1.0) — xem trước, in, lưu PDF và xuất Excel (.xlsx) theo thể thức NĐ 30/2020/NĐ-CP.
 * Không sửa trực tiếp các tệp thư viện gốc trong /public/lib/in-an/.
 */

let initialized = false;

const defaultSchoolInfo = {
  coQuanCha: 'BỘ GIÁO DỤC VÀ ĐÀO TẠO',
  coQuan: 'TRƯỜNG ĐẠI HỌC / HỌC VIỆN',
  tenDayDu: 'Hệ thống Quản lý Học vụ',
  kyHieu: 'ĐT',
  diaDanh: 'Hà Nội',
  nguoiBanHanh: 'Phòng Đào tạo & Công tác Sinh viên',
  thuTruong: 'TRƯỞNG PHÒNG ĐÀO TẠO',
  nguoiKy: '',
};

const statusLabelMap = {
  Studying: 'Đang học',
  Reserved: 'Bảo lưu',
  Suspended: 'Đình chỉ',
  Quit: 'Thôi học',
  Graduated: 'Tốt nghiệp',
  Pending: 'Chờ duyệt',
  Approved: 'Đã duyệt',
  Rejected: 'Từ chối',
};

const fmtStatus = (st) => statusLabelMap[st] || st || '—';

const fmtDateVN = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const fmtDateTimeVN = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return `${fmtDateVN(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const commonOptions = (defaultTitle) => [
  { ten: 'Co_quan_cha', nhan: 'Cơ quan chủ quản', macDinh: (_, __, t) => t.coQuanCha || 'BỘ GIÁO DỤC VÀ ĐÀO TẠO' },
  { ten: 'So_vb', nhan: 'Số văn bản / danh sách', nho: false },
  { ten: 'Ngay_ky', nhan: 'Ngày lập', kieu: 'date', nho: false, macDinh: () => new Date() },
  { ten: 'Dia_danh', nhan: 'Địa danh', macDinh: (_, __, t) => t.diaDanh || 'Hà Nội' },
  { ten: 'Chuc_vu_ky', nhan: 'Chức vụ người ký', macDinh: (_, __, t) => t.thuTruong || 'TRƯỞNG PHÒNG ĐÀO TẠO' },
  { ten: 'Nguoi_ky', nhan: 'Họ tên người ký', macDinh: (_, __, t) => t.nguoiKy || '' },
  ...(defaultTitle ? [{ ten: 'Ghi_chu_duoi', nhan: 'Ghi chú cuối trang', macDinh: '' }] : []),
];

const commonTableCss = `
  body { font-size: 12pt; }
  table.bang { font-size: 10.5pt; }
  table.bang th { background: #f1f5f9; }
  .tom-tat { margin: 4mm 0 3mm; font-size: 11.5pt; }
  .ghi-chu-cuoi { margin-top: 3mm; font-size: 11pt; font-style: italic; }
`;

export const initInAn = () => {
  if (initialized) return true;
  if (typeof window === 'undefined' || !window.InAn) {
    console.warn('[InAn] Thư viện chưa được nạp.');
    return false;
  }

  const InAn = window.InAn;
  InAn.caiDat({
    tienToNho: 'sam:in-an:',
    excel: true,
  });

  InAn.truong('SAM', defaultSchoolInfo);

  // 1. Mẫu dùng chung cho mọi bảng dữ liệu (thay thế exportDataToExcel cũ -> có cả In / PDF / .xlsx chuẩn NĐ 30)
  InAn.dangKy('SAM/BangDuLieu', {
    tieuDe: (p) => p.tieuDe || 'Báo cáo dữ liệu',
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: commonOptions(true),
    taiDuLieu: async (p) => ({
      title: p.title || p.tieuDe || 'BÁO CÁO DỮ LIỆU',
      subtitle: p.subtitle || '',
      headers: p.headers || [],
      rows: p.rows || [],
    }),
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const cols = (ds.headers || []).map((header, idx) => {
        const lower = String(header || '').toLowerCase();
        const isStt = idx === 0 && (lower === 'stt' || lower === 'tt');
        const isNumberCol = lower.includes('tín chỉ') || lower.includes('điểm') || lower.includes('sĩ số') || lower.includes('số lượng');
        return {
          tieuDe: header,
          rong: isStt ? '12mm' : undefined,
          canh: isStt || isNumberCol ? 'giua' : undefined,
          giaTri: (row) => (row[idx] !== undefined && row[idx] !== null ? String(row[idx]) : ''),
        };
      });

      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, truong.kyHieu) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">${ds.title}</p>
        ${ds.subtitle ? html`<p class="ghi-chu-kem">${ds.subtitle}</p>` : ''}
        ${bang(ds.rows || [], cols, { trong: 'Không có dữ liệu' })}
        ${p.Ghi_chu_duoi ? html`<p class="ghi-chu-cuoi">${p.Ghi_chu_duoi}</p>` : ''}
        ${chanVanBan({
          noiNhan: ['Như trên;', 'Lưu: Phòng Đào tạo.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  // 2. Danh sách Sinh viên
  InAn.dangKy('SAM/DanhSachSinhVien', {
    tieuDe: 'Danh sách sinh viên',
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: commonOptions(true),
    taiDuLieu: async (p) => {
      if (typeof p.fetchFn === 'function') {
        return await p.fetchFn();
      }
      return p.items || [];
    },
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `DSSV-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">DANH SÁCH SINH VIÊN</p>
        ${p.boLoc ? html`<p class="ghi-chu-kem">${p.boLoc}</p>` : ''}
        <p class="tom-tat">Tổng số sinh viên: <b>${list.length}</b></p>
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '11mm' },
            { tieuDe: 'MSSV', truong: 'studentCode', rong: '28mm', canh: 'giua' },
            { tieuDe: 'Họ và tên', truong: 'fullName', rong: '46mm' },
            { tieuDe: 'Email', truong: 'email', rong: '52mm' },
            { tieuDe: 'Lớp', truong: 'className', rong: '28mm', canh: 'giua' },
            { tieuDe: 'Ngành', truong: 'majorName' },
            { tieuDe: 'Khoa', truong: 'facultyName', rong: '36mm' },
            { tieuDe: 'Trạng thái', giaTri: (d) => fmtStatus(d.academicStatus), rong: '25mm', canh: 'giua' },
          ],
          { trong: 'Không có sinh viên nào phù hợp bộ lọc.' }
        )}
        ${p.Ghi_chu_duoi ? html`<p class="ghi-chu-cuoi">${p.Ghi_chu_duoi}</p>` : ''}
        ${chanVanBan({
          noiNhan: ['Ban Giám hiệu (để b/c);', 'Các Khoa/Bộ môn;', 'Lưu: P.ĐT, CTSV.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  // 3. Bảng điểm lớp học phần (SchoolAdmin & Teacher)
  InAn.dangKy('SAM/BangDiemLop', {
    tieuDe: (p) => `Bảng điểm lớp ${p.className || ''} - ${p.subjectCode || ''}`.trim(),
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: [
      ...commonOptions(false),
      { ten: 'Giang_vien', nhan: 'Giảng viên giảng dạy', macDinh: (p) => p.teacherName || '' },
    ],
    taiDuLieu: async (p) => p.students || [],
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chuKyNhieu, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      const dat = list.filter((s) => s.status === 'Đạt').length;
      const khongDat = list.filter((s) => String(s.status || '').startsWith('Không đạt')).length;
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `BĐ-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">BẢNG ĐIỂM TỔNG KẾT HỌC PHẦN</p>
        <div class="thong-tin">
          <p>Học phần: <b>${p.subjectName || '—'}</b> (${p.subjectCode || '—'}) &nbsp;|&nbsp; Lớp: <b>${p.className || '—'}</b> &nbsp;|&nbsp; Học kỳ: <b>${p.semester || '—'}</b></p>
          <p>Giảng viên: <b>${p.Giang_vien || p.teacherName || '—'}</b> &nbsp;|&nbsp; Tỷ trọng: <b>${p.weightLabel || '30% QT - 70% CK'}</b> &nbsp;|&nbsp; Tổng số: <b>${list.length}</b> SV (Đạt: ${dat}, Không đạt: ${khongDat})</p>
        </div>
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '11mm' },
            { tieuDe: 'MSSV', truong: 'studentCode', rong: '30mm', canh: 'giua' },
            { tieuDe: 'Họ và tên', truong: 'fullName', rong: '52mm' },
            { tieuDe: 'Điểm QT', giaTri: (d) => (d.midtermScore !== '' && d.midtermScore != null ? d.midtermScore : ''), rong: '20mm', canh: 'giua' },
            { tieuDe: 'Điểm CK', giaTri: (d) => (d.finalScore !== '' && d.finalScore != null ? d.finalScore : ''), rong: '20mm', canh: 'giua' },
            { tieuDe: 'Tổng kết', giaTri: (d) => (d.score !== '' && d.score != null ? d.score : ''), rong: '22mm', canh: 'giua' },
            { tieuDe: 'Điểm chữ', truong: 'letterGrade', rong: '18mm', canh: 'giua' },
            { tieuDe: 'Kết quả', truong: 'status', rong: '32mm', canh: 'giua' },
            { tieuDe: 'Ghi chú', truong: 'notes' },
          ],
          { trong: 'Chưa có sinh viên trong danh sách lớp.' }
        )}
        ${chuKyNhieu([
          { chucVu: 'GIẢNG VIÊN CHẤM THI', ghiChu: '(Ký và ghi rõ họ tên)', hoTen: p.Giang_vien || '' },
          { chucVu: p.Chuc_vu_ky || 'PHÒNG ĐÀO TẠO', ghiChu: '(Ký, đóng dấu)', hoTen: p.Nguoi_ky || '' },
        ])}
      `;
    },
  });

  // 4. Bảng điểm cá nhân sinh viên
  InAn.dangKy('SAM/BangDiemCaNhan', {
    tieuDe: (p) => `Bảng điểm cá nhân - ${p.studentCode || ''}`.trim(),
    khoGiay: 'A4',
    le: '18mm 15mm 18mm 22mm',
    css: commonTableCss,
    tuyChon: commonOptions(false),
    taiDuLieu: async (p) => p.grades || [],
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `BĐCN-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">BẢNG ĐIỂM HỌC TẬP CÁ NHÂN</p>
        <div class="thong-tin">
          <p>Họ và tên: <b>${p.fullName || '—'}</b> &nbsp;&nbsp;|&nbsp;&nbsp; MSSV: <b>${p.studentCode || '—'}</b></p>
          <p>Lớp: <b>${p.className || '—'}</b> &nbsp;&nbsp;|&nbsp;&nbsp; Ngành: <b>${p.majorName || '—'}</b></p>
          <p>GPA tích lũy (hệ 4): <b>${p.gpa4 ?? '—'}</b> &nbsp;|&nbsp; GPA hệ 10: <b>${p.gpa10 ?? '—'}</b> &nbsp;|&nbsp; Tín chỉ tích lũy: <b>${p.totalCredits ?? '—'}</b> &nbsp;|&nbsp; Xếp loại: <b>${p.classification || '—'}</b></p>
        </div>
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '10mm' },
            { tieuDe: 'Mã HP', truong: 'subjectCode', rong: '20mm', canh: 'giua' },
            { tieuDe: 'Tên học phần', truong: 'subjectName' },
            { tieuDe: 'TC', truong: 'credits', rong: '10mm', canh: 'giua' },
            { tieuDe: 'QT', giaTri: (d) => (d.midtermScore != null ? d.midtermScore : ''), rong: '12mm', canh: 'giua' },
            { tieuDe: 'CK', giaTri: (d) => (d.finalScore != null ? d.finalScore : ''), rong: '12mm', canh: 'giua' },
            { tieuDe: 'TK', giaTri: (d) => (d.score != null ? d.score : ''), rong: '12mm', canh: 'giua' },
            { tieuDe: 'Chữ', truong: 'letterGrade', rong: '12mm', canh: 'giua' },
            { tieuDe: 'Kết quả', truong: 'status', rong: '22mm', canh: 'giua' },
          ],
          { nhomTheo: 'semester', tieuDeNhom: (sem) => `Học kỳ: ${sem || 'Chưa phân kỳ'}`, trong: 'Chưa có dữ liệu điểm.' }
        )}
        ${chanVanBan({
          noiNhan: ['Sinh viên;', 'Lưu: Phòng Đào tạo.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  // 5. Danh sách Lớp trưởng các lớp hành chính (tính năng mới)
  InAn.dangKy('SAM/DanhSachLopTruong', {
    tieuDe: 'Danh sách lớp trưởng các lớp hành chính',
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: commonOptions(true),
    taiDuLieu: async (p) => p.items || [],
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      const assigned = list.filter((c) => c.monitorStudentCode).length;
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `DSLT-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">DANH SÁCH LỚP TRƯỞNG CÁC LỚP HÀNH CHÍNH</p>
        ${p.boLoc ? html`<p class="ghi-chu-kem">${p.boLoc}</p>` : ''}
        <p class="tom-tat">Tổng số lớp: <b>${list.length}</b> &nbsp;|&nbsp; Đã phân công lớp trưởng: <b>${assigned}</b> &nbsp;|&nbsp; Chưa có lớp trưởng: <b>${list.length - assigned}</b></p>
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '11mm' },
            { tieuDe: 'Tên lớp', truong: 'className', rong: '30mm', canh: 'giua' },
            { tieuDe: 'Chuyên ngành', truong: 'majorName', rong: '48mm' },
            { tieuDe: 'Khoa', truong: 'facultyName', rong: '38mm' },
            { tieuDe: 'Sĩ số', truong: 'studentCount', rong: '15mm', canh: 'giua' },
            { tieuDe: 'MSSV Lớp trưởng', giaTri: (d) => d.monitorStudentCode || '—', rong: '30mm', canh: 'giua' },
            { tieuDe: 'Họ tên Lớp trưởng', giaTri: (d) => d.monitorFullName || 'Chưa phân công', rong: '44mm' },
            { tieuDe: 'Điện thoại', giaTri: (d) => d.monitorPhoneNumber || '', rong: '28mm', canh: 'giua' },
            { tieuDe: 'Ngày bổ nhiệm', giaTri: (d) => fmtDateVN(d.monitorAssignedAt), rong: '26mm', canh: 'giua' },
          ],
          { trong: 'Không có lớp hành chính nào.' }
        )}
        ${p.Ghi_chu_duoi ? html`<p class="ghi-chu-cuoi">${p.Ghi_chu_duoi}</p>` : ''}
        ${chanVanBan({
          noiNhan: ['Ban Giám hiệu;', 'Các Khoa, cố vấn học tập;', 'Lưu: P.CTSV.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  // 6. Danh sách Giảng viên
  InAn.dangKy('SAM/DanhSachGiangVien', {
    tieuDe: 'Danh sách giảng viên',
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: commonOptions(true),
    taiDuLieu: async (p) => p.items || [],
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `DSGV-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">DANH SÁCH GIẢNG VIÊN</p>
        <p class="tom-tat">Tổng số giảng viên: <b>${list.length}</b></p>
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '11mm' },
            { tieuDe: 'Mã GV', truong: 'teacherCode', rong: '26mm', canh: 'giua' },
            { tieuDe: 'Họ và tên', truong: 'fullName', rong: '52mm' },
            { tieuDe: 'Học vị / Chức danh', truong: 'academicTitle', rong: '36mm', canh: 'giua' },
            { tieuDe: 'Khoa / Bộ môn', truong: 'facultyName', rong: '45mm' },
            { tieuDe: 'Email', truong: 'email' },
            { tieuDe: 'Điện thoại', truong: 'phoneNumber', rong: '30mm', canh: 'giua' },
          ],
          { trong: 'Không có giảng viên nào.' }
        )}
        ${chanVanBan({
          noiNhan: ['Ban Giám hiệu;', 'Lưu: Phòng Đào tạo.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  // 7. Danh sách Phân công giảng dạy
  InAn.dangKy('SAM/PhanCongGiangDay', {
    tieuDe: 'Danh sách phân công giảng dạy',
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: commonOptions(true),
    taiDuLieu: async (p) => p.items || [],
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `PCGD-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">BẢNG PHÂN CÔNG GIẢNG DẠY</p>
        ${p.semester ? html`<p class="ghi-chu-kem">Học kỳ: ${p.semester}</p>` : ''}
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '11mm' },
            { tieuDe: 'Học kỳ', truong: 'semester', rong: '32mm', canh: 'giua' },
            { tieuDe: 'Lớp học', truong: 'className', rong: '30mm', canh: 'giua' },
            { tieuDe: 'Mã HP', truong: 'subjectCode', rong: '24mm', canh: 'giua' },
            { tieuDe: 'Tên học phần', truong: 'subjectName' },
            { tieuDe: 'Giảng viên', truong: 'teacherName', rong: '48mm' },
            { tieuDe: 'Trạng thái', giaTri: (d) => (d.isLocked ? 'Đã khóa sổ điểm' : 'Đang mở nhập điểm'), rong: '34mm', canh: 'giua' },
          ],
          { trong: 'Chưa có phân công giảng dạy nào.' }
        )}
        ${chanVanBan({
          noiNhan: ['Các Khoa/Bộ môn;', 'Giảng viên có tên;', 'Lưu: Phòng Đào tạo.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  // 8. Yêu cầu cấp giấy tờ hành chính
  InAn.dangKy('SAM/YeuCauGiayTo', {
    tieuDe: 'Danh sách yêu cầu cấp giấy tờ hành chính',
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: commonOptions(true),
    taiDuLieu: async (p) => p.items || [],
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `YCGT-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">DANH SÁCH YÊU CẦU CẤP GIẤY TỜ HÀNH CHÍNH</p>
        <p class="tom-tat">Tổng số yêu cầu: <b>${list.length}</b></p>
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '11mm' },
            { tieuDe: 'MSSV', truong: 'studentCode', rong: '28mm', canh: 'giua' },
            { tieuDe: 'Họ và tên', giaTri: (d) => d.fullName || d.studentName || '—', rong: '45mm' },
            { tieuDe: 'Loại giấy tờ', truong: 'paperType', rong: '48mm' },
            { tieuDe: 'Lý do / Mục đích', giaTri: (d) => d.note || d.reason || '' },
            { tieuDe: 'Ngày gửi', giaTri: (d) => fmtDateTimeVN(d.requestedAt || d.createdAt), rong: '32mm', canh: 'giua' },
            { tieuDe: 'Trạng thái', giaTri: (d) => fmtStatus(d.status), rong: '24mm', canh: 'giua' },
          ],
          { trong: 'Không có yêu cầu cấp giấy tờ nào.' }
        )}
        ${chanVanBan({
          noiNhan: ['Phòng Công tác Sinh viên;', 'Lưu: VT.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  // 9. Nhật ký hoạt động hệ thống (Audit Logs)
  InAn.dangKy('SAM/NhatKyHeThong', {
    tieuDe: 'Nhật ký hoạt động hệ thống',
    khoGiay: 'A4 landscape',
    le: '15mm 12mm 15mm 18mm',
    css: commonTableCss,
    tuyChon: commonOptions(false),
    taiDuLieu: async (p) => p.items || [],
    mau: (ds, p, h) => {
      const { html, quocHieu, soVanBan, bang, chanVanBan, truong } = h;
      const list = Array.isArray(ds) ? ds : [];
      return html`
        ${quocHieu({
          coQuanCha: p.Co_quan_cha || truong.coQuanCha,
          coQuan: truong.coQuan,
          diaDanh: p.Dia_danh || truong.diaDanh,
          so: p.So_vb ? soVanBan(p.So_vb, `NK-${truong.kyHieu}`) : undefined,
          ngay: p.Ngay_ky,
        })}
        <p class="tieu-de">NHẬT KÝ HOẠT ĐỘNG HỆ THỐNG</p>
        ${p.boLoc ? html`<p class="ghi-chu-kem">${p.boLoc}</p>` : ''}
        ${bang(
          list,
          [
            { tieuDe: 'TT', stt: true, rong: '11mm' },
            { tieuDe: 'Thời gian', giaTri: (d) => fmtDateTimeVN(d.timestamp || d.createdAt), rong: '34mm', canh: 'giua' },
            { tieuDe: 'Người thực hiện', giaTri: (d) => d.userEmail || d.performedBy || 'Hệ thống', rong: '52mm' },
            { tieuDe: 'Hành động', truong: 'action', rong: '38mm', canh: 'giua' },
            { tieuDe: 'Đối tượng', giaTri: (d) => d.entityName || d.targetEntity || '—', rong: '32mm', canh: 'giua' },
            {
              tieuDe: 'Chi tiết',
              giaTri: (d) =>
                [d.oldValue ? `Cũ: ${d.oldValue}` : '', d.newValue ? `Mới: ${d.newValue}` : '']
                  .filter(Boolean)
                  .join(' → ') ||
                d.details ||
                d.description ||
                '—',
            },
          ],
          { trong: 'Không có bản ghi nhật ký nào.' }
        )}
        ${chanVanBan({
          noiNhan: ['Lưu: Quản trị hệ thống.'],
          chuKy: { chucVu: p.Chuc_vu_ky || truong.thuTruong, hoTen: p.Nguoi_ky || '' },
        })}
      `;
    },
  });

  initialized = true;
  return true;
};

/**
 * Cập nhật thông tin trường hiện tại cho InAn trước khi mở bản xem trước.
 */
export const syncSchoolToInAn = (school) => {
  if (!initInAn() || !school) return;
  const schoolName = (school.schoolName || school.name || '').trim();
  const schoolCode = (school.schoolCode || school.code || 'ĐT').trim().toUpperCase();
  window.InAn.truong('SAM', {
    ...defaultSchoolInfo,
    coQuan: schoolName ? schoolName.toUpperCase() : defaultSchoolInfo.coQuan,
    tenDayDu: schoolName || defaultSchoolInfo.tenDayDu,
    kyHieu: schoolCode || 'ĐT',
    diaDanh: school.city || school.province || 'Hà Nội',
  });
};

/**
 * Mở modal xem trước / In / Lưu PDF / Xuất Excel (.xlsx) của InAn.
 */
export const openInAnPreview = async (templateKey, params = {}, school = null) => {
  if (!initInAn()) {
    throw new Error('Thư viện InAn chưa sẵn sàng. Vui lòng tải lại trang (Ctrl+F5).');
  }
  if (school) syncSchoolToInAn(school);
  return window.InAn.xemTruoc(templateKey, params);
};
