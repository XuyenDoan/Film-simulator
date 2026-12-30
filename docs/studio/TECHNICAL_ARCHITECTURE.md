# Kiến trúc kỹ thuật

Bản 3, 2026-12-29, sửa theo [phản biện kiến trúc](reviews/PHASE3_ARCHITECTURE_REVIEW.md). Phần màu: [COLOR_ENGINE_DOCUMENTATION](COLOR_ENGINE_DOCUMENTATION.md).

## Lựa chọn

| Vấn đề | Chọn | Vì sao |
|---|---|---|
| Nền tảng | Giữ TypeScript thuần, esbuild, một file HTML | Chạy không cần mạng, nhẹ, bộ test có sẵn |
| Xử lý ảnh | WebGL2 | Mọi trình duyệt hiện hành có; engine đã dùng. WebGPU không đem lại thứ cần thiết ở đây mà thêm một đường xử lý phải khớp màu |
| Màu | LUT 3D 33³ số thực 16 bit chỉ giữ 8 dải màu và look; mọi bước khác tính ở từng điểm ảnh trong shader | Xem trước và xuất dùng chung một đường |
| Web Worker, WASM | Chưa dùng | Tạo LUT chia tầng và chia lát trước; chỉ thêm worker nếu bản 17³ vẫn quá 25 ms trên máy thật |
| Lưu trữ | localStorage cho look; IndexedDB cho ảnh đang dở | Đã có |

## Các file

```text
src/engine/
  look.ts       Look, sanitize, thứ tự xử lý bằng TypeScript, chọn look, chấm trắng
  grade.ts      tông, đường cong, da, bánh xe, vibrance, ép gam (giống shader)
  styles.ts     39 look: chỉ dữ liệu
  tables.ts     kho bảng màu 17³ và 33³, tạo theo lát
  renderer.ts   WebGL2: mọi bước, hạt, xuất theo dải, dựng lại sau khi mất card
  exif.ts       dựng lại EXIF theo danh sách cho phép, profile sRGB
  files.ts film.ts lut.ts color.ts crop.ts finish.ts   như cũ, thêm giới hạn cỡ file
src/ui/
  main.ts       trạng thái, ghép nối, sân khấu, dải look, cuộn film, lưu
  controls.ts curveui.ts wheelui.ts    thanh trượt, đường cong, bánh xe
  looks.ts      danh sách, nhóm, tìm, tên bước lịch sử
  export.ts     mã hóa file, chia sẻ, cỡ đăng mạng
  store.ts session.ts draft.ts         localStorage v2, cuộn film, ảnh đơn dở
  dom.ts crop.ts shelf.ts canister.ts sample.ts
```

`main.ts` vẫn là file dài nhất vì giữ toàn bộ trạng thái; các phần có thể đứng riêng đã tách ra.

## Tạo LUT

1. LUT = 8 dải màu → look → trộn theo độ đậm. Đổi thanh khác không phải tạo lại LUT.
2. Bảng của film hay công thức (phần chậm) được giữ riêng, độc lập với độ đậm. Đổi độ đậm chỉ trộn lại.
3. Khi kéo dùng 17³; bảng 33³ tạo theo lát 8 ms, bỏ dở khi chọn look khác. Xuất dùng 33³.
4. Kho 33³ tối đa 10 bảng, bỏ bảng lâu chưa dùng; bảng 17³ giữ đủ mọi look cho ảnh nhỏ.

## Dữ liệu

- `Look` thêm trường, mặc định đều là "không đổi gì", kể cả `skin` = 0. Chọn look phong cách thì các trường đi kèm (da, hạt, cỡ hạt, quầng, bloom, tối góc) theo look; trường người dùng đã kéo nằm trong `own: string[]` thì giữ nguyên.
- `film`: id film, `style:<tên>@<bản>`, `cube:<id>`, `none`. **Công thức đã phát hành thì không sửa**; muốn đổi thì thêm bản mới. Test khóa hash từng bản.
- Khóa lưu mới `fll.v2.*`; lần đầu đọc từ khóa cũ, không xóa khóa cũ. JSON ghi `version: 2`, đọc 1 và 2, số lớn hơn thì báo.
- Cân nền riêng từng ảnh trong cuộn: `ev`, `temp`, `tint` cộng thêm vào look.
- `styles.ts` chỉ là dữ liệu; `look.ts` chạy công thức. Không có vòng nhập.
- File dự án: look, cắt, khung, tên file ảnh; không chứa ảnh, giao diện nói rõ có tên file.

## Ảnh đơn đang dở

Database riêng `film-look-lab-draft`, không đụng database của cuộn. Một bản nháp; ảnh ghi một lần, thông số gộp nhịp 500 ms. Có cả cuộn và nháp thì mời mở cái mới hơn, không xóa cái kia. Hết chỗ thì báo một câu và vẫn chỉnh tiếp. Đóng kết nối khi có `versionchange`.

## Shader và xuất

- Mọi phép nhìn lân cận đọc từ ảnh gốc hoặc bản mờ của **cả ảnh**; hạt, nhiễu làm tròn, tối góc dùng tọa độ của ảnh.
- Bộ lọc bằng 0 thì bỏ qua. Bản mờ có khóa riêng, chỉ tính lại khi cần.
- Xuất theo dải, nhường khung giữa các dải; điện thoại dải 192 dòng.
- Mất kết nối card đồ họa: renderer phụ tạo lại và thử lại ảnh đó một lần; ảnh chính tự dựng lại từ nguồn.
- Giải phóng canvas cắt ngay sau khi nạp; xóa texture của renderer phụ khi xong loạt. iPhone chia sẻ theo lô tối đa 10 ảnh hoặc 150 MB.

## Bảo mật và riêng tư

- **CSP** dạng thẻ meta, hash tính lúc build; chặn mọi yêu cầu mạng. Bản đặt trên Claude artifact có thể cần bản không CSP, phải thử.
- **EXIF dựng lại từ danh sách cho phép** (hãng, máy, ống kính, ngày giờ, tốc độ, khẩu, ISO, tiêu cự, hướng = 1); GPS chỉ khi người dùng chọn giữ. Không chép MakerNote, ảnh thu nhỏ, XMP.
- Giới hạn trước khi đọc: `.cube` 20 MB và 129³, JSON 5 MB, RAW 200 MB, ảnh 150 MP. Đường cong 2 đến 8 điểm, x tăng và cách ≥ 4. Tên 60 ký tự.
- Chữ từ file chỉ đưa vào trang bằng `textContent`.

## Safari trên iPhone

Giữ mức 16,7 triệu điểm và nói rõ khi ảnh bị thu. WebP chỉ hiện nếu thử tạo ra đúng WebP. Safari có thể xóa dữ liệu sau 7 ngày không mở; có nút **Xuất tất cả look**. Mọi điều về iPhone thật vẫn **chưa kiểm chứng**.

## Tốc độ

Kéo thanh ≤ 50 ms mỗi khung; bản 17³ ≤ 25 ms trên máy này.
