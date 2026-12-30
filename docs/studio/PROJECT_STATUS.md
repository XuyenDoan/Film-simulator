# Nâng cấp Film Look Lab thành studio màu: trạng thái

- Cập nhật: 2026-12-30
- Nhánh: `main`; bản studio đã lên web từ bản 13. Đang chờ xác nhận bản sửa lỗi ảnh đen trên điện thoại thật (S-031).
- Giai đoạn hiện tại: **xong cả 8 giai đoạn**, chờ chủ dự án quyết định đưa lên web

| Cổng | Trạng thái |
|---|---|
| 1 Nghiên cứu | **ĐÃ DUYỆT** 2026-12-29 |
| 2 Thiết kế | **ĐÃ DUYỆT** 2026-12-29 (vòng 3). Lỗi "Xem tất cả" trống và ba lỗi nhỏ đã sửa sau đó |
| 3 Kiến trúc, engine màu | Màu và kiến trúc: **ĐÃ DUYỆT** 2026-12-29 (vòng 3) |
| 4 Viết code | Đủ tính năng trong đặc tả, test tự động đạt |
| 5 Duyệt code | **ĐÃ DUYỆT** 2026-12-29 (vòng 3) |
| 6 Hai người kiểm thử | **ĐẠT** 2026-12-29 (lượt 2), xem [QA_REPORT](QA_REPORT.md) |
| 7 Mười persona | Xong 2026-12-30: 10 người lượt 1, 7 người lượt 2, 7 người lượt 3 (có bốn chuyên gia), xem [USABILITY_REPORT](USABILITY_REPORT.md) |
| Chuyên gia chân dung (chủ dự án yêu cầu) | Xong: 7/10 khi bấm một look, 8/10 khi chỉnh tay. Báo cáo chỉ giữ trên máy vì tả ảnh riêng |
| 8 Nghiệm thu | Lượt 1 **KHÔNG ĐẠT**: ba lỗi nặng, đã sửa kèm test. Lượt 2 **ĐẠT** 2026-12-30 cho build `793be0f2…`, xem [báo cáo](reviews/PHASE8_ACCEPTANCE.md). Sau đó sửa thêm ba điểm nhỏ (build `2594bc43…`), có kiểm tra tự động, chưa có người duyệt xem lại |

## Test tự động gần nhất

Engine 33/33, trình duyệt 67/67, máy chủ đạt, bố cục đạt ở 8 cỡ màn hình (ảnh chiếm ≥ 45% chiều cao).

## Vướng mắc

Chưa có. Chưa thử trên điện thoại thật và chưa có người thật dùng.

## Lộ trình đề xuất

1. Vài người thật dùng thử trên điện thoại của họ, theo [TEST_PLAN](TEST_PLAN.md).
2. Chỉnh riêng khuôn mặt hoặc một vùng ảnh.
3. Biểu đồ sáng và cảnh báo cháy sáng.
4. Gửi look sang máy khác bằng mã QR hoặc link.
5. So hai look cạnh nhau; tên film kèm vài chữ mô tả.
