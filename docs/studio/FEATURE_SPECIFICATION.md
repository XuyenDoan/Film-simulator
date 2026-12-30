# Đặc tả MVP

Bản 4, 2026-12-29 (thêm phạm vi M2, M5 và mốc look cũ theo phản biện màu). Mọi tính năng đang có được giữ nguyên. ΔE là CIEDE2000. Ngưỡng lấy từ phản biện B, là lựa chọn của dự án, cần xác nhận thêm bằng mắt người.

## Bảng thử

- **24 ô** kiểu ColorChecker; **12 ô da** (10 mức Monk, 2 ô da ColorChecker); trục xám 256 mức.
- **Ảnh:** ảnh mẫu của app và ảnh dựng riêng cho kiểm thử, gồm da nhiều sắc, biển nắng ám vàng, phố đêm neon, cây, trời, tường trắng.

**Cân độ sáng** khi so hai look: nhân ánh sáng tuyến tính của cả bảng 24 ô thứ hai với một hệ số duy nhất để L\* trung bình của hai bảng bằng nhau, rồi mới tính ΔE từng ô.

**Mốc da:** màu của da **sau khi sửa nền và trước khi áp look**. Mức giữ da mặc định: **50% với look phong cách, 50% với film màu, 0% với film đen trắng và LUT nhập vào**. Look lưu từ bản cũ giữ mức 0, để không đổi màu.

## Yêu cầu

| # | Tính năng | Đạt khi |
|---|---|---|
| M0 | **Sửa nền trước look**: sáng, ấm lạnh, sắc, chấm điểm trung tính | Chấm lên ô xám bị ám: a\*, b\* sau chỉnh trong ±1, với ảnh ám vừa (vàng tới khoảng b\* 15; ám xanh lá thì ít hơn); ám mạnh hơn thì thanh hết mức và app báo còn lệch. Đổi look không làm mất phần này |
| M1 | **Look theo phong cách**: 37 look chủ dự án nêu, thêm 2 look flash; bảng ở [STYLE_LIBRARY](STYLE_LIBRARY.md) | Trên 24 ô, tắt hạt và quầng, **sau khi cân độ sáng**: ΔE trung bình ≥ 3 giữa hai nhóm, ≥ 2 trong nhóm và so với film có sẵn. Độ đậm 0%: ΔE ≤ 0,5 so với ảnh đã sửa nền; tăng đều qua 25, 50, 75, 100%. **Thử ghép mắt:** ít nhất 5 người, 12 ảnh thuộc các cặp gần nhau nhất, ghép đúng ảnh với mô tả ≥ 70%; AI chỉ soạn được bài thử, trạng thái **chưa kiểm chứng** cho tới khi người thật làm. Look đen trắng (35) được miễn so với film đen trắng có sẵn, vì phần lớn cặp film đó vốn đã dưới 2 |
| M2 | **Giữ da** khi áp look, và **sửa da**: vàng/hồng, tối/sáng, mặc định 0 | 12 ô da, trừ look đen trắng. Sắc và tỉ lệ độ đậm chỉ xét khi độ đậm màu Lab ≥ 10; da nhạt hơn xét Δa\*b\*: ≤ 4 ở 100%, ≤ 6 ở mặc định. Giữ da 100%: sắc lệch ≤ 3°, độ đậm màu 0,90 đến 1,15 lần. Mức mặc định: ≤ 6°, ≤ 1,25 lần (áp cho look phong cách; film có sẵn đo và công bố). Màu ngoài vùng da đổi ≤ 1 ΔE. Gỗ, gạch, cát: đo và công bố, không hứa. Thanh sửa da ở ±100: sắc da đổi 6 đến 15° đúng chiều, sáng đổi 4 đến 12 L\*, màu ngoài vùng da ≤ 1 ΔE |
| M3 | **Bánh xe màu** tối, giữa, sáng, kèm cân bằng | Ở 0 không đổi gì. Bánh xe tối hoặc sáng ở 50%: xám L\*50 lệch ≤ 1, xám L\*20 hoặc 80 lệch ≥ 3. Trục xám không đảo sáng |
| M4 | **Whites, Blacks, Vibrance** | Trục xám không giảm ở giá trị cực; L\*50 đổi ≤ 2. Vibrance +100: màu nhạt tăng tỉ lệ ≥ 2 lần màu đậm, sắc da lệch ≤ 2° |
| M5 | **Đường cong** chung, R, G, B | Đường thẳng: không đổi. Đường cong và look phong cách so với tính trực tiếp: p95 ≤ 0,5, lớn nhất ≤ 2. Film có sẵn chỉ đo và công bố, vì bản cũ ở 33 điểm đã có p95 0,82 đến 1,29. Điểm chạm ≥ 44 px; phím mũi tên dời 1/255 |
| M6 | **Hạt**: bật/tắt, độ hạt, cỡ, độ thô, màu, tối/giữa/sáng, đổi mẫu, đặt lại | Cùng mẫu, cùng máy: trùng từng byte. Xem 100% so với file trước nén: trung bình ≤ 1/255, lớn nhất ≤ 2/255. Vừa khung so với file lớn thu nhỏ: độ lệch chuẩn chênh ≤ 15%. Đổi mẫu: tương quan < 0,05. Thanh vùng tối đổi hạt ở L\*80 ≤ 10% |
| M7 | **Nét, clarity, vignette, bloom**, mặc định 0 | Xem 100% khớp file như M6. Ở 0 không đổi. Nét 50: viền vượt ≤ 5 L\*. Clarity 50: sắc da ≤ 2°. Vignette trên xám không thấy vệt. Mép dải xuất không lộ |
| M8 | **Chép, dán thông số**; danh sách lịch sử; look ngẫu nhiên (lớp sâu) | Dán không đụng cắt ảnh và sáng riêng; hoàn tác được. Trong cuộn, 36/36 ảnh mang đúng thông số sau khi dán |
| M9 | **Xuất**: JPEG, PNG, WebP; chất lượng; giữ hoặc xóa GPS; cỡ đăng dọc 3:4 (1080 × 1440), 4:5 (1080 × 1350), vuông, 9:16, có tùy chọn thêm viền | File đúng cỡ, **JPEG có gắn profile sRGB**, JPEG giữ EXIF; PNG và WebP không giữ, giao diện nói rõ. Đọc lại PNG lệch ≤ 1/255. Ẩn WebP nếu trình duyệt không tạo được. Xóa GPS: đọc lại file không còn tọa độ. Ảnh P3 đầu vào: đổi về sRGB đúng, ghi giới hạn. **36 ảnh có 1 file hỏng: ra 35 file, 1 lỗi nêu tên, thử lại riêng được**. Ghi thời gian và bộ nhớ của loạt 36 ảnh |
| M10 | **Thao tác điện thoại** | Vuốt dọc qua thanh trượt không đổi giá trị; có nút từng nấc và nhập số; kéo thanh vẫn thấy trọn ảnh |
| M11 | **Mở lại việc đang dở** cho cả ảnh đơn; lưu dự án ra file | Tải lại trang: còn ảnh, phần cắt và thông số |
| M12 | **Tìm look**: nhóm Nên thử 10 ô mở đầu (8 look, 2 film); ảnh nhỏ là ảnh của người dùng; lọc theo nhóm và theo cảnh; yêu thích, vừa dùng | Từ lúc mở ảnh tới lúc áp một look Nhật: tối đa 3 chạm |
| M13 | **Năm phút đầu**: mở, chọn ảnh, thấy look trên ảnh mình, kéo độ đậm, so sánh, lưu | Tối đa 6 chạm từ mở trang tới lưu, không tính bảng chọn file của máy |

## Hai lớp

- **Nhanh** (thấy ngay): look, độ đậm, sáng, ấm lạnh, chấm điểm trắng; kế đó là hạt và da.
- **Sâu** (bấm mở, có nhãn rõ): đường cong, bánh xe màu, 8 dải màu, hạt nâng cao, nét, lịch sử, look ngẫu nhiên.

## Tốc độ

Kéo thanh trượt ≤ 50 ms mỗi khung. Trên máy này đo thật; trên điện thoại chỉ mô phỏng được, ghi là **chưa kiểm chứng** cho tới khi có máy thật.

## Không làm trong MVP

Dehaze, texture, lóe sáng, quang sai, Display P3 khi xuất, RAW thật, mặt nạ, tài khoản, máy chủ xử lý ảnh.

## Ràng buộc

- Một file HTML, chạy không cần mạng, ảnh không rời máy.
- Look cũ đã lưu mở ra vẫn đúng màu: so với **phép tính trực tiếp của bản cũ**, ΔE trung bình ≤ 0,3, lớn nhất ≤ 1; thông số ở mức cực trị được miễn vì ép gam nay giữ sắc. Mẫu hạt có thể khác vì cách tạo hạt được cải thiện.
- Look phong cách ghi "lấy cảm hứng từ", không nói là mô phỏng chính thức.
