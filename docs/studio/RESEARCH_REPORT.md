# Báo cáo nghiên cứu giai đoạn 1

Bản 2, 2026-12-29, sửa theo hai phản biện độc lập ([A](reviews/PHASE1_REVIEW_A.md), [B](reviews/PHASE1_REVIEW_B.md)); cách xử lý từng ý ở mục 8. Dữ liệu và nguồn: [R1 Việt Nam](research/R1_VIETNAM.md), [R2 quốc tế](research/R2_INTERNATIONAL.md), [R3 xu hướng](research/R3_TRENDS.md), [R4 đối thủ](research/R4_COMPETITORS.md). Mã như R2-F17 trỏ tới dòng trong các file đó.

## 1. Kết luận

1. **Người dùng muốn sửa được da xấu.** Nguồn Việt Nam nói da ám vàng, bệt hay cháy chủ yếu vì **ảnh gốc và nắng** (R1-2, R1-4). Nguồn quốc tế nêu profile máy ảnh (R2-F3), kéo sáng da tối màu (R2-F4), và chỉ một nguồn nói preset film làm da ngả xanh nhẹ (R2-F5).
   Riêng về kỹ thuật, phản biện B đo trên engine hiện tại: 41 film màu làm màu da sáng đậm lên trung vị 1,41 lần, cao nhất 2,03 lần. Vậy cần cả hai: **sửa nền và da trước**, rồi **giữ da khi áp look**.
2. **Look không ra như ảnh mẫu** vì ảnh gốc khác nhau (R1-1, R2-F1, R2-F6). Cần chỉnh nền dễ thấy (sáng, trắng), độ đậm của look và xem thử trên chính ảnh của người dùng.
3. **Ba điều gây bực:** bị khóa hoặc đòi tiền (R1-6, R2-F33 đến F35); làm hàng loạt chậm hoặc bỏ sót (R1-8, R2-F17 đến F22); mất bản đang sửa (R4 mục 6, R2-F32).
4. **App thiếu tách màu vùng tối và vùng sáng** (R3 mục 1). Đây là suy luận kỹ thuật, không phải lời người dùng. Cần nhưng chưa đủ: phép đo của B cho thấy thêm nó rồi vẫn còn cặp look gần trùng, nên phải chỉnh từng look.
5. **Hạt phải chỉnh được theo vùng sáng tối, và đúng cả khi xem thu nhỏ** (R1-17, R2-F8 đến F11). Engine hiện đã đổi hạt theo độ sáng nhưng người dùng chưa chỉnh được.
6. **"Miễn phí, có film, có hạt" không còn là khác biệt.** Theo mô tả của hãng, Snapseed đã có gần đủ (R4 mục 1; chưa cài thử).

## 2. Độ tin cậy

| Mức | Nội dung |
|---|---|
| Tương đối chắc | Loại vấn đề người dùng gặp: thu phí, da xấu, preset không đều, chép và xuất hàng loạt lỗi, hạt giống nhiễu số |
| Yếu | Mức phổ biến của từng vấn đề. Mẫu nhỏ, lệch về người đi báo lỗi và người bán hàng |
| Rất yếu | Look Hàn, Đài Loan, tối giản; nhu cầu du lịch cả loạt ở Việt Nam |
| Giả thuyết | Riêng tư hay chạy offline khiến người ta chọn app; mọi bộ số trong R3 mục 4f |

**Không truy cập được:** Reddit, Voz, Tinhte, DPReview, PetaPixel (chỉ có đoạn trích hoặc không có gì); Facebook, Shopee, YouTube không cho dữ liệu dùng được. Trích dẫn lấy qua công cụ trích xuất, chưa đối chiếu với trang gốc. **Chưa có người dùng thật nào được phỏng vấn.**

## 3. Điểm đau

Xếp theo mức nặng và việc app có thể làm gì, gộp từ hai bảng R1 mục 3 và R2 mục 3. R2 xếp thu phí hạng 1; ở đây nó xuống dưới vì app vốn không thu phí.

| Hạng | Điểm đau | Việt Nam | Quốc tế | App hiện tại |
|---|---|---|---|---|
| 1 | Ảnh gốc ám màu, sai sáng làm da xấu | Mạnh nhất | Có (F3, F4) | Có thanh sáng, ấm lạnh nhưng nằm sâu; chưa chấm được điểm trắng |
| 2 | Look ra khác nhau tùy ảnh | Có (đoạn trích) | 3 trang | Có độ đậm |
| 3 | Lưu, chép hàng loạt chậm hoặc bỏ sót | Có (chậm) | 6 trang, cùng cộng đồng Adobe | Có cuộn 36 ảnh; chưa chép, dán được |
| 4 | Look làm lệch da | Yếu | 1 trang | Đo được: đậm lên 1,41 lần (trung vị) |
| 5 | Khóa tính năng, đòi tiền khi lưu | Có | Mạnh nhất | Không khóa gì |
| 6 | Mất bản đang sửa | Chưa thấy | 3 app | Giữ cuộn; ảnh mở riêng thì mất |
| 7 | Hạt giống nhiễu số, xem trước khác bản lưu | Có (nguồn cũ) | 4 trang | Hạt theo khung hình, chưa chỉnh theo vùng |
| 8 | Màu lệch sau khi lưu và đăng | Chưa thấy | 2 trang, dữ liệu cũ | Chưa kiểm profile trong file |
| 9 | Chạm nhầm thanh trượt trên điện thoại | Chưa thấy | 3 trang, cùng cộng đồng Adobe | Chưa kiểm tra |
| 10 | Bảng che ảnh, quá nhiều nút; hiệu ứng quá tay | Chưa thấy | 2 đến 3 trang | Cần đo khi thiết kế |
| 11 | Mất thông tin ảnh, không chọn được vị trí | Chưa thấy | 2 trang | Giữ EXIF, chưa cho xóa GPS |

## 4. Xu hướng màu

- **Bằng chứng mạnh nhất:** họ màu Kodak qua Classic Chrome (11 hoặc 12 trong 26 công thức, hai lần đọc lệch nhau một mục), rồi Classic Negative (R3 mục 2). Kodachrome có 4/26; Tri-X hạng 7. App đã có sẵn cả hai film này. Đây là lượt xem của một trang tiếng Anh, không phải cả thị trường.
- **"Màu Nhật" là ít nhất ba thứ:** trong trẻo, film trầm, và anime rực (R1 mục 5). Phải tách thành các look khác nhau.
- **Hong Kong:** ấm, đỏ và vàng, neon, vùng tối ngả lục, hạt rõ. Phụ thuộc nhiều vào bối cảnh, phải nói trước với người dùng.
- **Hàn:** sáng, sạch, mềm, ít bão hòa. "Gần như không hạt" là suy luận; có cả nhánh "90s film" tối hơn.
- **Flash và máy số cũ (CCD):** nhiều bài xu hướng 2026 nhắc tới (tin cậy vừa). Thêm hai look, ghi rõ hợp ảnh chụp có đèn.
- **Đăng mạng:** Instagram nhận 3:4 từ 05/2025 (phản biện A, có nguồn). Chưa nghiên cứu được TikTok, Threads, Facebook.
- Nguồn cho vì sao người ta thích từng kiểu phần lớn là giả thuyết.

## 5. Định vị đề xuất

> **Cân ảnh trước, tráng màu sau. Mở trình duyệt là dùng, thử hết rồi lưu, không tài khoản.**

- **Dành cho:** người chụp nghiệp dư và người đăng ảnh muốn màu film đẹp nhanh, nhưng vẫn sửa sâu được khi cần.
- **Khác biệt (đều là giả thuyết, chưa cài thử đối thủ nào):**
  1. Sửa nền và da trước look; look không phá da, có số đo trên nhiều màu da. Capture One và VSCO đã có công cụ da, nên khác biệt nằm ở cách làm đơn giản và công khai số đo.
  2. Mỗi look nói rõ hợp và không hợp ảnh nào.
  3. Cùng một look trên điện thoại và máy tính, không cài, không khóa.
- **Không hứa:** giống hệt film thật, giống máy Fujifilm, hay RAW đầy đủ.
- Ảnh không rời máy là lợi thế phụ, chưa có bằng chứng là lý do chính.

## 6. Ưu tiên tính năng

Điểm 1 đến 5 là **đánh giá chủ quan, chỉ để tham khảo**. GT giá trị, TS tần suất trong mẫu, KB khác biệt, DỄ dễ làm, NHẸ ít ảnh hưởng tốc độ. Tổng = 2×GT + TS + KB + DỄ + NHẸ (tối đa 30).

| Tính năng | GT | TS | KB | DỄ | NHẸ | Tổng |
|---|---|---|---|---|---|---|
| Sửa nền trước look: sáng, ấm lạnh, chấm điểm trắng | 5 | 4 | 3 | 4 | 5 | 26 |
| Bộ look theo phong cách, có mô tả | 5 | 4 | 4 | 3 | 5 | 26 |
| Sửa da và giữ da | 5 | 4 | 3 | 3 | 5 | 25 |
| Chép, dán thông số | 4 | 4 | 2 | 5 | 5 | 24 |
| Tìm look trên ảnh của mình, lọc theo cảnh | 5 | 2 | 3 | 4 | 4 | 23 |
| Xuất loạt tin cậy, báo rõ ảnh lỗi | 5 | 4 | 2 | 3 | 4 | 23 |
| Hạt: thô, màu, theo vùng, đổi mẫu | 4 | 4 | 3 | 3 | 4 | 22 |
| Tách màu 3 vùng (bánh xe màu) | 5 | 1 | 2 | 4 | 5 | 22 |
| Chống chạm nhầm, chỉnh từng nấc | 4 | 3 | 2 | 4 | 5 | 22 |
| Chất lượng, cỡ đăng mạng, xóa GPS, WebP | 4 | 3 | 2 | 4 | 5 | 22 |
| Mở lại việc đang dở | 4 | 3 | 2 | 3 | 5 | 21 |
| Whites, Blacks, Vibrance | 4 | 1 | 1 | 5 | 5 | 20 |
| Vignette | 3 | 2 | 1 | 5 | 5 | 19 |
| Đường cong RGB | 4 | 1 | 1 | 3 | 5 | 18 |
| Bloom | 3 | 2 | 2 | 4 | 3 | 17 |
| Nét, clarity | 4 | 2 | 1 | 3 | 3 | 17 |
| Danh sách lịch sử | 3 | 1 | 1 | 4 | 5 | 17 |
| Look ngẫu nhiên | 2 | 1 | 2 | 5 | 5 | 17 |
| RAW thật | 4 | 2 | 2 | 1 | 1 | 14 |
| Dehaze, texture | 3 | 2 | 1 | 2 | 3 | 14 |
| Lóe sáng, quang sai | 2 | 1 | 2 | 3 | 4 | 14 |
| Display P3 khi xuất | 2 | 1 | 2 | 2 | 4 | 13 |

**Điểm cắt:** từ 17 trở lên vào MVP, và chủ dự án yêu cầu gì ở mục 6 của bản yêu cầu thì vào MVP dù điểm thấp. Bánh xe màu, đường cong, Whites, Blacks, Vibrance có tần suất 1 vì **không tìm được thảo luận cụ thể nào**; chúng vào vì các look cần đến và vì đối thủ coi là mức chuẩn.

## 7. Lộ trình

- **MVP:** xem [FEATURE_SPECIFICATION](FEATURE_SPECIFICATION.md).
- **Sau MVP:** dehaze, texture, lóe sáng, quang sai, Display P3, xuất NP3, tạo look từ ảnh mẫu.
- **Chưa hứa:** RAW thật, sửa cục bộ và mặt nạ AI, cộng đồng, tài khoản.

## 8. Xử lý phản biện

| Ý | Xử lý |
|---|---|
| A-B1, B-B1 (da gán sai nguyên nhân) | Nhận. Viết lại kết luận 1, tách hai điểm đau, M2 thành sửa da và giữ da |
| A-B2, B-B5 (37 look không kiểm được, trùng nhau) | Nhận. Bảng đủ ở [STYLE_LIBRARY](STYLE_LIBRARY.md), ngưỡng ΔE đo sau khi cân độ sáng, thử ghép mắt |
| B-B2 (giữ da không làm được trong bảng màu) | Nhận. Cân trắng của film dời vào sau bước sửa nền; mốc so là màu sau sửa nền |
| B-B3 (độ đậm không chạy với look mới) | Nhận. Look là một phép đổi màu trọn gói, độ đậm trộn toàn bộ |
| B-B4 (tiêu chí không có số) | Nhận. Ngưỡng của B đưa vào đặc tả |
| A-I1, I2, I3 (tìm look, cỡ đăng, năm phút đầu) | Nhận: M12, M9, M13 |
| A-I4, B-I6 (khác biệt, điểm số quá tay) | Nhận. Ghi giả thuyết, chấm lại |
| A-I5 (flash, Kodachrome) | Nhận. Thêm hai look flash; Kodachrome và Tri-X vào nhóm gợi ý |
| A-I6, m1 đến m5 | Nhận |
| B-I1 (cân nền) | Nhận: M0 |
| B-I2, I3 (profile, P3, WebP trên Safari) | Nhận: M9 |
| B-I4, I5, I7, I8 | Nhận: M6, sửa GAP_AUDIT, kết luận 4, M8 và M9 |
| Hai bên đề nghị bỏ look ngẫu nhiên, lịch sử, lưu dự án, bloom, clarity | **Không bỏ**, vì chủ dự án nêu trong bản yêu cầu. Đặt ở lớp sâu, mặc định tắt |
| Thử với 5 đến 8 người thật | Nhận là khoảng trống lớn nhất. AI không tự làm được; soạn sẵn bài thử cho chủ dự án |
