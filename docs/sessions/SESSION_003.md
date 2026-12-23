# SESSION_003 (2026-12-24)

## Mục tiêu

Người dùng không tìm thấy chỗ lưu ảnh, bấm Lưu thì ra file công thức màu. Cần lưu ảnh đã chỉnh và chọn được ảnh nào trong cuộn 36 tấm.

## Quyết định và lý do

- Lưu ảnh vốn đã có và chạy được, nhưng nằm chung hộp với hai nút xuất `.cube`/`.json`. Tách ra: nút trên cùng tên là **Lưu ảnh** và chỉ lưu ảnh; xuất công thức màu chuyển sang mục **Của tôi**.
- Đang xem một ảnh của cuộn thì **Lưu ảnh** cũng mở hộp của cuộn, chọn sẵn ảnh đang mở. Mở từ contact sheet thì chọn sẵn các tấm đã khoanh, hoặc cả cuộn nếu chưa khoanh tấm nào.
- Lựa chọn trong hộp lưu là tạm thời, không đổi dấu khoanh.
- Màn hình hẹp dưới 390px: tên ứng dụng xuống hai dòng để không đè lên nút Hoàn tác.

## Lỗi và cách xử lý

- Máy không có Python (lệnh `python` chỉ là lối tắt tới Microsoft Store, không báo lỗi rõ). Dùng Node cho script.

## Kết quả kiểm thử

Trên máy: engine, server, browser đạt; bố cục đạt ở 6 cỡ màn hình. Chưa thử trên điện thoại thật.
