# Phản biện UX/UI giai đoạn 2

2026-12-29. Người duyệt: AI độc lập chuyên UX/UI, không phải người thật. Đã đọc DESIGN_SYSTEM bản 1, FEATURE_SPECIFICATION bản 3, STYLE_LIBRARY bản 2, RESEARCH_REPORT mục 3, TECHNICAL_ARCHITECTURE, `src/ui`, và xem 10 ảnh chụp giao diện hiện tại.

Bề rộng chữ và chiều cao vùng hiện tại đo trong Edge ở 360×640. Các số còn lại là **phép tính từ CSS**, chưa chạy trên máy thật.

## Kết luận

Duyệt có điều kiện (xem cuối trang). Hướng "bàn soi phim" đúng và có chất riêng. Chưa nên viết mã bố cục trước khi sửa 4 lỗi BLOCKING trong DESIGN_SYSTEM.

## Phép tính điện thoại

Khung cố định: đầu trang 53, tab 51. Tab Look theo thiết kế: dải look 179 (gồm 1 hàng lọc), thanh độ đậm 62. Hàng lọc thứ hai thêm 44, ba dòng mô tả thêm khoảng 66.

| Chiều cao thấy được | Ngưỡng 45% | 1 hàng lọc | 2 hàng lọc | 2 hàng lọc + mô tả |
|---|---|---|---|---|
| 844 (không có thanh trình duyệt) | 380 | 499, đạt | 455, đạt | 389, vừa đủ |
| khoảng 664 (390×844, thanh trình duyệt hiện) | 299 | 319, đạt | 275, **trượt** | 209, **trượt** |
| 640 | 288 | 295, vừa đủ | 251, **trượt** | 185, **trượt** |
| khoảng 560 (360×640, thanh trình duyệt hiện) | 252 | 215, **trượt** | 171, **trượt** | 105, **trượt** |

- Bản hiện tại ở 360×640 chỉ có 229 px cho ảnh (36%). Nút đè trên và dưới còn lấy thêm 2 × 52 px, nên phần ảnh không bị che là khoảng 125 px.
- Ở tab chỉnh, bảng cao 37% của 640 là 237 px. Ảnh còn 299 px, nhưng nếu nút xem nằm hàng riêng 44 px thì chỉ còn 255 px (40%).
- **7 tab vừa ở 360 px:** mỗi ô chia đều 51 px, chữ dài nhất 41 px. Vấn đề của tab là tên gọi, không phải chỗ.

## BLOCKING

**B1. Bố cục điện thoại không giữ được lời hứa "ảnh ≥ 45%, không bị che".** Xem bảng trên. Sửa bằng ngân sách cố định cho tab Look:

| Hàng | 640 trở lên | dưới 600 |
|---|---|---|
| Đầu trang | 52 | 52 |
| Nút xem, hàng riêng dưới ảnh | 44 | 0, đè góc dưới ảnh và ẩn khi đang kéo |
| Lọc, **một hàng** cuộn ngang | 44 | 44 |
| Dải look (14 + 20 + ảnh nhỏ + 13) | 117, ảnh nhỏ cao 70 | 103, ảnh nhỏ cao 56 |
| Độ đậm, **một dòng**: tên, thanh, số | 44 | 44 |
| Tab | 50 | 50 |
| **Còn cho ảnh** | 640: 289 (45%); 664: 313 (47%); 844: 493 (58%) | 560: 267 (48%) |

- Mô tả look không nằm thường trực. Từ 660 px thêm một dòng 28 px "Hợp với: …" nếu ảnh vẫn ≥ 45%; phần còn lại mở bằng nút ⓘ.
- Tab khác: chiều cao bảng tối đa = `min(300px, 100dvh − 146px − 45dvh)`. Ra 206 px ở 640, 219 ở 664, 300 ở 844. Mỗi hàng 68 px, thấy 3 đến 4 hàng.
- Thêm cỡ 390×664 và 360×560 vào `test/shots.mjs`; kiểm ảnh ≥ 45% thay cho mức 30% hiện nay.

**B2. Tính năng đang có bị rơi khỏi bố cục.** Không khung nào chỉ ra chỗ của Cuộn film, Cắt/xoay, ảnh trước/sau, "Dùng cân bằng trắng của film", "Sáng riêng ảnh này". Trên điện thoại cũng không có lối vào 53 film và kệ film. Đặc tả hứa giữ nguyên mọi tính năng. Sửa:
- Đầu hàng lọc điện thoại có nút đôi cố định **Look | Film** (98 px), phần còn lại cuộn. Chế độ Film có ô đầu tiên "Kệ film".
- Hàng nút xem: **So sánh · Xem gốc · Cắt · Cuộn film**, chữ 14 px, đệm ngang 10 px, tổng dưới 320 px. Vừa khung/100% bỏ khỏi hàng này trên điện thoại vì đã có chạm đúp và chụm; để thêm trong "Thêm" cho người không làm được cử chỉ.
- Máy tính: Cắt và Cuộn film ở thanh dưới, bên trái nhóm xem; mũi tên ảnh trước/sau giữ ở mép ảnh.
- Cân bằng trắng của film nằm ngay dưới Độ đậm khi chọn film.
- Thêm vào DESIGN_SYSTEM bảng "tính năng cũ → chỗ mới", đủ từng dòng.

**B3. Đường cong và bánh xe không dùng được trong bảng điện thoại.** Ở 360 px, ô vuông rộng 328 px, cộng nút kênh và nút xóa là khoảng 424 px, trong bảng 206 đến 237 px. Người dùng phải cuộn ngay trên vùng dùng để kéo. Vùng chạm 44 px cho 8 điểm cũng chồng nhau. Sửa bằng **chế độ tập trung**, thay cả bảng lẫn tab:
- Hàng trên 44 px: Hủy · Chung Đỏ Lục Lam · Xong.
- Chiều cao có được ở 640 px: 640 − 52 − 288 = 300. Đường cong cao 300 − 44 − 44 − 16 = 196, rộng hết màn hình, **không bắt buộc vuông**.
- Hàng dưới 44 px cho điểm đang chọn: ‹ › đổi điểm, Tối/Sáng −/+, Xóa điểm. Đây cũng là cách làm không cần kéo.
- Chạm chọn điểm **gần nhất** trong 22 px, kéo tương đối, không nhảy về ngón tay. Điểm mới cách điểm cũ ít nhất 24 px. Trên cảm ứng bỏ "kéo ra ngoài để xóa" vì dễ xóa nhầm; chuột vẫn giữ.
- Bánh xe: đường kính 176 px bên trái, hai thanh rộng khoảng 140 px bên phải; hàng trên là Tối · Giữa · Sáng.

**B4. "Nền" sẽ bị hiểu là phông nền phía sau người** (như "xóa nền"), và mô hình chỉnh nền còn hai chỗ hở.
- Tên: tab **Cơ bản**; tiêu đề mục "Sửa ảnh trước khi áp màu"; phần da là "Màu da".
- Tài liệu màu ghi nền chính là phơi sáng và cân bằng trắng đang có. Vậy phải **dời** Phơi sáng, Nhiệt độ màu, Sắc lục/hồng sang Cơ bản và bỏ khỏi Sáng, Màu. Không để hai nơi cùng chỉnh độ sáng.
- Trong cuộn film: nói rõ thanh nào cho một ảnh, thanh nào cho cả cuộn. Kiến trúc để cân bằng trắng trong `Look`, tức một lần chấm trắng đổi cả 36 ảnh dù ánh sáng khác nhau. Đề nghị: sáng, ấm lạnh, lục hồng có công tắc **"Ảnh này | Cả cuộn"**, mặc định Ảnh này. Khi đó Chép và Dán mới có nghĩa rõ trong cuộn. Cần kiến trúc sư xác nhận.

## IMPORTANT

**I1. Ba cột từ 1100 px làm ảnh quá nhỏ.** Ở 1100 còn 472 px; ở 1180×820 còn 552 px, ảnh 3:2 khoảng 528×352, trong khi bố cục dải ngang cho khoảng 778×519, gấp 2,2 lần diện tích. Sửa: ba cột từ **1280 px**, cột trái 264, phải 320 (ảnh 696); từ 1440 dùng 288 và 340. Có nút gập cột look (phím `L`).

**I2. Máy tính bảng dọc.** 834×1194 rơi vào "bảng bên phải", ảnh chỉ còn 494 px bề ngang và thừa nhiều chiều cao. Sửa: dùng bố cục dọc khi `max-width:820px` **hoặc** `(orientation:portrait) and (max-width:1100px)`; từ 700 px bề ngang, bảng dưới xếp hai cột thanh và cao tối đa 300 px. Hiện bản 768×1024 chỉ cho bảng Film 150 px và cắt ngang đồ thị.

**I3. Cột look trên laptop không hơn dải cũ.** Hai hàng lọc thực ra gãy thành 4 hàng 44 px ở cột 264 px. Với cửa sổ cao 650 px: 650 − 112 − 44 − 176 = 318 px, còn khoảng 3 hàng, 6 look. Bản cũ cho thấy 7. Sửa: nhóm là chip cao 36 px khi dùng chuột (2 hàng), cảnh là một danh sách "Cảnh: Tất cả ▾". Khi đó thấy khoảng 3,5 hàng (650 px) và 5,8 hàng (900 px).

**I4. Hai hàng lọc loại trừ nhau gây khó hiểu:** chọn hàng này thì hàng kia tự đổi. Trên điện thoại gộp thành một hàng, một lựa chọn: Gợi ý, Yêu thích, Vừa dùng, Nhật, Hong Kong, Hàn, Fujifilm, Kodak, Khác, │, Chân dung, Ngoài trời, Phố, Đêm, Trong nhà, Đen trắng. Trên máy tính, chọn cảnh thì ghi rõ "Đang xem: Đêm · 9 look ✕".

**I5. Khó tìm và khó so 92 lựa chọn.** Điện thoại thấy khoảng 3 ảnh nhỏ một lúc. Thêm nút **Xem tất cả** mở lưới 3 cột, có ô tìm không phân biệt dấu, tìm được cả tên Việt và tên gốc ("Portra" ra "Chân dung vàng nhạt"). Tên gốc hiện trong ⓘ. Nhiều look chỉ lệch nhau ít, ảnh nhỏ không đủ phân biệt: trong So sánh thêm lựa chọn "với gốc" và "với look vừa dùng".

**I6. "⋯" chứa 7 thứ không liên quan, lại có thêm một "⋯" ở nút xem.** Đổi tab thành **Thêm** (36 px). "Của tôi" chuyển thành chip trong tab Look, vì đó là look. Trong Thêm chia ba mục: Lịch sử; Chép màu, Dán màu, Look ngẫu nhiên; Dự án và file. Tab **Hạt** chứa cả nét và tối góc nên đổi thành **Hiệu ứng**. Bảy tên Look, Cơ bản, Sáng, Màu, Hiệu ứng, Khung, Thêm dài 268 px, vừa 360 px nếu cột rộng theo chữ, tối thiểu 44 px.

**I7. Làm mờ mọi thứ khi kéo thanh là hiệu ứng thừa.** Bảng không đè lên ảnh nên mờ đi không lộ thêm ảnh; mỗi lần chạm lại nháy một mảng sáng lớn cạnh ảnh, đúng lúc đang đánh giá màu. Sửa: khi kéo chỉ ẩn nút đè lên ảnh và phóng số đang chỉnh; bảng đứng yên.

**I8. Thanh trượt cần thêm số đo.**
- Thanh `input range` gốc nhảy tới chỗ chạm; `touch-action:pan-y` không chặn được. Cần tự xử lý chạm, giữ input thật cho trình đọc màn hình.
- Kéo hết bề rộng thanh bằng cả dải giá trị. Khóa hướng sau 8 px, không đổi lại giữa chừng.
- Bỏ qua cú chạm bắt đầu trong 24 px sát mép màn hình, vì đó là cử chỉ quay lại của máy.
- −, +, số, ↺ mỗi nút 44 px là 176 px, chỉ còn khoảng 140 px cho tên; "Halation (quầng đỏ quanh đèn)" dài 205 px nên tràn. Hàng **luôn cao 68 px**, để −/+ thế chỗ hai đầu thanh khi hàng được chọn, tên giữ nguyên chỗ. Không để hàng đổi chiều cao.
- Bấm −/+ liên tiếp gộp thành một bước hoàn tác (sau 800 ms).

**I9. Chấm trắng trên điện thoại bị ngón tay che.** Dùng kính phóng 96 px nằm trên ngón 60 px; thả tay thì xem thử, có **Hủy** và **Xong**. Chữ hướng dẫn: "Chạm chỗ đáng lẽ màu trắng hoặc xám". Lấy trung bình vùng nhỏ trên ảnh gốc, không phải ảnh đã áp look. Bàn phím: mũi tên dời, Enter chọn, Esc hủy.

**I10. Hộp Lưu ảnh quá nhiều lựa chọn một lúc và chỉ cắt giữa.** Sắp lại: (1) hai nút lớn **Ảnh đầy đủ | Đăng mạng**; (2) Đăng mạng mới hiện 4 tỉ lệ và hình xem trước **kéo được vị trí cắt**, để không cắt mất mặt; (3) định dạng, chất lượng, GPS nằm trong "Tùy chọn", kèm một dòng tóm tắt "JPEG · 6000×4000 · xóa vị trí". Lưu luôn dính đáy. Xóa GPS **bật sẵn**. Nói rõ khi ảnh đã có khung 35mm thì viền trắng nằm ngoài khung.

**I11. iPhone có thể không mở được bảng chia sẻ** nếu tạo file lâu, vì trình duyệt chỉ cho mở ngay sau cú chạm. Luồng cuộn đã có bước chạm thứ hai, luồng ảnh đơn thì chưa. Sửa: khi bị từ chối, giữ hộp mở và đổi nút thành "Chia sẻ ảnh". Đếm chạm M13 cho iPhone phải tính cả bảng chia sẻ.

**I12. Năm phút đầu chưa nói ảnh vừa mở đang ở trạng thái nào.** Nếu tự mang look của ảnh mẫu, người mới tưởng app làm hỏng màu. Sửa: lần đầu mở ảnh, ảnh lớn là **Gốc**, ô "Gốc" đứng đầu dải và được khoanh, một dòng "Chạm một ô để thử màu". Người đã dùng thì giữ look gần nhất, có báo tên. Thêm trạng thái "Đang mở ảnh…", ô xám khi ảnh nhỏ chưa vẽ xong, và thông báo khi file không đọc được. Trang đầu có dòng "Ảnh không rời máy bạn".

**I13. Trợ năng còn thiếu.**
- Có cách làm bằng bàn phím chưa đủ, vì điện thoại không có bàn phím. Mọi thao tác kéo cần cách làm bằng **chạm đơn** (WCAG 2.2, 2.5.7), gồm bánh xe: bốn nút hướng hoặc hai ô số Màu và Đậm.
- Viền focus `#1d6fd8` trên phòng `#5c5c5c` chỉ đạt 1,37:1. Dùng hai lớp: trắng 2 px và xanh 3 px.
- Rãnh thanh `#a9a9a9` trên `#e6e6e6` chỉ 1,88:1. Đổi thành `#6e6e6e`, 4,09:1.
- Bút sáp trên phòng xám 1,27:1: chỉ dùng trên nền film đen (3,73:1) hoặc mặt bàn.
- "Giữ xem gốc" cần cả kiểu bấm bật/tắt. Giao diện phải còn dùng được ở cỡ chữ 200%.

**I14. Điện thoại ngang chật hơn bản vẽ.** Ở 844×390, đầu trang 53 và tab 45 để lại 292 px; khi trình duyệt còn khoảng 340 px thì chỉ 242, thanh độ đậm bị cắt. Sửa: gộp tab vào đầu trang (bỏ tên app), tab nằm giữa, nút bên phải; được thêm 45 px. Ẩn vỏ hộp film ở bố cục này.

**I15. Thị giác: đúng hướng, còn hai điểm yếu.** Dải phim, chữ vàng, bút sáp đọc ra dụng cụ ảnh thật, không phải mẫu có sẵn. Nhưng:
- Cột đen 288, phòng xám, bảng `#e6e6e6` 340 tạo ba mảng sáng rất khác nhau; bảng là vùng sáng lớn nhất và kéo mắt khỏi ảnh. Hạ mặt bàn xuống khoảng `#d0d0d0` (chữ phụ `#555` vẫn 4,83:1), rồi so hai bản trên cùng ảnh trước khi chốt.
- Dải phim lặp ở mỗi ô của lưới hai cột sẽ rối. Làm cột trái như **tờ contact sheet**: mỗi hàng hai kiểu là một đoạn phim liền, lỗ phim chạy hết hàng. Lọc dùng chữ và gạch chân, không dùng chip bo tròn. Bút sáp chỉ còn một nghĩa mỗi màn hình; tab và nhóm dùng gạch trắng.

## MINOR

- **M1.** Khung điện thoại ghi Độ đậm 80, đặc tả không nói mặc định. Chốt 100 = màu đã cân của look; thấy quá tay thì giảm công thức.
- **M2.** "Gợi ý" nghe như app đã đọc ảnh. Đổi thành "Nên thử".
- **M3.** Trùng tên: look "Chân dung", "Đen trắng" trùng nhãn cảnh; "Film Nhật", "Film ấm", "Film lạnh" lẫn với tab Film. Đề nghị "Da đều màu", "Xám giàu", "Nhật trầm", "Ấm nâu", "Lạnh lam".
- **M4.** Chép/Dán: mờ khi chưa có gì; nút ghi "Chép màu", "Dán màu"; dán xong báo "Đã dán màu vào 12 ảnh" kèm Hoàn tác.
- **M5.** "Đặt lại tất cả" không nên nằm trong "Của tôi"; chuyển sang Lịch sử với tên "Về ảnh gốc".
- **M6.** Mục gập trên máy tính: mở sẵn Độ đậm và Cơ bản. Chấm đen báo đã chỉnh cần kèm chữ cho trình đọc màn hình.

### Chữ cho người không chuyên
| Đang hoặc dễ ghi | Nên ghi |
|---|---|
| Vibrance / Độ rực | Tươi màu nhạt / Độ rực |
| Whites / Blacks | Chỗ sáng nhất / Chỗ tối nhất |
| Halation / Bloom | Quầng đỏ quanh đèn / Tỏa sáng mềm |
| Clarity / Vignette | Độ nổi khối / Tối góc |
| Cân bằng (bánh xe) | Nghiêng về tối – sáng |
| Chấm điểm trắng | Lấy chỗ trắng làm chuẩn |
| Công thức tự đặt, không đo từ film | Màu do app tự pha, không đo từ cuộn film thật |

## Điều kiện qua cổng: APPROVE AFTER FIXES

Cập nhật DESIGN_SYSTEM cho B1 đến B4, ghi nhận hoặc nêu lý do từ chối I1 đến I15, rồi mới viết mã bố cục. Sau khi dựng: chụp 8 cỡ (6 cỡ cũ và 390×664, 360×560), cả ảnh ngang và **ảnh dọc**. Thao tác chạm trên máy thật và mức dễ hiểu của tên gọi vẫn **chưa kiểm chứng**.

## Kiểm lại 2026-12-29

Người kiểm là AI, không phải người dùng thật. Đã chạy `film-look-lab.html` (bản dựng 18:08) trong Edge, giả lập cảm ứng ở 390×664 và 360×640 (chạm, kéo, vuốt thật qua giao thức trình duyệt, ảnh dọc và ngang); xem thêm 360×560, 834×1194, 844×340, 1180×820, 1280×720, 1366×650. Không có điện thoại thật.

### Kết luận: NOT APPROVED

Bốn lỗi BLOCKING cũ đã được giải quyết và bố cục tốt hơn hẳn. Lý do chưa duyệt là **một lỗi mới mức critical (N1)**, sửa bằng một lần xuống dòng. Sửa N1, build lại, bộ test đạt thì tôi không còn lý do chặn; N2 và N3 nên sửa cùng lượt.

### Lỗi mới

| # | Mức | Thấy gì | Sửa |
|---|---|---|---|
| N1 | **critical** | Mở **Xem tất cả** rồi bấm **Đóng**: hộp vẫn mở, ở cả hai cỡ. Người dùng cảm ứng chỉ thoát được bằng cách chọn một look (đổi mất màu đang dùng) hoặc phím/cử chỉ quay lại nếu máy có. Nguyên nhân: `src/ui/main.ts` dòng 358, lệnh `$('allClose').onclick` nằm sau `//` trên cùng dòng nên thành chú thích. Ảnh chụp sẵn có vẻ thuộc bản trước đó | Đưa lệnh xuống dòng riêng; thêm phép thử bấm Đóng rồi kiểm hộp đã đóng |
| N2 | major | Nút **−, +, số, ↺** chỉ 34 px chiều cao, −/+ là 34×34 px, đo cả vùng nhận chạm thật. Tài liệu tự đặt 44 px, và đây là đường thay thế cho người không kéo được | Hàng 68 px chia 24 + 44; −/+ rộng 44, cao 44; hoặc nới vùng chạm bằng `::before` |
| N3 | major | **"Về look này"** đọc được là "quay về look này", nhất là khi app đã có "Về ảnh gốc" và "Về ảnh" mang nghĩa quay lại. Nó thực ra mở phần giới thiệu | "Giới thiệu", hoặc nút ⓘ như tài liệu; trên điện thoại còn trả thêm chỗ cho thanh Độ đậm |
| N4 | minor | Thông báo nổi đè lên phần trên của ảnh dọc, có lúc ba dòng, và còn nguyên khi đã sang tab khác hoặc vào Đường cong | Tắt khi người dùng thao tác tiếp |
| N5 | minor | Dòng "Đây là ảnh mẫu" che đáy ảnh suốt lúc chỉnh, kể cả trong Đường cong; ở 360×560 che khoảng một phần tư ảnh | Ẩn sau thao tác đầu tiên và trong chế độ tập trung |
| N6 | minor | Bánh xe trên điện thoại: thanh "Nghiêng về tối / sáng" nằm dưới mép (nội dung 340 px, bảng 250 đến 263 px), không có dấu hiệu còn nữa | Để lộ nửa hàng tiếp theo, hoặc gộp hai thanh cuối thành hàng 44 px |
| N7 | minor | Lịch sử lặp "Đường cong" năm dòng liền, không phân biệt được | Gộp các bước liền nhau cùng loại, hoặc ghi giá trị |
| N8 | minor | Lưới Xem tất cả lệch hàng khi tên dài hai dòng (nhóm Hong Kong) | `align-items:start` |

### Từng mục cũ

| Mục | Kết quả | Bằng chứng tự thấy |
|---|---|---|
| B1 | **Đóng** | Vùng ảnh tab Look: 312/664 (47%), 288/640 (45%), 266/560 (47,5%). Tab chỉnh: 298, 287, 251. Hàng nút tách khỏi ảnh; ở 560 thì đè, đúng ngân sách |
| B2 | **Đóng** | Cuộn film, Cắt, ảnh trước/sau, 53 film và kệ film đều có lối vào trên điện thoại |
| B3 | **Đóng** | Đường cong 362×135 px, bánh xe 132 px (nhỏ hơn 176 đã ghi). Thêm, kéo, xóa điểm chạy đúng; Hủy trả về như cũ. Còn N6 |
| B4 | **Đóng** | Tên "Cơ bản"; trong cuộn có "Ảnh này / Cả cuộn", chỉnh ảnh 1 thì ảnh 2 vẫn 0 |
| I1 | Đóng | 1180×820: vùng ảnh 860×531; 1280: 696 px; phím `L` mở thành 960 |
| I2 | Đóng | 834×1194 dùng bố cục dọc, bảng hai cột |
| I3 | Một phần | 1366×650: 6 ô trọn vẹn và một hàng lộ nửa; chấp nhận được |
| I4 | Đóng | Một hàng lọc trên điện thoại; máy tính dùng danh sách Cảnh |
| I5 | **Một phần** | Tìm "portra", "dem" ra đúng; so với look trước có nút. Chưa đóng vì N1 |
| I6 | Đóng | Bảy tab vừa ở 360 px |
| I7 | Đóng | Bảng đứng yên khi kéo |
| I8 | Một phần | Chạm vào thanh không nhảy (100 vẫn 100); vuốt dọc qua Sáng cuộn bảng, giá trị vẫn 0; bốn lần + là một bước hoàn tác. Còn N2 |
| I9 | Đóng | Kính phóng trên ngón tay, Hủy, Xong; chọn chỗ không trung tính có cảnh báo |
| I10 | Đóng | Hai lựa chọn lớn, tùy chọn gập, xóa GPS bật sẵn; lưu ra file được. Chưa tự thử kéo vị trí cắt |
| I11 | Đóng, bằng giả lập | Cho chia sẻ bị từ chối: hộp giữ mở, nút thành "Chia sẻ ảnh", bấm lần hai được. Cần iPhone thật |
| I12 | Đóng | Ảnh đầu tiên ở "Gốc", có dòng hướng dẫn; file hỏng báo rõ và giữ ảnh cũ |
| I13 | **Một phần** | Viền focus hai lớp, Xem gốc bấm bật/tắt được, bánh xe và đường cong có nút. Còn N2. Cỡ chữ 200% chưa kiểm |
| I14 | Đóng | 844×340: tab trong đầu trang, Độ đậm thấy trọn |
| I15 | Đóng | Mặt bàn `#d4d4d4`, cột trái như tờ contact sheet, gạch trắng cho nhóm. Bảng vẫn sáng nhưng không còn lấn ảnh |

M1 đến M3 và M5 đã làm. Sai khác "−/+ luôn hiện" chấp nhận được, thậm chí dễ thấy hơn, nhưng làm N2 quan trọng hơn. Chưa kiểm: loạt 36 ảnh và Thử lại ảnh lỗi, trình đọc màn hình, người thật.

## Kiểm lại lần 2 (2026-12-29)

Người kiểm là AI, dùng cảm ứng giả lập trong Edge, không có máy thật. Bản kiểm: sha1 `ef4a9376…`. Đo ở 390×664, 360×640, 360×560, 390×844, 844×390, 844×340, 768×1024; đi lại luồng chính ở 390×664, 360×640 và 1440×900.

### Kết luận: APPROVED

Lỗi critical N1 đã hết, luồng mở ảnh, chọn look, chỉnh, lưu chạy trọn ở hai cỡ điện thoại; trên máy tính đã thử từ chọn look tới lưu, bằng ảnh mẫu. Các điểm còn lại dưới đây không chặn.

| Mục | Kết quả | Bằng chứng |
|---|---|---|
| N1 | **Đóng** | Đóng tắt hộp ngay, cả sau khi gõ tìm; look đang dùng giữ nguyên |
| N2 | **Đóng phần chính** | −/+ đo được 44×44 ở mọi cỡ, không nút nào chồng nhau. ↺ là 44×34, riêng hàng Màu và Đậm của bánh xe 34×34. Ô số rộng 44 đến 75 nhưng cao 34. Vuốt dọc bắt đầu trên nút + vẫn cuộn, không đổi giá trị |
| N3 | Đóng | "Giới thiệu", mở đúng phần mô tả |
| N4 | **Chấp nhận** | Thông báo tự mất khi đổi tab hoặc chạm vào. Vẫn che phần trên ảnh dọc; khi lấy trắng còn che kính phóng, nên đặt xuống dưới ở riêng chế độ này |
| N5 | Đóng | Dòng ảnh mẫu ẩn khi sang tab chỉnh và trong Đường cong |
| N6 | **Chấp nhận** | Tên "Độ sáng của vùng" lộ ở mép dưới, đủ báo còn nội dung; vuốt lên là tới thanh cân bằng |
| N7 | Đóng | "Đường cong đỏ, 3 điểm", "Bánh xe vùng tối, đậm 46" |
| N8 | Đóng | Các hàng thẳng nhau |

**Hàng cao hơn có đáng không:** có. Hàng cảm ứng từ 68 lên 78 px, nhưng chiều cao bảng không đổi nên ảnh vẫn 45 đến 48% ở điện thoại dọc nhỏ, 47 đến 58% ở 844. Đổi lại bảng 206 px chỉ thấy khoảng 2,6 hàng. Không có cuộn ngang.

### Còn lại, không chặn

- **N11 (major, mới thấy):** mở **Xem tất cả** khi ảnh nhỏ chưa vẽ xong thì các ô chưa vẽ **trống mãi**. Mở ngay sau khi trang hiện ảnh: 69 trên 92 ô trống, chờ 6 giây và cuộn vẫn thế; đóng rồi mở lại (hoặc gõ tìm) thì đủ. Với ảnh 3000×2000 vừa mở, chờ 0,7 giây rồi vào thì đủ trên máy này; điện thoại chậm hơn dễ gặp hơn, chưa đo được. Nguyên nhân: `drawAll` chép ảnh nhỏ một lần, `printSheet` vẽ xong không báo lại. Sửa: trong `printSheet`, vẽ xong ô nào thì cập nhật ô đó trong hộp đang mở, hoặc gọi lại `drawAll` khi hết hàng đợi và giữ vị trí cuộn. Nên sửa trước khi phát hành.
- **N9 (minor, do nút to hơn):** thanh bị ngắn. Độ đậm ở 360 px chỉ còn 71 px, tức 49 px đường kéo cho 100 mức: kéo 12 px đổi 23 mức. −/+ bù được phần chỉnh tinh. Nên đổi "Giới thiệu" thành ⓘ 44 px ở điện thoại dọc để thanh dài thêm khoảng 30 px.
- **N10 (minor):** điện thoại ngang, thanh Màu và Đậm cạnh bánh xe chỉ còn 38 px, tức 16 px đường kéo cho 360 độ, coi như không kéo được. Bánh xe và −/+ vẫn dùng được nên không chặn. Nên ẩn thanh, chỉ để −, số, + ở bố cục này, hoặc thu bánh xe.
- **Minor:** ↺ và ô số nên cao 44 px khi có dịp.

Vẫn **chưa kiểm chứng**: điện thoại thật, iPhone thật, trình đọc màn hình, cỡ chữ 200%, loạt 36 ảnh, người thật.
