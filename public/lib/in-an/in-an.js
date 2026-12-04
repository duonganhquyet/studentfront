/* =====================================================================
   IN-AN.JS — thư viện xem trước / in / lưu PDF / xuất Excel văn bản hành chính (thể thức NĐ 30/2020).
   Phiên bản 2.1.0. Không phụ thuộc thư viện nào (không cần jQuery/Bootstrap). Hướng dẫn: README.md

   Thư mục thư viện (chép nguyên thư mục, giữ các tệp nằm cùng nhau):
       in-an.js      toàn bộ mã: API InAn, modal, panel Tùy chọn, dàn trang trong iframe, xuất Excel
       in-an.css     toàn bộ kiểu: giao diện modal + kiểu của chính bản in (tự nạp nếu trang chưa nạp)
       vendor/       Paged.js 0.4.3 (chia trang), ExcelJS 4.4.0 (ghi .xlsx) — MIT, nạp khi cần
       README.md, vi-du.html, CHANGELOG.md — tài liệu, ví dụ chạy thử

   Dùng:
       <script src="/in-an/in-an.js"></script>
       InAn.caiDat({ thuMucMau: "/mau-in/" });                  // tùy chọn, xem CAU_HINH_MAC_DINH
       InAn.xemTruoc("CongTy/DanhSach", { phong: 3 });

   Mẫu: khóa "Nhom/TenMau" ứng với tệp <thuMucMau>/Nhom/TenMau.js (nạp khi in lần đầu) gọi InAn.dangKy(...);
   thông tin chung của nhóm (cơ quan, ký hiệu, địa danh, người ký…) ở <thuMucMau>/Nhom/_truong.js gọi
   InAn.truong("Nhom", {...}). Mẫu đã dangKy sẵn trên trang thì không cần tệp.

   Khai báo một mẫu:
       InAn.dangKy("Nhom/TenMau", {
           tieuDe:    "…" | p => "…",       // tiêu đề modal, cũng là tên tệp PDF/Excel gợi ý
           khoGiay:   "A4" | "A4 landscape", // A3/A4/A5, mặc định "A4"
           le:        "20mm 15mm 20mm 30mm", // lề trang (trên phải dưới trái), mặc định theo NĐ 30/2020
           css:       "…",                   // CSS riêng của mẫu (tùy chọn)
           taiDuLieu: async p => duLieu,     // trả null = lỗi lấy dữ liệu
           tuyChon:   [{ ten, nhan, kieu: "text|textarea|date|number|select", macDinh, nho, luaChon, goiY, soDong }],
           nhoTheo:   "loai",                // tách giá trị đã nhớ theo thamSo.loai
           mau:       (duLieu, p, h) => h.html`…`,  // trả 1 bản hoặc mảng nhiều bản (mỗi bản sang trang mới)
           excel:     false | (duLieu, p, h) => …   // false = ẩn nút Xuất Excel; hàm = HTML riêng cho Excel
       });
   p = thamSo của màn hình + giá trị panel Tùy chọn. h = các hàm dựng sẵn (html, bang, quocHieu,
   chanVanBan, ngayThang…, xem taoTroGiup). Luôn dựng HTML bằng h.html`…` để dữ liệu được escape.

   Cách chạy: modal toàn màn hình; bản in dựng trong iframe (srcdoc) với in-an.css + Paged.js chia trang
   thật → bản xem trước và bản in là một. iframe nạp lại CHÍNH tệp này (đã có trong bộ nhớ đệm): thấy
   <html data-in-an-khung> thì chỉ chạy phần "trong khung" (báo số trang, lặp tiêu đề bảng, phím tắt) —
   không dùng script nội tuyến nên chạy được với CSP script-src 'self'. "In / Lưu PDF" gọi print() của
   iframe. "Xuất Excel" dựng lại các bản trong một iframe ẩn rồi đọc bố cục thật để ghi .xlsx.

   Bố cục tệp:
       1. Cấu hình             5. Panel Tùy chọn (nhớ localStorage)   9.  Xuất Excel
       2. HTML an toàn, ngày   6. Giao diện: CSS, icon                10. Chạy trong iframe bản in
       3. Hàm dựng sẵn (h)     7. Modal xem trước                     11. Xuất API
       4. Đăng ký, nạp mẫu     8. Dựng bản in, thu phóng, in
   ===================================================================== */
(function (goc) {
    "use strict";

    // Tệp này cũng được nạp bên trong iframe bản in: ở đó chỉ chạy phần 10.
    if (typeof document !== "undefined" && document.documentElement && document.documentElement.hasAttribute("data-in-an-khung")) {
        chayTrongKhung();
        return;
    }

    /* =================================================================
       1. CẤU HÌNH
       ================================================================= */

    const PHIEN_BAN_THU_VIEN = "2.1.0";
    const tepNay = document.currentScript ? document.currentScript.src : location.origin + "/in-an/in-an.js";
    const PHIEN_BAN = new URL(tepNay).searchParams.get("v") || "";
    // Đường dẫn tương đối tính theo thư mục thư viện; "/…" hoặc "https://…" giữ nguyên.
    // Tệp cùng origin được gắn ?v= của in-an.js (nếu có) để phá bộ nhớ đệm cùng lúc.
    function urlTep(duongDan) {
        const url = new URL(duongDan, tepNay);
        if (PHIEN_BAN && url.origin === new URL(tepNay).origin) url.searchParams.set("v", PHIEN_BAN);
        return url.href;
    }

    const CAU_HINH_MAC_DINH = {
        thuMucMau: "mau/",                          // thư mục chứa <Nhom>/<TenMau>.js
        tepCss: "in-an.css",                        // tệp CSS của thư viện
        pagedJs: "vendor/paged.polyfill.min.js",
        excelJs: "vendor/exceljs.min.js",
        excel: true,                                // false = ẩn nút Xuất Excel ở mọi mẫu
        tienToNho: "in-an:",                        // tiền tố khóa localStorage nhớ giá trị Tùy chọn
        khiLoi: null,                               // (thongDiep, loi) => … — báo thêm ra ngoài khi có lỗi
    };
    const cauHinh = Object.assign({}, CAU_HINH_MAC_DINH);
    function caiDat(o = {}) {
        Object.keys(o).forEach(k => {
            if (!(k in CAU_HINH_MAC_DINH)) console.warn(`InAn.caiDat: không có tùy chọn "${k}"`);
            else cauHinh[k] = o[k];
        });
        return Object.assign({}, cauHinh);
    }
    const thuMucMau = () => urlTep(String(cauHinh.thuMucMau || "mau/").replace(/\/?$/, "/"));

    const KHO_GIAY = { A3: [297, 420], A4: [210, 297], A5: [148, 210] }; // mm, khổ đứng
    const LE_MAC_DINH = "20mm 15mm 20mm 30mm";
    const PX_MOI_MM = 96 / 25.4;

    const dsMau = {};
    const dsTruong = {};

    /* =================================================================
       2. HTML AN TOÀN, NGÀY THÁNG, SỐ VĂN BẢN
       ================================================================= */

    class HtmlAnToan {
        constructor(s) { this.s = s; }
        toString() { return this.s; }
    }
    const raw = s => new HtmlAnToan(s == null ? "" : String(s));
    const KY_TU_HTML = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    function e(v) {
        if (v instanceof HtmlAnToan) return v.s;
        if (v == null || v === false) return "";
        if (Array.isArray(v)) return v.map(e).join("");
        return String(v).replace(/[&<>"']/g, c => KY_TU_HTML[c]);
    }
    // Template tag: giá trị chèn vào được escape, trừ kết quả của html`` / raw() lồng nhau.
    function html(chuoi, ...giaTri) {
        return raw(chuoi.reduce((kq, s, i) => kq + e(giaTri[i - 1]) + s));
    }
    const xuongDong = v => raw(e(v).replace(/\r?\n/g, "<br>"));

    // Nhận Date, "yyyy-mm-dd[Thh:mm…]" (API, ô nhập ngày) hoặc "dd/mm/yyyy".
    function tachNgay(v) {
        if (!v) return null;
        if (v instanceof Date) return isNaN(v) ? null : { d: v.getDate(), m: v.getMonth() + 1, y: v.getFullYear() };
        let k = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v);
        if (k) return { d: +k[3], m: +k[2], y: +k[1] };
        k = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(v);
        return k ? { d: +k[1], m: +k[2], y: +k[3] } : null;
    }
    const hai = n => String(n).padStart(2, "0");
    const ngay = v => { const t = tachNgay(v); return t ? `${hai(t.d)}/${hai(t.m)}/${t.y}` : ""; };
    const ngayIso = v => { const t = tachNgay(v); return t ? `${t.y}-${hai(t.m)}-${hai(t.d)}` : ""; };
    // NĐ 30/2020: ngày < 10 và tháng 1, 2 ghi thêm số 0. Chưa có ngày thì để chỗ trống điền tay.
    function ngayThang(v, diaDanh) {
        const t = tachNgay(v);
        const phan = t ? `ngày ${hai(t.d)} tháng ${t.m <= 2 ? hai(t.m) : t.m} năm ${t.y}` : "ngày ..... tháng ..... năm .......";
        return diaDanh ? `${diaDanh}, ${phan}` : phan;
    }
    const choTrong = (v, soCham = 10) => (v == null || String(v).trim() === "") ? ".".repeat(soCham) : v;
    // "123" → "123/QĐ-CQ"; số đã có ký hiệu thì giữ nguyên; trống → "......../QĐ-CQ".
    function soVanBan(so, kyHieu) {
        so = (so || "").toString().trim();
        if (!so) return `${".".repeat(8)}/${kyHieu}`;
        return so.includes("/") ? so : `${so}/${kyHieu}`;
    }
    // Năm học hiện tại (trước tháng 9 tính là năm học trước), vd "2025-2026".
    function namHoc() {
        const d = new Date(), y = d.getFullYear();
        return d.getMonth() < 8 ? `${y - 1}-${y}` : `${y}-${y + 1}`;
    }

    /* =================================================================
       3. KHỐI VĂN BẢN DỰNG SẴN (tham số h của mẫu)
       ================================================================= */

    function taoTroGiup(truong) {
        // Phần đầu văn bản 2 cột. o.so / o.ngay chỉ in khi được truyền (kể cả chuỗi rỗng → chỗ trống).
        function quocHieu(o = {}) {
            const t = Object.assign({}, truong, o);
            return html`
<table class="quoc-hieu"><tr>
    <td class="qh-trai">
        ${t.coQuanCha ? html`<div class="qh-cq-cha">${xuongDong(t.coQuanCha)}</div>` : ""}
        <div class="qh-cq">${xuongDong(t.coQuan)}</div>
        <div class="qh-gach"></div>
        ${o.so !== undefined ? html`<div class="qh-so">Số: ${o.so}</div>` : ""}
    </td>
    <td class="qh-phai">
        <div class="qh-quoc-hieu">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div><span class="qh-tieu-ngu">Độc lập - Tự do - Hạnh phúc</span></div>
        ${o.ngay !== undefined ? html`<div class="qh-ngay">${ngayThang(o.ngay, t.diaDanh)}</div>` : ""}
    </td>
</tr></table>`;
        }

        // cot: [{ tieuDe, truong | giaTri(dong, stt), stt: true, rong: "12mm", canh: "giua" | "phai" }]
        // o:   { nhomTheo: "Truong", tieuDeNhom: (giaTri, dsDong) => …, sttTheoNhom, trong: "Không có dữ liệu" }
        function bang(dsDong, cot, o = {}) {
            dsDong = dsDong || [];
            const lop = c => {
                const canh = c.canh || (c.stt ? "giua" : "");
                return canh ? raw(` class="canh-${e(canh)}"`) : "";
            };
            let stt = 0;
            const dong = d => {
                const so = ++stt;
                return html`<tr>${cot.map(c => html`<td${lop(c)}>${c.stt ? so : c.giaTri ? c.giaTri(d, so) : d[c.truong]}</td>`)}</tr>`;
            };

            let than;
            if (!dsDong.length) {
                than = html`<tr><td colspan="${cot.length}" class="canh-giua">${o.trong || "Không có dữ liệu"}</td></tr>`;
            } else if (o.nhomTheo) {
                const nhom = new Map();
                dsDong.forEach(d => {
                    const k = d[o.nhomTheo] ?? "";
                    if (!nhom.has(k)) nhom.set(k, []);
                    nhom.get(k).push(d);
                });
                than = [...nhom].map(([k, ds]) => {
                    if (o.sttTheoNhom) stt = 0;
                    return html`<tr class="dong-nhom"><td colspan="${cot.length}">${o.tieuDeNhom ? o.tieuDeNhom(k, ds) : k}</td></tr>${ds.map(d => dong(d))}`;
                });
            } else {
                than = dsDong.map(d => dong(d));
            }

            return html`<table class="bang">
<colgroup>${cot.map(c => c.rong ? html`<col style="width:${c.rong}">` : html`<col>`)}</colgroup>
<thead><tr>${cot.map(c => html`<th>${c.tieuDe}</th>`)}</tr></thead>
<tbody>${than}</tbody>
</table>`;
        }

        // { chucVu: "KT. GIÁM ĐỐC\nPHÓ GIÁM ĐỐC", hoTen, ghiChu } — mặc định lấy theo _truong.js
        function chuKy(o = {}) {
            const t = Object.assign({ chucVu: truong.thuTruong, hoTen: truong.nguoiKy }, o);
            return html`<div class="chu-ky">
    <div class="ck-chuc-vu">${xuongDong(t.chucVu)}</div>
    ${t.ghiChu ? html`<div class="ck-ghi-chu">${t.ghiChu}</div>` : ""}
    <div class="ck-ten">${t.hoTen}</div>
</div>`;
        }

        const noiNhan = (ds = []) => html`<div class="noi-nhan"><div class="nn-tieu-de">Nơi nhận:</div>${ds.map(x => html`<div>- ${x}</div>`)}</div>`;

        // Chân văn bản 2 cột: nơi nhận (trái) + chữ ký (phải).
        function chanVanBan(o = {}) {
            return html`<table class="chan-van-ban"><tr>
    <td class="cvb-trai">${o.noiNhan ? noiNhan(o.noiNhan) : ""}</td>
    <td class="cvb-phai">${chuKy(o.chuKy)}</td>
</tr></table>`;
        }

        // Nhiều chữ ký ngang hàng (biên bản, bảng điểm): [{ chucVu, ghiChu, hoTen }, …]
        function chuKyNhieu(ds = []) {
            return html`<table class="chan-van-ban"><tr>${ds.map(o => html`<td>${chuKy(Object.assign({ chucVu: "", hoTen: "" }, o))}</td>`)}</tr></table>`;
        }

        // n dòng kẻ chấm để viết tay (biểu mẫu).
        const dongKe = (n = 3) => raw('<div class="dong-ke"></div>'.repeat(n));

        return { html, raw, e, xuongDong, ngay, ngayThang, choTrong, soVanBan, namHoc, quocHieu, bang, chuKy, chuKyNhieu, noiNhan, chanVanBan, dongKe, truong };
    }

    /* =================================================================
       4. ĐĂNG KÝ, NẠP MẪU
       ================================================================= */

    function dangKy(khoa, mau) {
        if (!mau || typeof mau.mau !== "function") throw new Error(`Mẫu in ${khoa} thiếu hàm mau()`);
        dsMau[khoa] = mau;
    }
    // Thông tin chung của một nhóm mẫu (cơ quan ban hành): coQuanCha, coQuan, tenDayDu, kyHieu, diaDanh,
    // nguoiBanHanh, thuTruong, nguoiKy… — mẫu đọc qua h.truong, h.quocHieu/h.chuKy dùng làm mặc định.
    function truong(ma, thongTin) {
        dsTruong[ma] = thongTin;
    }

    const dangNap = {};
    function napScript(url, ten = "tệp") {
        return dangNap[url] || (dangNap[url] = new Promise((xong, loi) => {
            const s = document.createElement("script");
            s.src = url;
            s.onload = xong;
            s.onerror = () => {
                delete dangNap[url];
                s.remove();
                loi(new Error(`Không tải được ${ten}: ${url}`));
            };
            document.head.appendChild(s);
        }));
    }
    async function layMau(khoa) {
        if (dsMau[khoa]) return dsMau[khoa];
        if (!/^[\w-]+\/[\w-]+$/.test(khoa)) throw new Error("Khóa mẫu in không hợp lệ (cần dạng Nhom/TenMau): " + khoa);
        const ma = khoa.split("/")[0];
        const thuMuc = thuMucMau();
        if (!dsTruong[ma]) await napScript(new URL(`${ma}/_truong.js`, thuMuc).href, "thông tin nhóm mẫu").catch(() => { });
        if (!dsMau[khoa]) await napScript(new URL(`${khoa}.js`, thuMuc).href, "tệp mẫu in");
        if (!dsMau[khoa]) throw new Error(`Tệp mẫu chưa gọi InAn.dangKy("${khoa}", …)`);
        return dsMau[khoa];
    }

    /* =================================================================
       5. GIÁ TRỊ PANEL TÙY CHỌN (nhớ trong localStorage)
       ================================================================= */

    const giaTriHam = (v, ...thamSo) => typeof v === "function" ? v(...thamSo) : v;
    const khoaNho = h => `${cauHinh.tienToNho}${h.khoa}` + (h.mau.nhoTheo ? `:${h.thamSo[h.mau.nhoTheo] ?? ""}` : "");
    function docNho(h) {
        try { return JSON.parse(localStorage.getItem(khoaNho(h))) || {}; } catch (loi) { return {}; }
    }
    function ghiNho(h) {
        const nho = {};
        (h.mau.tuyChon || []).forEach(o => { if (o.nho !== false) nho[o.ten] = h.giaTri[o.ten]; });
        try { localStorage.setItem(khoaNho(h), JSON.stringify(nho)); } catch (loi) { }
    }
    function xoaNho(h) {
        try { localStorage.removeItem(khoaNho(h)); } catch (loi) { }
    }

    /* =================================================================
       6. GIAO DIỆN: CSS, ICON
       ================================================================= */

    let napCss = null;
    // Nạp in-an.css lên đầu <head> (CSS của dự án nạp sau sẽ ghi đè được) nếu trang chưa tự nạp.
    function napGiaoDien() {
        if (napCss) return napCss;
        const can = urlTep(cauHinh.tepCss);
        const boQuery = u => u.replace(/[?#].*$/, "");
        const daCo = [...document.querySelectorAll('link[rel="stylesheet"]')].find(l => boQuery(l.href) === boQuery(can));
        if (daCo) return (napCss = Promise.resolve());
        return (napCss = new Promise(xong => {
            const l = document.createElement("link");
            l.rel = "stylesheet";
            l.href = can;
            l.onload = l.onerror = () => xong();
            document.head.insertBefore(l, document.head.firstChild);
        }));
    }

    const DUONG_ICON = {
        in: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
        tru: '<path d="M5 12h14"/>',
        cong: '<path d="M12 5v14M5 12h14"/>',
        tuyChon: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
        excel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
        dong: '<path d="M18 6 6 18M6 6l12 12"/>',
        loi: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    };
    const icon = (ten, lop = "") => `<svg class="in-an-icon ${lop}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${DUONG_ICON[ten]}</svg>`;

    /* =================================================================
       7. MODAL XEM TRƯỚC
       ================================================================= */

    let modal = null;      // phần tử gốc .in-an
    const phan = {};       // phần tử của modal
    let hienTai = null;    // { khoa, mau, truong, thamSo, duLieu, giaTri, luot, tenTep, dsBan, p }
    let luotMo = 0, luotDung = 0, henGio = 0;
    let tyLe = 1, tuDongVua = false;
    let focusTruoc = null;

    function taoModal() {
        if (modal) return;
        modal = document.createElement("div");
        modal.className = "in-an";
        modal.hidden = true;
        modal.tabIndex = -1;
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-labelledby", "inAnTieuDe");
        modal.innerHTML = `
<div class="in-an-thanh">
    <div class="in-an-ten">
        ${icon("in", "in-an-icon-ten")}
        <span id="inAnTieuDe" class="in-an-tieu-de">Xem trước bản in</span>
        <span class="in-an-so-trang"></span>
    </div>
    <div class="in-an-nhom-nut" role="group" aria-label="Thu phóng">
        <button type="button" class="in-an-nut" data-viec="nho" title="Thu nhỏ" aria-label="Thu nhỏ">${icon("tru")}</button>
        <button type="button" class="in-an-nut in-an-ty-le" data-viec="vua" title="Vừa khung">100%</button>
        <button type="button" class="in-an-nut" data-viec="to" title="Phóng to" aria-label="Phóng to">${icon("cong")}</button>
    </div>
    <button type="button" class="in-an-nut" data-viec="tuy-chon" title="Ẩn/hiện tùy chọn mẫu">${icon("tuyChon")}<span>Tùy chọn</span></button>
    <button type="button" class="in-an-nut in-an-nut-excel" data-viec="excel" title="Tải tệp Excel (.xlsx) theo bản in đang xem" disabled>${icon("excel")}<span>Xuất Excel</span></button>
    <button type="button" class="in-an-nut in-an-nut-chinh" data-viec="in" title="In (Ctrl+P). Chọn &quot;Lưu dưới dạng PDF&quot; để ra tệp PDF" disabled>${icon("in")}<span>In / Lưu PDF</span></button>
    <button type="button" class="in-an-nut" data-viec="dong" title="Đóng (Esc)">${icon("dong")}<span>Đóng</span></button>
</div>
<div class="in-an-bao-loi" role="alert" hidden>
    ${icon("loi")}<span class="in-an-bao-loi-chu"></span>
    <button type="button" class="in-an-nut in-an-nut-tron" data-viec="an-loi" aria-label="Ẩn thông báo">${icon("dong")}</button>
</div>
<div class="in-an-than">
    <div class="in-an-vung">
        <iframe class="in-an-khung" title="Bản xem trước"></iframe>
        <div class="in-an-cho" role="status" aria-live="polite">
            <span class="in-an-xoay" aria-hidden="true"></span>
            ${icon("loi", "in-an-icon-loi")}
            <span class="in-an-thong-bao"></span>
        </div>
    </div>
    <div class="in-an-keo" role="separator" tabindex="0" aria-orientation="vertical" aria-controls="inAnTuyChon"
         aria-label="Độ rộng panel Tùy chọn" title="Kéo để đổi độ rộng (←/→). Bấm đúp: về mặc định"></div>
    <aside id="inAnTuyChon" class="in-an-tuy-chon" aria-label="Tùy chọn mẫu in">
        <div class="in-an-tuy-chon-dau">
            <span>Tùy chọn mẫu</span>
            <button type="button" class="in-an-lien-ket" data-viec="mac-dinh">Khôi phục mặc định</button>
        </div>
        <form autocomplete="off"></form>
    </aside>
</div>`;
        document.body.appendChild(modal);

        const q = s => modal.querySelector(s);
        Object.assign(phan, {
            tieuDe: q("#inAnTieuDe"),
            soTrang: q(".in-an-so-trang"),
            tyLe: q(".in-an-ty-le"),
            nutIn: q('[data-viec="in"]'),
            nutExcel: q('[data-viec="excel"]'),
            nutTuyChon: q('[data-viec="tuy-chon"]'),
            baoLoi: q(".in-an-bao-loi"),
            baoLoiChu: q(".in-an-bao-loi-chu"),
            khung: q(".in-an-khung"),
            cho: q(".in-an-cho"),
            thongBao: q(".in-an-thong-bao"),
            than: q(".in-an-than"),
            keo: q(".in-an-keo"),
            tuyChon: q(".in-an-tuy-chon"),
            form: q(".in-an-tuy-chon form"),
        });
        ganKeoTuyChon();

        // Phần 10 (chạy trong iframe) gọi ngược ra đây qua window.frameElement.inAn.
        phan.khung.inAn = {
            xong: daDungXong,
            loi: (luot, thongDiep) => { if (hienTai && luot === hienTai.luot) datTrangThai("loi", "Lỗi dàn trang: " + thongDiep); },
            in: inBanIn,
            dong: dongModal,
        };

        modal.addEventListener("click", ev => {
            const nut = ev.target.closest("[data-viec]");
            if (nut && !nut.disabled) xuLyViec(nut.dataset.viec);
        });
        phan.form.addEventListener("submit", ev => ev.preventDefault());
        phan.form.addEventListener("input", ev => {
            if (!hienTai || !ev.target.name) return;
            hienTai.giaTri[ev.target.name] = ev.target.value;
            ghiNho(hienTai);
            clearTimeout(henGio);
            henGio = setTimeout(dungBanIn, 400);
        });
        modal.addEventListener("keydown", ev => {
            if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "p") {
                ev.preventDefault();
                inBanIn();
            } else if (ev.key === "Escape") {
                ev.preventDefault();
                dongModal();
            } else if (ev.key === "Tab") {
                giuFocus(ev);
            }
        });
        // Modal khác của trang (vd Bootstrap) bẫy focus bằng focusin trên document — chặn để không bị kéo focus ra.
        modal.addEventListener("focusin", ev => ev.stopPropagation());
        window.addEventListener("resize", () => {
            if (modal.hidden) return;
            apRongTuyChon();
            if (hienTai && tuDongVua) apTyLe();
        });
    }

    /* ---- Kéo dãn panel Tùy chọn ----
       Tay kéo .in-an-keo nằm giữa vùng xem và panel. Độ rộng ghi vào biến --in-an-rong-tuy-chon của modal
       (chưa kéo lần nào thì dùng giá trị CSS, mặc định 300px) và nhớ trong localStorage <tienToNho>rong-tuy-chon.
       Giới hạn: RONG_TUY_CHON.min → 60% vùng thân (tối đa RONG_TUY_CHON.max). Màn hẹp: panel nổi, không kéo. */
    const RONG_TUY_CHON = { min: 220, max: 720, buoc: 16 };
    let rongMuon = null;   // độ rộng người dùng chọn (px), null = mặc định của CSS
    const khoaRong = () => `${cauHinh.tienToNho}rong-tuy-chon`;

    function gioiHanRong(px) {
        const toiDa = Math.max(RONG_TUY_CHON.min, Math.min(RONG_TUY_CHON.max, phan.than.clientWidth * 0.6));
        return Math.round(Math.min(toiDa, Math.max(RONG_TUY_CHON.min, px)));
    }
    // Áp rongMuon (đã giới hạn theo khung hiện tại) — không đổi giá trị đã nhớ khi cửa sổ hẹp lại.
    function apRongTuyChon() {
        if (rongMuon == null) modal.style.removeProperty("--in-an-rong-tuy-chon");
        else modal.style.setProperty("--in-an-rong-tuy-chon", gioiHanRong(rongMuon) + "px");
        phan.keo.setAttribute("aria-valuemin", RONG_TUY_CHON.min);
        phan.keo.setAttribute("aria-valuemax", gioiHanRong(Infinity));
        phan.keo.setAttribute("aria-valuenow", Math.round(phan.tuyChon.getBoundingClientRect().width) || RONG_TUY_CHON.min);
    }
    let henTyLe = 0;
    function doiRongTuyChon(px, nho) {
        rongMuon = px == null ? null : gioiHanRong(px);
        apRongTuyChon();
        if (nho) {
            try {
                if (rongMuon == null) localStorage.removeItem(khoaRong());
                else localStorage.setItem(khoaRong(), String(rongMuon));
            } catch (loi) { }
        }
        // Vùng xem đổi bề ngang → tính lại "vừa khung" (gộp theo khung hình khi đang kéo).
        if (tuDongVua && !henTyLe) henTyLe = requestAnimationFrame(() => { henTyLe = 0; apTyLe(); });
    }
    function docRongDaNho() {
        try {
            const v = parseInt(localStorage.getItem(khoaRong()), 10);
            rongMuon = v > 0 ? v : null;
        } catch (loi) { rongMuon = null; }
    }

    function ganKeoTuyChon() {
        const keo = phan.keo;
        let batDau = null;   // { x, rong, id }
        const ketThuc = () => {
            if (!batDau) return;
            const id = batDau.id;
            batDau = null;   // trước khi nhả: nhả capture phát lostpointercapture → gọi lại hàm này
            if (keo.hasPointerCapture(id)) keo.releasePointerCapture(id);
            modal.classList.remove("dang-keo");
            doiRongTuyChon(rongMuon, true);
        };
        keo.addEventListener("pointerdown", ev => {
            if (ev.button !== 0) return;
            ev.preventDefault();
            batDau = { x: ev.clientX, rong: phan.tuyChon.getBoundingClientRect().width, id: ev.pointerId };
            try { keo.setPointerCapture(ev.pointerId); } catch (loi) { }
            modal.classList.add("dang-keo");   // CSS tắt chuột của iframe để không "nuốt" thao tác kéo
            keo.focus({ preventScroll: true });
        });
        // Panel ở bên phải: kéo sang trái = rộng ra.
        keo.addEventListener("pointermove", ev => {
            if (batDau) doiRongTuyChon(batDau.rong + (batDau.x - ev.clientX), false);
        });
        keo.addEventListener("pointerup", ketThuc);
        keo.addEventListener("pointercancel", ketThuc);
        keo.addEventListener("lostpointercapture", ketThuc);
        keo.addEventListener("dblclick", () => doiRongTuyChon(null, true));
        keo.addEventListener("keydown", ev => {
            const hienTaiPx = phan.tuyChon.getBoundingClientRect().width;
            const buoc = ev.shiftKey ? RONG_TUY_CHON.buoc * 4 : RONG_TUY_CHON.buoc;
            let moi = null;
            if (ev.key === "ArrowLeft") moi = hienTaiPx + buoc;
            else if (ev.key === "ArrowRight") moi = hienTaiPx - buoc;
            else if (ev.key === "Home") moi = RONG_TUY_CHON.min;
            else if (ev.key === "End") moi = Infinity;
            else return;
            ev.preventDefault();
            doiRongTuyChon(moi, true);
        });
    }

    // Tab / Shift+Tab chỉ đi vòng trong modal.
    function giuFocus(ev) {
        const ds = [...modal.querySelectorAll("button, input, select, textarea, iframe")]
            .filter(el => !el.disabled && el.offsetParent !== null);
        if (!ds.length) return;
        const dau = ds[0], cuoi = ds[ds.length - 1];
        if (ev.shiftKey && (document.activeElement === dau || document.activeElement === modal)) {
            ev.preventDefault();
            cuoi.focus();
        } else if (!ev.shiftKey && document.activeElement === cuoi) {
            ev.preventDefault();
            dau.focus();
        }
    }

    function moModal() {
        if (!modal.hidden) return;
        focusTruoc = document.activeElement;
        modal.hidden = false;
        document.documentElement.classList.add("in-an-khoa-cuon");
        docRongDaNho();
        apRongTuyChon();
        modal.focus();
    }

    function dongModal() {
        if (!modal || modal.hidden) return;
        luotMo++;
        clearTimeout(henGio);
        hienTai = null;
        phan.khung.srcdoc = "";
        modal.hidden = true;
        document.documentElement.classList.remove("in-an-khoa-cuon");
        if (focusTruoc && typeof focusTruoc.focus === "function" && document.contains(focusTruoc)) focusTruoc.focus();
        focusTruoc = null;
    }

    function xuLyViec(viec) {
        switch (viec) {
            case "in": inBanIn(); break;
            case "excel": xuatExcel(); break;
            case "dong": dongModal(); break;
            case "an-loi": anLoi(); break;
            case "nho": tuDongVua = false; tyLe = Math.max(0.3, Math.round((tyLe - 0.1) * 10) / 10); apTyLe(); break;
            case "to": tuDongVua = false; tyLe = Math.min(3, Math.round((tyLe + 0.1) * 10) / 10); apTyLe(); break;
            case "vua": tuDongVua = true; apTyLe(); break;
            case "tuy-chon": modal.classList.toggle("an-tuy-chon"); apTyLe(); break;
            case "mac-dinh":
                if (!hienTai) return;
                xoaNho(hienTai);
                dungTuyChon();
                dungBanIn();
                break;
        }
    }

    // kieu: "cho" (màn chờ + thông điệp) | "loi" | "xong" (ẩn lớp phủ)
    function datTrangThai(kieu, thongDiep = "") {
        phan.cho.hidden = kieu === "xong";
        phan.cho.classList.toggle("loi", kieu === "loi");
        phan.thongBao.textContent = thongDiep;
        if (kieu !== "xong") phan.nutIn.disabled = true;
        if (kieu === "loi") baoNgoai(thongDiep);
    }

    // Lỗi không chặn bản xem trước (vd xuất Excel hỏng): thanh báo dưới thanh công cụ.
    function baoLoi(thongDiep, loi) {
        phan.baoLoiChu.textContent = thongDiep;
        phan.baoLoi.hidden = false;
        baoNgoai(thongDiep, loi);
    }
    function anLoi() { phan.baoLoi.hidden = true; }
    function baoNgoai(thongDiep, loi) {
        if (typeof cauHinh.khiLoi === "function") {
            try { cauHinh.khiLoi(thongDiep, loi); } catch (x) { console.error(x); }
        }
    }

    async function xemTruoc(khoa, thamSo = {}) {
        taoModal();
        const luot = ++luotMo;
        // Đặt lại trạng thái NGAY (trước mọi await) để nút của bản trước không bấm được nữa.
        clearTimeout(henGio);
        hienTai = null;
        // Mở ra ở 100% (màn hẹp: vừa khung để thấy cả bề ngang trang); nút giữa thanh thu phóng = "Vừa khung".
        const manHep = window.matchMedia("(max-width: 767.98px)").matches;
        tuDongVua = manHep;
        tyLe = 1;
        phan.khung.srcdoc = "";
        phan.tieuDe.textContent = "Xem trước bản in";
        phan.soTrang.textContent = "";
        modal.classList.remove("co-tuy-chon");
        anLoi();
        phan.nutExcel.disabled = true;
        phan.nutExcel.hidden = !cauHinh.excel;
        // Màn hẹp: panel Tùy chọn nổi đè lên bản in nên mặc định ẩn.
        modal.classList.toggle("an-tuy-chon", manHep);
        datTrangThai("cho", "Đang tải mẫu in…");
        await napGiaoDien(); // lần đầu: chờ CSS để modal không hiện khi chưa có kiểu
        if (luot !== luotMo) return;
        moModal();

        try {
            const mau = await layMau(khoa);
            phan.nutExcel.hidden = !cauHinh.excel || mau.excel === false;
            let duLieu;
            if (mau.taiDuLieu) {
                datTrangThai("cho", "Đang lấy dữ liệu…");
                duLieu = await mau.taiDuLieu(thamSo);
                if (duLieu == null) throw new Error("Không lấy được dữ liệu để in. Vui lòng thử lại.");
            }
            if (luot !== luotMo) return; // đã đóng hoặc mở mẫu khác trong lúc chờ
            hienTai = { khoa, mau, truong: dsTruong[khoa.split("/")[0]] || {}, thamSo, duLieu };
            dungTuyChon();
            dungBanIn();
        } catch (loi) {
            if (luot !== luotMo) return;
            console.error(loi);
            datTrangThai("loi", loi.message || "Có lỗi khi dựng bản in.");
        }
    }

    // Giá trị đầu: thamSo của màn hình → giá trị đã nhớ → macDinh(thamSo, duLieu, truong).
    function dungTuyChon() {
        const h = hienTai;
        const ds = h.mau.tuyChon || [];
        const nho = docNho(h);
        h.giaTri = {};
        ds.forEach(o => {
            let v = h.thamSo[o.ten];
            if (v == null && o.nho !== false) v = nho[o.ten];
            if (v == null) v = giaTriHam(o.macDinh, h.thamSo, h.duLieu, h.truong);
            if (v == null) v = "";
            h.giaTri[o.ten] = o.kieu === "date" ? ngayIso(v) : v;
        });
        phan.form.innerHTML = ds.map(o => oNhap(o, h.giaTri[o.ten])).join("");
        modal.classList.toggle("co-tuy-chon", ds.length > 0);
        phan.nutTuyChon.hidden = !ds.length;
    }

    function oNhap(o, v) {
        const id = "inAn_" + o.ten;
        let o_nhap;
        if (o.kieu === "textarea") {
            o_nhap = html`<textarea id="${id}" name="${o.ten}" class="in-an-o" rows="${o.soDong || 3}">${v}</textarea>`;
        } else if (o.kieu === "select") {
            o_nhap = html`<select id="${id}" name="${o.ten}" class="in-an-o">${(o.luaChon || []).map(l => {
                const [gt, nhan] = Array.isArray(l) ? l : [l, l];
                return html`<option value="${gt}"${String(gt) === String(v) ? raw(" selected") : ""}>${nhan}</option>`;
            })}</select>`;
        } else {
            o_nhap = html`<input id="${id}" name="${o.ten}" class="in-an-o" type="${o.kieu || "text"}" value="${v}">`;
        }
        return html`<div class="in-an-truong">
    <label class="in-an-nhan" for="${id}">${o.nhan}</label>
    ${o_nhap}
    ${o.goiY ? html`<div class="in-an-goi-y">${o.goiY}</div>` : ""}
</div>`;
    }

    /* =================================================================
       8. DỰNG BẢN IN, THU PHÓNG, IN
       ================================================================= */

    // @page của từng lần dựng: khổ giấy, lề và số trang ở giữa phía trên (từ trang 2 — NĐ 30).
    // Gộp vào MỘT rule @page: Paged.js gộp hai rule @page cùng khai size thì giữ sai khổ.
    // Số trang dùng bộ đếm riêng so-trang (phần 10 ghi cho từng trang, đánh lại từ 1 mỗi bản), không
    // dùng counter(page): khi in, Chrome bỏ qua counter-reset của "page" → số lệch.
    const cssTrang = mau => `@page {
    size: ${mau.khoGiay || "A4"};
    margin: ${mau.le || LE_MAC_DINH};
    @top-center { content: counter(so-trang); font-family: "Times New Roman", Times, serif; font-size: 13pt; vertical-align: middle; }
}
@page :first { @top-center { content: none; } }`;

    function dungBanIn() {
        const h = hienTai;
        if (!h) return;
        const p = Object.assign({}, h.thamSo, h.giaTri);
        let dsBan;
        try {
            const kq = h.mau.mau(h.duLieu, p, taoTroGiup(h.truong));
            dsBan = Array.isArray(kq) ? kq : [kq];
        } catch (loi) {
            console.error(loi);
            phan.nutExcel.disabled = true;
            datTrangThai("loi", "Mẫu in bị lỗi: " + loi.message);
            return;
        }
        const tieuDe = giaTriHam(h.mau.tieuDe, p) || h.khoa;
        h.tenTep = tieuDe;
        h.soBan = dsBan.length;
        h.dsBan = dsBan;
        h.p = p;
        h.luot = ++luotDung;
        // Excel dựng thẳng từ HTML các bản, không chờ Paged.js chia trang.
        phan.nutExcel.disabled = false;
        phan.tieuDe.textContent = tieuDe;
        datTrangThai("cho", "Đang dàn trang…");

        // Giữ vị trí cuộn khi dựng lại do đổi tùy chọn.
        const docCu = phan.khung.contentDocument;
        const cuon = docCu && docCu.scrollingElement;
        h.tyLeCuon = cuon && cuon.scrollHeight > cuon.clientHeight ? cuon.scrollTop / (cuon.scrollHeight - cuon.clientHeight) : 0;

        // in-an.js phải nạp TRƯỚC Paged.js: Paged.js đọc window.PagedConfig ngay khi nạp.
        phan.khung.srcdoc = `<!doctype html>
<html lang="vi" class="in-an-ban-in" data-in-an-khung data-luot="${h.luot}">
<head>
<meta charset="utf-8">
<title>${e(h.tenTep)}</title>
<link rel="stylesheet" href="${urlTep(cauHinh.tepCss)}">
<style>${cssTrang(h.mau)}${h.mau.css || ""}</style>
<style media="screen">
html { background: #5f6368; }
body { margin: 0; }
.pagedjs_pages { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 24px 16px; zoom: var(--ty-le, 1); }
.pagedjs_page { flex: none; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3), 0 6px 18px rgba(0,0,0,.25); }
</style>
</head>
<body>
${dsBan.map(b => `<section class="ban-in"><div class="dau-ban"></div>${b}</section>`).join("\n")}
<script src="${e(tepNay)}"></script>
<script src="${e(urlTep(cauHinh.pagedJs))}"></script>
</body>
</html>`;
    }

    function daDungXong(luot, tongTrang) {
        const h = hienTai;
        if (!h || luot !== h.luot) return;
        phan.soTrang.textContent = (h.soBan > 1 ? `· ${h.soBan} bản ` : "") + `· ${tongTrang} trang`;
        apTyLe();
        const cuon = phan.khung.contentDocument.scrollingElement;
        if (cuon && h.tyLeCuon) cuon.scrollTop = h.tyLeCuon * (cuon.scrollHeight - cuon.clientHeight);
        datTrangThai("xong");
        phan.nutIn.disabled = false;
    }

    function apTyLe() {
        if (!hienTai) return;
        if (tuDongVua) {
            const [ten, huong] = String(hienTai.mau.khoGiay || "A4").trim().split(/\s+/);
            const [rong, cao] = KHO_GIAY[ten.toUpperCase()] || KHO_GIAY.A4;
            const rongTrang = (/landscape/i.test(huong || "") ? cao : rong) * PX_MOI_MM;
            const rongVung = phan.khung.clientWidth - 32 - 20; // padding 2 bên + thanh cuộn
            tyLe = Math.max(0.3, Math.min(1.25, Math.floor(rongVung / rongTrang * 100) / 100));
        }
        const doc = phan.khung.contentDocument;
        if (doc && doc.documentElement) doc.documentElement.style.setProperty("--ty-le", tyLe);
        phan.tyLe.textContent = Math.round(tyLe * 100) + "%";
    }

    function inBanIn() {
        if (!hienTai || phan.nutIn.disabled) return;
        const w = phan.khung.contentWindow;
        // Trình duyệt lấy tiêu đề trang làm tên tệp khi "Lưu dưới dạng PDF".
        const tieuDeCu = document.title;
        w.addEventListener("afterprint", () => { document.title = tieuDeCu; }, { once: true });
        document.title = hienTai.tenTep;
        w.focus();
        w.print();
    }

    // Nút "Xuất Excel": tải .xlsx dựng từ bản in đang xem (ExcelJS nạp khi bấm lần đầu).
    async function xuatExcel() {
        const h = hienTai;
        if (!h || !h.dsBan || phan.nutExcel.disabled) return;
        const nut = phan.nutExcel;
        const noiDungNut = nut.innerHTML;
        nut.disabled = true;
        nut.innerHTML = '<span class="in-an-xoay in-an-xoay-nho" aria-hidden="true"></span><span>Đang xuất…</span>';
        anLoi();
        try {
            let dsBan = h.dsBan;
            if (typeof h.mau.excel === "function") {
                const kq = h.mau.excel(h.duLieu, h.p, taoTroGiup(h.truong));
                dsBan = Array.isArray(kq) ? kq : [kq];
            }
            await ghiExcel({
                dsBan: dsBan.map(String),
                css: h.mau.css || "",
                khoGiay: h.mau.khoGiay || "A4",
                le: h.mau.le || LE_MAC_DINH,
                tieuDe: h.tenTep,
            });
        } catch (loi) {
            console.error(loi);
            if (hienTai === h) baoLoi(loi.message || "Không xuất được tệp Excel.", loi);
        } finally {
            nut.innerHTML = noiDungNut;
            // Trong lúc xuất có thể đã đóng modal / mở mẫu khác.
            nut.disabled = !(hienTai && hienTai.dsBan);
        }
    }

    /* =================================================================
       9. XUẤT EXCEL — chuyển bản in (HTML của mẫu) sang tệp .xlsx

       Dựng lại các bản trong một iframe ẩn rộng đúng bằng vùng chữ của trang (khổ giấy − lề), cùng
       in-an.css + CSS của mẫu, rồi đọc bố cục thật:
         - Cột Excel = mép trái/phải của các ô bảng (gộp mép gần nhau < 3mm), độ rộng theo mm thật.
         - Mỗi dòng bảng / mỗi khối chữ (p, div…) = một dòng Excel; khối chữ gộp ô theo bề ngang của nó.
         - Chiều cao dòng, cỡ/kiểu chữ, căn lề, viền ô, gộp ô (colspan/rowspan) lấy từ kiểu đã tính.
         - Khoảng cách giữa các khối dồn vào chiều cao dòng trước (hoặc thêm dòng trống sau bảng kẻ).
       Nhiều bản → cùng một sheet, ngắt trang giữa các bản. Một bản có bảng dữ liệu → lặp dòng tiêu đề
       bảng khi in. Mẫu muốn Excel khác bản in thì khai excel: (duLieu, p, h) => html.
       ================================================================= */

    const MA_GIAY_EXCEL = { A3: 8, A4: 9, A5: 11 };
    const PT_MOI_PX = 0.75;
    const DUNG_SAI_MEP = 3 * PX_MOI_MM;   // mép cột cách nhau dưới 3mm coi là một
    const CAO_TOI_DA = 409;               // pt — giới hạn chiều cao dòng của Excel
    const HE_SO_CAO = 0.97;               // chừa chỗ cho sai số dàn trang của Excel / máy in

    function taiExcelJS() {
        if (goc.ExcelJS) return Promise.resolve();
        return napScript(urlTep(cauHinh.excelJs), "thư viện xuất Excel (ExcelJS)");
    }

    /* ---- Khổ giấy, lề ---- */

    function doiMm(v) {
        const k = /^(-?[\d.]+)\s*(mm|cm|in|pt|px)?$/i.exec(String(v).trim());
        if (!k) return 0;
        const so = parseFloat(k[1]);
        switch ((k[2] || "mm").toLowerCase()) {
            case "cm": return so * 10;
            case "in": return so * 25.4;
            case "pt": return so * 25.4 / 72;
            case "px": return so / PX_MOI_MM;
            default: return so;
        }
    }
    // Viết tắt kiểu CSS: 1–4 giá trị (trên phải dưới trái).
    function tachLe(le) {
        const g = String(le).trim().split(/\s+/).map(doiMm);
        const [tren, phai = tren, duoi = tren, trai = phai] = g;
        return { tren, phai, duoi, trai };
    }
    function tachKhoGiay(khoGiay) {
        const [ten, huong] = String(khoGiay || "A4").trim().split(/\s+/);
        const ma = (ten || "A4").toUpperCase();
        const [rong, cao] = KHO_GIAY[ma] || KHO_GIAY.A4;
        const ngang = /landscape/i.test(huong || "");
        return { ma: KHO_GIAY[ma] ? ma : "A4", ngang, rong: ngang ? cao : rong };
    }

    /* ---- Dựng bản trong iframe ẩn ---- */

    function dungKhungExcel(o, rongPx) {
        return new Promise((xong, loi) => {
            const khung = document.createElement("iframe");
            khung.setAttribute("aria-hidden", "true");
            khung.tabIndex = -1;
            khung.style.cssText = `position:fixed;left:-20000px;top:0;width:${rongPx}px;height:200px;border:0;opacity:0;pointer-events:none`;
            const het = setTimeout(() => loi(new Error("Dựng bản in để xuất Excel quá lâu.")), 30000);
            khung.onload = async () => {
                clearTimeout(het);
                try { await khung.contentDocument.fonts.ready; } catch (x) { }
                xong(khung);
            };
            khung.srcdoc = `<!doctype html>
<html lang="vi" class="in-an-ban-in"><head><meta charset="utf-8">
<link rel="stylesheet" href="${e(urlTep(cauHinh.tepCss))}">
<style>html{overflow:hidden}body{margin:0;width:${rongPx}px}${o.css || ""}</style>
</head><body>
${o.dsBan.map(b => `<section class="ban-in">${b}</section>`).join("\n")}
</body></html>`;
            document.body.appendChild(khung);
        });
    }

    /* ---- Đọc nội dung chữ (rich text) ---- */

    const laInline = d => /^inline/.test(d) || d === "contents" || d === "table-cell";
    const anDi = cs => cs.display === "none";

    function mauArgb(css) {
        const k = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/.exec(css || "");
        if (!k) return null;
        if (k[4] !== undefined && parseFloat(k[4]) === 0) return null;
        return "FF" + [k[1], k[2], k[3]].map(n => (+n).toString(16).padStart(2, "0")).join("").toUpperCase();
    }

    function kieuChu(cs, gachChan) {
        const ten = (cs.fontFamily.split(",")[0] || "Times New Roman").trim().replace(/^["']|["']$/g, "");
        const f = {
            name: ten,
            size: Math.round(parseFloat(cs.fontSize) * PT_MOI_PX * 2) / 2,
        };
        if (parseInt(cs.fontWeight, 10) >= 600) f.bold = true;
        if (cs.fontStyle === "italic" || cs.fontStyle === "oblique") f.italic = true;
        if (gachChan) f.underline = true;
        const mau = mauArgb(cs.color);
        if (mau && mau !== "FF000000") f.color = { argb: mau };
        return f;
    }

    function bienChu(t, cs) {
        switch (cs.textTransform) {
            case "uppercase": return t.toLocaleUpperCase("vi");
            case "lowercase": return t.toLocaleLowerCase("vi");
            case "capitalize": return t.replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toLocaleUpperCase("vi"));
            default: return t;
        }
    }

    const coVienDuoi = cs => cs.borderBottomStyle !== "none" && cs.borderBottomStyle !== "hidden" && parseFloat(cs.borderBottomWidth) > 0;
    const doCaoDong = cs => {
        const lh = parseFloat(cs.lineHeight);
        return isNaN(lh) ? parseFloat(cs.fontSize) * 1.35 : lh;
    };

    // Trả { chu: "…", runs: [{ text, font }] } — xuống dòng theo <br> và ranh giới khối;
    // khoảng trống dọc lớn giữa hai khối (vd chỗ ký) thành thêm dòng trống.
    function docNoiDung(gocNut) {
        const win = gocNut.ownerDocument.defaultView;
        const ds = [];          // { t, f } | { nl }
        let cho = 0, daCo = false, dayTruoc = null;

        function themChu(t, f) {
            if (!t) return;
            // Khoảng trắng thuần (thụt lề HTML giữa các thẻ) không được "tiêu" lần xuống dòng đang chờ.
            if (!/[^ ]/.test(t)) {
                if (!cho) ds.push({ t, f });
                return;
            }
            if (daCo && cho) ds.push({ nl: cho });
            cho = 0;
            ds.push({ t, f });
            if (/\S| /.test(t)) daCo = true;
        }

        function di(nut, gachChan) {
            for (const c of nut.childNodes) {
                if (c.nodeType === 3) {
                    const cs = win.getComputedStyle(c.parentElement);
                    let t = c.nodeValue;
                    if (!/^pre/.test(cs.whiteSpace)) t = t.replace(/[ \t\r\n\f]+/g, " ");
                    if (!daCo && !t.trim()) continue;
                    themChu(bienChu(t, cs), kieuChu(cs, gachChan || /underline/.test(cs.textDecorationLine)));
                    continue;
                }
                if (c.nodeType !== 1) continue;
                const cs = win.getComputedStyle(c);
                if (anDi(cs)) continue;
                if (c.tagName === "BR") { if (daCo) cho++; continue; }
                const gach = gachChan || /underline/.test(cs.textDecorationLine);
                if (laInline(cs.display)) {
                    if (cs.display === "table-cell" && daCo) themChu(" ", kieuChu(cs, false));
                    // Gạch chân bằng border-bottom của phần tử inline (vd tiêu ngữ) → chữ gạch chân.
                    di(c, gach || (cs.display !== "table-cell" && coVienDuoi(cs)));
                    continue;
                }
                // Khối: xuống dòng; khoảng cách dọc so với khối trước quy ra số dòng trống.
                const r = c.getBoundingClientRect();
                if (daCo) {
                    const gap = dayTruoc == null ? 0 : r.top - dayTruoc;
                    const them = Math.max(0, Math.round(gap / doCaoDong(cs) - 0.3));
                    cho = Math.max(cho, 1 + them);
                }
                di(c, gach);
                dayTruoc = r.bottom;
                if (daCo) cho = Math.max(cho, 1);
            }
        }
        di(gocNut, false);

        // Cắt khoảng trắng đầu/cuối dòng và khoảng trắng đôi ở chỗ nối hai đoạn.
        const runs = [];
        for (let i = 0; i < ds.length; i++) {
            const x = ds[i];
            if (x.nl) {
                if (runs.length) runs[runs.length - 1].text = runs[runs.length - 1].text.replace(/ +$/, "") + "\n".repeat(x.nl);
                continue;
            }
            let t = x.t;
            const truoc = runs[runs.length - 1];
            if (!truoc || /\n$/.test(truoc.text) || / $/.test(truoc.text)) t = t.replace(/^ +/, "");
            if (!t) continue;
            if (truoc && JSON.stringify(truoc.font) === JSON.stringify(x.f)) truoc.text += t;
            else runs.push({ text: t, font: x.f });
        }
        if (runs.length) runs[runs.length - 1].text = runs[runs.length - 1].text.replace(/[ \n]+$/, "");
        runs.forEach(r => { r.text = r.text.replace(/ /g, " "); }); // NBSP (vd &nbsp; chỗ trống) → dấu cách
        const sach = runs.filter(r => r.text);
        return { chu: sach.map(r => r.text).join(""), runs: sach };
    }

    // Phần tử thật sự chứa chữ (đi xuống khi chỉ có một con duy nhất) — để lấy căn lề, vd td > .chu-ky.
    function phanTuChinh(el) {
        const win = el.ownerDocument.defaultView;
        for (; ;) {
            const con = [...el.children].filter(c => !anDi(win.getComputedStyle(c)) && (c.textContent.trim() || c.children.length));
            const coChuRieng = [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
            if (con.length !== 1 || coChuRieng || con[0].tagName === "TABLE") return el;
            el = con[0];
        }
    }

    /* ---- Tách bản thành các dòng ---- */

    function kieuVien(cs, canh) {
        const kieu = cs[`border${canh}Style`], rong = parseFloat(cs[`border${canh}Width`]);
        if (kieu === "none" || kieu === "hidden" || !(rong > 0)) return null;
        const style = kieu === "dotted" ? "dotted" : kieu === "dashed" ? "dashed" : kieu === "double" ? "double" : rong >= 2.5 ? "medium" : "thin";
        return { style, color: { argb: mauArgb(cs[`border${canh}Color`]) || "FF000000" } };
    }
    function vienCua(cs) {
        const v = {};
        [["Top", "top"], ["Right", "right"], ["Bottom", "bottom"], ["Left", "left"]].forEach(([c, k]) => {
            const x = kieuVien(cs, c);
            if (x) v[k] = x;
        });
        return Object.keys(v).length ? v : null;
    }

    function canhNgang(cs) {
        switch (cs.textAlign) {
            case "center": case "-webkit-center": return "center";
            case "right": case "end": case "-webkit-right": return "right";
            case "justify": return "justify";
            default: return "left";
        }
    }

    // Một bản → { hang: [{ top, bottom, coVien, tieuDeBang, o: [...] }], mep: [{ x, uuTien }] }
    function tachBan(sec) {
        const win = sec.ownerDocument.defaultView;
        const khung = sec.getBoundingClientRect();
        const hang = [], mep = [];
        const x = v => v - khung.left, y = v => v - khung.top;

        function oTu(el, r, cs, them) {
            const chinh = phanTuChinh(el);
            const csChinh = chinh === el ? cs : win.getComputedStyle(chinh);
            return Object.assign({
                x1: x(r.left), x2: x(r.right),
                noiDung: docNoiDung(el),
                ngang: canhNgang(csChinh),
                doc: "top",
                vien: null, nen: null,
            }, them);
        }

        function hangKhoi(el, cs) {
            const r = el.getBoundingClientRect();
            if (r.height <= 0 || r.width <= 0) return;
            const o = oTu(el, r, cs, {});
            const vien = vienCua(cs);
            if (!o.noiDung.chu) {
                // Khối trống chỉ giữ khi có kẻ (dòng kẻ chấm điền tay, gạch ngắn) — không góp mép cột.
                if (!vien) return;
                o.vien = vien;
                o.trangTri = true;
            } else {
                o.nen = mauArgb(cs.backgroundColor);
                if (vien) o.vien = vien;
            }
            hang.push({ top: y(r.top), bottom: y(r.bottom), coVien: false, o: [o] });
        }

        function hangBang(bang) {
            const laBangDuLieu = bang.classList.contains("bang");
            const dsTr = [...bang.rows].filter(tr => !anDi(win.getComputedStyle(tr)));
            const hangCuaTr = dsTr.map(tr => {
                const r = tr.getBoundingClientRect();
                return {
                    top: y(r.top), bottom: y(r.bottom), coVien: false, o: [],
                    tieuDeBang: laBangDuLieu && tr.parentElement.tagName === "THEAD",
                };
            });
            dsTr.forEach((tr, i) => {
                const h = hangCuaTr[i];
                for (const td of tr.cells) {
                    const cs = win.getComputedStyle(td);
                    if (anDi(cs)) continue;
                    const r = td.getBoundingClientRect();
                    if (r.width <= 0) continue;
                    const o = oTu(td, r, cs, {
                        doc: cs.verticalAlign === "middle" ? "middle" : cs.verticalAlign === "bottom" ? "bottom" : "top",
                        den: hangCuaTr[Math.min(dsTr.length - 1, i + Math.max(1, td.rowSpan) - 1)],
                        laO: true,
                        vien: vienCua(cs),
                        nen: mauArgb(cs.backgroundColor),
                    });
                    if (o.vien) h.coVien = true;
                    mep.push({ x: o.x1, uuTien: laBangDuLieu ? 2 : 1 }, { x: o.x2, uuTien: laBangDuLieu ? 2 : 1 });
                    h.o.push(o);
                }
            });
            hangCuaTr.forEach(h => hang.push(h));
        }

        function di(el) {
            for (const c of el.children) {
                const cs = win.getComputedStyle(c);
                if (anDi(cs)) continue;
                if (c.tagName === "TABLE") { hangBang(c); continue; }
                const coKhoiCon = [...c.children].some(k => {
                    const d = win.getComputedStyle(k).display;
                    return d !== "none" && !laInline(d);
                });
                const coChuRieng = [...c.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim());
                if (coKhoiCon && !coChuRieng) di(c);
                else hangKhoi(c, cs);
            }
        }
        di(sec);
        return { hang, mep, rong: khung.width };
    }

    /* ---- Lưới cột ---- */

    // Gom mép gần nhau thành một cột; đại diện là mép của bảng dữ liệu (ưu tiên cao) nếu có.
    function dungLuoi(dsMep, rong) {
        const ds = dsMep.concat([{ x: 0, uuTien: 3 }, { x: rong, uuTien: 3 }])
            .filter(m => m.x >= -1 && m.x <= rong + 1)
            .sort((a, b) => a.x - b.x);
        const cum = [];
        ds.forEach(m => {
            const c = cum[cum.length - 1];
            if (c && m.x - c.dau <= DUNG_SAI_MEP) c.ds.push(m);
            else cum.push({ dau: m.x, ds: [m] });
        });
        return cum.map(c => {
            const max = Math.max(...c.ds.map(m => m.uuTien));
            const chon = c.ds.filter(m => m.uuTien === max);
            return chon.reduce((s, m) => s + m.x, 0) / chon.length;
        });
    }
    function ganNhat(luoi, v) {
        let iMin = 0;
        luoi.forEach((m, i) => { if (Math.abs(m - v) < Math.abs(luoi[iMin] - v)) iMin = i; });
        return iMin;
    }

    /* ---- Ghi sheet ---- */

    const soNguyen = /^-?(0|[1-9]\d{0,14})$/;

    function giaTriO(nd, laO) {
        if (!nd.runs.length) return { value: null, font: null };
        const font = nd.runs[0].font;
        const dongNhat = nd.runs.every(r => JSON.stringify(r.font) === JSON.stringify(font));
        if (dongNhat) {
            const v = laO && soNguyen.test(nd.chu) ? Number(nd.chu) : nd.chu;
            return { value: v, font };
        }
        return { value: { richText: nd.runs.map(r => ({ text: r.text, font: r.font })) }, font };
    }

    function ghiSheet(ws, dsBan, luoi) {
        const daDung = new Set();
        let r = 0;
        let tieuDeBang = null;

        dsBan.forEach((ban, iBan) => {
            if (iBan > 0 && r > 0) ws.getRow(r).addPageBreak();
            let truoc = null, dayTruoc = null;
            ban.hang.forEach(h => {
                const gap = dayTruoc == null ? 0 : h.top - dayTruoc;
                if (gap > 2 && truoc) {
                    if (truoc.coVien) {
                        r++;
                        ws.getRow(r).height = Math.max(3, gap * PT_MOI_PX);
                    } else {
                        truoc.dong.height = Math.min(CAO_TOI_DA, truoc.dong.height + gap * PT_MOI_PX);
                    }
                }
                r++;
                h.r = r;
                const dong = ws.getRow(r);
                // Chiều cao theo trình duyệt, bớt 3%: Excel giãn dòng hẹp hơn CSS (line-height 1.3–1.35) nên
                // chữ không bị cắt, còn trang in sát mép (vd biên bản) không bị đẩy chữ ký sang trang sau.
                dong.height = Math.min(CAO_TOI_DA, Math.max(3, (h.bottom - h.top) * PT_MOI_PX * HE_SO_CAO));
                h.dong = dong;
                if (h.tieuDeBang && dsBan.length === 1) {
                    if (!tieuDeBang) tieuDeBang = [r, r];
                    else if (tieuDeBang[1] === r - 1) tieuDeBang[1] = r;
                }
                truoc = h;
                dayTruoc = h.bottom;
            });

            ban.hang.forEach(h => h.o.forEach(o => {
                let c1 = ganNhat(luoi, o.x1), c2 = ganNhat(luoi, o.x2);
                if (o.trangTri && (c2 <= c1 || (luoi[c2] - luoi[c1]) > 1.5 * (o.x2 - o.x1) + DUNG_SAI_MEP)) return;
                if (c2 <= c1) {
                    if (c1 < luoi.length - 1) c2 = c1 + 1;
                    else c1 = c2 - 1;
                }
                ghiO(ws, daDung, o, h.r, (o.den || h).r, c1 + 1, c2);
            }));
        });

        if (tieuDeBang) ws.pageSetup.printTitlesRow = `${tieuDeBang[0]}:${tieuDeBang[1]}`;
    }

    function ghiO(ws, daDung, o, r1, r2, c1, c2) {
        for (let r = r1; r <= r2; r++)
            for (let c = c1; c <= c2; c++)
                if (daDung.has(r + ":" + c)) return; // chồng ô đã ghi — bỏ qua thay vì làm hỏng tệp
        for (let r = r1; r <= r2; r++)
            for (let c = c1; c <= c2; c++) daDung.add(r + ":" + c);

        const o1 = ws.getCell(r1, c1);
        const { value, font } = giaTriO(o.noiDung, o.laO);
        if (value != null) o1.value = value;
        if (font) o1.font = font;
        o1.alignment = { horizontal: o.ngang, vertical: o.doc, wrapText: true };
        if (r2 > r1 || c2 > c1) ws.mergeCells(r1, c1, r2, c2);

        if (o.nen) o1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: o.nen } };
        if (o.vien) {
            // Ô gộp: kẻ viền cho từng ô nằm ở mép vùng gộp.
            for (let r = r1; r <= r2; r++) {
                for (let c = c1; c <= c2; c++) {
                    const v = {};
                    if (r === r1 && o.vien.top) v.top = o.vien.top;
                    if (r === r2 && o.vien.bottom) v.bottom = o.vien.bottom;
                    if (c === c1 && o.vien.left) v.left = o.vien.left;
                    if (c === c2 && o.vien.right) v.right = o.vien.right;
                    if (Object.keys(v).length) ws.getCell(r, c).border = v;
                }
            }
        }
    }

    /* ---- Ghi tệp ---- */

    function tenSheet(s) {
        let t = String(s || "").replace(/[\[\]:*?/\\]/g, " ").replace(/\s+/g, " ").trim();
        // Excel giới hạn 31 ký tự: cắt ở ranh giới từ, bỏ dấu nối thừa ở cuối.
        if (t.length > 31) t = t.slice(0, 32).replace(/\s+\S*$/, "").replace(/[\s\-–]+$/, "");
        return t.slice(0, 31) || "Ban in";
    }
    function tenTepExcel(s) {
        const t = String(s || "").replace(/[\\/:*?"<>|]/g, "-").replace(/\s+/g, " ").trim() || "Ban in";
        return /\.xlsx$/i.test(t) ? t : t + ".xlsx";
    }

    function taiVe(buf, ten) {
        const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = ten;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }

    // o: { dsBan: [html], css, khoGiay, le, tieuDe }
    async function ghiExcel(o) {
        if (!o.dsBan || !o.dsBan.length) throw new Error("Không có nội dung để xuất Excel.");
        const giay = tachKhoGiay(o.khoGiay);
        const le = tachLe(o.le);
        const [, khung] = await Promise.all([
            taiExcelJS(),
            dungKhungExcel(o, Math.round((giay.rong - le.trai - le.phai) * PX_MOI_MM)),
        ]);

        try {
            const doc = khung.contentDocument;
            const dsBan = [...doc.querySelectorAll("section.ban-in")].map(tachBan);
            const rong = Math.max(...dsBan.map(b => b.rong));
            const luoi = dungLuoi(dsBan.flatMap(b => b.mep), rong);

            const wb = new goc.ExcelJS.Workbook();
            wb.creator = "in-an";
            wb.created = new Date();
            const inch = mm => Math.round(mm / 25.4 * 100) / 100;
            const ws = wb.addWorksheet(tenSheet(o.tieuDe), {
                views: [{ showGridLines: false }],
                pageSetup: {
                    paperSize: MA_GIAY_EXCEL[giay.ma],
                    orientation: giay.ngang ? "landscape" : "portrait",
                    fitToPage: true, fitToWidth: 1, fitToHeight: 0,
                    margins: {
                        left: inch(le.trai), right: inch(le.phai),
                        top: inch(le.tren), bottom: inch(le.duoi),
                        header: inch(Math.min(10, le.tren / 2)), footer: inch(Math.min(10, le.duoi / 2)),
                    },
                },
                // Số trang giữa phía trên, từ trang thứ hai (NĐ 30/2020).
                headerFooter: { differentFirst: true, oddHeader: '&C&"Times New Roman"&13&P', firstHeader: "" },
            });
            // Độ rộng cột Excel tính theo bề rộng chữ số của phông Normal (Calibri 11 = 7px), đã gồm lề ô.
            ws.columns = luoi.slice(1).map((m, i) => ({ width: Math.max(0.5, Math.round((m - luoi[i]) / 7 * 100) / 100) }));

            ghiSheet(ws, dsBan, luoi);

            const buf = await wb.xlsx.writeBuffer();
            taiVe(buf, tenTepExcel(o.tieuDe));
        } finally {
            khung.remove();
        }
    }

    /* =================================================================
       10. CHẠY TRONG IFRAME BẢN IN (tệp này được nạp lại trong iframe, TRƯỚC Paged.js)
       - Báo ra khung ngoài khi Paged.js chia trang xong (kèm số trang) hoặc khi lỗi.
       - Lặp lại tiêu đề bảng (thead + colgroup) ở trang sau khi bảng bị tách trang —
         Paged.js chỉ ngắt giữa các dòng, không tự lặp tiêu đề. Đánh số trang theo từng bản.
       - Ctrl+P / Esc trong vùng xem trước → In / Đóng của khung ngoài.
       Hàm khai báo (được hoist) nên gọi được từ đầu IIFE; không dùng biến nào ngoài hàm.
       ================================================================= */

    function chayTrongKhung() {
        const luot = Number(document.documentElement.dataset.luot);
        const khungNgoai = () => (window.frameElement && window.frameElement.inAn) || null;
        const baoLoiRa = thongDiep => { const k = khungNgoai(); if (k) k.loi(luot, thongDiep); };

        window.PagedConfig = {
            auto: true,
            before() {
                const Paged = window.Paged;
                Paged.registerHandlers(class LapTieuDeBang extends Paged.Handler {
                    // Hook "layout" chạy trước khi Paged.js đo tràn trang → phần chèn thêm được tính vào chiều cao trang.
                    layout(vung) {
                        vung.querySelectorAll("table[data-split-from]").forEach(bang => {
                            const nguon = this.chunker.source.querySelector(`table[data-ref="${bang.dataset.ref}"]`);
                            if (!nguon) return;
                            const thead = nguon.querySelector(":scope > thead");
                            const colgroup = nguon.querySelector(":scope > colgroup");
                            if (thead && !bang.querySelector(":scope > thead")) bang.insertBefore(thead.cloneNode(true), bang.firstChild);
                            if (colgroup && !bang.querySelector(":scope > colgroup")) bang.insertBefore(colgroup.cloneNode(true), bang.firstChild);
                        });
                    }
                    // Số trang theo từng bản: trang chứa mốc .dau-ban là trang 1 (không in số), các trang sau +1.
                    // Ghi thẳng giá trị vào bộ đếm so-trang của trang (@page hiển thị counter(so-trang)).
                    afterPageLayout(trang) {
                        const dauBan = !!trang.querySelector(".dau-ban");
                        this.soTrang = dauBan ? 1 : (this.soTrang || 0) + 1;
                        trang.classList.toggle("trang-dau-ban", dauBan);
                        trang.style.counterReset = `so-trang ${this.soTrang}`;
                    }
                });
            },
            after(flow) {
                const k = khungNgoai();
                if (k) k.xong(luot, flow.total);
            },
        };

        window.addEventListener("error", ev => baoLoiRa(ev.message));
        window.addEventListener("unhandledrejection", ev => baoLoiRa(ev.reason && ev.reason.message || String(ev.reason)));

        document.addEventListener("keydown", ev => {
            const k = khungNgoai();
            if (!k) return;
            if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "p") {
                ev.preventDefault();
                k.in();
            } else if (ev.key === "Escape") {
                k.dong();
            }
        });
    }

    /* =================================================================
       11. XUẤT API
       ================================================================= */

    const InAn = {
        phienBan: PHIEN_BAN_THU_VIEN,
        caiDat, xemTruoc, dong: dongModal, dangKy, truong,
        namHoc, html, raw, ngay, ngayThang,
    };
    goc.InAn = InAn;
    if (typeof module === "object" && module.exports) module.exports = InAn;
})(typeof window !== "undefined" ? window : this);
