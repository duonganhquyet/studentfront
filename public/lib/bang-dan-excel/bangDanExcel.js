/*!
 * BangDanExcel 2.0.0 — bảng nhập liệu kiểu bảng tính: người dùng copy ô trong Excel / Google Sheets / LibreOffice rồi
 * Ctrl+V vào bảng; dữ liệu điền từ ô đang chọn xuống dưới và sang phải (giống Excel), thiếu dòng thì tự thêm.
 * Không phụ thuộc thư viện nào (không cần jQuery/Bootstrap). Một tệp JS (bảng + hộp thoại nhập liệu) và một tệp CSS bangDanExcel.css
 * — nạp bằng <link>.
 * Hộp thoại nhập liệu dựng sẵn (dán → kiểm tra → lưu → báo kết quả): BangDanExcel.hopThoai(...), ở nửa sau tệp này.
 * Hướng dẫn đầy đủ: README.md cùng thư mục.
 *
 *   const bang = BangDanExcel.tao("#vungBang", {
 *       cot: [
 *           { truong: "Ma_sv", tieuDe: "Mã học viên", rong: 130, batBuoc: true, khongTrung: true },
 *           { truong: "Ho_ten", tieuDe: "Họ tên" },
 *       ],
 *   });
 *   bang.layDuLieu();                         // [{ Ma_sv: "…", Ho_ten: "…" }, …] — chỉ các dòng có dữ liệu
 *   bang.kiemTra();                           // áp batBuoc / khongTrung / mau / kiemTra của cột, tô ô lỗi, trả về số ô cần sửa
 *   bang.danhDauLoi(2, "Ma_sv", "Không tìm thấy học viên.");
 */
(function (goc, taoThuVien) {
    if (typeof module === "object" && module.exports) module.exports = taoThuVien();
    else goc.BangDanExcel = taoThuVien();
})(typeof self !== "undefined" ? self : this, function () {
    "use strict";

    const PHIEN_BAN = "2.0.0";

    // Chữ giao diện. Chuỗi có {tên} được thay bằng giá trị tương ứng. Đổi cho một bảng: tao(..., { chu: {...} });
    // đổi cho cả trang: BangDanExcel.macDinh({ chu: {...} }).
    const CHU_MAC_DINH = {
        xoaDong: "Xóa dòng",
        chonMot: "— Chọn một —",
        dong: "dòng",
        chuaNhap: "Chưa nhập {cot}.",
        trung: "Trùng với dòng {dong}.",
        saiDinhDang: "Không đúng định dạng.",
    };

    const TUY_CHON_MAC_DINH = {
        soDongToiThieu: 20,
        boDongTieuDe: true,
        chuanHoa: true,
        nutXoaDong: true,
        onThayDoi: null,
        onDan: null,
    };

    // Cột không khai báo rong: lấy độ rộng này để tính độ rộng tối thiểu của bảng (bảng hẹp hơn vùng chứa thì cuộn ngang).
    const RONG_COT_TU_DO = 160;

    function esc(v) {
        return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    }

    function boDau(v) {
        return String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
    }

    // Khoảng trắng đặc biệt (NBSP), Unicode tổ hợp, khoảng trắng thừa từ Excel làm lệch khi so khớp dữ liệu.
    function chuanHoa(v) {
        return String(v ?? "").replace(/ /g, " ").normalize("NFC").replace(/\s+/g, " ").trim();
    }

    // Thay {tên} trong mẫu chữ bằng giá trị của đối tượng (thiếu thì để nguyên).
    function dienChu(mau, giaTri) {
        return String(mau ?? "").replace(/\{(\w+)\}/g, (m, k) => (giaTri && giaTri[k] != null ? giaTri[k] : m));
    }

    /*
     * Văn bản bảng tính đặt vào clipboard: ô cách nhau bằng tab, dòng bằng xuống dòng. Ô chứa xuống dòng hoặc dấu " được bọc
     * trong "…" (dấu " bên trong nhân đôi). Xuống dòng trong ô đổi thành dấu cách vì ô nhập chỉ có một dòng.
     * Trả về mảng hai chiều [dòng][cột]; bỏ các dòng trống ở cuối.
     */
    function phanTichTSV(text) {
        const s = String(text ?? "").replace(/\r\n?/g, "\n");
        const dsHang = [];
        let hang = [];
        let i = 0;
        while (i <= s.length) {
            let giaTri;
            let j = i;
            if (s[i] === '"') {
                let k = i + 1;
                let buf = "";
                let dong = false;
                while (k < s.length) {
                    if (s[k] === '"') {
                        if (s[k + 1] === '"') { buf += '"'; k += 2; continue; }
                        if (k + 1 === s.length || s[k + 1] === "\t" || s[k + 1] === "\n") { dong = true; k++; }
                        break;
                    }
                    buf += s[k++];
                }
                // Dấu " đứng giữa chữ (không phải ô được bọc): đọc như ô thường.
                if (dong) { giaTri = buf; j = k; }
            }
            if (giaTri === undefined) {
                while (j < s.length && s[j] !== "\t" && s[j] !== "\n") j++;
                giaTri = s.slice(i, j);
            }
            hang.push(giaTri.replace(/\s*\n\s*/g, " "));
            if (j >= s.length) { dsHang.push(hang); break; }
            if (s[j] === "\t") { i = j + 1; continue; }
            dsHang.push(hang);
            hang = [];
            i = j + 1;
            if (i === s.length) break;
        }
        while (dsHang.length && dsHang[dsHang.length - 1].every(v => v.trim() === "")) dsHang.pop();
        return dsHang;
    }

    let soBang = 0;

    function tao(phanTu, tuyChon) {
        const vung = typeof phanTu === "string" ? document.querySelector(phanTu) : phanTu;
        if (!vung) throw new Error("BangDanExcel: không tìm thấy phần tử chứa bảng.");
        if (!tuyChon || !Array.isArray(tuyChon.cot) || !tuyChon.cot.length) throw new Error("BangDanExcel: cần khai báo tuyChon.cot.");

        const tc = Object.assign({}, TUY_CHON_MAC_DINH, tuyChon);
        const chu = Object.assign({}, CHU_MAC_DINH, tuyChon.chu);
        const cot = tuyChon.cot.map(c => {
            if (!c || c.truong == null || c.truong === "") throw new Error("BangDanExcel: mỗi cột cần có thuộc tính truong.");
            return Object.assign({}, c, { tieuDe: c.tieuDe != null ? String(c.tieuDe) : String(c.truong) });
        });
        const viTriCot = new Map(cot.map((c, j) => [c.truong, j]));
        const ma = "bde" + (++soBang);

        // Mỗi dòng: { giaTri: { truong: chuỗi }, loi: { truong: thông báo }, loaiLoi: { truong: "trung" }, luaChon: { truong: { nhan, luaChon, daChon } } }
        let dsDong = [];

        const vo = document.createElement("div");
        vo.className = "bde";
        vo.innerHTML = `<table class="bde-bang"><colgroup></colgroup><thead></thead><tbody></tbody></table><div class="bde-ds" hidden></div>`;
        const bangEl = vo.querySelector(".bde-bang");
        const thanEl = bangEl.tBodies[0];
        const dsEl = vo.querySelector(".bde-ds");
        vung.appendChild(vo);

        function phat(loai, chiTiet) {
            if (typeof tc.onThayDoi === "function") tc.onThayDoi(Object.assign({ loai }, chiTiet));
        }

        function taoDong(giaTri) {
            const g = {};
            cot.forEach(c => { g[c.truong] = giaTri && giaTri[c.truong] != null ? String(giaTri[c.truong]) : ""; });
            return { giaTri: g, loi: {}, loaiLoi: {}, luaChon: {} };
        }

        function coDuLieu(d) {
            return cot.some(c => chuanHoa(d.giaTri[c.truong]) !== "");
        }

        // Luôn có ít nhất soDongToiThieu dòng và một dòng trống ở cuối để dán/gõ tiếp.
        function damBaoDongTrong() {
            while (dsDong.length < tc.soDongToiThieu) dsDong.push(taoDong());
            if (!dsDong.length || coDuLieu(dsDong[dsDong.length - 1])) dsDong.push(taoDong());
        }

        function truongHopLe(truong) {
            return viTriCot.has(truong) ? truong : cot[0].truong;
        }

        // Số dòng đổi thì thông báo "Trùng với dòng …" cũ không còn đúng: bỏ, bấm kiemTra() sẽ tính lại.
        function boLoiTrung() {
            dsDong.forEach(d => {
                Object.keys(d.loaiLoi).forEach(t => {
                    if (d.loaiLoi[t] === "trung") { delete d.loi[t]; delete d.loaiLoi[t]; }
                });
            });
        }

        function veDau() {
            const rongToiThieu = 44 + (tc.nutXoaDong ? 40 : 0) + cot.reduce((t, c) => t + (Number(c.rong) || RONG_COT_TU_DO), 0);
            bangEl.style.minWidth = rongToiThieu + "px";
            const nhomCot = bangEl.querySelector("colgroup");
            nhomCot.innerHTML = `<col class="bde-c-stt">`
                + cot.map(() => `<col>`).join("")
                + (tc.nutXoaDong ? `<col class="bde-c-xoa">` : "");
            // Độ rộng đặt bằng CSSOM (không dùng thuộc tính style trong HTML) để chạy được dưới CSP chặn style nội tuyến.
            cot.forEach((c, j) => { if (c.rong) nhomCot.children[j + 1].style.width = Number(c.rong) + "px"; });
            bangEl.tHead.innerHTML = `<tr><th scope="col" class="bde-stt">#</th>`
                + cot.map(c => `<th scope="col">${esc(c.tieuDe)}${c.batBuoc ? `<span class="bde-bat-buoc" aria-hidden="true"> *</span>` : ""}</th>`).join("")
                + (tc.nutXoaDong ? `<th scope="col" class="bde-xoa"><span class="bde-an">${esc(chu.xoaDong)}</span></th>` : "")
                + `</tr>`;
            veDanhSach();
        }

        function veDanhSach() {
            dsEl.innerHTML = cot.map((c, j) => Array.isArray(c.danhSach)
                ? `<datalist id="${ma}-ds-${j}">${c.danhSach.map(x => `<option value="${esc(x)}"></option>`).join("")}</datalist>`
                : "").join("");
        }

        function htmlO(d, i, c, j) {
            const loi = d.loi[c.truong];
            const lc = d.luaChon[c.truong];
            const lop = loi ? "bde-loi" : (lc && !lc.daChon ? "bde-can-chon" : "");
            const nhanO = `${c.tieuDe}, ${chu.dong} ${i + 1}`;
            let phu = "";
            if (loi) phu += `<div class="bde-thong-bao">${esc(loi)}</div>`;
            if (lc) {
                phu += `<select class="bde-chon" data-dong="${i}" data-cot="${j}" aria-label="${esc(nhanO)}: ${esc(lc.nhan || chu.chonMot)}">`
                    + `<option value="">${esc(lc.nhan || chu.chonMot)}</option>`
                    + lc.luaChon.map(x => `<option value="${esc(x.giaTri)}"${String(x.giaTri) === String(lc.daChon) ? " selected" : ""}>${esc(x.chu ?? x.giaTri)}</option>`).join("")
                    + `</select>`;
            }
            return `<td class="${lop}"><input type="text" class="bde-o" data-dong="${i}" data-cot="${j}" value="${esc(d.giaTri[c.truong])}"`
                + (c.goiY ? ` placeholder="${esc(c.goiY)}"` : "")
                + (Array.isArray(c.danhSach) ? ` list="${ma}-ds-${j}"` : "")
                + ` aria-label="${esc(nhanO)}"${loi ? ` aria-invalid="true"` : ""} autocomplete="off" spellcheck="false">${phu}</td>`;
        }

        function htmlDong(d, i) {
            return `<tr><th scope="row" class="bde-stt">${i + 1}</th>`
                + cot.map((c, j) => htmlO(d, i, c, j)).join("")
                + (tc.nutXoaDong
                    ? `<td class="bde-xoa"><button type="button" class="bde-nut-xoa" data-xoa-dong="${i}" title="${esc(chu.xoaDong)} ${i + 1}" aria-label="${esc(chu.xoaDong)} ${i + 1}">&times;</button></td>`
                    : "")
                + `</tr>`;
        }

        function ve() {
            thanEl.innerHTML = dsDong.map(htmlDong).join("");
        }

        function veDong(i) {
            const tr = thanEl.rows[i];
            if (tr) tr.outerHTML = htmlDong(dsDong[i], i);
        }

        function oNhap(i, j) {
            return thanEl.querySelector(`input[data-dong="${i}"][data-cot="${j}"]`);
        }

        // Dòng copy kèm tiêu đề (trùng tieuDe, truong hoặc tenKhac của cột đích, không phân biệt dấu/hoa thường) thì bỏ.
        function laDongTieuDe(hang, cotBatDau) {
            const so = v => boDau(chuanHoa(v)).toLowerCase();
            let coChu = false;
            const khop = hang.every((v, k) => {
                const x = so(v);
                const c = cot[cotBatDau + k];
                if (!x || !c) return true;
                coChu = true;
                return [c.tieuDe, c.truong].concat(c.tenKhac || []).some(t => so(t) === x);
            });
            return coChu && khop;
        }

        function xuLyDan(e) {
            const o = e.target.closest("input.bde-o");
            if (!o || !e.clipboardData) return;
            let maTran = phanTichTSV(e.clipboardData.getData("text/plain"));
            if (!maTran.length) return;
            e.preventDefault();

            const dongBatDau = Number(o.dataset.dong);
            const cotBatDau = Number(o.dataset.cot);

            // Một ô: chèn tại con trỏ như dán bình thường (đã bỏ xuống dòng bảng tính thêm vào cuối).
            if (maTran.length === 1 && maTran[0].length === 1) {
                o.setRangeText(maTran[0][0], o.selectionStart, o.selectionEnd, "end");
                o.dispatchEvent(new Event("input", { bubbles: true }));
                return;
            }

            const boTieuDe = tc.boDongTieuDe && laDongTieuDe(maTran[0], cotBatDau);
            if (boTieuDe) maTran = maTran.slice(1);
            if (!maTran.length) return;

            const soCot = Math.max(...maTran.map(h => h.length));
            const cotThua = Math.max(0, cotBatDau + soCot - cot.length);
            maTran.forEach((hang, r) => {
                const i = dongBatDau + r;
                while (dsDong.length <= i) dsDong.push(taoDong());
                const d = dsDong[i];
                hang.forEach((v, k) => {
                    const c = cot[cotBatDau + k];
                    if (!c) return;
                    d.giaTri[c.truong] = tc.chuanHoa ? chuanHoa(v) : v;
                    delete d.loi[c.truong];
                    delete d.loaiLoi[c.truong];
                    delete d.luaChon[c.truong];
                });
            });
            damBaoDongTrong();
            ve();
            oNhap(dongBatDau, cotBatDau)?.focus();

            const thongTin = {
                dong: dongBatDau + 1,
                truong: cot[cotBatDau].truong,
                soDong: maTran.length,
                soCot: Math.min(soCot, cot.length - cotBatDau),
                cotThua,
                boTieuDe,
            };
            if (typeof tc.onDan === "function") tc.onDan(thongTin);
            phat("dan", thongTin);
        }

        // Sửa ô thì bỏ lỗi và danh sách chọn của ô đó (dữ liệu đã khác, cần kiểm tra lại).
        function xuLyNhap(e) {
            const o = e.target;
            if (!o.matches("input.bde-o")) return;
            const i = Number(o.dataset.dong);
            const c = cot[Number(o.dataset.cot)];
            const d = dsDong[i];
            d.giaTri[c.truong] = o.value;
            if (d.loi[c.truong] || d.luaChon[c.truong]) {
                delete d.loi[c.truong];
                delete d.loaiLoi[c.truong];
                delete d.luaChon[c.truong];
                const td = o.closest("td");
                td.classList.remove("bde-loi", "bde-can-chon");
                o.removeAttribute("aria-invalid");
                td.querySelectorAll(".bde-thong-bao, .bde-chon").forEach(x => x.remove());
            }
            phat("nhap", { dong: i + 1, truong: c.truong });
        }

        function xuLyDoi(e) {
            const t = e.target;
            if (t.matches("input.bde-o")) {
                // Rời ô: chuẩn hóa giá trị gõ tay giống dữ liệu dán.
                if (!tc.chuanHoa) return;
                const gon = chuanHoa(t.value);
                if (gon !== t.value) {
                    t.value = gon;
                    dsDong[Number(t.dataset.dong)].giaTri[cot[Number(t.dataset.cot)].truong] = gon;
                }
                return;
            }
            if (!t.matches("select.bde-chon")) return;
            const i = Number(t.dataset.dong);
            const c = cot[Number(t.dataset.cot)];
            const lc = dsDong[i].luaChon[c.truong];
            if (!lc) return;
            lc.daChon = t.value;
            t.closest("td").classList.toggle("bde-can-chon", !t.value);
            phat("chon", { dong: i + 1, truong: c.truong, giaTri: t.value });
        }

        // Enter/↓ xuống dòng dưới (hết bảng thì thêm dòng), Shift+Enter/↑ lên dòng trên.
        function xuLyPhim(e) {
            const o = e.target;
            if (!o.matches("input.bde-o") || e.isComposing) return;
            const i = Number(o.dataset.dong);
            const j = Number(o.dataset.cot);
            let toi;
            if (e.key === "Enter") toi = e.shiftKey ? i - 1 : i + 1;
            else if (e.key === "ArrowDown") toi = i + 1;
            else if (e.key === "ArrowUp") toi = i - 1;
            else return;
            e.preventDefault();
            if (toi < 0) return;
            if (toi >= dsDong.length) {
                dsDong.push(taoDong());
                ve();
                phat("them", { soDong: 1 });
            }
            oNhap(toi, j)?.focus();
        }

        function xuLyBam(e) {
            const nut = e.target.closest("[data-xoa-dong]");
            if (!nut) return;
            const i = Number(nut.dataset.xoaDong);
            dsDong.splice(i, 1);
            boLoiTrung();
            damBaoDongTrong();
            ve();
            oNhap(Math.min(i, dsDong.length - 1), 0)?.focus();
            phat("xoaDong", { dong: i + 1 });
        }

        thanEl.addEventListener("paste", xuLyDan);
        thanEl.addEventListener("input", xuLyNhap);
        thanEl.addEventListener("change", xuLyDoi);
        thanEl.addEventListener("keydown", xuLyPhim);
        thanEl.addEventListener("click", xuLyBam);

        veDau();
        damBaoDongTrong();
        ve();

        const api = {
            /** Phần tử gốc của bảng (div.bde). */
            phanTu: vo,

            /** Khai báo cột (bản sao). */
            get cot() { return cot.map(c => Object.assign({}, c)); },

            /**
             * Lấy dữ liệu: mảng object { truong: chuỗi }. Mặc định chỉ các dòng có ít nhất một ô có dữ liệu, giá trị đã chuẩn
             * hóa khoảng trắng. kemSoDong: thêm _dong (số dòng trên bảng, tính từ 1) để đánh dấu lỗi lại đúng dòng.
             * tatCa: lấy cả dòng trống.
             */
            layDuLieu({ kemSoDong = false, tatCa = false } = {}) {
                const kq = [];
                dsDong.forEach((d, i) => {
                    if (!tatCa && !coDuLieu(d)) return;
                    const r = {};
                    cot.forEach(c => { r[c.truong] = tc.chuanHoa ? chuanHoa(d.giaTri[c.truong]) : String(d.giaTri[c.truong] ?? ""); });
                    if (kemSoDong) r._dong = i + 1;
                    kq.push(r);
                });
                return kq;
            },

            /** Nạp dữ liệu vào bảng (thay toàn bộ): mảng object { truong: giá trị }. */
            datDuLieu(ds) {
                dsDong = (ds || []).map(r => taoDong(r));
                damBaoDongTrong();
                ve();
                return api;
            },

            /** Thêm dòng trống vào cuối bảng. */
            themDong(soDong = 10) {
                for (let k = 0; k < soDong; k++) dsDong.push(taoDong());
                ve();
                return api;
            },

            /** Xóa một hoặc nhiều dòng theo số dòng (tính từ 1). Các dòng phía sau được đánh số lại. */
            xoaDong(dong) {
                const bo = new Set([].concat(dong).map(Number));
                if (!bo.size) return api;
                dsDong = dsDong.filter((d, i) => !bo.has(i + 1));
                boLoiTrung();
                damBaoDongTrong();
                ve();
                return api;
            },

            /** Xóa toàn bộ dữ liệu, lỗi và danh sách chọn. */
            xoaHet() {
                dsDong = [];
                damBaoDongTrong();
                ve();
                return api;
            },

            /**
             * Kiểm tra theo khai báo của cột và tô ô lỗi (mỗi ô giữ thông báo đầu tiên). Quy tắc, theo thứ tự:
             *   batBuoc     ô trống                                  → chu.chuaNhap
             *   mau         RegExp hoặc chuỗi regex không khớp       → c.thongBaoMau || chu.saiDinhDang
             *   kiemTra     function (giaTri, dong, hang) trả chuỗi lỗi (rỗng/undefined = hợp lệ)
             *   khongTrung  trùng giá trị với dòng khác (không phân biệt hoa thường) → chu.trung
             * Chỉ xét các dòng có dữ liệu. Trả về số ô cần sửa của cả bảng (xem soOCanSua).
             */
            kiemTra() {
                const ds = api.layDuLieu({ kemSoDong: true });
                const doi = new Set();
                const dat = (dong, c, thongBao, loai) => {
                    const d = dsDong[dong - 1];
                    if (!d || d.loi[c.truong]) return;
                    d.loi[c.truong] = thongBao;
                    if (loai) d.loaiLoi[c.truong] = loai;
                    doi.add(dong - 1);
                };
                cot.forEach(c => {
                    const mau = c.mau == null ? null : (c.mau instanceof RegExp ? c.mau : new RegExp(c.mau));
                    ds.forEach(r => {
                        const v = r[c.truong];
                        if (!v) {
                            if (c.batBuoc) dat(r._dong, c, dienChu(chu.chuaNhap, { cot: c.tieuDe.toLowerCase() }));
                            return;
                        }
                        if (mau) {
                            mau.lastIndex = 0;
                            if (!mau.test(v)) { dat(r._dong, c, c.thongBaoMau || chu.saiDinhDang); return; }
                        }
                        if (typeof c.kiemTra === "function") {
                            const tb = c.kiemTra(v, r._dong, r);
                            if (tb) dat(r._dong, c, String(tb));
                        }
                    });
                    if (c.khongTrung) {
                        const theoGiaTri = new Map();
                        ds.forEach(r => {
                            const khoa = r[c.truong].toLowerCase();
                            if (!khoa) return;
                            if (!theoGiaTri.has(khoa)) theoGiaTri.set(khoa, []);
                            theoGiaTri.get(khoa).push(r._dong);
                        });
                        ds.forEach(r => {
                            const cung = theoGiaTri.get(r[c.truong].toLowerCase());
                            if (cung && cung.length > 1) dat(r._dong, c, dienChu(chu.trung, { dong: cung.filter(x => x !== r._dong).join(", ") }), "trung");
                        });
                    }
                });
                doi.forEach(veDong);
                return api.soOCanSua();
            },

            /**
             * Tô đỏ một ô kèm thông báo ngay dưới ô. truong không có trong bảng (hoặc bỏ trống) → cột đầu tiên.
             * ghiDe = false: ô đã có thông báo lỗi thì giữ thông báo cũ.
             */
            danhDauLoi(dong, truong, thongBao, ghiDe = true) {
                const d = dsDong[dong - 1];
                if (!d) return api;
                const t = truongHopLe(truong);
                if (!ghiDe && d.loi[t]) return api;
                d.loi[t] = String(thongBao ?? "");
                delete d.loaiLoi[t];
                veDong(dong - 1);
                return api;
            },

            /** Thông báo lỗi đang có ở một ô (chuỗi rỗng nếu không có). */
            layLoi(dong, truong) {
                const d = dsDong[dong - 1];
                return (d && d.loi[truongHopLe(truong)]) || "";
            },

            /** Bỏ đánh dấu lỗi: một ô, cả một dòng (bỏ truong) hoặc toàn bảng (không truyền gì). */
            xoaDanhDau(dong, truong) {
                if (dong == null) {
                    dsDong.forEach(d => { d.loi = {}; d.loaiLoi = {}; });
                    ve();
                    return api;
                }
                const d = dsDong[dong - 1];
                if (!d) return api;
                if (truong == null) { d.loi = {}; d.loaiLoi = {}; }
                else { delete d.loi[truongHopLe(truong)]; delete d.loaiLoi[truongHopLe(truong)]; }
                veDong(dong - 1);
                return api;
            },

            /**
             * Gắn danh sách chọn ngay dưới một ô (vd chọn đúng người khi trùng tên). Ô chưa chọn được tính là "cần sửa".
             * cauHinh: { nhan: "dòng gợi ý", luaChon: [{ giaTri, chu }], daChon: giaTri đang chọn }. Người dùng sửa ô thì danh sách mất.
             */
            datLuaChon(dong, truong, { nhan = "", luaChon = [], daChon = "" } = {}) {
                const d = dsDong[dong - 1];
                if (!d) return api;
                d.luaChon[truongHopLe(truong)] = { nhan, luaChon: luaChon.slice(), daChon: daChon ?? "" };
                veDong(dong - 1);
                return api;
            },

            /** Giá trị đang chọn ("" nếu chưa chọn); null nếu ô không có danh sách chọn. */
            layLuaChon(dong, truong) {
                const d = dsDong[dong - 1];
                const lc = d && d.luaChon[truongHopLe(truong)];
                return lc ? String(lc.daChon ?? "") : null;
            },

            /** Bỏ danh sách chọn: một ô, cả một dòng (bỏ truong) hoặc toàn bảng (không truyền gì). */
            xoaLuaChon(dong, truong) {
                if (dong == null) {
                    dsDong.forEach(d => { d.luaChon = {}; });
                    ve();
                    return api;
                }
                const d = dsDong[dong - 1];
                if (!d) return api;
                if (truong == null) d.luaChon = {};
                else delete d.luaChon[truongHopLe(truong)];
                veDong(dong - 1);
                return api;
            },

            /** Thay danh sách gợi ý (datalist) của một cột. */
            datDanhSach(truong, danhSach) {
                const c = cot[viTriCot.get(truong)];
                if (!c) return api;
                c.danhSach = (danhSach || []).slice();
                veDanhSach();
                ve();
                return api;
            },

            /** Tổng số dòng trên bảng (kể cả dòng trống). */
            soDong() {
                return dsDong.length;
            },

            /** Số dòng có ít nhất một ô có dữ liệu. */
            soDongCoDuLieu() {
                return dsDong.filter(coDuLieu).length;
            },

            /** Số ô cần sửa: ô có lỗi + ô có danh sách chọn mà chưa chọn. */
            soOCanSua() {
                return dsDong.reduce((t, d) => t + Object.keys(d.loi).length
                    + Object.values(d.luaChon).filter(lc => !lc.daChon).length, 0);
            },

            /** Ô cần sửa đầu tiên: { dong, truong } hoặc null. */
            oCanSuaDauTien() {
                for (let i = 0; i < dsDong.length; i++) {
                    const d = dsDong[i];
                    const c = cot.find(x => d.loi[x.truong] || (d.luaChon[x.truong] && !d.luaChon[x.truong].daChon));
                    if (c) return { dong: i + 1, truong: c.truong };
                }
                return null;
            },

            /** Đặt con trỏ vào một ô (mặc định ô đầu tiên). */
            focus(dong = 1, truong) {
                const o = oNhap(dong - 1, viTriCot.get(truongHopLe(truong)));
                if (o) o.focus();
                return api;
            },

            /** Khóa / mở khóa toàn bảng (đang lưu dữ liệu, chờ máy chủ…). Bảng khóa không nhận gõ, dán, bấm. */
            khoa(bat = true) {
                vo.inert = !!bat;
                vo.setAttribute("aria-busy", bat ? "true" : "false");
                return api;
            },

            /** Gỡ bảng và sự kiện khỏi trang. */
            huy() {
                thanEl.removeEventListener("paste", xuLyDan);
                thanEl.removeEventListener("input", xuLyNhap);
                thanEl.removeEventListener("change", xuLyDoi);
                thanEl.removeEventListener("keydown", xuLyPhim);
                thanEl.removeEventListener("click", xuLyBam);
                vo.remove();
                dsDong = [];
            },
        };
        return api;
    }

    /**
     * Đặt giá trị mặc định cho mọi bảng tạo sau đó (gọi một lần khi khởi động trang): các tùy chọn của tao() và chu.
     *   BangDanExcel.macDinh({ soDongToiThieu: 30, chu: { xoaDong: "Delete row" } });
     */
    function macDinh(tuyChon) {
        if (!tuyChon) return;
        const { chu, ...conLai } = tuyChon;
        Object.assign(TUY_CHON_MAC_DINH, conLai);
        if (chu) Object.assign(CHU_MAC_DINH, chu);
    }

    // =====================================================================================================================
    // HỘP THOẠI NHẬP LIỆU — dựng sẵn quy trình "dán từ Excel → kiểm tra → lưu → báo kết quả" trong một <dialog> gốc của trình duyệt:
    // hướng dẫn, bảng dán, bộ đếm "N dòng · M ô cần sửa", Thêm dòng / Xóa hết / Lưu, màn chờ có thanh tiến độ, thông báo ngay trong
    // hộp thoại. CSS: bangDanExcel.css (mục "Hộp thoại"). Hướng dẫn: README.md (mục "Hộp thoại nhập liệu").
    //
    //   const nhap = BangDanExcel.hopThoai({
    //       tieuDe: "Nhập danh sách học viên",
    //       cot: [{ truong: "Ma_sv", tieuDe: "Mã học viên", batBuoc: true, khongTrung: true }, { truong: "Ho_ten", tieuDe: "Họ tên" }],
    //       // Tùy chọn: kiểm tra thêm với máy chủ. Tô lỗi bằng bang.danhDauLoi / bang.datLuaChon; trả về mảng dòng mới nếu muốn sửa dữ liệu.
    //       kiemTra: async (dsDong, bang) => { … },
    //       // Lưu: dsDong = [{ dong, duLieu }]; trả về { daLuu: [số dòng…], loi: [{ dong, truong, thongBao }…] }
    //       luu: async (dsDong, tienDo) => { … },
    //   });
    //   nhap.mo();
    // =====================================================================================================================

    // Chữ giao diện. Chuỗi có {tên} được thay bằng giá trị tương ứng. Đổi cho một hộp thoại: hopThoai({ chu: {...} });
    // đổi cho cả trang: BangDanExcel.hopThoaiMacDinh({ chu: {...} }).
    const HD_CHU_MAC_DINH = {
        tieuDe: "Nhập dữ liệu",
        them: "Thêm {n} dòng",
        xoaHet: "Xóa hết",
        dong: "Đóng",
        luu: "Lưu",
        huy: "Hủy",
        xacNhanXoaHet: "Xóa toàn bộ dữ liệu đang có trong bảng?",
        chuaCoDuLieu: "Chưa có dữ liệu",
        dem: "{soDong} dòng có dữ liệu",
        demLoi: " · {soLoi} ô cần sửa",
        bangChuaCoDuLieu: "Bảng chưa có dữ liệu. Hãy copy dữ liệu trong Excel rồi dán vào bảng.",
        canSua: "Có {soLoi} ô cần sửa (tô màu trong bảng). Chưa có dữ liệu nào được lưu.",
        dangKiemTra: "Đang kiểm tra dữ liệu…",
        dangLuu: "Đang lưu dữ liệu…",
        loiKiemTra: "Không kiểm tra được dữ liệu. Vui lòng thử lại.",
        luuKhongDuoc: "Lưu không thành công.",
        daLuuHet: "Đã lưu {tong} dòng.",
        daLuuMotPhan: "Đã lưu {daLuu}/{tong} dòng. Các dòng chưa lưu được tô màu trong bảng, sửa rồi bấm Lưu lại.",
        loiLuu: "Có lỗi xảy ra khi lưu. Đã lưu {daLuu}/{tong} dòng; các dòng còn lại vẫn ở trong bảng.",
        botCot: "Đã dán {soDong} dòng × {soCot} cột. Bỏ qua {cotThua} cột vượt quá bảng.",
    };

    const HD_TUY_CHON_MAC_DINH = {
        tieuDe: null,
        ghiChu: "",
        huongDan: undefined,      // undefined = hướng dẫn dán mặc định · chuỗi = chữ tự đặt · false = ẩn
        soDongThem: 10,
        tuyChonBang: null,        // truyền thẳng vào BangDanExcel.tao (soDongToiThieu, chuanHoa, …)
        lopNut: null,             // { chinh, phu, nguyHiem } — class thêm vào nút để dùng kiểu của dự án (vd Bootstrap)
        kiemTra: null,
        luu: null,
        xacNhan: null,            // async (noiDung) => boolean; mặc định hỏi ngay trong hộp thoại
        thongBaoNgoai: null,      // (loai, noiDung) khi hộp thoại đã đóng (vd sau khi lưu xong); mặc định toast nhỏ của thư viện
        onXong: null,             // ({ tong, daLuu }) khi lưu hết
        onDong: null,
    };
    const hdMacDinh = { tuyChon: {}, chu: {} };

    let soHop = 0;

    function doiLoai(loai) {
        return ({ thanhCong: "thanhCong", canhBao: "canhBao", loi: "loi" })[loai] || "thongTin";
    }

    // Toast nhỏ của thư viện, dùng khi hộp thoại đã đóng (chỉ khi dự án không truyền thongBaoNgoai).
    function toastMacDinh(loai, noiDung) {
        let vung = document.querySelector(".bde-toast-vung");
        if (!vung) {
            vung = document.createElement("div");
            vung.className = "bde-toast-vung";
            vung.setAttribute("aria-live", "polite");
            document.body.appendChild(vung);
        }
        const t = document.createElement("div");
        t.className = "bde-toast bde-hd-tt-" + doiLoai(loai);
        t.textContent = noiDung;
        vung.appendChild(t);
        setTimeout(() => t.remove(), loai === "thanhCong" ? 4000 : 7000);
    }

    function hopThoai(tuyChon) {
        if (!tuyChon || !Array.isArray(tuyChon.cot) || !tuyChon.cot.length) throw new Error("BangDanExcel.hopThoai: cần khai báo tuyChon.cot.");
        if (typeof tuyChon.luu !== "function") throw new Error("BangDanExcel.hopThoai: cần khai báo hàm tuyChon.luu.");

        const tc = Object.assign({}, HD_TUY_CHON_MAC_DINH, hdMacDinh.tuyChon, tuyChon);
        const chu = () => Object.assign({}, HD_CHU_MAC_DINH, hdMacDinh.chu, tc.chu);
        const id = "bde-hd" + (++soHop);
        let dlg = null, bang = null, el = null, ban = false, hoiXn = null;

        function build() {
            dlg = document.createElement("dialog");
            dlg.className = "bde-hd";
            dlg.setAttribute("aria-labelledby", id + "-td");
            dlg.innerHTML = `
<header class="bde-hd-dau"><h2 class="bde-hd-tieu" id="${id}-td"></h2><button type="button" class="bde-hd-x" data-bde="x">&times;</button></header>
<div class="bde-hd-than">
  <div class="bde-hd-hd"><p data-bde="huong-dan"></p><p data-bde="ghi-chu" hidden></p></div>
  <div class="bde-hd-vung" data-bde="vung"></div>
  <div class="bde-hd-tt" data-bde="tt" role="status" aria-live="polite" hidden></div>
</div>
<footer class="bde-hd-chan">
  <span class="bde-hd-dem" data-bde="dem" role="status"></span>
  <button type="button" class="bde-nut" data-bde="them"></button>
  <button type="button" class="bde-nut bde-nut-nguy" data-bde="xoa"></button>
  <button type="button" class="bde-nut" data-bde="dong"></button>
  <button type="button" class="bde-nut bde-nut-chinh" data-bde="luu"></button>
</footer>
<div class="bde-hd-cho" data-bde="cho" hidden><div class="bde-hd-hop"><p data-bde="cho-chu"></p><div class="bde-hd-thanh" data-bde="thanh"><i></i></div></div></div>
<div class="bde-hd-xn" data-bde="xn" role="alertdialog" aria-modal="true" hidden><div class="bde-hd-hop"><p data-bde="xn-chu"></p>
  <div class="bde-hd-xn-nut"><button type="button" class="bde-nut" data-bde="xn-huy"></button><button type="button" class="bde-nut bde-nut-nguy" data-bde="xn-ok"></button></div></div></div>`;
            document.body.appendChild(dlg);
            const q = k => dlg.querySelector(`[data-bde="${k}"]`);
            el = {
                tieuDe: dlg.querySelector(".bde-hd-tieu"), huongDan: q("huong-dan"), ghiChu: q("ghi-chu"), vung: q("vung"), tt: q("tt"),
                dem: q("dem"), them: q("them"), xoa: q("xoa"), dong: q("dong"), luu: q("luu"), x: q("x"),
                cho: q("cho"), choChu: q("cho-chu"), thanh: q("thanh"), xn: q("xn"), xnChu: q("xn-chu"), xnHuy: q("xn-huy"), xnOk: q("xn-ok"),
            };

            const lop = tc.lopNut || {};
            if (lop.chinh) el.luu.className += " " + lop.chinh;
            if (lop.phu) [el.them, el.dong, el.xnHuy].forEach(n => { n.className += " " + lop.phu; });
            if (lop.nguyHiem) [el.xoa, el.xnOk].forEach(n => { n.className += " " + lop.nguyHiem; });

            bang = tao(el.vung, Object.assign({}, tc.tuyChonBang, {
                cot: tc.cot,
                onDan(tt) {
                    if (tt.cotThua) thongBao("canhBao", dienChu(chu().botCot, tt));
                    if (tc.tuyChonBang && typeof tc.tuyChonBang.onDan === "function") tc.tuyChonBang.onDan(tt);
                },
                onThayDoi(su) {
                    capNhatDem();
                    if (tc.tuyChonBang && typeof tc.tuyChonBang.onThayDoi === "function") tc.tuyChonBang.onThayDoi(su);
                },
            }));

            el.x.addEventListener("click", dong);
            el.dong.addEventListener("click", dong);
            el.them.addEventListener("click", themDong);
            el.xoa.addEventListener("click", xoaHet);
            el.luu.addEventListener("click", luu);
            el.xnHuy.addEventListener("click", () => traLoiXn(false));
            el.xnOk.addEventListener("click", () => traLoiXn(true));
            dlg.addEventListener("cancel", e => {
                // Esc: đóng cửa sổ hỏi trước, chưa đóng hộp thoại; đang lưu thì không cho đóng.
                if (hoiXn) { e.preventDefault(); traLoiXn(false); } else if (ban) e.preventDefault();
            });
            dlg.addEventListener("close", () => { if (typeof tc.onDong === "function") tc.onDong(); });
            veChu();
        }

        function veChu() {
            const c = chu();
            el.tieuDe.textContent = tc.tieuDe != null ? tc.tieuDe : c.tieuDe;
            el.x.setAttribute("aria-label", c.dong);
            el.them.textContent = dienChu(c.them, { n: tc.soDongThem });
            el.xoa.textContent = c.xoaHet;
            el.dong.textContent = c.dong;
            el.luu.textContent = c.luu;
            el.xnHuy.textContent = c.huy;
            el.xnOk.textContent = c.xoaHet;
            // Hướng dẫn: mặc định dựng bằng DOM (có <kbd>), chuỗi tự đặt chỉ chèn dạng chữ thuần.
            el.huongDan.textContent = "";
            if (tc.huongDan === false) {
                el.huongDan.hidden = true;
            } else {
                el.huongDan.hidden = false;
                if (typeof tc.huongDan === "string") el.huongDan.textContent = tc.huongDan;
                else {
                    const k = t => { const e = document.createElement("kbd"); e.textContent = t; return e; };
                    el.huongDan.append("Bấm vào ô đầu tiên của cột cần dán rồi nhấn ", k("Ctrl"), "+", k("V"),
                        ". Dán được một cột hoặc nhiều cột liền nhau: dữ liệu điền từ ô đó xuống dưới và sang phải. Ô có dấu * là bắt buộc.");
                }
            }
            el.ghiChu.textContent = tc.ghiChu || "";
            el.ghiChu.hidden = !tc.ghiChu;
        }

        function capNhatDem() {
            if (!bang) return;
            const c = chu();
            const soDong = bang.soDongCoDuLieu();
            const soLoi = bang.soOCanSua();
            el.dem.textContent = soDong ? dienChu(c.dem, { soDong }) + (soLoi ? dienChu(c.demLoi, { soLoi }) : "") : c.chuaCoDuLieu;
            el.dem.classList.toggle("bde-hd-co-loi", soLoi > 0);
        }

        function hienTrangThai(loai, noiDung) {
            el.tt.hidden = false;
            el.tt.className = "bde-hd-tt bde-hd-tt-" + doiLoai(loai);
            el.tt.textContent = noiDung;
            // Lỗi cần được đọc ra ngay (role=alert); thông báo thường để role=status.
            el.tt.setAttribute("role", loai === "loi" || loai === "canhBao" ? "alert" : "status");
        }

        function anTrangThai() {
            el.tt.hidden = true;
            el.tt.textContent = "";
        }

        // Thông báo: đang mở thì hiện ngay trong hộp thoại (mọi thứ ngoài hộp thoại đều bị che); đã đóng thì dùng thongBaoNgoai.
        function thongBao(loai, noiDung) {
            if (dlg && dlg.open) hienTrangThai(loai, noiDung);
            else (typeof tc.thongBaoNgoai === "function" ? tc.thongBaoNgoai : toastMacDinh)(loai, noiDung);
        }

        function datBan(bat, chuCho, phanTram) {
            ban = bat;
            bang.khoa(bat);
            [el.them, el.xoa, el.dong, el.luu, el.x].forEach(n => { n.disabled = bat; });
            el.cho.hidden = !bat;
            if (bat) {
                el.choChu.textContent = chuCho || "";
                el.thanh.classList.toggle("bde-hd-vo-han", phanTram == null);
                tienDo(phanTram == null ? 0 : phanTram);
            }
        }

        function tienDo(p) {
            const so = Math.max(0, Math.min(100, Math.round(Number(p) || 0)));
            el.thanh.firstElementChild.style.width = so + "%";
            el.thanh.classList.remove("bde-hd-vo-han");
        }

        function hoiXacNhan(noiDung) {
            if (typeof tc.xacNhan === "function") return Promise.resolve(tc.xacNhan(noiDung));
            return new Promise(xong => {
                hoiXn = xong;
                el.xnChu.textContent = noiDung;
                el.xn.hidden = false;
                el.xnHuy.focus();
            });
        }

        function traLoiXn(kq) {
            const xong = hoiXn;
            hoiXn = null;
            el.xn.hidden = true;
            if (xong) xong(kq);
        }

        function focusLoi() {
            const o = bang.oCanSuaDauTien();
            if (o) bang.focus(o.dong, o.truong);
            return !!o;
        }

        function themDong() {
            const dau = bang.soDong() + 1;
            bang.themDong(tc.soDongThem).focus(dau);
            capNhatDem();
        }

        async function xoaHet() {
            if (bang.soDongCoDuLieu() && !await hoiXacNhan(chu().xacNhanXoaHet)) return;
            bang.xoaHet().focus();
            anTrangThai();
            capNhatDem();
        }

        async function luu() {
            if (ban) return;
            const c = chu();
            anTrangThai();
            const dsDong = bang.layDuLieu({ kemSoDong: true });
            bang.xoaDanhDau();
            if (!dsDong.length) {
                capNhatDem();
                thongBao("canhBao", c.bangChuaCoDuLieu);
                return;
            }

            // 1. Kiểm tra: quy tắc khai báo ở cột, rồi hàm kiemTra của dự án (thường hỏi máy chủ).
            let hang = dsDong;
            datBan(true, c.dangKiemTra);
            try {
                bang.kiemTra();
                if (typeof tc.kiemTra === "function") {
                    const kq = await tc.kiemTra(dsDong, bang);
                    if (Array.isArray(kq)) {
                        if (kq.length !== dsDong.length) throw new Error("kiemTra phải trả về mảng có cùng số dòng với dsDong.");
                        hang = kq;
                    }
                }
            } catch (err) {
                console.error(err);
                datBan(false);
                capNhatDem();
                thongBao("loi", (err && err.message) || c.loiKiemTra);
                return;
            }
            datBan(false);
            capNhatDem();
            const soLoi = bang.soOCanSua();
            if (soLoi) {
                focusLoi();
                thongBao("canhBao", dienChu(c.canSua, { soLoi }));
                return;
            }

            // 2. Lưu: không dòng nào được lưu nếu bước kiểm tra còn ô cần sửa.
            const dsGui = hang.map((r, i) => {
                const duLieu = Object.assign({}, r);
                delete duLieu._dong;
                return { dong: dsDong[i]._dong, duLieu };
            });
            const tong = dsGui.length;
            let ketQua;
            datBan(true, c.dangLuu, 0);
            try {
                ketQua = (await tc.luu(dsGui, tienDo)) || {};
            } catch (err) {
                console.error(err);
                ketQua = { loiChung: true };
            }
            datBan(false);

            // 3. Dòng lưu được rời bảng, dòng lỗi ở lại và tô đỏ.
            const daLuu = ketQua.daLuu || [];
            (ketQua.loi || []).forEach(x => bang.danhDauLoi(x.dong, x.truong, x.thongBao || c.luuKhongDuoc, false));
            bang.xoaDong(daLuu);
            capNhatDem();

            if (ketQua.loiChung) {
                thongBao("loi", dienChu(c.loiLuu, { daLuu: daLuu.length, tong }));
            } else if (daLuu.length === tong) {
                dong();
                thongBao("thanhCong", dienChu(c.daLuuHet, { tong }));
                if (typeof tc.onXong === "function") tc.onXong({ tong, daLuu: daLuu.length });
            } else if (!daLuu.length && (ketQua.loi || []).length) {
                focusLoi();
                thongBao("canhBao", dienChu(c.canSua, { soLoi: bang.soOCanSua() }));
            } else {
                focusLoi();
                thongBao("canhBao", dienChu(c.daLuuMotPhan, { daLuu: daLuu.length, tong }));
            }
        }

        function dong() {
            if (!dlg || ban) return ht;
            if (hoiXn) traLoiXn(false);
            if (dlg.open) dlg.close();
            return ht;
        }

        function mo() {
            if (!dlg) build();
            else veChu();
            if (!dlg.open) dlg.showModal();
            anTrangThai();
            capNhatDem();
            // Chạy sau khi trình duyệt vẽ xong hộp thoại; huy() có thể đã gỡ bảng trong lúc chờ.
            const dat = () => { if (bang && !focusLoi()) bang.focus(); };
            if (typeof requestAnimationFrame === "function") requestAnimationFrame(dat); else dat();
            return ht;
        }

        const ht = {
            /** Mở hộp thoại (lần đầu mới dựng). Dữ liệu đang nhập được giữ lại giữa các lần mở. */
            mo,
            /** Đóng hộp thoại (không làm mất dữ liệu). Đang lưu thì bỏ qua. */
            dong,
            /** Bảng BangDanExcel bên trong (chỉ có sau lần mo() đầu tiên): layDuLieu, danhDauLoi, datDanhSach… */
            get bang() { return bang; },
            /** Đang mở hay không. */
            get dangMo() { return !!(dlg && dlg.open); },
            /** Phần tử <dialog> (null trước lần mo() đầu tiên). */
            get phanTu() { return dlg; },
            /** Đổi tieuDe, ghiChu, huongDan, kiemTra, luu, chu, thongBaoNgoai, onXong, onDong… mà không dựng lại hộp thoại. */
            datTuyChon(cap) {
                Object.assign(tc, cap);
                if (dlg) { veChu(); capNhatDem(); }
                return ht;
            },
            /** Gỡ hộp thoại khỏi trang. */
            huy() {
                if (hoiXn) traLoiXn(false);
                if (dlg && dlg.open) dlg.close();
                if (bang) bang.huy();
                if (dlg) dlg.remove();
                dlg = bang = el = null;
            },
        };
        return ht;
    }

    /**
     * Đặt giá trị mặc định cho mọi hộp thoại tạo sau đó (gọi một lần khi khởi động trang): tuyChon của hopThoai và chu.
     *   BangDanExcel.hopThoaiMacDinh({ lopNut: { chinh: "btn btn-primary" }, chu: { luu: "Save" } });
     */
    function hopThoaiMacDinh(tuyChon) {
        if (!tuyChon) return;
        const { chu, ...conLai } = tuyChon;
        Object.assign(hdMacDinh.tuyChon, conLai);
        if (chu) Object.assign(hdMacDinh.chu, chu);
    }

    return {
        tao, macDinh, hopThoai, hopThoaiMacDinh, phanTichTSV, chuanHoa, boDau, dienChu, esc,
        phienBan: PHIEN_BAN,
    };
});
