# Trạng thái dự án

Cập nhật: 2026-12-23 (SESSION_002)

## Mục tiêu

Tạo màu film cho ảnh JPEG/NEF (máy chính: Nikon Z50II), dùng trên máy tính và điện thoại, tham khảo cách NOVA xử lý màu.

## Hiện tại

- Bản có thay đổi ứng dụng gần nhất: **version 5**, commit `9a45173` (các bản sau chỉ đổi ghi chú). Kiểm tra 2026-12-23 18:24: link công khai trả đúng file, trùng SHA-256 với bản build trên máy.
- `1eb07e0` (cắt/xoay, film yêu thích, kệ film) đã lên web và khớp bản build. Bản sau nó thêm chuyển ảnh trong cuộn và chọn hạt. Xem GitHub Actions/Releases để biết bản đang chạy.
- Tự triển khai hoạt động: push vào `main` → test → release → máy chủ tải về, khoảng 3–4 phút.
- Máy đã khởi động lại lúc 18:18 ngày 2026-12-23; web và tunnel đều tự lên lại.

## Đã hoàn thành

- 41 film màu và 12 film đen trắng, chỉnh ánh sáng/màu/8 dải màu/hạt/halation, nhập và xuất `.cube`, lưu công thức riêng.
- Cuộn film tối đa 36 ảnh, khoanh tấm chọn, lưu hàng loạt, contact sheet.
- Khung film 35mm/Polaroid/viền trắng, ngày chụp, dòng máy và thông số từ EXIF.
- Lưu ảnh trực tiếp trên Android.
- Cắt/xoay (`src/engine/crop.ts`, `src/ui/crop.ts`) và film yêu thích.
- Chọn hạt (theo film, nhẹ, không hạt, tự đặt; `grainMode` trong `look.ts`) và chuyển ảnh trước/sau trong cuộn.
- Kệ film (`src/ui/shelf.ts`, `src/ui/canister.ts`): vỏ cuộn film tự vẽ, lăn theo tay, thò ra khung film có ảnh đang mở.

## Chưa kiểm chứng

- Điện thoại thật (mới thử giả lập); mở đủ 36 ảnh cỡ lớn trên điện thoại.
- JPEG, NEF và EXIF thật từ Z50II (mới thử file tự tạo).
- Merge bằng pull request (mới push thẳng vào `main`).

## Vấn đề tồn tại

- Địa chỉ Quick Tunnel đổi mỗi lần tunnel khởi động, link cũ hỏng. Xem địa chỉ hiện tại ở `http://127.0.0.1:20243/quicktunnel` trên máy chủ. Muốn cố định cần tên miền.
- Web chỉ chạy khi đã đăng nhập Windows.
- Bản sao trên Claude artifact vẫn là bản cũ, không nằm trong pipeline: thiếu sửa lỗi Android, cuộn film và khung.
- Thiếu favicon (404, vô hại).
- Cuộn film mất khi tải lại trang (đã biết, ghi trong README).

## Bước tiếp theo

Chưa có việc nào được duyệt. Các đề xuất:

1. Người dùng thử ảnh thật từ Z50II và điện thoại thật, báo lỗi nếu có.
2. Xuất `.NP3` cho Z50II: cần người dùng lưu một Picture Control từ NX Studio ra `.NP3` và chép vào `D:\Dev\Projects`.
3. Lấy màu từ ảnh mẫu; bụi và lóe sáng.
4. Địa chỉ cố định khi có tên miền.
