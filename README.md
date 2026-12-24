# Film Look Lab

Tạo màu film cho ảnh, dùng trên máy tính và điện thoại. Ảnh được xử lý ngay trên thiết bị, không tải lên đâu cả.

## Mở ứng dụng

Nếu vừa tải mã nguồn về, chạy `npm install` và `npm run build` trước để tạo `film-look-lab.html`. Hoặc tải sẵn file này ở mục Releases.

- **Máy tính:** nhấp đúp `Mo Film Look Lab.cmd`, hoặc mở `film-look-lab.html` bằng Edge/Chrome/Firefox. Không cần mạng.
- **Điện thoại cùng Wi-Fi:** nhấp đúp `Mo cho dien thoai cung Wi-Fi.cmd` (cần Node.js) rồi gõ địa chỉ hiện ra vào trình duyệt điện thoại.

## Lưu ảnh

Nút **Lưu ảnh** ở góc trên lưu ảnh đã chỉnh ra JPEG hoặc PNG. File công thức màu (`.cube`, `.json`) nằm riêng ở mục **Của tôi**, phần **Xuất công thức màu**.

## Kệ film

Bấm cuộn film cạnh dải ảnh thử để mở **kệ film**. Vuốt, lăn chuột, dùng phím mũi tên hoặc thanh trượt để đổi cuộn; cuộn ở giữa thò ra một khung film có ảnh của bạn với màu film đó. Bấm **Lắp film này**, bấm thẳng vào cuộn, hoặc Enter để dùng. Nhãn cuộn film do dự án tự vẽ, không phải bao bì thật; tên film thuộc về hãng sản xuất.

## Hạt film

Mục **Hạt** có ba lựa chọn: **Theo film**, **Nhẹ**, **Không hạt**; hoặc kéo thanh **Độ hạt** để tự đặt. Lựa chọn được giữ khi đổi film.

## Cuộn film, khung và ngày tháng

- **Cuộn film:** bấm **Cuộn film** hoặc chọn nhiều ảnh cùng lúc, tối đa 36. Đổi film hay kéo thanh chỉnh là cả cuộn đổi theo. Bấm bút để khoanh tấm ưng ý, bấm ảnh để mở riêng; khi đang xem một ảnh, bấm mũi tên hai bên, vuốt ngang, hoặc phím Page Up/Page Down để sang ảnh khác. Bấm **Lưu ảnh** rồi chọn tấm muốn lưu: ảnh đang mở, các tấm đã khoanh, cả cuộn, hoặc bấm từng ảnh nhỏ; cũng lưu được cả tờ contact sheet. Ảnh gốc không bị đụng tới.
- **Sáng riêng từng ảnh:** đang xem một ảnh trong cuộn, mở mục **Ánh sáng**, kéo **Sáng riêng ảnh này**. Chỉ ảnh đó đổi, có trong Hoàn tác; các thanh khác vẫn đổi cả cuộn.
- **Mở lại cuộn đang dở:** cuộn gần nhất được chép vào bộ nhớ trình duyệt trên thiết bị (tốn chỗ bằng dung lượng ảnh). Mở lại trang thì bấm **Mở lại**. Bấm **Bỏ cuộn** để xóa bản chép. Trình duyệt, nhất là Safari, có thể tự xóa nếu lâu không mở trang; cửa sổ ẩn danh không giữ.
- **Khung:** film 35mm, Polaroid, viền trắng; ngày chụp màu cam; dòng máy ảnh và thông số. Ngày và thông số lấy từ EXIF của ảnh. Ảnh gửi qua ứng dụng nhắn tin thường bị mất phần này.

## Cắt, xoay và film yêu thích

- **Cắt, xoay:** kéo góc hoặc cạnh khung, chọn tỉ lệ, chỉnh nghiêng tới 20°, xoay 90°, lật gương. Mở lại lúc nào cũng sửa được từ ảnh gốc. Trong cuộn film, mỗi ảnh giữ phần cắt riêng. Phần cắt không nằm trong Hoàn tác. Ảnh mở riêng thì mất phần cắt khi tải lại trang; ảnh trong cuộn thì giữ.
- **Film yêu thích:** bấm ngôi sao trên film đang chọn, film sẽ có ở nhóm **Yêu thích**. Danh sách được nhớ trên thiết bị.

## Dùng với Nikon Z50II

1. Mở JPEG, hoặc NEF. Với NEF, ứng dụng dùng **ảnh JPEG có sẵn trong file**, không phải tráng RAW.
2. Chụp bằng Picture Control **Neutral** hoặc **Standard**, để màu film không chồng lên một màu mạnh khác.
3. Muốn chất lượng cao nhất: chỉnh NEF trong NX Studio, xuất JPEG chất lượng cao nhất rồi mở ở đây.

## Thứ tự xử lý màu

`ảnh → cắt, xoay → ánh sáng tuyến tính → phơi sáng + cân bằng trắng → halation → 8 dải màu → film → tông → độ rực → hạt film`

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
- LUT `.cube` không chứa hạt và halation.
- LUT nhập vào phải dành cho ảnh sRGB/Rec.709, không phải V-Log hay N-Log.

## Phát triển

    npm install
    npm run build   # tạo lại film-look-lab.html
    npm test        # màu, chức năng trên trình duyệt, bố cục ở 6 cỡ màn hình, máy chủ

Merge vào `main` là web tự triển khai: xem [deploy/README.md](deploy/README.md).
