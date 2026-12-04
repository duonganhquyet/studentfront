# BangDanExcel

Bảng nhập liệu kiểu bảng tính cho trang web. Người dùng copy các ô trong **Excel / Google Sheets / LibreOffice** rồi nhấn
**Ctrl+V** vào bảng; dữ liệu được điền từ ô đang chọn xuống dưới và sang phải, giống Excel. Lập trình viên lấy dữ liệu ra
bằng `layDuLieu()`.

- **Không phụ thuộc thư viện nào** (không cần jQuery, Bootstrap). Chạy được cả khi mở tệp bằng `file://`.
- **Một tệp JS + một tệp CSS**, hai lớp dùng:
  1. **Bảng** (`BangDanExcel.tao`): dựng bảng, xử lý dán, kiểm tra theo khai báo cột, đánh dấu lỗi, lấy dữ liệu.
  2. **Hộp thoại nhập liệu** (`BangDanExcel.hopThoai`, dùng hay không tùy bạn): dựng sẵn cả quy trình *dán → kiểm tra → lưu → báo kết quả*.
     Dự án chỉ viết hai hàm `kiemTra` (nếu cần) và `luu`.
- Phiên bản **2.0.0** · Trình duyệt: Chrome/Edge/Firefox/Safari bản hiện hành (hộp thoại cần thẻ `<dialog>`: Chrome 37+, Firefox 98+, Safari 15.4+).
- Giao diện, tên hàm và thông báo bằng tiếng Việt; đổi chữ bằng `chu` / `macDinh` (xem [mục 9](#9-tùy-biến)).

Mở [`vi-du.html`](vi-du.html) bằng trình duyệt để thử ngay (không cần máy chủ).

## Mục lục

1. [Mang sang dự án khác](#1-mang-sang-dự-án-khác)
2. [Bắt đầu nhanh](#2-bắt-đầu-nhanh)
3. [Khai báo cột và tùy chọn](#3-khai-báo-cột-và-tùy-chọn)
4. [Hành vi](#4-hành-vi)
5. [Phương thức của bảng](#5-phương-thức-của-bảng)
6. [Kiểm tra dữ liệu](#6-kiểm-tra-dữ-liệu)
7. [Hộp thoại nhập liệu](#7-hộp-thoại-nhập-liệu)
8. [Ví dụ](#8-ví-dụ)
9. [Tùy biến](#9-tùy-biến)
10. [Phát triển thư viện](#10-phát-triển-thư-viện)
11. [Giới hạn và xử lý sự cố](#11-giới-hạn-và-xử-lý-sự-cố)

---

## 1. Mang sang dự án khác

### 1.1. Tệp nào cần chép

| Tệp | Cần chép? | Vai trò |
|---|---|---|
| `bangDanExcel.js` | **Bắt buộc** | Toàn bộ logic: bảng dán + hộp thoại nhập liệu. |
| `bangDanExcel.css` | **Bắt buộc** | Toàn bộ giao diện: bảng dán + hộp thoại. Nạp bằng `<link>` (thư viện không tự chèn CSS). |
| `bangDanExcel.d.ts` | Khuyến nghị | Khai báo kiểu: gợi ý code trong VS Code / TypeScript. |
| `README.md`, `CHANGELOG.md`, `vi-du.html` | Nên chép | Tài liệu và ví dụ chạy thử. |
| `kiem-thu/` | Chỉ khi phát triển thư viện | Kiểm thử tự động. **Không đưa lên máy chủ chạy thật.** |

Chép cả thư mục `bang-dan-excel/` vào phần tệp tĩnh của dự án (ASP.NET: `wwwroot/`; PHP/Node: thư mục `public/`) rồi nạp:

```html
<link rel="stylesheet" href="/bang-dan-excel/bangDanExcel.css">
<script src="/bang-dan-excel/bangDanExcel.js"></script>
```

- Thư viện gắn `window.BangDanExcel`. Với CommonJS/bundler: `const BangDanExcel = require("./bang-dan-excel/bangDanExcel.js")`
  (đã có sẵn `tao` và `hopThoai`).
- Không có bước build. Muốn gộp/nén thì dùng công cụ của dự án (esbuild, terser, …).
- Dự án có thể đặt tên thư mục khác; không có đường dẫn nào được ghi cứng trong mã.

### 1.2. Checklist khi đưa vào dự án mới

1. Chép thư mục, nạp các thẻ `<link>` (CSS) và `<script>` ở trên (có thể nạp trong layout chung hoặc chỉ ở trang dùng).
   Quên `<link>` thì bảng vẫn chạy nhưng hiển thị trơ (không viền, không tô lỗi).
2. Gọi **một lần** khi khởi động trang để khớp giao diện dự án (tùy chọn):
   ```js
   BangDanExcel.hopThoaiMacDinh({
       lopNut: { chinh: "btn btn-primary", phu: "btn btn-outline-secondary", nguyHiem: "btn btn-outline-danger" },  // kiểu nút của dự án
       thongBaoNgoai: (loai, nd) => hamToastCuaDuAn(loai, nd),   // thông báo sau khi hộp thoại đóng
   });
   ```
   Đổi màu bằng biến CSS `--bde-chinh` (mặc định lấy `--primary` nếu trang có) — xem [mục 9](#9-tùy-biến).
3. Viết phần **riêng của dự án** (không nằm trong thư viện): hàm `luu` gọi API của bạn, hàm `kiemTra` nếu cần đối chiếu với máy chủ.
   Cách tổ chức khuyến nghị: mỗi dự án có một tệp "adapter" mỏng (ví dụ `nhap-lieu.js`) bọc `hopThoai` và chứa các hàm tra cứu
   riêng; **không sửa trực tiếp** các tệp thư viện.
4. Nếu dùng TypeScript/`// @ts-check`: thêm `bangDanExcel.d.ts` vào `include` của `tsconfig.json`/`jsconfig.json`.

## 2. Bắt đầu nhanh

### 2.1. Chỉ cần bảng

```html
<div id="vungBang" style="height: 420px"></div>
<button id="nutLuu">Lưu</button>

<link rel="stylesheet" href="/bang-dan-excel/bangDanExcel.css">
<script src="/bang-dan-excel/bangDanExcel.js"></script>
<script>
    const bang = BangDanExcel.tao("#vungBang", {
        cot: [
            { truong: "Ma_sv", tieuDe: "Mã học viên", rong: 130, batBuoc: true, khongTrung: true, tenKhac: ["Mã SV"] },
            { truong: "Ho_ten", tieuDe: "Họ tên", batBuoc: true },
            { truong: "Sdt", tieuDe: "Điện thoại", mau: /^0\d{9}$/, thongBaoMau: "Gồm 10 số, bắt đầu bằng 0." },
        ],
    });

    document.getElementById("nutLuu").addEventListener("click", () => {
        if (bang.kiemTra()) return bang.focus(...Object.values(bang.oCanSuaDauTien()));   // còn ô lỗi: tô đỏ và dừng
        const dsDong = bang.layDuLieu();
        // [{ Ma_sv: "2410001", Ho_ten: "Nguyễn Văn A", Sdt: "0912345678" }, …]
        console.log(dsDong);
    });
</script>
```

Bảng lấp đầy chiều cao của phần tử chứa (`height: 100%`) và tự cuộn bên trong, dòng tiêu đề cố định. **Hãy đặt chiều cao
cho phần tử chứa**; nếu không, bảng cao theo số dòng.

### 2.2. Hộp thoại nhập liệu (dán → kiểm tra → lưu)

```html
<button id="nutNhap">Nhập từ Excel</button>
<link rel="stylesheet" href="/bang-dan-excel/bangDanExcel.css">
<script src="/bang-dan-excel/bangDanExcel.js"></script>
<script>
    const nhap = BangDanExcel.hopThoai({
        tieuDe: "Nhập danh sách học viên",
        cot: [
            { truong: "Ma_sv", tieuDe: "Mã học viên", batBuoc: true, khongTrung: true },
            { truong: "Ho_ten", tieuDe: "Họ tên", batBuoc: true },
        ],
        // dsDong = [{ dong: 1, duLieu: { Ma_sv: "…", Ho_ten: "…" } }, …] — đã qua kiểm tra, không còn ô lỗi
        luu: async (dsDong, tienDo) => {
            const daLuu = [], loi = [];
            for (const [i, d] of dsDong.entries()) {
                const res = await fetch("/api/hoc-vien", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d.duLieu) });
                if (res.ok) daLuu.push(d.dong);
                else loi.push({ dong: d.dong, truong: "Ma_sv", thongBao: (await res.json()).message });
                tienDo(((i + 1) / dsDong.length) * 100);
            }
            return { daLuu, loi };       // dòng lưu được rời bảng; dòng lỗi ở lại, tô đỏ kèm lý do
        },
    });
    document.getElementById("nutNhap").onclick = () => nhap.mo();
</script>
```

## 3. Khai báo cột và tùy chọn

### 3.1. `BangDanExcel.tao(phanTu, tuyChon)`

- `phanTu`: phần tử DOM hoặc chuỗi selector của vùng chứa. Bảng được thêm vào cuối vùng này.
- Trả về đối tượng bảng ([mục 5](#5-phương-thức-của-bảng)). Một trang tạo được nhiều bảng.
- Ném lỗi (`Error`) nếu không tìm thấy vùng chứa, thiếu `tuyChon.cot` hoặc có cột không có `truong`.

### 3.2. Cột (`tuyChon.cot`, bắt buộc)

| Thuộc tính | Kiểu | Ý nghĩa |
|---|---|---|
| `truong` | chuỗi, **bắt buộc** | Tên khóa trong dữ liệu lấy ra, ví dụ `"Ma_sv"`. Không trùng giữa các cột. |
| `tieuDe` | chuỗi | Chữ trên đầu cột. Mặc định là `truong`. |
| `rong` | số (px) | Độ rộng cố định. Cột không khai báo chia đều phần còn lại. |
| `batBuoc` | boolean | Hiện dấu **\*** ở tiêu đề; `kiemTra()` báo lỗi khi ô trống. |
| `khongTrung` | boolean | `kiemTra()` báo lỗi khi trùng giá trị với dòng khác (không phân biệt hoa thường). |
| `mau` | RegExp hoặc chuỗi regex | Giá trị phải khớp. Bỏ qua ô trống. |
| `thongBaoMau` | chuỗi | Thông báo khi `mau` không khớp. Mặc định `chu.saiDinhDang`. |
| `kiemTra` | `(giaTri, dong, hang) => chuỗi lỗi` | Kiểm tra riêng. Trả chuỗi rỗng/`undefined` nếu hợp lệ. Bỏ qua ô trống. |
| `tenKhac` | mảng chuỗi | Các tên tiêu đề khác của cột, để nhận ra dòng tiêu đề người dùng lỡ copy kèm. |
| `danhSach` | mảng chuỗi | Gợi ý khi gõ (`<datalist>`). Người dùng vẫn gõ hoặc dán được giá trị khác. |
| `goiY` | chuỗi | Chữ mờ trong ô trống (placeholder). |

Thuộc tính khác bạn tự đặt được giữ nguyên trong `bang.cot` (dự án dùng cho quy ước riêng, ví dụ `nhomCot`, `kieu`).

### 3.3. Tùy chọn bảng

| Tùy chọn | Mặc định | Ý nghĩa |
|---|---|---|
| `soDongToiThieu` | `20` | Số dòng trống hiển thị sẵn. Bảng luôn giữ thêm một dòng trống ở cuối. |
| `boDongTieuDe` | `true` | Khi dán nhiều dòng, dòng đầu trùng tiêu đề cột (`tieuDe`/`truong`/`tenKhac`, không phân biệt dấu và hoa thường) thì bỏ. |
| `chuanHoa` | `true` | Đổi NBSP thành dấu cách, chuẩn Unicode NFC, gộp khoảng trắng thừa, cắt hai đầu. Áp dụng khi dán, khi rời ô và trong `layDuLieu()`. |
| `nutXoaDong` | `true` | Cột nút × xóa dòng ở cuối mỗi dòng. |
| `chu` | | Đổi chữ giao diện của bảng ([mục 9.2](#92-đổi-chữ-và-ngôn-ngữ)). |
| `onDan` | | `function (thongTin)` gọi sau mỗi lần dán khối. |
| `onThayDoi` | | `function (suKien)` gọi sau mỗi thay đổi do **người dùng** ([4.3](#43-sự-kiện)). |

## 4. Hành vi

### 4.1. Dán (Ctrl+V)

1. Người dùng bấm vào một ô rồi dán. Dữ liệu điền **bắt đầu từ ô đó, xuống dưới và sang phải**, giống Excel.
2. Dán **một cột**: điền xuống dưới. Dán **nhiều cột liền nhau**: điền sang phải theo đúng thứ tự đã copy.
3. Dán nhiều dòng hơn số dòng đang có: bảng **tự thêm dòng**. Dán tràn sang phải: **bỏ các cột thừa**, `onDan` cho biết `cotThua`.
4. Copy **một ô**: chèn tại vị trí con trỏ như dán bình thường (ký tự xuống dòng Excel thêm ở cuối được bỏ).
5. Ô nguồn chứa xuống dòng hoặc dấu `"` được đọc đúng (định dạng TSV có ngoặc kép). Xuống dòng trong ô đổi thành dấu cách.
6. Copy từ vùng đang lọc trong Excel: Excel chỉ copy các dòng đang hiển thị, nên bảng nhận đúng các dòng đó.
7. Dán đè lên ô đã có dữ liệu: ghi đè, đồng thời bỏ lỗi và ô chọn của các ô bị ghi đè.

> **Mẹo cho người dùng:** Excel cho copy nhiều cột *rời nhau* nếu chúng cùng dải dòng (Ctrl+click các cột); khi dán, các
> cột đó nằm liền nhau. Nếu thứ tự cột nguồn khác bảng, dán từng cột hoặc từng nhóm cột liền nhau.

### 4.2. Bàn phím và chuột

| Thao tác | Kết quả |
|---|---|
| `Enter` / `↓` | Xuống ô dưới; ở dòng cuối thì thêm dòng mới |
| `Shift+Enter` / `↑` | Lên ô trên |
| `Tab` / `Shift+Tab` | Sang ô kế / trước (mặc định của trình duyệt) |
| Gõ vào ô có lỗi hoặc ô chọn | Lỗi và ô chọn của ô đó mất (dữ liệu đã khác, cần kiểm tra lại) |
| Nút × cuối dòng | Xóa dòng; các dòng sau đánh số lại, lỗi đi theo dòng |

Bộ gõ tiếng Việt (IME) không bị Enter làm gián đoạn (`isComposing`).

### 4.3. Sự kiện

`onDan(thongTin)`:

```js
{ dong: 1, truong: "Ma_sv", soDong: 25, soCot: 3, cotThua: 0, boTieuDe: true }
// dong/truong: ô bắt đầu dán · soDong/soCot: phần đã điền · cotThua: số cột bị bỏ · boTieuDe: đã bỏ dòng tiêu đề
```

`onThayDoi(suKien)` — `suKien.loai` là một trong:

| `loai` | Khi nào | Kèm theo |
|---|---|---|
| `"dan"` | Dán khối | như `onDan` |
| `"nhap"` | Gõ trong ô | `dong`, `truong` |
| `"chon"` | Chọn trong ô chọn | `dong`, `truong`, `giaTri` |
| `"xoaDong"` | Bấm nút × | `dong` |
| `"them"` | Enter ở dòng cuối | `soDong` |

Các phương thức gọi từ code (`datDuLieu`, `danhDauLoi`, `xoaHet`…) **không** phát sự kiện.

## 5. Phương thức của bảng

`dong` luôn là **số dòng trên bảng, tính từ 1**. Lấy kèm số dòng bằng `layDuLieu({ kemSoDong: true })` (thêm khóa `_dong`) để
đánh dấu lỗi lại đúng dòng. `truong` không phải cột của bảng (hoặc bỏ trống) thì dùng **cột đầu tiên** — tiện cho lỗi của cả
dòng. Phương thức không trả giá trị thì trả về chính bảng, gọi nối được: `bang.xoaHet().focus()`.

| Phương thức | Mô tả |
|---|---|
| `layDuLieu({ kemSoDong, tatCa })` | Mảng object `{ truong: chuỗi }`. Mặc định chỉ các dòng có dữ liệu. `kemSoDong` thêm `_dong`; `tatCa` lấy cả dòng trống. |
| `datDuLieu(ds)` | Thay toàn bộ dữ liệu bằng mảng object `{ truong: giá trị }`. |
| `themDong(soDong = 10)` | Thêm dòng trống vào cuối. |
| `xoaDong(dong)` | Xóa một dòng hoặc nhiều dòng (`xoaDong([2, 5])`). |
| `xoaHet()` | Xóa toàn bộ dữ liệu, lỗi và ô chọn. |
| `kiemTra()` | Áp quy tắc khai báo ở cột ([mục 6](#6-kiểm-tra-dữ-liệu)), tô ô lỗi; trả về số ô cần sửa. |
| `danhDauLoi(dong, truong, thongBao, ghiDe = true)` | Tô đỏ ô, ghi thông báo dưới ô. `ghiDe = false`: ô đã có lỗi thì giữ lỗi cũ. |
| `layLoi(dong, truong)` | Thông báo lỗi của ô (`""` nếu không có). |
| `xoaDanhDau(dong?, truong?)` | Bỏ lỗi của một ô, một dòng (bỏ `truong`) hoặc cả bảng (không truyền gì). |
| `datLuaChon(dong, truong, { nhan, luaChon, daChon })` | Gắn ô chọn ngay dưới ô (vd chọn đúng người khi trùng tên). `luaChon: [{ giaTri, chu }]`. Chưa chọn = ô viền vàng và tính là cần sửa. |
| `layLuaChon(dong, truong)` | Giá trị đang chọn (`""` nếu chưa chọn); `null` nếu ô không có ô chọn. |
| `xoaLuaChon(dong?, truong?)` | Bỏ ô chọn (cùng quy tắc như `xoaDanhDau`). |
| `datDanhSach(truong, ds)` | Thay danh sách gợi ý của một cột. |
| `soDong()` / `soDongCoDuLieu()` | Tổng số dòng (kể cả trống) / số dòng có dữ liệu. |
| `soOCanSua()` | Số ô có lỗi cộng số ô có ô chọn mà chưa chọn. |
| `oCanSuaDauTien()` | `{ dong, truong }` của ô cần sửa đầu tiên, hoặc `null`. |
| `focus(dong = 1, truong?)` | Đặt con trỏ vào ô. |
| `khoa(bat = true)` | Khóa/mở khóa toàn bảng (đang lưu, chờ máy chủ). Dùng thuộc tính `inert`. |
| `huy()` | Gỡ bảng và sự kiện khỏi trang. |
| `phanTu` / `cot` | Phần tử gốc `div.bde` / bản sao khai báo cột. |

Tiện ích tĩnh trên `BangDanExcel`:

| | |
|---|---|
| `tao(phanTu, tuyChon)` | Dựng bảng. |
| `macDinh(tuyChon)` | Đặt mặc định cho mọi bảng tạo sau (tùy chọn và `chu`). |
| `phanTichTSV(text)` | Đọc chuỗi clipboard của bảng tính thành mảng hai chiều `[dòng][cột]`. |
| `chuanHoa(v)` / `boDau(v)` | Chuẩn hóa khoảng trắng và Unicode như khi dán / bỏ dấu tiếng Việt (`"Đề tài"` → `"De tai"`). |
| `dienChu(mau, giaTri)` | Thay `{tên}` trong chuỗi. |
| `phienBan` | `"2.0.0"` |

## 6. Kiểm tra dữ liệu

`bang.kiemTra()` áp các quy tắc **khai báo ở cột** lên các dòng có dữ liệu, tô đỏ ô sai kèm thông báo và trả về số ô cần sửa
của cả bảng. Mỗi ô giữ thông báo **đầu tiên** theo thứ tự:

1. `batBuoc` — ô trống → `chu.chuaNhap` ("Chưa nhập mã học viên.")
2. `mau` — không khớp → `thongBaoMau` hoặc `chu.saiDinhDang`
3. `kiemTra` — hàm riêng trả chuỗi lỗi
4. `khongTrung` — trùng dòng khác → `chu.trung` ("Trùng với dòng 3.")

Quy tắc **cần máy chủ** (tra cứu mã, kiểm tra tồn tại…) không nằm trong thư viện; tự làm rồi báo bằng `danhDauLoi`,
`datLuaChon` — hoặc đặt trong hàm `kiemTra` của hộp thoại ([7.2](#72-hàm-kiemtra-và-luu)).

Thông báo "Trùng với dòng …" tự bị bỏ khi số dòng đổi (xóa dòng) vì không còn đúng; bấm `kiemTra()` để tính lại. Sửa một ô
thì lỗi của ô đó mất ngay.

## 7. Hộp thoại nhập liệu

`BangDanExcel.hopThoai(tuyChon)` dựng (lười, ở lần `mo()` đầu) một `<dialog>` gồm: tiêu đề, hướng dẫn dán, ghi chú, **bảng dán**,
bộ đếm *"N dòng có dữ liệu · M ô cần sửa"*, nút *Thêm dòng / Xóa hết / Đóng / Lưu*, dòng thông báo, màn chờ có thanh tiến độ và
hỏi xác nhận khi xóa hết. Dữ liệu đang nhập **được giữ** giữa các lần đóng/mở.

### 7.1. Luồng khi bấm Lưu

```
bảng trống?  ──► báo "Bảng chưa có dữ liệu…", dừng
kiemTra()   quy tắc của cột (batBuoc, khongTrung, mau, kiemTra)
kiemTra     hàm của dự án (tùy chọn, thường hỏi máy chủ)   ← cùng lúc để gom hết lỗi một lượt
còn ô cần sửa? ──► tô màu + báo "Có N ô cần sửa… Chưa có dữ liệu nào được lưu.", KHÔNG gọi luu
luu(dsDong, tienDo)                                          ← dự án lưu
  ├─ lưu hết       → đóng hộp thoại, báo "Đã lưu N dòng." (ngoài hộp thoại), gọi onXong
  ├─ lưu một phần  → dòng lưu được rời bảng, dòng lỗi ở lại tô đỏ, hộp thoại giữ mở
  └─ luu ném lỗi   → báo lỗi chung, dữ liệu còn nguyên
```

Nguyên tắc: **còn ô cần sửa thì không dòng nào được lưu** (tránh lưu dở dang). Khi đang kiểm tra/lưu, bảng và nút bị khóa, Esc
và nút Đóng không có tác dụng.

### 7.2. Hàm `kiemTra` và `luu`

```ts
// Tùy chọn. Chạy sau quy tắc của cột, trước luu.
kiemTra(dsDong: Array<{ ...cácCột, _dong: number }>, bang: Bang) => Promise<Array<object> | void>
```

- Dùng `bang.danhDauLoi(r._dong, "truong", "lý do", false)` để tô lỗi; `bang.datLuaChon(...)` để bắt người dùng chọn.
- **Trả về mảng cùng độ dài** để thay/bổ sung dữ liệu từng dòng (ví dụ thêm `Ma_cb` tra được từ tên); không trả gì thì giữ nguyên.
- Giữ lựa chọn của lần Lưu trước: đọc `bang.layLuaChon(dong, truong)` *trước khi* gọi lại `datLuaChon` rồi truyền vào `daChon`.

```ts
// Bắt buộc. Chỉ được gọi khi không còn ô cần sửa.
luu(dsDong: Array<{ dong: number, duLieu: object }>, tienDo: (0..100) => void)
    => Promise<{ daLuu?: number[], loi?: Array<{ dong, truong?, thongBao? }>, loiChung?: boolean } | void>
```

- `daLuu`: các số `dong` đã lưu được → rời khỏi bảng.
- `loi`: dòng không lưu được → ở lại, ô `truong` (bỏ trống = cột đầu) tô đỏ kèm `thongBao`.
- `loiChung: true` (hoặc `luu` ném lỗi): báo lỗi chung "Đã lưu x/y dòng…", dữ liệu còn lại giữ nguyên.
- Trả `undefined`: coi như chưa lưu dòng nào.

### 7.3. Tùy chọn hộp thoại

| Tùy chọn | Mặc định | Ý nghĩa |
|---|---|---|
| `cot` | **bắt buộc** | Như bảng ([3.2](#32-cột-tuychoncot-bắt-buộc)). |
| `luu` | **bắt buộc** | Hàm lưu ([7.2](#72-hàm-kiemtra-và-luu)). |
| `kiemTra` | — | Hàm kiểm tra thêm. |
| `tieuDe` | `chu.tieuDe` | Tiêu đề hộp thoại. |
| `ghiChu` | — | Dòng chữ phụ dưới hướng dẫn (vd quy ước nhập). |
| `huongDan` | hướng dẫn dán mặc định | Chuỗi tự đặt (chữ thuần) hoặc `false` để ẩn. |
| `soDongThem` | `10` | Số dòng thêm mỗi lần bấm nút Thêm dòng. |
| `tuyChonBang` | — | Tùy chọn truyền thẳng vào `tao()` (`soDongToiThieu`, `chuanHoa`, `chu` của bảng…). |
| `lopNut` | — | `{ chinh, phu, nguyHiem }` — class **thêm vào** nút để dùng kiểu của dự án (Bootstrap…). |
| `thongBaoNgoai` | toast nhỏ của thư viện | `(loai, noiDung)` khi hộp thoại **đã đóng** (vd "Đã lưu 5 dòng"). `loai`: `thanhCong`/`canhBao`/`loi`/`thongTin`. |
| `xacNhan` | hỏi ngay trong hộp thoại | `async (noiDung) => boolean` để dùng hộp xác nhận của dự án. |
| `chu` | — | Đổi chữ ([9.2](#92-đổi-chữ-và-ngôn-ngữ)). |
| `onXong` | — | `({ tong, daLuu })` khi lưu hết. |
| `onDong` | — | Khi hộp thoại đóng. |

Đối tượng trả về: `mo()`, `dong()`, `bang` (bảng bên trong, có sau lần `mo()` đầu), `dangMo`, `phanTu` (thẻ `<dialog>`),
`datTuyChon({...})` (đổi `tieuDe`, `ghiChu`, `luu`, `kiemTra`, `chu`… không dựng lại), `huy()`.

> **Lưu ý `<dialog>` và "lớp trên cùng" (top layer).** Khi hộp thoại mở, mọi thứ ngoài nó bị che và không bấm được: toast, modal
> Bootstrap, hộp xác nhận của trang… đều **không hiện**. Vì vậy thư viện vẽ thông báo, màn chờ và hỏi xác nhận *bên trong* hộp
> thoại. `thongBaoNgoai` và hộp xác nhận của dự án (`xacNhan`) chỉ nên dùng khi chắc chắn không bị che. Trong hàm `luu`/`kiemTra`,
> không mở popup của trang.

## 8. Ví dụ

### 8.1. Trùng tên: cho người dùng chọn ngay trong ô

```js
kiemTra: async (dsDong, bang) => {
    const kq = await (await fetch("/api/tra-can-bo", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dsDong.map(r => r.Ten_cb)) })).json();   // [[{ma, ten}], …] theo thứ tự dòng
    return dsDong.map((r, i) => {
        const ds = kq[i];
        const hang = { ...r, Ma_cb: "" };
        if (!r.Ten_cb) return hang;
        if (ds.length === 0) bang.danhDauLoi(r._dong, "Ten_cb", `Không tìm thấy “${r.Ten_cb}”.`, false);
        else if (ds.length === 1) hang.Ma_cb = ds[0].ma;
        else {
            const truoc = bang.layLuaChon(r._dong, "Ten_cb") || "";            // giữ lựa chọn lần Lưu trước
            bang.datLuaChon(r._dong, "Ten_cb", {
                nhan: `— Trùng tên ${ds.length} người, chọn một —`,
                luaChon: ds.map(x => ({ giaTri: x.ma, chu: `${x.ma} · ${x.ten}` })),
                daChon: ds.some(x => x.ma === truoc) ? truoc : "",
            });
            hang.Ma_cb = bang.layLuaChon(r._dong, "Ten_cb");                   // "" nếu chưa chọn → còn ô cần sửa, không lưu
        }
        return hang;
    });
},
```

### 8.2. Gợi ý từ danh mục; dữ liệu giữ khi đóng/mở lại

```js
const dsBoMon = await (await fetch("/api/bo-mon")).json();
nhap.mo();                                                      // bang chỉ có sau lần mo() đầu
nhap.bang.datDanhSach("Bo_mon", dsBoMon.map(x => x.ten));
// Người dùng đóng hộp thoại rồi mở lại: nhap.mo() — dữ liệu vẫn còn.
```

### 8.3. Nhiều bộ cột trên một trang

Mỗi `hopThoai(...)` là một hộp thoại độc lập (dữ liệu riêng). Tạo sẵn các hộp ở nơi khởi động trang rồi gọi `.mo()` theo nút.
Nếu cùng một hộp phải đổi cột theo ngữ cảnh, hãy tạo hộp mới (`huy()` hộp cũ) thay vì sửa `cot`.

### 8.4. Dùng bảng riêng, không hộp thoại (ví dụ nhúng vào trang)

Xem [2.1](#21-chỉ-cần-bảng) và `vi-du.html` (phần 2).

## 9. Tùy biến

### 9.1. Giao diện (biến CSS)

CSS nằm ở tệp riêng `bangDanExcel.css` (phần bảng và phần hộp thoại); chú thích đầu tệp liệt kê biến. Các biến chỉ là *giá trị dự phòng* của `var()` và **không được khai báo trên `.bde`**, nên đặt ở bất cứ đâu cũng có tác dụng
(`:root`, vùng chứa hoặc chính `.bde`):

| Biến | Mặc định | Dùng cho |
|---|---|---|
| `--bde-chinh` | `var(--primary, #2563eb)` | Viền ô đang nhập, nút chính, thanh tiến độ |
| `--bde-loi` / `--bde-loi-nen` | `#d1242f` / `#fff0f0` | Ô lỗi, chữ thông báo, dấu \* |
| `--bde-chon` / `--bde-chon-nen` | `#bf8700` / `#fff8e6` | Ô có ô chọn chưa chọn |
| `--bde-vien` / `--bde-ke` | `#d0d7de` / `#e5e7eb` | Viền ngoài / kẻ ô |
| `--bde-dau-nen` | `#f6f8fa` | Nền dòng tiêu đề |
| `--bde-chu` / `--bde-phu` / `--bde-nen` | `#1f2937` / `#656d76` / `#fff` | Chữ / chữ phụ / nền |
| `--bde-bo-goc` / `--bde-co-chu` | `6px` / `13px` | Bo góc / cỡ chữ |
| `--bde-hd-rong` / `--bde-hd-cao` | `1180px` / `760px` | Kích thước tối đa của hộp thoại |

```css
:root { --bde-chinh: #0f766e; --bde-hd-rong: 1000px; }
```

Lớp CSS chính: `.bde` (vùng cuộn), `.bde-bang`, `.bde-o` (ô nhập), `td.bde-loi`, `td.bde-can-chon`, `.bde-thong-bao`, `.bde-chon`,
`.bde-nut-xoa`, `.bde-stt`; hộp thoại: `.bde-hd`, `.bde-hd-dau`, `.bde-hd-than`, `.bde-hd-chan`, `.bde-nut` (+ `-chinh`, `-nguy`).
Kiểu nút dùng `:where()` (độ ưu tiên 0) nên class của dự án (`lopNut`) luôn thắng. Muốn ghi đè quy tắc khác thì nạp CSS của dự án
**sau** tệp `bangDanExcel.css` (hoặc sửa thẳng tệp `.css` trong bản chép của dự án — mọi class đều có tiền tố `bde-`).

### 9.2. Đổi chữ và ngôn ngữ

Mọi chữ hiển thị nằm trong `chu` (bảng) và `chu` (hộp thoại). Chuỗi có `{tên}` được thay bằng giá trị tương ứng.

```js
// Cho cả trang, gọi một lần:
BangDanExcel.macDinh({ chu: { xoaDong: "Delete row", chuaNhap: "{cot} is required.", trung: "Duplicate of row {dong}." } });
BangDanExcel.hopThoaiMacDinh({ chu: { luu: "Save", dong: "Close", daLuuHet: "Saved {tong} rows." } });
```

Khóa của bảng: `xoaDong`, `chonMot`, `dong`, `chuaNhap` {cot}, `trung` {dong}, `saiDinhDang`.
Khóa của hộp thoại: `tieuDe`, `them` {n}, `xoaHet`, `dong`, `luu`, `huy`, `xacNhanXoaHet`, `chuaCoDuLieu`, `dem` {soDong}, `demLoi`
{soLoi}, `bangChuaCoDuLieu`, `canSua` {soLoi}, `dangKiemTra`, `dangLuu`, `loiKiemTra`, `luuKhongDuoc`, `daLuuHet` {tong},
`daLuuMotPhan` {daLuu},{tong}, `loiLuu` {daLuu},{tong}, `botCot` {soDong},{soCot},{cotThua}. Mặc định là tiếng Việt.
Văn bản hướng dẫn mặc định (có phím Ctrl+V) đổi bằng tùy chọn `huongDan`.

### 9.3. Mặc định toàn trang

`BangDanExcel.macDinh({...})` (cho bảng) và `BangDanExcel.hopThoaiMacDinh({...})` (cho hộp thoại, gồm cả `lopNut`,
`thongBaoNgoai`, `soDongThem`…) áp cho mọi đối tượng tạo **sau** đó; tùy chọn truyền khi tạo luôn thắng mặc định.

## 10. Phát triển thư viện

### 10.1. Cấu trúc mã

| Tệp | Nội dung |
|---|---|
| `bangDanExcel.js` | Bao UMD → **phần bảng**: hằng (`CHU_MAC_DINH`, `TUY_CHON_MAC_DINH`), tiện ích (`esc`, `boDau`, `chuanHoa`, `phanTichTSV`), `tao()`, `macDinh()` → **phần hộp thoại** (sau dòng chú thích `HỘP THOẠI NHẬP LIỆU`): hằng riêng `HD_CHU_MAC_DINH`, `HD_TUY_CHON_MAC_DINH`, `hdMacDinh`, `hopThoai()`, `hopThoaiMacDinh()` → đối tượng trả về. Hộp thoại chỉ dùng hàm công khai của phần bảng (`tao`, `dienChu`). |
| `bangDanExcel.css` | Hai phần: `BẢNG DÁN` và `HỘP THOẠI NHẬP LIỆU`; đầu tệp ghi danh sách biến `--bde-*`. |
| `bangDanExcel.d.ts` | Kiểu cho cả hai phần. **Cập nhật cùng lúc** khi đổi API. |
| `kiem-thu/` | `loi.test.js` (lõi), `hop-thoai.test.js` (hộp thoại), `_dom.js` (dựng trang giả bằng jsdom). |

Quy ước: tên hàm/biến/khóa bằng tiếng Việt không dấu như dự án nguồn (`truong`, `tieuDe`, `layDuLieu`…), tiền tố CSS `bde-`
(hộp thoại `bde-hd-`), mọi thông báo cho người dùng là tiếng Việt có dấu và nằm trong `chu`.

Nguyên tắc cần giữ:
- **Không phụ thuộc thư viện ngoài**; không thêm đường dẫn cứng; không dùng `localStorage`, `fetch`, `alert`/`confirm`.
- Dữ liệu người dùng luôn qua `esc()` trước khi vào `innerHTML`; chữ do dự án đặt (`huongDan`, `ghiChu`, `chu`) chỉ chèn bằng `textContent`.
- Không dùng thuộc tính `style="…"` trong mẫu HTML (CSP); đặt kiểu động bằng CSSOM (`el.style.x = …`). Có test quét mã nguồn.
- Biến CSS chỉ làm giá trị dự phòng của `var()` trong tệp `.css`, không khai báo trên phần tử của thư viện.
- Thông báo/hỏi trong hộp thoại phải vẽ bên trong `<dialog>` (top layer).
- Module mở rộng mới: nạp sau lõi, dùng `B.dienChu`, gắn hàm lên `B`; CSS của module để ở tệp `.css` riêng cùng thư mục (tiền tố class riêng, dùng lại biến `--bde-*`).

### 10.2. Chạy kiểm thử

```bash
cd kiem-thu
npm install        # cài jsdom (chỉ để thử)
npm test           # node --test
```

Chạy trong bản sao **ngoài** thư mục tĩnh của máy chủ nếu có thể: `node_modules` không nên nằm trong thư mục được phục vụ/xuất bản.
Thêm tính năng thì thêm test trong `loi.test.js` (bảng) hoặc `hop-thoai.test.js` (hộp thoại); test mô phỏng dán bằng `dan(w, selector, text)` và gõ
bằng `go(w, selector, giaTri)` (xem `_dom.js`). Kiểm tra bằng mắt: mở `vi-du.html`.

### 10.3. Phát hành phiên bản mới

1. Sửa mã + test + `bangDanExcel.d.ts` + mục tương ứng trong README.
2. Đổi số phiên bản ở: dòng đầu `bangDanExcel.js` và `bangDanExcel.css`, hằng `PHIEN_BAN`, `bangDanExcel.d.ts`, `kiem-thu/package.json`, README (mục đầu và bảng ở mục 5) và thêm mục vào `CHANGELOG.md`.
3. Chạy `npm test`, mở `vi-du.html` kiểm tra bằng mắt.
4. Chép thư mục vào các dự án đang dùng. Thư viện không có bước build nên các dự án luôn dùng đúng bản chép.

Quy ước số phiên bản: *vá lỗi* tăng số cuối; *thêm tính năng không phá API* tăng số giữa; *đổi/xóa API* tăng số đầu.

## 11. Giới hạn và xử lý sự cố

**Giới hạn**
- Không có chọn vùng bằng kéo chuột, xóa nhiều ô cùng lúc, hoàn tác (Ctrl+Z). Dùng nút × hoặc `xoaHet()`.
- Dán nhiều cột một lần thì cột nguồn phải liền nhau và đúng thứ tự của bảng.
- Mọi giá trị là **chuỗi**; đổi sang số/ngày là việc của dự án. Excel copy ra đúng chữ *đang hiển thị* (giữ số 0 đầu; ngày theo định dạng ô).
- Mỗi lần dán, thân bảng được vẽ lại toàn bộ. Chạy tốt với vài nghìn dòng; hàng chục nghìn dòng nên import bằng tệp.
- Hộp thoại cần `<dialog>`; trình duyệt cũ hơn các bản nêu ở đầu tài liệu không dùng được `hopThoai` (bảng vẫn chạy).

**Xử lý sự cố**

| Hiện tượng | Nguyên nhân / cách xử lý |
|---|---|
| Dán không phản ứng | Phải bấm vào **một ô nhập** trước khi Ctrl+V. Dán vào chỗ khác của trang thì thư viện không nhận. |
| Dữ liệu dán lệch cột | Cột nguồn khác thứ tự cột bảng. Dán từng cột / nhóm cột liền nhau. |
| Bảng cao quá hoặc không cuộn | Phần tử chứa chưa có chiều cao. Đặt `height` (hoặc `flex: 1; min-height: 0` trong layout flex). |
| Toast/modal của trang không hiện khi hộp thoại mở | Do top layer của `<dialog>` ([7.3](#73-tùy-chọn-hộp-thoại)). Dùng thông báo trong hộp thoại; thông báo của trang chỉ dùng sau khi đóng. |
| Bảng/hộp thoại hiện trơ, không viền, không tô lỗi | Chưa nạp CSS. Thêm `<link>` tới `bangDanExcel.css`; xem tab Network có tải được hai tệp không (sai đường dẫn → 404). |
| Trang bật CSP | Không cần xử lý thêm: thư viện không còn chèn thẻ `<style>` (chỉ cần `style-src` cho phép tệp `.css` cùng nguồn). |
| `BangDanExcel is not defined` | `bangDanExcel.js` chưa nạp hoặc nạp sau đoạn gọi. Mã gọi `BangDanExcel` phải nằm *sau* thẻ `<script>` của thư viện. |
| `hopThoai is not a function` | Trang đang nạp bản cũ (1.x) hoặc bản JS lưu trong bộ nhớ đệm — nhấn Ctrl+F5; từ 2.0.0 `hopThoai` nằm sẵn trong `bangDanExcel.js`. |
| Mất dữ liệu khi tải lại trang | Thư viện không lưu qua lần tải. Muốn nhớ: `localStorage.setItem("nhap", JSON.stringify(bang.layDuLieu()))` và `bang.datDuLieu(...)` khi mở. |

---

Lịch sử thay đổi: [`CHANGELOG.md`](CHANGELOG.md).
