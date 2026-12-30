# Đối chiếu tính năng: bản hiện tại và bản yêu cầu

Đọc từ mã nguồn ngày 2026-12-29. Đây là khoảng cách so với bản yêu cầu, chưa phải thứ tự ưu tiên.

| Nhóm | Đã có | Chưa có |
|---|---|---|
| Ánh sáng | Phơi sáng, tương phản, vùng sáng, vùng tối, đen phai, trắng dịu | Whites, Blacks, vignette, dehaze |
| Chi tiết | | Nét, clarity, texture |
| Màu | Nhiệt độ, sắc, độ rực, 8 dải màu | Vibrance, đường cong RGB kéo được, bánh xe màu 3 vùng, giữ màu da |
| Look | 53 film, độ đậm, nhập và xuất `.cube` | Look theo phong cách (Nhật, Hong Kong, Hàn...), look ngẫu nhiên |
| Hạt | Bật, tắt, độ hạt, cỡ hạt, tính theo khung hình, cố định giữa xem trước và file lưu | Thanh chỉnh độ thô, màu hạt, tối/giữa/sáng, đổi mẫu (engine đã đổi hạt theo độ sáng và có 22% màu, nhưng cố định) |
| Hiệu ứng | Halation, khung, ngày chụp | Bloom, lóe sáng, quang sai, nét mềm |
| Quy trình | So sánh, hoàn tác, look riêng, yêu thích, cuộn 36 ảnh, mở lại cuộn | Danh sách lịch sử, chép và dán thông số, lưu dự án |
| Xuất | JPEG, PNG, chọn cỡ, giữ EXIF, hàng loạt | WebP, chọn chất lượng, Display P3 |

Giới hạn đã biết: xử lý 8 bit sRGB; RAW chỉ lấy JPEG nhúng trong file; hạt vẽ trên lưới ô vuông nên có thể còn giống nhiễu số.
