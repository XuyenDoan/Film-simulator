# Film Look Lab

Tạo màu film cho ảnh, dùng trên máy tính và điện thoại. Ảnh được xử lý ngay trên thiết bị, không tải lên đâu cả.

## Mở ứng dụng

Nếu vừa tải mã nguồn về, chạy `npm install` và `npm run build` trước để tạo `film-look-lab.html`. Hoặc tải sẵn file này ở mục Releases.

- **Máy tính:** nhấp đúp `Mo Film Look Lab.cmd`, hoặc mở `film-look-lab.html` bằng Edge/Chrome/Firefox. Không cần mạng.
- **Điện thoại cùng Wi-Fi:** nhấp đúp `Mo cho dien thoai cung Wi-Fi.cmd` (cần Node.js) rồi gõ địa chỉ hiện ra vào trình duyệt điện thoại.

## Look và film

- **Look:** 39 màu do dự án tự pha theo cảm hứng Nhật, Hong Kong, Hàn, Fujifilm, Kodak và điện ảnh. Không phải giả lập chính thức của hãng nào.
- **Film:** 53 cuộn, đường màu lấy từ bộ dữ liệu t3mujinpack.
- **Xem tất cả** có ô tìm: gõ tên, vùng hoặc cảnh, ví dụ `Hàn`, `Portra`, `đêm`.
- Chỉnh tay đi theo khi đổi look. Bấm **Bỏ chỉnh tay** trong câu báo nếu không muốn.
- Về ảnh ban đầu: bấm **Xem gốc** rồi **Về màu gốc**.

## Chỉnh tay

- **Cơ bản:** sáng, ấm / lạnh, lấy chỗ trắng làm chuẩn, giữ màu da, đều màu da.
- **Sáng tối:** tương phản, vùng sáng, vùng tối, đường cong.
- **Màu:** độ rực, 8 dải màu, bánh xe màu, kính lọc cho đen trắng.
- **Hiệu ứng:** hạt, quầng đỏ quanh đèn, tỏa sáng mềm, tối góc, độ nét.
- **Thêm:** lịch sử, look của tôi, file look, LUT `.cube`, dự án.

## Lưu ảnh

**Lưu ảnh** tạo file mới, ảnh gốc còn nguyên. Có JPEG, PNG, WebP; cỡ đầy đủ hoặc khung đăng mạng 3:4, 4:5, 1:1, 9:16. Vị trí chụp (GPS) được xóa sẵn.

Mang look sang máy khác: mục **Thêm**, phần **Look của tôi**, bấm **Xuất tất cả look**, gửi file sang máy kia rồi bấm **Mở look từ file**.

## Kệ film

Bấm cuộn film cạnh dải ảnh thử để mở **kệ film**. Vuốt, lăn chuột, dùng phím mũi tên hoặc thanh trượt để đổi cuộn; cuộn ở giữa thò ra một khung film có ảnh của bạn với màu film đó. Bấm **Lắp film này**, bấm thẳng vào cuộn, hoặc Enter để dùng. Nhãn cuộn film do dự án tự vẽ, không phải bao bì thật; tên film thuộc về hãng sản xuất.

## Hạt film

**Theo look**, **Nhẹ**, **Mạnh**, **Tắt**, hoặc kéo **Độ hạt** để tự đặt. Hạt tự nhẹ lại trên da để mặt không bị lốm đốm.

## Nhiều ảnh, khung và ngày tháng

- **Nhiều ảnh:** bấm **Nhiều ảnh** hoặc chọn nhiều ảnh cùng lúc, tối đa 36. Ảnh đang mở có thể vào chung nhóm, giữ nguyên phần đã chỉnh. Đổi film hay kéo thanh chỉnh là cả cuộn đổi theo. Bấm bút để khoanh tấm ưng ý, bấm ảnh để mở riêng; khi đang xem một ảnh, bấm mũi tên hai bên, vuốt ngang, hoặc phím Page Up/Page Down để sang ảnh khác. Bấm **Lưu ảnh** rồi chọn tấm muốn lưu: ảnh đang mở, các tấm đã khoanh, cả cuộn, hoặc bấm từng ảnh nhỏ; cũng lưu được tờ ảnh cả cuộn. Ảnh gốc không bị đụng tới.
- **Sáng riêng từng ảnh:** đang xem một ảnh trong cuộn, mở mục **Cơ bản**, chọn chỉnh riêng ảnh này. Sáng, cân bằng trắng, tương phản, vùng sáng và vùng tối đổi riêng được; màu, đường cong và hiệu ứng đổi cả cuộn.
- **Mở lại cuộn đang dở:** cuộn gần nhất được chép vào bộ nhớ trình duyệt trên thiết bị (tốn chỗ bằng dung lượng ảnh). Mở lại trang thì bấm **Mở lại**. Bấm **Bỏ cuộn** để xóa bản chép. Trình duyệt, nhất là Safari, có thể tự xóa nếu lâu không mở trang; cửa sổ ẩn danh không giữ.
- **Khung:** film 35mm, Polaroid, viền trắng; ngày chụp màu cam; dòng máy ảnh và thông số. Ngày và thông số lấy từ EXIF của ảnh. Ảnh gửi qua ứng dụng nhắn tin thường bị mất phần này.

## Cắt, xoay và film yêu thích

- **Cắt, xoay:** kéo góc hoặc cạnh khung, chọn tỉ lệ, chỉnh nghiêng tới 20°, xoay 90°, lật gương. Mở lại lúc nào cũng sửa được từ ảnh gốc. Trong cuộn film, mỗi ảnh giữ phần cắt riêng. Phần cắt không nằm trong Hoàn tác.
- **Film yêu thích:** bấm ngôi sao trên look hoặc film đang chọn, nó sẽ có ở nhóm **Yêu thích**. Danh sách được nhớ trên thiết bị.

## Dùng với Nikon Z50II

1. Mở JPEG, hoặc NEF. Với NEF, ứng dụng dùng **ảnh JPEG có sẵn trong file**, không phải tráng RAW.
2. Chụp bằng Picture Control **Neutral** hoặc **Standard**, để màu film không chồng lên một màu mạnh khác.
3. Muốn chất lượng cao nhất: chỉnh NEF trong NX Studio, xuất JPEG chất lượng cao nhất rồi mở ở đây.

## Thứ tự xử lý màu

`ảnh → cắt, xoay → ánh sáng tuyến tính → phơi sáng + cân bằng trắng → độ nét → halation → tỏa sáng → 8 dải màu → look hoặc film → giữ màu da → tông, đường cong → độ rực → bánh xe màu, sửa màu da → tối góc → hạt`

| Ý tưởng tham khảo từ NOVA | Cách làm ở đây |
|---|---|
| Cân bằng trắng của film áp trước LUT | `look.ts: gains()`, trên ánh sáng tuyến tính |
| Độ đậm = trộn giữa ảnh gốc và film | `look.ts: colourFn()` |
| Một LUT 3D cho phần cứng | 33³ số thực trên GPU (NOVA: 9³, 6 bit) |
| Hạt chủ yếu ở độ sáng, đổi theo vùng sáng tối | `renderer.ts`, cỡ hạt tính theo khung hình |
| Chỉnh 8 dải màu | `look.ts: mixerFn()`, trong không gian Oklab |

Cân bằng trắng, hạt và halation mặc định của từng film là **giá trị khởi đầu tự chọn**, không phải số đo từ film thật.

## Giới hạn

- Ảnh đầu vào được xử lý ở 8 bit, sRGB.
- LUT `.cube` không chứa hạt, halation, độ nét hay tối góc.
- Chưa chỉnh riêng được khuôn mặt, nên mặt tối dưới nắng gắt chỉ cứu được một phần.
- Chưa thử trên iPhone thật, Safari và Firefox.
- LUT nhập vào phải dành cho ảnh sRGB/Rec.709, không phải V-Log hay N-Log.

## Phát triển

    npm install
    npm run build   # tạo lại film-look-lab.html
    npm test        # màu, chức năng trên trình duyệt, bố cục ở 8 cỡ màn hình, máy chủ

Thiết kế, engine màu và báo cáo kiểm thử: [docs/studio](docs/studio/PROJECT_STATUS.md).

Merge vào `main` là web tự triển khai: xem [deploy/README.md](deploy/README.md).
