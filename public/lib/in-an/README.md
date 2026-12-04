# InAn — xem trước, in, lưu PDF và xuất Excel văn bản hành chính

Thư viện JavaScript cho trang web. Bạn khai báo **mẫu in** bằng HTML; thư viện lo phần còn lại:

- modal xem trước toàn màn hình, chia trang A3/A4/A5 thật (Paged.js): bản xem trước và bản in là một;
- lặp dòng tiêu đề bảng khi bảng sang trang, đánh số trang từ trang 2 theo từng bản;
- panel **Tùy chọn** để người dùng sửa số quyết định, ngày ký, người ký… ngay trước khi in (giá trị được nhớ trong localStorage);
- nút **In / Lưu PDF** (hộp thoại in của trình duyệt);
- nút **Xuất Excel**: tải tệp .xlsx dựng từ chính bản in đang xem, giữ gộp ô, viền, cỡ và kiểu chữ, khổ giấy, lề;
- các khối dựng sẵn theo thể thức **Nghị định 30/2020/NĐ-CP**: quốc hiệu, bảng, chữ ký, nơi nhận, ngày tháng, số văn bản.

Thông tin chung:

- **Một tệp JS + một tệp CSS** (`in-an.js`, `in-an.css`) và thư mục `vendor/` chứa hai thư viện nhúng, nạp khi cần.
- **Không phụ thuộc thư viện nào** (không cần jQuery, Bootstrap, bundler). Không có bước build.
- Chạy được trong mạng nội bộ **không có Internet**: không gọi CDN nào.
- Phiên bản **2.1.0** · Trình duyệt: Chrome, Edge, Firefox, Safari bản hiện hành (cần ES2020). Bản in đẹp nhất trên Chrome và Edge.
- Phạm vi: thư viện **không** gọi máy chủ (mẫu tự lấy dữ liệu trong `taiDuLieu`) và không sinh PDF ở máy chủ (PDF do trình
  duyệt tạo qua "Lưu dưới dạng PDF").

Chạy thử ngay: mở [`vi-du.html`](vi-du.html) **qua máy chủ web** (xem [mục 1.3](#13-chạy-thử-vi-duhtml)).

## Mục lục

1. [Mang sang dự án khác](#1-mang-sang-dự-án-khác)
2. [Bắt đầu nhanh](#2-bắt-đầu-nhanh)
3. [Cấu hình — `InAn.caiDat`](#3-cấu-hình--inancaidattuychon)
4. [Khai báo mẫu — `InAn.dangKy`](#4-khai-báo-mẫu--inandangkykhoa-mau)
5. [Panel Tùy chọn](#5-panel-tùy-chọn)
6. [Hàm dựng sẵn (tham số `h`)](#6-hàm-dựng-sẵn-tham-số-h)
7. [API](#7-api)
8. [Xuất Excel](#8-xuất-excel)
9. [Tùy biến giao diện](#9-tùy-biến-giao-diện)
10. [Thao tác người dùng](#10-thao-tác-người-dùng)
11. [Ví dụ mẫu thường gặp](#11-ví-dụ-mẫu-thường-gặp)
12. [Phát triển thư viện](#12-phát-triển-thư-viện)
13. [Giới hạn và xử lý sự cố](#13-giới-hạn-và-xử-lý-sự-cố)

---

## 1. Mang sang dự án khác

### 1.1. Tệp nào cần chép

| Tệp | Cần chép? | Vai trò |
|---|---|---|
| `in-an.js` | **Bắt buộc** | Toàn bộ mã: API `InAn`, modal, panel Tùy chọn, dàn trang trong iframe, xuất Excel. |
| `in-an.css` | **Bắt buộc** | Toàn bộ kiểu: giao diện modal (phần 1) + kiểu của chính bản in theo NĐ 30 (phần 2). |
| `vendor/paged.polyfill.min.js` | **Bắt buộc** | Paged.js 0.4.3 — chia trang. Nạp trong iframe xem trước. |
| `vendor/exceljs.min.js` | Khi dùng Xuất Excel | ExcelJS 4.4.0 — ghi .xlsx. Nạp khi bấm Xuất Excel lần đầu. |
| `vendor/LICENSE-*` | Nên chép | Giấy phép MIT của hai thư viện trên. |
| `README.md`, `CHANGELOG.md`, `vi-du.html` | Nên chép | Tài liệu và ví dụ chạy thử. |

Chép cả thư mục `in-an/` vào phần tệp tĩnh của dự án (ASP.NET: `wwwroot/`; PHP/Node: `public/`), giữ `in-an.js`, `in-an.css` và
`vendor/` nằm cùng nhau, rồi nạp script:

```html
<script src="/in-an/in-an.js"></script>
<script>
    InAn.caiDat({ thuMucMau: "/mau-in/", tienToNho: "ten-ung-dung:in-an:" });   // tùy chọn — mục 3
</script>
```

- Thư viện gắn đối tượng toàn cục `window.InAn`. Với CommonJS/bundler: `const InAn = require("./in-an/in-an.js")`.
- `in-an.css` và `vendor/…` được tìm **cùng thư mục với `in-an.js`** (thư viện lấy vị trí đó từ thẻ `<script>`). Đặt tên thư mục
  khác cũng được; không có đường dẫn nào ghi cứng.
- **Không gộp `in-an.js` vào bundle** của dự án: iframe bản in nạp lại chính tệp chứa thư viện (xem
  [mục 12.1](#121-cách-thư-viện-chạy)), nên `in-an.js` phải là một tệp riêng, nạp bằng thẻ `<script src>`.
- `in-an.css` được tự chèn vào **đầu** `<head>` khi mở modal lần đầu, nên CSS của dự án nạp sau ghi đè được. Muốn kiểm soát thứ
  tự thì tự thêm `<link rel="stylesheet" href="/in-an/in-an.css">` **trước** CSS của dự án (thư viện thấy đã có thì không chèn nữa).
  Nạp ở trang chính không ảnh hưởng gì ngoài modal: kiểu bản in chỉ áp bên trong iframe (xem [mục 6.2](#62-class-có-sẵn-trong-in-ancss)).
- ASP.NET (ứng dụng chạy dưới thư mục ảo): viết đường dẫn bằng `@Url.Content("~/in-an/in-an.js")` và `@Url.Content("~/mau-in/")`.
- **Phải mở trang qua http(s)**, không mở bằng `file://`: bản xem trước là iframe `srcdoc` cần đọc được nội dung khung, và Paged.js
  tải CSS bằng `fetch`.

### 1.2. Checklist khi đưa vào dự án mới

1. Chép thư mục, nạp `in-an.js` (trong layout chung hoặc chỉ ở trang có nút In).
2. Gọi `InAn.caiDat({ thuMucMau: "…", tienToNho: "<ten-ung-dung>:in-an:" })`. Đặt `tienToNho` riêng cho mỗi ứng dụng chạy chung
   tên miền, để giá trị Tùy chọn đã nhớ không lẫn nhau.
3. Tạo `<thuMucMau>/<Nhom>/_truong.js` với thông tin cơ quan (mục 4), rồi viết mẫu theo mục 4–6. Có thể bắt đầu bằng cách chép một
   mẫu trong `vi-du.html` ra tệp riêng.
4. Đặt `--in-an-mau-chinh` theo màu của phần mềm (mục 9). Dùng Bootstrap: modal đã nằm trên modal Bootstrap (`z-index` 1080).
5. Có hệ thống thông báo riêng thì nối vào `khiLoi`: `InAn.caiDat({ khiLoi: m => toast(m) })`.
6. Máy chủ có Content-Security-Policy thì xem [mục 13.2](#132-xử-lý-sự-cố).
7. Sau khi cập nhật thư viện: người dùng nhấn **Ctrl+F5**, hoặc gắn tham số phiên bản `in-an.js?v=2.1.0` — thư viện tự gắn cùng
   `?v=` cho `in-an.css` và `vendor/…` (tệp cùng origin).

### 1.3. Chạy thử `vi-du.html`

`vi-du.html` gồm 5 mẫu khai báo ngay trong trang (danh sách có nhóm, quyết định nhiều trang, nhiều bản khổ A5 ngang, bảng gộp ô
khổ A4 ngang có Excel riêng, mẫu lỗi). Mở qua một máy chủ web bất kỳ, ví dụ:

```bash
cd <thư mục chứa in-an/>
python -m http.server 8080        # hoặc: npx serve .
# mở http://localhost:8080/in-an/vi-du.html
```

Trong dự án ASP.NET: chạy dự án rồi mở `https://localhost:<cổng>/in-an/vi-du.html`. Không muốn đưa `vi-du.html` lên máy chủ chạy thật
thì xóa tệp này khi triển khai.

## 2. Bắt đầu nhanh

Tạo tệp mẫu `/mau-in/CongTy/DanhSach.js`:

```js
InAn.dangKy("CongTy/DanhSach", {
    tieuDe: "Danh sách nhân viên",
    taiDuLieu: async p => (await fetch(`/api/nhan-vien?phong=${p.phong}`)).json(),
    mau: (ds, p, { html, bang }) => html`
        <p class="tieu-de">Danh sách nhân viên</p>
        ${bang(ds, [
            { tieuDe: "TT", stt: true, rong: "12mm" },
            { tieuDe: "Họ và tên", truong: "hoTen" },
            { tieuDe: "Chức vụ", truong: "chucVu", rong: "45mm" },
        ])}`,
});
```

Gọi từ nút In của màn hình:

```js
document.getElementById("btnIn").onclick = () => InAn.xemTruoc("CongTy/DanhSach", { phong: 3 });
```

Lần bấm đầu, thư viện nạp `/mau-in/CongTy/_truong.js` (nếu có) rồi đến `/mau-in/CongTy/DanhSach.js`. Tiếp đó nó gọi `taiDuLieu`,
dựng bản in và mở modal. Người dùng chọn **In / Lưu PDF** hoặc **Xuất Excel**.

Không muốn tách tệp: gọi `InAn.dangKy(...)` ngay trên trang trước khi `xemTruoc` (như `vi-du.html`). Khi đó khóa mẫu có dạng tùy ý.

## 3. Cấu hình — `InAn.caiDat(tuyChon)`

Gọi một lần sau khi nạp script. Chỉ truyền những mục cần đổi. Hàm trả về cấu hình hiện tại. Tên tùy chọn sai sẽ có cảnh báo ở
console.

| Tùy chọn | Mặc định | Ý nghĩa |
|---|---|---|
| `thuMucMau` | `"mau/"` | Thư mục chứa `<Nhom>/<TenMau>.js`. Đường dẫn tương đối tính theo thư mục thư viện; `"/…"` tính theo gốc site |
| `tepCss` | `"in-an.css"` | Đường dẫn tệp CSS của thư viện (nạp ở trang chính và trong iframe) |
| `pagedJs` | `"vendor/paged.polyfill.min.js"` | Đường dẫn Paged.js. Muốn dùng CDN thì truyền URL đầy đủ |
| `excelJs` | `"vendor/exceljs.min.js"` | Đường dẫn ExcelJS. Trang đã có `window.ExcelJS` thì không nạp lại |
| `excel` | `true` | `false` = ẩn nút Xuất Excel ở mọi mẫu |
| `tienToNho` | `"in-an:"` | Tiền tố khóa localStorage nhớ giá trị Tùy chọn. Đặt riêng cho mỗi ứng dụng chung tên miền |
| `khiLoi` | `null` | `(thongDiep, loi) => …`: báo lỗi ra ngoài (ghi log, toast…). Lỗi vẫn hiện trong modal |

## 4. Khai báo mẫu — `InAn.dangKy(khoa, mau)`

`khoa` có dạng `"Nhom/TenMau"` (chữ, số, `_`, `-`), ứng với tệp `<thuMucMau>/Nhom/TenMau.js`. Một mẫu đã `dangKy` sẵn trên trang thì
không cần tệp.

```js
InAn.dangKy("Nhom/TenMau", {
    tieuDe:    "…" | p => "…",        // tiêu đề modal, cũng là tên tệp PDF/Excel gợi ý
    khoGiay:   "A4",                   // "A3" | "A4" | "A5", thêm " landscape" cho khổ ngang
    le:        "20mm 15mm 20mm 30mm",  // lề: trên phải dưới trái (1–4 giá trị như CSS), mặc định theo NĐ 30
    css:       "…",                    // CSS riêng của mẫu, áp cho cả bản in và bản Excel
    taiDuLieu: async p => duLieu,      // trả null/undefined = báo lỗi "Không lấy được dữ liệu"
    tuyChon:   [ … ],                  // ô nhập ở panel Tùy chọn — mục 5
    nhoTheo:   "loai",                 // nhớ Tùy chọn riêng theo giá trị p.loai (vd luận văn / luận án)
    mau:       (duLieu, p, h) => h.html`…`,  // BẮT BUỘC — trả 1 bản hoặc mảng nhiều bản
    excel:     false | (duLieu, p, h) => h.html`…`,  // tùy chọn — mục 8
});
```

- `p` là các tham số màn hình truyền vào `xemTruoc`, cộng giá trị hiện tại của panel Tùy chọn (Tùy chọn ghi đè tham số cùng tên).
- `h` là bộ hàm dựng sẵn (mục 6).
- `mau()` chạy lại mỗi khi người dùng sửa một ô Tùy chọn, sau 0,4 giây. Hàm này **không** được gọi máy chủ: lấy dữ liệu trong
  `taiDuLieu`, vì `taiDuLieu` chỉ chạy một lần khi mở.
- **Nhiều bản trong một lần in:** `mau()` trả về một mảng. Mỗi phần tử là một bản (vd mỗi học viên một giấy xác nhận). Mỗi bản bắt
  đầu ở trang mới và được đánh số trang lại từ đầu.
- Khổ giấy là của cả lần dựng: Paged.js không trộn được trang đứng và trang ngang. Cần cả hai khổ thì tách thành hai mẫu.
- Tệp mẫu nên bọc trong `(function () { … })();` để hàm phụ không thành biến toàn cục.

**Thông tin chung của nhóm** — `InAn.truong(nhom, thongTin)`, đặt trong `<thuMucMau>/<Nhom>/_truong.js` (nạp trước mẫu đầu tiên của
nhóm, không có tệp cũng được):

```js
InAn.truong("CongTy", {
    coQuanCha: "TỔNG CÔNG TY X",   coQuan: "CÔNG TY Y",   tenDayDu: "Công ty Y",
    kyHieu: "CTY",   diaDanh: "Hà Nội",   nguoiBanHanh: "Giám đốc Công ty Y",
    thuTruong: "GIÁM ĐỐC",   nguoiKy: "Nguyễn Văn A",
    // thêm khóa tùy ý — mẫu đọc qua h.truong
});
```

`h.quocHieu()` dùng `coQuanCha`, `coQuan` và `diaDanh`. `h.chuKy()` dùng `thuTruong` và `nguoiKy` làm mặc định. Phần mềm phục vụ nhiều
đơn vị thì mỗi đơn vị một nhóm mẫu (vd `TruongA/`, `TruongB/`), màn hình chọn khóa theo đơn vị đang dùng.

## 5. Panel Tùy chọn

```js
tuyChon: [
    { ten: "So_qd",   nhan: "Số quyết định", nho: false },
    { ten: "Ngay_ky", nhan: "Ngày ký", kieu: "date", macDinh: () => new Date() },
    { ten: "Nam",     nhan: "Năm học", macDinh: () => InAn.namHoc() },
    { ten: "Kieu",    nhan: "In theo", kieu: "select", macDinh: "a",
      luaChon: [["a", "Mỗi người một phiếu"], ["b", "Gộp một phiếu"]] },
    { ten: "Can_cu",  nhan: "Căn cứ", kieu: "textarea", soDong: 5, goiY: "Mỗi dòng một căn cứ." },
]
```

| Thuộc tính | Ý nghĩa |
|---|---|
| `ten` | Tên tham số, đọc trong mẫu bằng `p.<ten>` |
| `nhan` | Nhãn hiển thị |
| `kieu` | `text` (mặc định), `textarea`, `date`, `number`, `select` |
| `macDinh` | Giá trị, hoặc hàm `(thamSo, duLieu, truong) => giáTrị` |
| `nho` | `false` = không nhớ (số QĐ, ngày ký: mỗi lần một khác). Mặc định là nhớ |
| `luaChon` | Với `select`: `["a", "b"]` hoặc `[[giáTrị, nhãn], …]` |
| `soDong` | Số dòng của `textarea` |
| `goiY` | Dòng chú thích nhỏ dưới ô |

Giá trị ban đầu lấy theo thứ tự: tham số `xemTruoc` cùng tên → giá trị đã nhớ → `macDinh`. Ô kiểu `date` nhận `Date`, `"yyyy-mm-dd"`
hoặc `"dd/mm/yyyy"` (trong mẫu, `p.<ten>` của ô ngày luôn là `"yyyy-mm-dd"` hoặc rỗng). Nút "Khôi phục mặc định" xóa giá trị đã nhớ
của mẫu.

## 6. Hàm dựng sẵn (tham số `h`)

**Luôn dựng HTML bằng `h.html\`…\``**: giá trị chèn vào được escape tự động. Kết quả của `h.html` hoặc `h.raw` lồng bên trong thì
giữ nguyên. Mảng được nối lại. `false`, `null`, `undefined` thành chuỗi rỗng, nên viết được `${dieuKien ? html`…` : ""}`.

| Hàm | Kết quả |
|---|---|
| `html\`…\`` | HTML an toàn (template tag) |
| `raw(chuoi)` | Chèn HTML thô, **không** escape. Chỉ dùng cho chuỗi tự viết, không dùng cho dữ liệu người dùng |
| `e(v)` | Escape một giá trị thành chuỗi |
| `xuongDong(v)` | Chuỗi có `\n` → HTML có `<br>` |
| `ngay(v)` | `"05/09/2026"` |
| `ngayThang(v, diaDanh?)` | `"Hà Nội, ngày 05 tháng 9 năm 2026"`. Không có ngày thì in chỗ trống để điền tay |
| `soVanBan(so, "QĐ-CTY")` | `"123/QĐ-CTY"`. Số đã có `/` thì giữ nguyên; trống thì in `"......../QĐ-CTY"` |
| `choTrong(v, n=10)` | `v`, hoặc `n` dấu chấm khi `v` trống |
| `namHoc()` | Năm học hiện tại, vd `"2026-2027"` (trước tháng 9 tính là năm học trước) |
| `quocHieu({ so, ngay, …ghiĐè })` | Phần đầu 2 cột: cơ quan, số văn bản / quốc hiệu, tiêu ngữ, địa danh và ngày. `so` và `ngay` chỉ in khi được truyền |
| `bang(ds, cot, o)` | Bảng kẻ (mục 6.1) |
| `chuKy({ chucVu, ghiChu, hoTen })` | Khối chữ ký. `chucVu` nhiều dòng dùng `\n` (vd `"KT. GIÁM ĐỐC\nPHÓ GIÁM ĐỐC"`) |
| `chuKyNhieu([{…}, {…}])` | Nhiều chữ ký ngang hàng (biên bản) |
| `noiNhan(["Như trên;", "Lưu: VT."])` | Khối "Nơi nhận" |
| `chanVanBan({ noiNhan: […], chuKy: {…} })` | Chân văn bản 2 cột: nơi nhận và chữ ký |
| `dongKe(n=3)` | `n` dòng kẻ chấm để viết tay |
| `truong` | Thông tin nhóm (`InAn.truong`) |

### 6.1. `bang(dsDong, cot, o)`

```js
bang(ds, [
    { tieuDe: "TT", stt: true, rong: "12mm" },                  // số thứ tự
    { tieuDe: "Họ và tên", truong: "Ho_ten", rong: "50mm" },    // lấy d.Ho_ten
    { tieuDe: "Điểm", truong: "Diem", rong: "18mm", canh: "giua" },
    { tieuDe: "Hướng dẫn", giaTri: (d, stt) => xuongDong([d.Hd1, d.Hd2].filter(Boolean).join("\n")) },
], { nhomTheo: "Chuyen_nganh", tieuDeNhom: (k, dsNhom) => `Ngành: ${k} (${dsNhom.length})`, sttTheoNhom: false, trong: "Không có dữ liệu" })
```

- `rong` là độ rộng cột. Cột không ghi `rong` chia nhau phần còn lại.
- `canh`: `"giua"` hoặc `"phai"`.
- `nhomTheo` chèn một dòng tiêu đề nhóm (in đậm) mỗi khi giá trị cột đó đổi. `sttTheoNhom: true` đánh lại số thứ tự trong từng nhóm.
- Bảng phức tạp hơn (gộp ô `rowspan`) thì tự viết `<table class="bang">…</table>` bằng `h.html`. Bọc mỗi nhóm dòng trong
  `<tbody class="khong-tach">` để nhóm không bị tách qua trang (mẫu 4 trong `vi-du.html`).

### 6.2. Class có sẵn trong `in-an.css`

| Class | Dùng cho |
|---|---|
| `ten-loai` | Tên loại văn bản: "QUYẾT ĐỊNH", "BIÊN BẢN" (in hoa, đậm, 14pt) |
| `trich-yeu` + `gach-ngan` | Trích yếu và đường gạch ngắn bên dưới |
| `tieu-de` / `tieu-de-bang` | Tiêu đề in hoa căn giữa / tiêu đề ngay trên bảng |
| `ghi-chu-kem` | "(Kèm theo Quyết định số …)" (nghiêng, căn giữa) |
| `noi-dung` | Đoạn văn bản: căn đều, thụt đầu dòng 1cm. Thêm `can-cu` để in nghiêng các căn cứ |
| `thong-tin` | Khối "Nhãn: giá trị" của biểu mẫu |
| `bang` / `bang-tron` | Bảng kẻ / bảng không kẻ |
| `canh-giua`, `canh-phai`, `canh-deu`, `dam`, `nghieng`, `hoa` | Tiện ích chữ |
| `ngat-trang` | Ngắt trang sau phần tử |

Mặc định: Times New Roman 13pt, giãn dòng 1,35. Đổi cho một mẫu bằng `css`, vd
`css: "body{font-size:12pt} table.bang{font-size:11pt}"`.

Các class này chỉ có tác dụng **bên trong bản in**: phần 2 của `in-an.css` viết dưới dạng `:where(.ban-in) .ten-loai`,
`:where(html.in-an-ban-in) body`… Trang chính có class trùng tên (`.bang`, `.tieu-de`…) cũng không bị ảnh hưởng. `:where()` không cộng
độ ưu tiên, nên `css` của mẫu viết bình thường (`table.bang{…}`) vẫn ghi đè được.

## 7. API

| Hàm | Mô tả |
|---|---|
| `InAn.caiDat(tuyChon)` | Cấu hình (mục 3) |
| `InAn.xemTruoc(khoa, thamSo?)` | Mở modal và dựng bản in. Trả Promise, xong khi đã nạp mẫu và dữ liệu |
| `InAn.dong()` | Đóng modal |
| `InAn.dangKy(khoa, mau)` | Khai báo mẫu (mục 4) |
| `InAn.truong(nhom, thongTin)` | Thông tin chung của nhóm mẫu |
| `InAn.html`, `InAn.raw`, `InAn.ngay`, `InAn.ngayThang`, `InAn.namHoc` | Các hàm như trong `h`, dùng được ngoài mẫu |
| `InAn.phienBan` | `"2.1.0"` |

## 8. Xuất Excel

Không phải khai gì: nút **Xuất Excel** chuyển chính bản in đang xem (đã áp giá trị Tùy chọn) sang .xlsx.

Cách chuyển:

- Thư viện dựng lại các bản trong một iframe ẩn, rộng đúng bằng vùng chữ của trang (khổ giấy trừ lề), với `in-an.css` và `css` của
  mẫu, rồi đọc bố cục thật.
- Cột Excel lấy theo mép trái/phải các ô bảng; các mép cách nhau dưới 3mm được gộp làm một. Độ rộng cột theo mm thật.
- Mỗi dòng bảng là một dòng Excel. Mỗi khối chữ (`p`, `div`…) cũng là một dòng, gộp ô theo đúng bề ngang của khối.
- Giữ được: chữ đậm/nghiêng/gạch chân trong cùng một ô, cỡ chữ, căn lề, viền, `colspan`/`rowspan`, dòng trống chỗ ký.
- Tệp có sẵn khổ giấy, hướng giấy và lề của mẫu, ẩn lưới, số trang ở giữa phía trên từ trang 2. Bản có bảng `bang` thì lặp dòng tiêu
  đề bảng khi in.
- Nhiều bản nằm chung một sheet, có ngắt trang giữa các bản.
- Ô chỉ chứa số nguyên được ghi thành số.

Ghi đè theo mẫu:

```js
excel: false,                                     // mẫu này không xuất Excel (ẩn nút)
excel: (ds, p, h) => h.html`<table class="bang">…</table>`,   // Excel dùng HTML khác bản in (vd chỉ bảng, thêm cột)
```

Để ra tệp Excel đẹp:

- Dựng bảng bằng `<table>` (`h.bang`, `h.quocHieu`, `h.chanVanBan` đều là bảng), không dùng flex hay grid để chia cột.
- Hạn chế `float` và `position`.

Giới hạn:

- Số trang trong Excel đánh liên tục cho cả sheet, không đánh lại cho từng bản.
- Mẫu vừa có quốc hiệu 2 cột vừa có bảng nhiều cột có thể sinh vài ô gộp trong cột dữ liệu, vì mép không trùng nhau.
- Đường gạch trang trí ngắn (dưới trích yếu) chỉ giữ được khi gần trùng mép cột.

## 9. Tùy biến giao diện

Không sửa `in-an.css`. Đặt biến trong CSS của dự án:

```css
.in-an {
    --in-an-mau-chinh: #0f766e;   /* nút In, viền ô đang nhập — mặc định #2563eb */
    --in-an-mau-excel: #15803d;   /* nút Xuất Excel */
    --in-an-mau-loi: #dc2626;
    --in-an-co-chu: 14px;
    --in-an-z: 1080;              /* trên modal Bootstrap (1055), dưới toast (1090) */
    --in-an-nen-xem: #5f6368;
    --in-an-bo-goc: 6px;
    --in-an-rong-tuy-chon: 300px; /* độ rộng MẶC ĐỊNH của panel Tùy chọn (người dùng kéo dãn được) */
    font-family: inherit;         /* dùng phông của trang thay cho system-ui */
}
```

Độ rộng panel Tùy chọn: người dùng kéo dãn trong khoảng 220px → 60% vùng xem (tối đa 720px); giá trị được nhớ trong localStorage
ở khóa `<tienToNho>rong-tuy-chon` (chung cho mọi mẫu) và ghi vào biến `--in-an-rong-tuy-chon` trên phần tử `.in-an`. Bấm đúp tay kéo
thì xóa giá trị đã nhớ, panel về độ rộng mặc định của CSS.

Mọi class của modal có tiền tố `in-an-`. Thư viện không ghi đè kiểu toàn cục của trang. Lúc modal mở, thư viện chỉ thêm class
`in-an-khoa-cuon` vào `<html>` để khóa cuộn trang.

Đổi kiểu **bản in**: cho một mẫu thì dùng `css` của mẫu (mục 4); cho mọi mẫu của dự án thì đặt CSS chung vào một chuỗi rồi truyền
vào `css` của từng mẫu, hoặc sửa phần 2 của `in-an.css` (khi đó ghi lại trong `CHANGELOG.md` để lần nâng cấp sau không mất).

## 10. Thao tác người dùng

| Thao tác | Kết quả |
|---|---|
| `−` / `100%` / `+` | Thu nhỏ / vừa khung / phóng to bản xem trước. Màn hẹp mở sẵn ở "vừa khung" |
| Tùy chọn | Ẩn/hiện panel. Màn hẹp: panel nổi đè lên bản xem trước, mặc định ẩn |
| Kéo mép trái panel Tùy chọn | Đổi độ rộng panel (được nhớ). Bấm đúp: về mặc định. Bàn phím: Tab tới tay kéo rồi ← / → (Shift: bước lớn), Home / End: hẹp nhất / rộng nhất. Màn hẹp không kéo |
| Ctrl+P | In (kể cả khi đang bấm trong bản xem trước) |
| Esc | Đóng modal, trả focus về nút đã mở modal |
| Tab | Chỉ đi vòng trong modal |

Modal có `role="dialog"` và `aria-modal="true"`, và chặn sự kiện `focusin` lan ra ngoài, nên mở chồng lên một modal Bootstrap vẫn
nhập được.

## 11. Ví dụ mẫu thường gặp

Bản chạy được của các ví dụ dưới đây nằm trong `vi-du.html`.

**Văn bản có căn cứ** (quyết định, công văn):

```js
InAn.dangKy("CongTy/QuyetDinh", {
    tieuDe: "Quyết định",
    tuyChon: [
        { ten: "So_qd", nhan: "Số quyết định", nho: false },
        { ten: "Ngay_qd", nhan: "Ngày ký", kieu: "date", nho: false, macDinh: () => new Date() },
        { ten: "Can_cu", nhan: "Căn cứ", kieu: "textarea", soDong: 5, goiY: "Mỗi dòng một căn cứ." },
    ],
    mau: (ds, p, { html, quocHieu, soVanBan, chanVanBan, truong }) => html`
${quocHieu({ so: soVanBan(p.So_qd, "QĐ-" + truong.kyHieu), ngay: p.Ngay_qd })}
<p class="ten-loai">Quyết định</p>
<p class="trich-yeu">Về việc …</p>
<div class="gach-ngan"></div>
<div class="noi-dung can-cu">${String(p.Can_cu || "").split("\n").filter(Boolean).map(s => html`<p>${s}</p>`)}</div>
<p class="tieu-de">Quyết định:</p>
<div class="noi-dung"><p><b>Điều 1.</b> …</p></div>
${chanVanBan({ noiNhan: ["Như Điều 3;", "Lưu: VT."], chuKy: { chucVu: "KT. GIÁM ĐỐC\nPHÓ GIÁM ĐỐC", hoTen: "Trần Văn B" } })}`,
});
```

**Mỗi người một bản** (giấy mời, giấy xác nhận, phiếu chấm):

```js
mau: (ds, p, { html, quocHieu, chuKy }) => ds.map(d => html`
${quocHieu()}
<p class="ten-loai">Giấy mời</p>
<div class="thong-tin"><p>Kính mời: <b>${d.Ho_ten}</b></p></div>
${chuKy()}`),
```

**Biểu mẫu điền tay:** `<p>Nhận xét:</p>${h.dongKe(5)}` in 5 dòng kẻ chấm.

**Phần kèm theo sang trang mới:** khai `css: ".ngat-truoc{break-before:page}"` rồi gắn class `ngat-truoc` cho tiêu đề phần kèm theo
(hoặc đặt `<div class="ngat-trang"></div>` ngay trước nó).

**Lấy dữ liệu nhiều nguồn:**

```js
taiDuLieu: async p => {
    const [hoiDong, thanhVien] = await Promise.all([
        fetch(`/api/hoi-dong/${p.id}`).then(r => r.json()),
        fetch(`/api/hoi-dong/${p.id}/thanh-vien`).then(r => r.json()),
    ]);
    return { hoiDong, thanhVien };
},
```

## 12. Phát triển thư viện

### 12.1. Cách thư viện chạy

```
Trang chính                                   iframe xem trước (srcdoc)
──────────────────────────────────────────    ───────────────────────────────────────────────
in-an.js  → InAn.xemTruoc(khoa, thamSo)       <html class="in-an-ban-in" data-in-an-khung>
   nạp mẫu (thuMucMau) → taiDuLieu()            <link in-an.css>        ← cùng tệp với trang chính
   mau(duLieu, p, h) → HTML các bản             <style>@page{size;margin;số trang}</style> + css mẫu
   dựng srcdoc ─────────────────────────────►   <section class="ban-in">…</section> × số bản
                                                <script in-an.js>       ← thấy data-in-an-khung:
   frameElement.inAn.xong(luot, soTrang) ◄──────   chỉ chạy phần 10 (PagedConfig, lặp thead,
   (cập nhật số trang, mở nút In)                  đánh số trang, Ctrl+P / Esc)
                                                <script vendor/paged.polyfill.min.js>
Xuất Excel: dựng iframe ẩn rộng = vùng chữ, cùng in-an.css + css mẫu → đọc bố cục → ExcelJS → .xlsx
```

- iframe nạp lại **chính `in-an.js`** (trình duyệt lấy từ bộ nhớ đệm) thay cho script nội tuyến, nhờ vậy chạy được với CSP
  `script-src 'self'`. `in-an.js` phải đứng **trước** Paged.js vì Paged.js đọc `window.PagedConfig` ngay khi nạp.
- Bố cục `in-an.js` (đánh số trong chú thích): 1 Cấu hình · 2 HTML an toàn, ngày tháng · 3 Hàm dựng sẵn `h` · 4 Đăng ký, nạp mẫu ·
  5 Nhớ Tùy chọn · 6 CSS, icon · 7 Modal · 8 Dựng bản in, thu phóng, in · 9 Xuất Excel · 10 Chạy trong iframe · 11 Xuất API.
- `in-an.css`: phần 1 giao diện modal (class `in-an-*`), phần 2 kiểu bản in.

### 12.2. Quy tắc khi sửa

- Kiểu bản in mới: viết dưới phần 2 của `in-an.css`, bọc `:where(.ban-in)`. Thuộc tính ngắt trang (`break-before`, `break-after`,
  `break-inside`) **phải** neo vào `.ban-in`, không neo vào `html`/`body`: Paged.js tìm phần tử cần ngắt bằng `querySelectorAll` trên
  đoạn nội dung đã tách khỏi trang, nơi không còn `<html>`.
- Không khai `size`/`margin` trong `@page` ở CSS: `in-an.js` ghi một rule `@page` duy nhất theo `khoGiay`/`le` của mẫu (Paged.js gộp
  hai rule `@page` cùng khai `size` thì giữ sai khổ).
- Số trang dùng bộ đếm riêng `so-trang` (phần 10 ghi `counter-reset` cho từng trang), không dùng `counter(page)`: khi in, Chrome bỏ
  qua `counter-reset` của `page`.
- Hàm `chayTrongKhung` (phần 10) chạy trong iframe, nơi phần còn lại của `in-an.js` không chạy: không dùng biến/hàm nào ngoài nó.
- Giữ API tương thích trong cùng phiên bản chính; mọi thay đổi ghi vào `CHANGELOG.md`.

### 12.3. Kiểm thử

Chưa có bộ kiểm thử tự động. Trước khi phát hành, mở `vi-du.html` và với **từng** mẫu kiểm tra:

1. Số trang trên thanh tiêu đề đúng; bảng sang trang có lặp dòng tiêu đề; số trang in ở giữa phía trên từ trang 2, đánh lại từ 1 ở
   mỗi bản (mẫu 3).
2. Sửa ô Tùy chọn → bản in dựng lại, giữ vị trí cuộn; đóng mở lại → giá trị được nhớ (trừ ô `nho: false`); "Khôi phục mặc định" chạy.
3. In / Lưu PDF trên Chrome và Edge: khổ giấy, lề, số trang đúng như bản xem trước.
4. Xuất Excel: mở tệp bằng Excel, xem Page Layout — khổ, hướng, lề, gộp ô, viền, lặp tiêu đề bảng.
5. Mẫu 5 báo lỗi trong modal; Esc đóng modal, focus trở về nút; Tab đi vòng trong modal; màn hẹp (DevTools, 375px) dùng được.

## 13. Giới hạn và xử lý sự cố

### 13.1. Giới hạn

- Paged.js không trộn được trang đứng và trang ngang trong một lần dựng.
- Mẫu rất lớn (hàng nghìn dòng) dàn trang chậm hơn hẳn: Paged.js đo từng trang trong trình duyệt. Nên chia nhỏ (lọc theo lớp, theo
  đợt) trước khi in.
- Bản in đẹp nhất trên Chrome và Edge; trình duyệt khác nên kiểm tra lại bằng mục 12.3 trước khi dùng.
- Không mở được bằng `file://` (mục 1.1).

### 13.2. Xử lý sự cố

| Hiện tượng | Nguyên nhân, cách xử lý |
|---|---|
| Modal mở rồi báo "Không tải được tệp mẫu in: …" | Sai `thuMucMau`, hoặc tệp mẫu không tồn tại. Xem đường dẫn trong thông báo; ASP.NET dưới thư mục ảo dùng `@Url.Content("~/mau-in/")` |
| "Tệp mẫu chưa gọi InAn.dangKy(…)" | Khóa trong `dangKy` của tệp khác với khóa gọi `xemTruoc` (phân biệt hoa thường) |
| Đứng ở "Đang dàn trang…" mãi | Không tải được `vendor/paged.polyfill.min.js` (xem tab Network), hoặc lỗi JS trong iframe (xem Console, chọn khung "srcdoc") |
| Modal không có kiểu / bản in không có phông Times | Không tải được `in-an.css` (404). Kiểm tra tệp nằm cạnh `in-an.js`, hoặc khai `tepCss` |
| Trang mở bằng `file://` không xem trước được | Mở qua máy chủ web (mục 1.3) |
| Máy chủ có Content-Security-Policy | Thư viện không dùng script nội tuyến nên `script-src 'self'` là đủ. Cần thêm `style-src 'self' 'unsafe-inline'` (thư viện và Paged.js chèn thẻ `<style>`, mẫu dùng `style="…"`) và `connect-src 'self'` (Paged.js tải CSS bằng `fetch`). Dùng CDN cho Paged.js/ExcelJS thì thêm tên miền CDN vào `script-src` |
| Sửa `in-an.css`/`in-an.js` mà người dùng vẫn thấy bản cũ | Bộ nhớ đệm trình duyệt: Ctrl+F5, hoặc nạp `in-an.js?v=<phiên bản>` |
| Modal nằm dưới modal/thanh menu của trang | Tăng `--in-an-z` (mục 9) |
| Toast của trang bị modal che | Toast cần `z-index` lớn hơn `--in-an-z` (Bootstrap: 1090 > 1080) |
| Nút Xuất Excel báo "Không tải được thư viện xuất Excel" | Thiếu `vendor/exceljs.min.js` hoặc sai `excelJs` |
| Tên tệp PDF không như ý | Trình duyệt lấy tên theo `tieuDe` của mẫu; đổi `tieuDe` |
| Tùy chọn của hai ứng dụng chung tên miền lẫn nhau | Đặt `tienToNho` khác nhau |

### 13.3. Nâng cấp từ 1.x

- Bỏ `in-an-giao-dien.css`, `in-an-trang.js`, `in-an-excel.js` (đã gộp vào `in-an.js` và `in-an.css`); bỏ thư mục `mau/ViDu/` (thay
  bằng `vi-du.html`).
- Trang tự thêm `<link href=".../in-an-giao-dien.css">` thì đổi thành `.../in-an.css`.
- Mẫu, `InAn.caiDat`, `InAn.dangKy`, `InAn.truong`, `InAn.xemTruoc` giữ nguyên. Không còn biến toàn cục `window.InAnExcel`.
- Thư mục mẫu mặc định vẫn là `mau/` (bên trong thư viện); nên đặt `thuMucMau` ra ngoài thư mục thư viện để lần nâng cấp sau chỉ cần
  thay thư mục `in-an/`.
