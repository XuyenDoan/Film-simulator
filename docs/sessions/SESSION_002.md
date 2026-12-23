# SESSION_002 (2026-12-23 – 2026-12-24)

## Mục tiêu

Thêm cắt/xoay ảnh, đánh dấu film yêu thích và kệ film có vỏ cuộn film (người dùng muốn hiệu ứng như NOVA).

## Quyết định và lý do

- Cắt ảnh trước khi đưa vào `renderer`, nên khung, hạt, contact sheet và lưu ảnh không phải sửa. Không giữ ảnh gốc trong bộ nhớ: mở khung cắt thì đọc lại file, để điện thoại đỡ tốn bộ nhớ.
- Xoay 90°, lật và cắt không chỉnh nghiêng thì chép nguyên điểm ảnh; chỉ chỉnh nghiêng mới nội suy.
- Phần cắt thuộc về từng ảnh, không nằm trong Hoàn tác (Hoàn tác chỉ theo công thức màu).
- Ngôi sao chỉ hiện trên film đang chọn, film đã đánh dấu, hoặc khi rê chuột, để không che ảnh thử.
- Kệ film: chỉ tham khảo ý tưởng từ ảnh chụp màn hình của NOVA, không chép mã hay hình. Nhãn tự vẽ bằng canvas, không dùng logo hay ảnh bao bì thật.
- Dải ảnh thử được giữ lại vì so nhiều film nhanh hơn; vỏ film cạnh dải là film đang dùng và là nút mở kệ.
- Lựa chọn hạt nằm trong `Look`, nên theo được Hoàn tác và file look. Mục hạt đưa lên ngay sau Film vì người dùng không tìm thấy nó ở chỗ cũ.

## Kết quả kiểm thử

Chạy đầy đủ trên máy: các phần engine, server, browser đạt; bố cục đạt ở 6 cỡ màn hình. Pipeline của `1eb07e0` và `dd5d2d5`: tất cả đạt, đã lên web. Chưa thử trên điện thoại thật hay ảnh Z50II thật.

## Lỗi và cách xử lý

- Test vuốt chuyển ảnh hỏng vì ảnh thử nhỏ hơn khung: ở 100% vẫn là "vừa khung" nên vuốt sang ảnh khác là đúng. Dùng ảnh thử lớn hơn khung.
- Máy không có lệnh `gh`. Xem pipeline qua `https://api.github.com/repos/XuyenDoan/Film-simulator/actions/runs?head_sha=<commit>`.
- Chạy test nhanh: chạy song song `engine`, `server`, `layout`, `browser:1/2`, `browser:2/2`, khoảng một phút.

## Còn dang dở

Không có việc đang làm dở.

## Hướng dẫn tiếp tục

Mở Claude Code tại `D:\Dev\Projects\film-look-lab`, gõ "resume project" kèm việc cần sửa.
