# Kế hoạch kiểm thử

Cập nhật 2026-12-29. Kết quả ghi ở `QA_REPORT.md` và `USABILITY_REPORT.md`, không ghi ở đây.

## 1. Test tự động

| Phần | Lệnh | Kiểm gì |
|---|---|---|
| Engine | `npm test -- engine` | Công thức màu, look, đường cong, bánh xe, EXIF, cắt ảnh, khóa công thức |
| Trình duyệt | `npm test -- browser` | App thật trong Edge: mở, chỉnh, lưu, cuộn, hoàn tác, hai trang cùng mở |
| Bố cục | `npm test -- layout` | 8 cỡ màn hình: không tràn, không đè, không cắt chữ, ảnh ≥ 45% chiều cao |
| Máy chủ | `npm test -- server` | `deploy/server.mjs` |

Lỗi nào cũng phải có test hỏng ở bản cũ và qua ở bản mới. Chỗ nào không viết được test thì ghi rõ trong báo cáo.

## 2. Hai người kiểm thử độc lập (AI)

Cả hai dùng app đang chạy, không đọc báo cáo của nhau.

- **Người 1, chức năng và kỹ thuật:** đi hết `FEATURE_SPECIFICATION.md`; file lạ, file hỏng, ảnh rất lớn, mất mạng, đóng giữa chừng, bấm nhanh; so file lưu với ảnh trên màn hình.
- **Người 2, giao diện:** máy bàn, máy tính bảng, điện thoại dọc và ngang; chữ, độ tương phản, vùng chạm, bàn phím, thông báo, trạng thái trống và lỗi.

Mức lỗi: **rất nặng** (mất dữ liệu, file sai, không dùng được), **nặng** (việc chính khó làm hoặc dễ sai), **nhỏ**. Rất nặng và nặng phải sửa rồi chính người đó kiểm lại.

## 3. Mười persona (AI đóng vai)

Mỗi persona làm 11 việc: mở app, đưa ảnh vào, tìm look, thử màu Nhật, màu Hong Kong, màu kiểu Fujifilm, bật hạt, đổi độ hạt, so trước/sau, chỉnh tay, lưu ảnh. Chỉ được giao mục tiêu, **không** được chỉ nút ở đâu.

Ghi lại: có xong không, số lần bấm nhầm, số bước, chỗ khó hiểu, thứ còn thiếu, mức hài lòng, có dùng lại không. Sửa 5 vấn đề nặng nhất rồi chạy lại.

Đây là mô phỏng: tìm được chỗ vướng trong giao diện, **không** thay được người thật. Thời gian của AI không phải thời gian của người, nên phải ghi rõ khi báo cáo.

## 4. Người thật (chưa làm)

**Cần:** ít nhất 5 người, nên có người mới, người chụp nhiều, và người dùng iPhone lẫn Android. Mỗi người khoảng 20 phút, dùng điện thoại và ảnh của chính họ.

**Cách làm**
1. Nói: "Mình đang thử ứng dụng, không thử bạn. Bạn nghĩ gì cứ nói ra."
2. Giao từng việc, không chỉ nút:
   - Đưa một ảnh của bạn vào và làm nó giống ảnh phim Nhật.
   - Thử vài màu khác rồi chọn cái bạn thích nhất.
   - Làm ảnh có hạt rõ hơn, rồi bớt đi một nửa.
   - Xem ảnh lúc chưa chỉnh.
   - Làm ảnh sáng hơn một chút mà giữ nguyên màu.
   - Lưu ảnh và tìm lại nó trong máy.
3. Im lặng ít nhất 30 giây trước khi gợi ý. Có gợi ý thì ghi là "cần giúp".
4. Hỏi: chỗ nào khó nhất? Còn thiếu gì? Có dùng lại không, vì sao?

**Thử ghép mắt:** cho xem 6 ảnh đã đổi màu, che tên, cùng danh sách 6 tên look. Người thử ghép ảnh với tên. Làm ở hai ảnh gốc khác nhau, có ít nhất một chân dung. Ghi số cặp đúng, và hỏi da trong ảnh có tự nhiên không.

**Đạt khi:** ít nhất 4/5 người tự lưu được ảnh, không ai mất ảnh hay chỉnh sửa, và số cặp ghép đúng cao hơn hẳn đoán mò (đoán mò trung bình đúng 1/6).

Không ghi tên, ảnh hay thông tin riêng của người thử vào repo này.
