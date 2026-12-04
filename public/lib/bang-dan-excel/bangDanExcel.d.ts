// Khai báo kiểu cho BangDanExcel 2.0.0 (bangDanExcel.js gồm bảng + hộp thoại; giao diện ở bangDanExcel.css).
// Dùng trong VS Code / TypeScript: thêm dòng  /// <reference path="đường/dẫn/bangDanExcel.d.ts" />  vào đầu tệp JS (cần // @ts-check
// nếu muốn kiểm tra), hoặc liệt kê tệp này trong "files"/"include" của jsconfig.json / tsconfig.json.

declare namespace BangDanExcel {
    /** Khai báo một cột. */
    interface Cot {
        /** Tên khóa trong dữ liệu lấy ra, vd "Ma_sv". Bắt buộc, không trùng giữa các cột. */
        truong: string;
        /** Chữ trên đầu cột. Mặc định là `truong`. */
        tieuDe?: string;
        /** Độ rộng cố định (px). */
        rong?: number;
        /** Hiện dấu * ở tiêu đề; được kiểm tra khi gọi `kiemTra()`. */
        batBuoc?: boolean;
        /** Báo lỗi khi trùng giá trị với dòng khác (không phân biệt hoa thường); kiểm tra khi gọi `kiemTra()`. */
        khongTrung?: boolean;
        /** Giá trị phải khớp mẫu này (RegExp hoặc chuỗi regex); bỏ qua ô trống. */
        mau?: RegExp | string;
        /** Thông báo khi `mau` không khớp. Mặc định `chu.saiDinhDang`. */
        thongBaoMau?: string;
        /** Hàm kiểm tra riêng: trả chuỗi lỗi, hoặc rỗng/undefined nếu hợp lệ. Bỏ qua ô trống. */
        kiemTra?: (giaTri: string, dong: number, hang: Record<string, string>) => string | undefined | null | false | void;
        /** Tên tiêu đề khác của cột, để nhận ra dòng tiêu đề người dùng lỡ copy kèm. */
        tenKhac?: string[];
        /** Gợi ý khi gõ (`<datalist>`); vẫn nhập được giá trị khác. */
        danhSach?: string[];
        /** Chữ mờ trong ô trống. */
        goiY?: string;
        /** Thuộc tính tự đặt khác được giữ nguyên trong `bang.cot`. */
        [khac: string]: unknown;
    }

    /** Chữ giao diện của bảng. Chuỗi có {tên} được thay bằng giá trị tương ứng. */
    interface ChuBang {
        xoaDong?: string;
        chonMot?: string;
        dong?: string;
        /** Dùng {cot} (tiêu đề cột viết thường). */
        chuaNhap?: string;
        /** Dùng {dong} (số dòng trùng, cách nhau dấu phẩy). */
        trung?: string;
        saiDinhDang?: string;
    }

    interface ThongTinDan {
        /** Dòng bắt đầu dán (từ 1). */
        dong: number;
        /** Cột bắt đầu dán. */
        truong: string;
        soDong: number;
        soCot: number;
        /** Số cột bị bỏ vì vượt quá bảng. */
        cotThua: number;
        /** Đã bỏ dòng tiêu đề người dùng copy kèm. */
        boTieuDe: boolean;
    }

    type SuKien =
        | ({ loai: "dan" } & ThongTinDan)
        | { loai: "nhap"; dong: number; truong: string }
        | { loai: "chon"; dong: number; truong: string; giaTri: string }
        | { loai: "xoaDong"; dong: number }
        | { loai: "them"; soDong: number };

    interface TuyChonBang {
        cot: Cot[];
        /** Số dòng trống hiển thị sẵn. Mặc định 20. */
        soDongToiThieu?: number;
        /** Bỏ dòng đầu của khối dán nếu trùng tiêu đề cột. Mặc định true. */
        boDongTieuDe?: boolean;
        /** Chuẩn hóa khoảng trắng/Unicode khi dán, rời ô và trong `layDuLieu`. Mặc định true. */
        chuanHoa?: boolean;
        /** Cột nút × xóa dòng. Mặc định true. */
        nutXoaDong?: boolean;
        chu?: ChuBang;
        onDan?: (thongTin: ThongTinDan) => void;
        onThayDoi?: (suKien: SuKien) => void;
    }

    type Hang = Record<string, string>;
    type HangCoSo = Hang & { _dong: number };

    interface LuaChon {
        /** Dòng gợi ý đầu danh sách (chưa chọn). */
        nhan?: string;
        luaChon?: Array<{ giaTri: string | number; chu?: string }>;
        /** Giá trị đang chọn; rỗng = chưa chọn. */
        daChon?: string;
    }

    interface Bang {
        readonly phanTu: HTMLDivElement;
        /** Bản sao khai báo cột. */
        readonly cot: Cot[];
        layDuLieu(tuyChon?: { kemSoDong?: false; tatCa?: boolean }): Hang[];
        layDuLieu(tuyChon: { kemSoDong: true; tatCa?: boolean }): HangCoSo[];
        datDuLieu(ds: Array<Record<string, unknown>>): this;
        themDong(soDong?: number): this;
        /** Số dòng tính từ 1; truyền mảng để xóa nhiều dòng. */
        xoaDong(dong: number | number[]): this;
        xoaHet(): this;
        /** Áp batBuoc/mau/kiemTra/khongTrung của cột, tô ô lỗi; trả về số ô cần sửa của cả bảng. */
        kiemTra(): number;
        /** `ghiDe = false`: ô đã có lỗi thì giữ thông báo cũ. `truong` lạ/bỏ trống → cột đầu tiên. */
        danhDauLoi(dong: number, truong: string | undefined, thongBao: string, ghiDe?: boolean): this;
        layLoi(dong: number, truong?: string): string;
        xoaDanhDau(dong?: number, truong?: string): this;
        datLuaChon(dong: number, truong: string | undefined, luaChon: LuaChon): this;
        /** Giá trị đang chọn ("" nếu chưa chọn); null nếu ô không có danh sách chọn. */
        layLuaChon(dong: number, truong?: string): string | null;
        xoaLuaChon(dong?: number, truong?: string): this;
        datDanhSach(truong: string, ds: string[]): this;
        soDong(): number;
        soDongCoDuLieu(): number;
        /** Số ô có lỗi + số ô có danh sách chọn mà chưa chọn. */
        soOCanSua(): number;
        oCanSuaDauTien(): { dong: number; truong: string } | null;
        focus(dong?: number, truong?: string): this;
        /** Khóa/mở khóa toàn bảng. */
        khoa(bat?: boolean): this;
        huy(): void;
    }

    // ---- Hộp thoại nhập liệu (BangDanExcel.hopThoai) ----

    /** Một dòng gửi cho `luu`: `dong` là số dòng trên bảng (từ 1), `duLieu` là giá trị các cột (+ phần kiemTra bổ sung). */
    interface DongLuu {
        dong: number;
        duLieu: Record<string, any>;
    }

    interface KetQuaLuu {
        /** Số dòng (`DongLuu.dong`) đã lưu được; các dòng này rời khỏi bảng. */
        daLuu?: number[];
        /** Dòng không lưu được: tô đỏ ô `truong` (bỏ trống = cột đầu) kèm thông báo. */
        loi?: Array<{ dong: number; truong?: string; thongBao?: string }>;
        /** Báo lỗi chung (vd mất kết nối giữa chừng): hiện thông báo lỗi, giữ các dòng còn lại. */
        loiChung?: boolean;
    }

    type LoaiThongBao = "thanhCong" | "canhBao" | "loi" | "thongTin";

    interface ChuHopThoai {
        tieuDe?: string;
        /** Dùng {n}. */
        them?: string;
        xoaHet?: string;
        dong?: string;
        luu?: string;
        huy?: string;
        xacNhanXoaHet?: string;
        chuaCoDuLieu?: string;
        /** Dùng {soDong}. */
        dem?: string;
        /** Dùng {soLoi}. */
        demLoi?: string;
        bangChuaCoDuLieu?: string;
        /** Dùng {soLoi}. */
        canSua?: string;
        dangKiemTra?: string;
        dangLuu?: string;
        loiKiemTra?: string;
        luuKhongDuoc?: string;
        /** Dùng {tong}. */
        daLuuHet?: string;
        /** Dùng {daLuu}, {tong}. */
        daLuuMotPhan?: string;
        /** Dùng {daLuu}, {tong}. */
        loiLuu?: string;
        /** Dùng {soDong}, {soCot}, {cotThua}. */
        botCot?: string;
    }

    interface TuyChonHopThoai {
        cot: Cot[];
        /** Hàm lưu: nhận các dòng đã qua kiểm tra, `tienDo(0..100)` cập nhật thanh tiến độ. */
        luu: (dsDong: DongLuu[], tienDo: (phanTram: number) => void) => Promise<KetQuaLuu | void> | KetQuaLuu | void;
        /**
         * Kiểm tra thêm trước khi lưu (thường hỏi máy chủ). Dùng `bang.danhDauLoi` / `bang.datLuaChon` để tô lỗi.
         * Trả về mảng cùng độ dài với `dsDong` để thay/bổ sung dữ liệu từng dòng; không trả gì thì giữ nguyên.
         */
        kiemTra?: (dsDong: HangCoSo[], bang: Bang) => Promise<Array<Record<string, any>> | void> | Array<Record<string, any>> | void;
        tieuDe?: string;
        ghiChu?: string;
        /** undefined = hướng dẫn dán mặc định · chuỗi = chữ thuần tự đặt · false = ẩn. */
        huongDan?: string | false;
        /** Số dòng thêm mỗi lần bấm nút Thêm dòng. Mặc định 10. */
        soDongThem?: number;
        /** Tùy chọn truyền thẳng vào `BangDanExcel.tao` (không gồm `cot`). */
        tuyChonBang?: Partial<Omit<TuyChonBang, "cot">>;
        /** Class thêm vào nút để dùng kiểu của dự án, vd Bootstrap. */
        lopNut?: { chinh?: string; phu?: string; nguyHiem?: string };
        /** Tự hỏi xác nhận (mặc định hỏi ngay trong hộp thoại). */
        xacNhan?: (noiDung: string) => boolean | Promise<boolean>;
        /** Thông báo khi hộp thoại đã đóng (vd "Đã lưu 5 dòng"). Mặc định toast nhỏ của thư viện. */
        thongBaoNgoai?: (loai: LoaiThongBao, noiDung: string) => void;
        chu?: ChuHopThoai;
        /** Gọi khi lưu hết (trước đó hộp thoại đã đóng). */
        onXong?: (ketQua: { tong: number; daLuu: number }) => void;
        onDong?: () => void;
    }

    interface HopThoai {
        mo(): this;
        dong(): this;
        /** Bảng bên trong; null trước lần mo() đầu tiên. */
        readonly bang: Bang | null;
        readonly dangMo: boolean;
        readonly phanTu: HTMLDialogElement | null;
        /** Đổi tuỳ chọn (tieuDe, ghiChu, kiemTra, luu, chu, …) mà không dựng lại hộp thoại. */
        datTuyChon(tuyChon: Partial<Omit<TuyChonHopThoai, "cot">>): this;
        huy(): void;
    }
}

declare const BangDanExcel: {
    /** Dựng bảng dán vào phần tử (hoặc selector) cho trước. */
    tao(phanTu: string | Element, tuyChon: BangDanExcel.TuyChonBang): BangDanExcel.Bang;
    /** Đặt mặc định cho mọi bảng tạo sau đó. */
    macDinh(tuyChon: Partial<Omit<BangDanExcel.TuyChonBang, "cot">>): void;
    /** Đọc chuỗi clipboard của bảng tính thành mảng hai chiều [dòng][cột]. */
    phanTichTSV(text: string): string[][];
    chuanHoa(v: unknown): string;
    boDau(v: unknown): string;
    dienChu(mau: string, giaTri?: Record<string, unknown>): string;
    esc(v: unknown): string;
    readonly phienBan: string;

    // Hộp thoại nhập liệu
    hopThoai(tuyChon: BangDanExcel.TuyChonHopThoai): BangDanExcel.HopThoai;
    hopThoaiMacDinh(tuyChon: Partial<Omit<BangDanExcel.TuyChonHopThoai, "cot" | "luu">>): void;
};

export = BangDanExcel;
export as namespace BangDanExcel;
