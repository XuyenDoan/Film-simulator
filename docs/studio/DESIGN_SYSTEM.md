# Thiết kế giao diện

Bản 2, 2026-12-29, sửa theo [phản biện UX](reviews/PHASE2_UX_REVIEW.md) (B1 đến B4, I1 đến I15). Đặc tả: [FEATURE_SPECIFICATION](FEATURE_SPECIFICATION.md).

## 1. Ý tưởng

**Bàn soi phim trong phòng tráng.** Giữ nhận diện đang có, không thay bằng giao diện tối kiểu phần mềm:

- Xám trung tính quanh ảnh để mắt không bị kéo lệch màu. Không dùng màu nhấn ở gần ảnh.
- Dải phim đen với chữ vàng ở mép, và **vòng bút sáp đỏ** khoanh cái đang chọn. Đây là dấu riêng của app; chỉ dùng cho "đang chọn" và "đã khoanh".
- Phần còn lại yên lặng: mặt bàn xám sáng, chữ đen, không bóng đổ, không chuyển sắc trang trí.

| Vai | Màu |
|---|---|
| Phòng, quanh ảnh | `#5c5c5c` |
| Mặt bàn, bảng chỉnh | `#d4d4d4` |
| Phím, ô nhập | `#fafafa` |
| Chữ / chữ phụ | `#171717` / `#555555` |
| Dải phim | `#0c0c0c`, chữ mép `#f2c14e` |
| Bút sáp | `#d3211b` |

**Chữ:** Archivo biến thiên. Tiêu đề nén 75 đến 80%, đậm 750 đến 800; chữ thường 15 đến 16 px; số dùng chữ số đều cột. Nhỏ nhất 13 px.
**Khoảng cách:** bội của 4 px. **Chạm:** cao tối thiểu 44 px. **Bo góc:** 4 px.

## 2. Bố cục

| Điều kiện | Bố cục |
|---|---|
| từ 1280 px, không phải dọc | Ba cột: look 264 (288 từ 1440), ảnh, bảng 320 (340 từ 1440). Phím `L` gập cột look |
| 821 đến 1279 px ngang | Look thành dải dưới ảnh, bảng bên phải |
| tới 820 px, hoặc màn hình dọc tới 1100 px | Bố cục điện thoại; từ 700 px bảng xếp hai cột |
| cao tới 520 px, rộng từ 560 px | Điện thoại ngang: tab gộp vào đầu trang, bảng phải 300 px, ẩn vỏ hộp film |

**Máy tính.** Đầu trang: tên file, hoàn tác, làm lại, Chép màu, Dán màu, Mở ảnh, Lưu ảnh. Cột trái như tờ contact sheet, mỗi hàng hai kiểu là một đoạn phim liền. Thanh dưới: Cuộn film, Cắt, Vừa khung, 100%, So sánh, Xem gốc, thông tin ảnh.

**Điện thoại, ngân sách cho tab Look:**

| Hàng | cao từ 600 | dưới 600 |
|---|---|---|
| Đầu trang | 52 | 52 |
| So sánh, Xem gốc, Cắt, Cuộn film | 44, hàng riêng | đè góc dưới ảnh, ẩn khi kéo |
| Look / Film và bộ lọc, một hàng | 44 | 44 |
| Dải look | 117 | 103 |
| Độ đậm, một dòng | 44 | 44 |
| Tab | 50 | 50 |

Ảnh luôn ≥ 45% chiều cao. Tab khác: bảng cao tối đa `min(300px, 100dvh − 146px − 45dvh)`.

**Bảy tab:** Look, Cơ bản, Sáng, Màu, Hiệu ứng, Khung, Thêm. Trên máy tính là bảy mục gập; mở sẵn Look và Cơ bản.

| Tab | Gồm |
|---|---|
| Look | Độ đậm, giữ màu da, cân bằng trắng của film (khi dùng film), mô tả trong ⓘ |
| Cơ bản | "Sửa ảnh trước khi áp màu": Sáng, Ấm lạnh, Lục hồng, Lấy chỗ trắng làm chuẩn. "Màu da": Giữ màu da, Hồng/vàng, Tối/sáng. Cân bằng trắng của film nằm ngay dưới nút chấm trắng |
| Sáng | Tương phản, Vùng sáng, Vùng tối, Chỗ sáng nhất, Chỗ tối nhất, Đen phai, Trắng dịu, Đường cong |
| Màu | Độ rực, Tươi màu nhạt, Bánh xe màu, 8 dải màu |
| Hiệu ứng | Hạt, Quầng đỏ quanh đèn, Tỏa sáng mềm, Nét, Độ nổi khối, Tối góc |
| Khung | Khung, ngày chụp, thông số |
| Thêm | Lịch sử và Về ảnh gốc; Chép màu, Dán màu, Look ngẫu nhiên; Look đã lưu; Dự án và file |

**Tính năng cũ và chỗ mới**

| Cũ | Mới |
|---|---|
| Kệ film, vỏ hộp | Chế độ Film, cạnh dải (máy tính: đầu cột trái) |
| Nhóm film, Yêu thích, LUT của tôi | Bộ lọc trong chế độ Film |
| Cuộn film, Cắt xoay, 100%, Vừa khung | Hàng nút xem; điện thoại dùng chạm đúp và chụm, có thêm nút trong Thêm |
| Ảnh trước, sau | Mép ảnh, như cũ |
| Phơi sáng, Nhiệt độ, Sắc | Dời sang Cơ bản |
| Sáng riêng ảnh này | Công tắc **Ảnh này / Cả cuộn** ở Cơ bản, nay gồm cả ấm lạnh và lục hồng; mặc định Ảnh này |
| Đồ thị tông | Nền của đường cong |
| Look của tôi, nhập, xuất | Thêm; look đã lưu còn có trong bộ lọc "Của tôi" |

## 3. Thanh trượt

- Hàng **luôn cao 68 px**: tên và số ở trên, thanh ở dưới. Khi hàng được chọn, nút − và + thế chỗ hai đầu thanh. Độ đậm trên điện thoại là một dòng 44 px.
- **Chạm:** kéo tương đối, khóa hướng sau 8 px, vuốt dọc là cuộn. Bỏ qua cú chạm bắt đầu trong 24 px sát mép màn hình. Input thật vẫn còn cho trình đọc màn hình và bàn phím.
- Bấm vào số để gõ. ↺ hiện khi khác mặc định. Bấm −, + liên tiếp gộp thành một bước hoàn tác.
- Khi kéo: chỉ ẩn nút đè lên ảnh. Bảng đứng yên.

## 4. Tìm look

- Một hàng lọc, một lựa chọn: **Nên thử**, Yêu thích, Vừa dùng, Của tôi, Nhật, Hong Kong, Hàn, Fujifilm, Kodak, Khác, rồi các cảnh Chân dung, Ngoài trời, Phố, Đêm, Trong nhà, Đen trắng. Máy tính: cảnh là danh sách chọn.
- **Xem tất cả:** lưới lớn, ô tìm không phân biệt dấu, tìm theo tên Việt, tên gốc, cảm hứng.
- ⓘ: mô tả, Hợp với, Không hợp với, Lấy cảm hứng từ, "Màu do app tự pha, không đo từ cuộn film thật".
- So sánh: với gốc, hoặc với look vừa dùng.
- Độ đậm mặc định 100.

## 5. Năm phút đầu

Ảnh đầu tiên mở ở trạng thái **Gốc**, ô Gốc được khoanh, một dòng "Chạm một ô để thử màu". Người đã dùng thì giữ look gần nhất và báo tên. Có dòng "Ảnh không rời máy bạn". Bốn chạm bắt buộc: Mở ảnh, look, Lưu ảnh, Lưu; iPhone thêm bảng chia sẻ.

## 6. Đường cong, bánh xe, lấy trắng

- **Điện thoại: chế độ tập trung** thay bảng và tab. Trên: Hủy, chọn kênh hoặc vùng, Xong. Giữa: vùng kéo. Dưới: ‹ › đổi điểm, −, +, Xóa điểm. Chỉ cần chạm là làm được hết.
- Chọn điểm gần nhất trong 22 px, kéo tương đối; điểm cách nhau ít nhất 24 px; tối đa 8 điểm. Kéo ra ngoài để xóa chỉ dùng cho chuột.
- **Bánh xe:** bánh 176 px, hai thanh Màu và Đậm bên cạnh (chạm được), thanh Sáng của vùng, thanh "Nghiêng về tối – sáng".
- **Lấy trắng:** kính phóng nằm trên ngón tay, có Hủy và Xong; lấy trung bình vùng nhỏ trên ảnh gốc; bàn phím dùng mũi tên, Enter, Esc.

## 7. Lưu ảnh

1. Hai nút lớn: **Ảnh đầy đủ**, **Đăng mạng**.
2. Đăng mạng: 3:4, 4:5, Vuông, 9:16; hình xem trước kéo được vị trí cắt; hoặc Thêm viền trắng.
3. Tùy chọn (gập, có dòng tóm tắt): định dạng, chất lượng, cỡ, **Xóa vị trí chụp, bật sẵn**.

iPhone từ chối bảng chia sẻ thì giữ hộp, đổi nút thành "Chia sẻ ảnh". Loạt: tiến độ, ảnh lỗi nêu tên, Thử lại ảnh lỗi.

## 8. Trợ năng

- Mọi thao tác kéo có cách làm bằng chạm đơn và bằng bàn phím.
- Viền focus hai lớp trắng và xanh. Rãnh thanh `#6e6e6e`.
- Bút sáp chỉ trên nền phim đen hoặc mặt bàn. Trạng thái luôn có chữ hoặc hình đi kèm.
- Xem gốc: giữ, hoặc bấm để bật và tắt. Dùng được ở cỡ chữ 200%.

## 9. Kiểm bằng ảnh chụp

Tám cỡ: 1440×900, 1024×700, 768×1024, 390×844, 390×664, 360×640, 360×560, 844×390; ảnh ngang và ảnh dọc.

## Khác với bản thiết kế, khi làm thật

- **−/+ luôn hiện ở hai đầu thanh**, không chỉ khi hàng được chọn: ít trạng thái hơn, thấy ngay cách chỉnh từng nấc. Riêng "Độ đậm" trên điện thoại gộp một dòng.
- "Giữ màu da" và cân bằng trắng của film nằm ở **Cơ bản**, cùng chỗ với phần da.
- Đang xem tờ cuộn film thì So sánh, Xem gốc, Cắt mờ đi vì chưa mở ảnh nào.
