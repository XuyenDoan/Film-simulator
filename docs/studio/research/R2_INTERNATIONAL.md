# R2. Nghiên cứu người dùng: cộng đồng quốc tế

Ngày nghiên cứu (áp dụng cho mọi dòng): 2026-12-29. Phạm vi: nguồn tiếng Anh về công cụ màu và film look.

## 0. Kết luận nhanh

1. Phàn nàn lặp lại nhiều nhất trong mẫu đọc được là **trả phí**: khóa thứ từng miễn phí hoặc đã mua, đòi tiền ngay lúc lưu ảnh.
2. Kế đến là **chép chỉnh sửa và xuất nhiều ảnh**: chậm, treo, hoặc báo xong mà thực ra bỏ sót ảnh.
3. **Preset không cho kết quả đều** giữa các ảnh, **da** bị cam, xám hoặc ám xanh.
4. Người mê film muốn **grain màu và halation chỉnh được**, nhưng cũng chê ngay khi hiệu ứng quá tay.
5. Trên điện thoại, **chạm nhầm thanh trượt khi cuộn** và **khó chỉnh số nhỏ** là lỗi được mô tả rất cụ thể.

Đây là nghiên cứu định tính trên mẫu nhỏ và lệch (xem mục 1). Không dùng để suy ra tỷ lệ người dùng.

## 1. Giới hạn truy cập và cách đọc

| Nguồn | Kết quả |
|---|---|
| Reddit (mọi subreddit) | Công cụ không truy cập được. **Không có dữ liệu Reddit nào trong báo cáo này** |
| DPReview (2 trang), Fred Miranda, Leica Forum | HTTP 403. DPReview và Fred Miranda chỉ có đoạn trích từ tìm kiếm |
| PetaPixel (2), Capture One Support (2), Capterra, JustUseApp, AppsHunter, blog Univ. of Minnesota | HTTP 403 |
| The Phoblographer | HTTP 402 |
| 2 yêu cầu tính năng trên Adobe Community | HTTP 404 |
| Google Play (VSCO, Lightroom, Snapseed) | Mở được nhưng không có nội dung đánh giá |
| Photography Stack Exchange | Tìm kiếm không trả kết quả; chưa mở trực tiếp |
| YouTube, photography-on-the.net | Chưa khảo sát |

- **Đã đọc nội dung: 47 URL** (46 trang/chủ đề riêng; một chủ đề đọc 2 trang). Trang mở được nhưng không có nội dung liên quan không được tính.
- Đọc qua công cụ chuyển trang thành văn bản và trích lọc tự động. Trích dẫn dưới đây là chữ công cụ trả về, **chưa đối chiếu với trang gốc**; cần mở lại nguồn trước khi dùng công khai. Một số trang dài bị cắt bớt.
- Mẫu lệch mạnh về Adobe Community, nơi người ta đến để báo lỗi. App Store chỉ hiện 3 đến 4 đánh giá mỗi trang, nhiều đánh giá cũ.

**Ký hiệu.** Đọc: `Đ` = đã đọc trang, `T` = chỉ thấy đoạn trích tìm kiếm. Loại: `LẶP` = phản hồi lặp lại, `CM` = khuyến nghị chuyên môn, `CN` = ý kiến cá nhân, `GT` = giả thuyết của người nghiên cứu. "Số thảo luận" = số trang độc lập **tôi tìm thấy**, không phải tổng số ngoài thực tế.

## 2. Bảng phát hiện

### 2.1 Preset và màu da

| # | Nội dung thực tế | Nguồn, ngày | Đọc | Số thảo luận | Tin cậy | Loại |
|---|---|---|---|---|---|---|
| F1 | Cùng thông số, ảnh gần giống nhau vẫn ra màu khác. Người trả lời tìm ra Dehaze tự thích nghi theo từng ảnh: "Some experimentation shows the culprit is Dehaze." | Adobe [S1], 09/2023 đến 07/2026 | Đ | 3 (S1, S2, S3) | Cao | LẶP |
| F2 | Người chụp cưới nói preset cần cho kết quả tương tự, không cần y hệt; ánh sáng thay đổi khiến khó giữ đồng bộ | Adobe [S2], 05/2025 | Đ | cùng F1 | Trung bình | LẶP |
| F3 | Đổi máy ảnh thì preset hỏng da: "The skintones look washed out, grey and have a cyan/green tint". Sửa profile máy thì preset dùng lại được | Adobe [S3], 06/2021 | Đ | 3 cho màu da (S3, S4, S5) | Cao | LẶP |
| F4 | Làm sáng da tối màu bằng exposure/shadows thì da ngả cam; người đăng phải sang Photoshop. Người khác báo lại năm 2024 trên mobile | Adobe [S4], 08/2023, 07/2024 | Đ | 1 trang, 2 người | Trung bình | LẶP (mẫu nhỏ) |
| F5 | Preset Portra 400 của RNI đẩy một số tông da "slightly too green"; tổng thể tác giả vẫn hài lòng | 35mmc [S5], 07/2016 | Đ | cùng F3 | Trung bình | CN |
| F6 | Mỗi ảnh thử preset vẫn cần sửa nhẹ, chủ yếu nhiệt độ màu và HSL | Fstoppers [S6], 05/2026 | Đ | 2 (S6, S7) | Trung bình | CM |
| F7 | LUT cần ảnh nền đúng trước: "it is very important that you have processed the photo correctly first." | pixls.us [S7], 02/2026 | Đ | cùng F6 | Trung bình | CM |

### 2.2 Grain, halation, độ chân thực

| # | Nội dung thực tế | Nguồn, ngày | Đọc | Số thảo luận | Tin cậy | Loại |
|---|---|---|---|---|---|---|
| F8 | Grain "looks like digital noise and not real film grain", có nhiễu màu kiểu cảm biến. Hãng đáp grain được quét từ phim thật. Cách né: dùng grain đen trắng cho ảnh màu | DxO Forum [S8], 01 đến 04/2022 | Đ | 4 về chất grain (S5, S7, S8, S9) | Cao | LẶP |
| F9 | Yêu cầu ngược lại: grain nhiều màu. "Film doesn't have monochromatic grain unless it's B&W." 33 phiếu, 29 trả lời, trạng thái đang phát triển | Adobe [S9], 10/2021 đến 12/2026 | Đ | cùng F8 | Cao | LẶP |
| F10 | Grain phim thật không đều giữa vùng sáng, trung tính, tối như grain giả lập | 35mmc [S5], 2016 | Đ | 1 Đ, thêm Capture One và DPReview (T) | Trung bình | CM |
| F11 | Grain ở cỡ xem trước không đúng với ảnh xuất: "grain in Lightroom doesn't render accurately at preview size" | Fstoppers [S6], 05/2026 | Đ | 2 (S6; S10 nói phóng to khi xuất làm grain xấu) | Trung bình | CM |
| F12 | Xin thanh chỉnh halation: cường độ, độ lan, vùng sáng chịu tác động, màu. 7 phiếu; người đăng sau đó báo Adobe đã thêm | Adobe [S11], 10/2026 | Đ | 2 (S9, S11) | Cao | LẶP |
| F13 | Halation quá tay: "Everything seems very glowy, as if shot with a very strong promist filter."; ảnh hưởng cả vùng trung tính | pixls.us [S12], 09/2025 | Đ | 2 Đ (S12, S7 về bloom), 1 DPReview về Dehancer (T) | Trung bình | LẶP |
| F14 | Màu giả lập lệch kỳ vọng: xanh lá ra nâu/vàng với Portra; Portra 400 quá phẳng, ám teal | pixls.us [S12], 09/2025 | Đ | 3 (S12, S13, S14) | Trung bình | LẶP |
| F15 | Nghi ngờ độ trung thực: "the looks are just completely off and little to do with the actual film" | Fstoppers [S13], 08/2024 | Đ | cùng F14 | Trung bình | CN |
| F16 | Look Fuji của Dehancer hơi nặng tay về ám màu; Kodak và Agfa thì không | Fstoppers [S14], 05/2022 | Đ | cùng F14 | Thấp | CN |

### 2.3 Hàng loạt, xuất ảnh, màu và metadata

| # | Nội dung thực tế | Nguồn, ngày | Đọc | Số thảo luận | Tin cậy | Loại |
|---|---|---|---|---|---|---|
| F17 | App báo xử lý xong nhưng thiết lập không áp vào ảnh; sau đó đỡ hơn nhưng "still missed some photos" | Adobe [S15], 09 đến 10/2026 | Đ | 4 (S15 đến S18) | Cao | LẶP |
| F18 | Đồng bộ 5 ảnh mất gần một phút trên iPad Pro M4, chỉnh cơ bản, không mask | Adobe [S16], 07/2025 | Đ | cùng F17 | Trung bình | LẶP |
| F19 | Dán cho hơn 80 ảnh RAW thì treo ngẫu nhiên: "It's random. But it'll get stuck." | Adobe [S17], 11/2025 đến 01/2026 | Đ | cùng F17 | Cao | LẶP |
| F20 | Dán cho nhiều ảnh trên mobile được xin từ 2017, Android có 05/2019: "This feature should have been present from day one." | Adobe [S18], 2017 đến 2019 | Đ | cùng F17; Dehancer iOS cũng bị chê thiếu batch [S21] | Cao | LẶP |
| F21 | Xuất hàng loạt trên iOS bị treo, xuất từng ảnh thì được (67 trả lời, 8 phiếu) | Adobe [S19], 11 đến 12/2024 | Đ | 2 (S19, S20) | Cao | LẶP |
| F22 | "It takes hours for 100 photos and then it will fail last second." | Adobe [S20], 01/2024 đến 08/2025 | Đ | cùng F21 | Cao | LẶP |
| F23 | Ảnh xuất sRGB đẹp trên máy, nhạt khi lên web. Nguyên nhân nêu ra: trình duyệt không quản lý màu, profile màn hình hỏng, trang web bỏ profile | Adobe [S22] 2018 đến 2020, [S23] 04/2019 | Đ | 2 Đ, nhiều T | Cao | LẶP |
| F24 | Mất dữ liệu vị trí sau khi sửa ảnh, không có tùy chọn giữ lại | Adobe Photoshop Express [S24], 04/2023 đến 02/2024 | Đ | 2 (S24; S13 chê Dehancer không cập nhật metadata) | Trung bình | LẶP |

### 2.4 Giao diện, so sánh trước/sau, dễ học

| # | Nội dung thực tế | Nguồn, ngày | Đọc | Số thảo luận | Tin cậy | Loại |
|---|---|---|---|---|---|---|
| F25 | "it's very easy to inadvertantly move a slider with the finger you're using to scroll the controls" | Adobe [S25], 10/2023 | Đ | 3 lỗi chạm trên mobile (S25, S26, S27) | Trung bình | LẶP (mỗi trang ít người) |
| F26 | Kéo dọc thanh thì giá trị nhảy lệch 5 đến 10 đơn vị | Adobe [S26], 05/2026 | Đ | cùng F25 | Trung bình | LẶP |
| F27 | Xin chế độ chỉnh tinh: giữ nút khoảng 3 giây, chạm đúp, hoặc theo tốc độ kéo (3 phiếu) | Adobe [S27], 06/2022, 01/2025 | Đ | cùng F25 | Trung bình | LẶP |
| F28 | Xin vạch chia kéo được cho trước/sau (9 phiếu); Adobe năm 2024 nói ít người quan tâm | Adobe [S28], 12/2022 đến 2026 | Đ | 2 về trước/sau (S28, S29) | Trung bình | LẶP |
| F29 | Trước/sau chỉ so với ảnh gốc; muốn so với bước chỉnh ngay trước đó | Adobe [S29], 10/2025 | Đ | cùng F28 | Thấp | CN |
| F30 | Snapseed mới: "everything takes up way more space now", ảnh bị thu nhỏ; đánh giá khác: "The adjustments are no longer intuitive." | App Store [S30], 12/2025 và 08/05 (không ghi năm) | Đ | 1 trang, 2 người | Trung bình | LẶP (mẫu nhỏ) |
| F31 | Người mới với công cụ film chuyên sâu: "I'm a bit overwhelmed with the possibilities"; Dehancer "a much steeper learning curve" so với FilmPack | pixls.us [S31] 09/2026; blog [S32] 09/2024 (có liên kết tiếp thị) | Đ | 2 | Trung bình | CN + CM |
| F32 | Prequel: không quay lại được chỉnh sửa trước khi bấm nhầm hiệu ứng | App Store [S33], 09/2022 | Đ | 1 | Thấp | CN |

### 2.5 Giá, riêng tư, ổn định, công thức

| # | Nội dung thực tế | Nguồn, ngày | Đọc | Số thảo luận | Tin cậy | Loại |
|---|---|---|---|---|---|---|
| F33 | VSCO khóa preset đã mua: "Avoid VSCO unless you're okay paying twice for the same product" | Trustpilot [S34], 07/2025 | Đ | 4 về khóa thứ từng có (S33, S34, S35; RNI chỉ T) | Cao | LẶP |
| F34 | Grain, clarity từng miễn phí bị đưa vào gói trả tiền; kiến nghị chỉ có 54 người ủng hộ | Change.org [S35], 06/2022 | Đ | cùng F33 | Trung bình | LẶP |
| F35 | "I couldn't even save a single picture without subscribing" (hãng đáp có dùng thử và hiệu ứng miễn phí) | App Store Tezza [S36], 16/06 (không ghi năm) | Đ | 2 (S36, S33) | Trung bình | LẶP |
| F36 | Adobe tăng giá: "a unilateral decision that impacts loyal users." **Ý kiến chia rẽ**: nhiều bình luận Fstoppers bênh giá của Adobe | Adobe [S37] 12/2024 đến 07/2025; Fstoppers [S38] 12/2024, 67 bình luận | Đ | 2 | Cao | LẶP, có phản biện |
| F37 | Muốn mua một lần: chê Dehancer iOS thiếu gói trọn đời; người khác nói đáng tiền thuê bao | App Store [S21] | Đ | 2 (S21, S13) | Trung bình | LẶP, có phản biện |
| F38 | Lo dữ liệu riêng tư với phần mềm film: một bình luận ở S13. Phản ứng tháng 06/2024 với điều khoản Adobe chỉ thấy qua đoạn trích báo chí | [S13] Đ; Bloomberg Law T | Đ/T | 1 Đ, 1 T | Thấp đến trung bình | CN |
| F39 | VSCO: người dùng muốn nơi tránh xa AI tạo sinh | Trustpilot [S34], 11/2026 | Đ | 1 | Thấp | CN |
| F40 | Crash trên iPad M2 (Darkroom), app crash (Tezza) | App Store [S39] 08/2023, [S36] 05/2020 | Đ | 2 | Trung bình | LẶP |
| F41 | Công thức Fuji được thích vì nhanh, có look ngay. "Recipes win for speed and finishing in-camera. Presets win for control." | Blog nhiếp ảnh gia bán preset [S40], 15/06 (không ghi năm) | Đ | 3 (S40, S41, S14) | Trung bình | CM + LẶP |
| F42 | Quá nhiều công thức giống nhau: một người đọc giờ chỉ dùng vài công thức chung | Fuji X Weekly [S41], 02/2026 (trang ủng hộ công thức) | Đ | 1 | Thấp | CN |

## 3. Xếp hạng điểm đau

Xếp theo mức lặp lại trong mẫu, độ nặng (mất ảnh, mất thời gian, mất tiền) và độ liên quan. Thứ tự là **đánh giá của người nghiên cứu**, không phải số đo.

| Hạng | Điểm đau | Bằng chứng | Mức nặng | Tin cậy |
|---|---|---|---|---|
| 1 | Khóa tính năng, tính tiền lúc lưu, giá tăng | F33 đến F37 | Cao, mất lòng tin | Cao |
| 2 | Chép chỉnh sửa/xuất loạt treo, chậm, bỏ sót mà không báo | F17 đến F22 | Cao | Cao |
| 3 | Preset không đều giữa ảnh, máy ảnh, ánh sáng | F1, F2, F3, F6 | Cao | Cao |
| 4 | Da cam, xám, ám xanh; da tối màu xử lý kém | F3, F4, F5 | Cao | Trung bình đến cao |
| 5 | Grain giống nhiễu số, một màu, xem trước khác bản xuất | F8 đến F11 | Trung bình | Cao |
| 6 | Màu lệch sau khi xuất và đăng | F23 | Trung bình | Cao (dữ liệu cũ) |
| 7 | Chạm nhầm, khó chỉnh tinh trên điện thoại | F25 đến F27 | Trung bình | Trung bình |
| 8 | Hiệu ứng film quá tay | F13, F14, F16 | Trung bình | Trung bình |
| 9 | Mất metadata | F24 | Trung bình | Trung bình |
| 10 | Choáng ngợp, giao diện chiếm chỗ của ảnh | F30, F31 | Trung bình | Trung bình |

## 4. Nhu cầu tính năng

| Tính năng | Tín hiệu | Mức nhu cầu trong mẫu | Gợi ý cho sản phẩm (GT) |
|---|---|---|---|
| Chép chỉnh sửa sang nhiều ảnh | F17 đến F20; Darkroom được khen về batch (T) | Mạnh | Hiện tiến độ từng ảnh, báo rõ ảnh lỗi, thử lại được |
| Xuất loạt tin cậy | F21, F22 | Mạnh | Xử lý tuần tự, một ảnh lỗi không làm hỏng cả loạt |
| Grain theo vùng sáng, chọn đơn sắc hoặc màu | F8 đến F10 | Mạnh trong nhóm mê film | Mặc định nhẹ; có xem 100% và cảnh báo khi xem thu nhỏ |
| Halation: cường độ, độ lan, ngưỡng, màu | F9, F12, F13 | Mạnh trong nhóm mê film | Chỉ tác động vùng rất sáng; mặc định thấp hoặc tắt |
| Cường độ look | Lightroom đã có Amount (S2, S4) | Trung bình, coi như chuẩn chung | Thanh cường độ ngay cạnh look |
| Bảo vệ và chỉnh da, gồm da tối màu | F3 đến F5; Capture One được xin công cụ da (T) | Trung bình đến mạnh | Thử mọi look với nhiều sắc da trước khi phát hành |
| Cân bằng trắng/phơi sáng trước look | F6, F7 | Trung bình | Đặt bước chỉnh nền lên trước, dễ thấy |
| Trước/sau: vạch kéo, so với bước trước | F28, F29 | Vừa, phiếu ít | Vạch kéo và giữ để xem gốc; so bước trước để sau |
| Chỉnh tinh và chống chạm nhầm | F25 đến F27 | Trung bình | Phân biệt cuộn dọc với kéo ngang; nhập số; nút cộng trừ |
| Hoàn tác đầy đủ | F32 | Yếu trong mẫu, nhưng là kỳ vọng nền tảng | Undo/redo và đặt lại từng mục |
| Giữ metadata, có lựa chọn vị trí | F24 | Trung bình | Cho chọn giữ hoặc xóa GPS khi xuất |
| sRGB kèm profile | F23 | Trung bình | Mặc định sRGB có gắn profile; giải thích ngắn |
| Không tài khoản, không thuê bao | F33 đến F37 | Mạnh | Không khóa lúc lưu, nói rõ từ đầu |
| Xử lý trên máy, không tải ảnh lên | F38 | Chưa đủ bằng chứng | Là lợi thế phụ; chưa nên coi là lý do chính người ta chọn app |

## 5. Điều người dùng khen

| Điều được khen | Nguồn |
|---|---|
| Miễn phí, không thành viên; cử chỉ chính xác: "Gestures are precise; no accidental taps." (Snapseed) | S30 |
| Gói miễn phí rộng rãi, nhiều kiểu film (RNI, đánh giá 2019 đến 2020) | S42 |
| Hãng lắng nghe: RNI cho tắt dấu ngày sau phàn nàn, người dùng sửa lại đánh giá | S42 |
| Dehancer: "probably the best film emulation app around"; bloom và halation được khen riêng | S21 |
| Giao diện đơn giản, xem thử look nhanh, đặt lại từng thông số (Dehancer) | S13, S14 |
| FilmPack dễ học, dùng được ngay | S32 |
| Công thức Fuji: thấy look ngay lúc chụp, ít ngồi máy tính | S14, S41 |
| Mô phỏng quang phổ: "Easily the best colors and texture I've gotten without any editing." | S12 |

Lưu ý: điểm App Store rất cao (VSCO 4,7 với 279 nghìn lượt; Snapseed 4,9; RNI 4,8; Darkroom 4,8; Tezza 4,7), trong khi VSCO trên Trustpilot chỉ 1,5 với 31 đánh giá. Phàn nàn gay gắt là có thật nhưng **không đại diện cho đa số**.

## 6. Nhiễu và ý kiến đơn lẻ

- "Film recipes are nonsense", "công thức là cho người lười" (Fstoppers [S43], chỉ 3 bình luận): tranh cãi quan niệm, không phải yêu cầu sản phẩm.
- "What's the point in faking it artificially?" (S8) và "I really don't want my images to look like film" (S6): không thuộc nhóm người dùng mục tiêu.
- Các trả lời năm 2026 ở S28 chủ yếu do một nhà bán plugin quảng cáo: đã loại khỏi bằng chứng.
- Trustpilot của Dehancer 4,2 nhưng chỉ 8 đánh giá [S44]: quá ít để kết luận.
- Bài từ nơi bán preset, công thức hoặc trình sửa ảnh trên web chỉ được dùng như quan điểm người bán.
- Một người tắt/bật grain và halation rồi nói không thấy khác (S31): đơn lẻ, nhưng gợi ý nên thử mù với người thật.

## 7. Điều chưa biết

1. Người dùng Reddit và Google Play nói gì: đây là khoảng trống lớn nhất.
2. Curves, HSL, bánh xe màu trên điện thoại: không tìm được thảo luận nào đủ cụ thể.
3. Người dùng có chọn app **vì** xử lý trên máy hay không. Kết quả tìm kiếm về trình sửa ảnh chạy trong trình duyệt gần như toàn bài tự giới thiệu.
4. Giới hạn của trình sửa ảnh web với ảnh lớn, HEIC, RAW trên điện thoại: chỉ có đoạn trích về Photopea tốn RAM và mất việc đang làm (T).
5. Capture One: cả hai trang cộng đồng bị chặn, mới biết qua đoạn trích (xin grain cục bộ, xin công cụ tông da).
6. Mức grain và halation mặc định nào người xem thấy tự nhiên: cần thử với ảnh thật và người thật.
7. Cảnh báo thời điểm: S6 (05/2026) nói Lightroom không có halation, nhưng S9 và S11 (08 đến 10/2026) cho thấy Adobe đã thêm vào Camera Raw và đang đưa sang Lightroom. Halation không còn là điểm khác biệt lâu dài.

## 8. Nguồn đã đọc

| Mã | URL |
|---|---|
| S1 | https://community.adobe.com/questions-675/presets-appearing-different-on-the-same-set-of-photos-971922 |
| S2 | https://community.adobe.com/questions-675/problems-with-presets-982057 |
| S3 | https://community.adobe.com/t5/lightroom-classic-discussions/adobe-color-and-adobe-standard-v2/m-p/12094523/highlight/true |
| S4 | https://community.adobe.com/t5/lightroom-ecosystem-cloud-based-discussions/lightroom-needs-a-cyan-filter-for-darker-skin-tones/td-p/13994582 |
| S5 | https://www.35mmc.com/?p=44855 (đọc phần đầu, chưa hết bình luận) |
| S6 | https://fstoppers.com/education/how-make-digital-photos-look-film-lightroom-902358 |
| S7 | https://discuss.pixls.us/t/how-to-create-film-like-edits/56047 |
| S8 | https://forum.dxo.com/t/film-grain-looks-like-digital-noise/24527 |
| S9 | https://community.adobe.com/feature-requests-676/p-polychromatic-film-grain-glow-bloom-and-halation-664800 |
| S10 | https://discuss.pixls.us/t/how-to-create-film-like-edits/56047?page=2 |
| S11 | https://community.adobe.com/feature-requests-681/halation-simulation-sliders-including-color-selection-1653476 |
| S12 | https://discuss.pixls.us/t/spectral-film-simulations-from-scratch/48209?page=17 |
| S13 | https://fstoppers.com/reviews/dehancer-film-emulation-review-bringing-magic-film-your-digital-photography-673374 |
| S14 | https://fstoppers.com/reviews/it-time-ditch-fuji-film-simulations-review-dehancer-film-emulator-603654 |
| S15 | https://community.adobe.com/questions-680/batch-editing-in-lr-mobile-not-working-1644026 |
| S16 | https://community.adobe.com/questions-680/extremely-slow-batch-edit-on-ipad-compared-to-android-908248 |
| S17 | https://community.adobe.com/t5/lightroom-ecosystem-cloud-based-discussions/lightroom-gets-stuck-when-pasting-settings-on-80-photos/td-p/15603182 |
| S18 | https://community.adobe.com/t5/lightroom-ecosystem-cloud-based-ideas/p-ability-to-sync-adjustments-to-multiple-photos-at-once/idc-p/12235299 |
| S19 | https://community.adobe.com/t5/lightroom-ecosystem-cloud-based-bugs/p-lr-ios-batch-export-gets-stuck/idi-p/14959858/page/3 |
| S20 | https://community.adobe.com/questions-680/lightroom-mobile-extremely-slow-in-rendering-phase-for-export-or-share-929572 |
| S21 | https://apps.apple.com/us/app/id6443648413 (Dehancer) |
| S22 | https://community.adobe.com/questions-675/photos-change-color-saturation-after-export-936624 |
| S23 | https://community.adobe.com/questions-675/image-colors-look-washed-out-when-uploaded-but-not-locally-939428 |
| S24 | https://community.adobe.com/questions-719/problem-geodata-1211103 |
| S25 | https://community.adobe.com/questions-680/lightroom-mobile-9-user-interface-design-problems-928678 |
| S26 | https://community.adobe.com/questions-680/adjusting-a-slider-on-lightroom-mobile-causes-jumping-of-5-or-10-decimal-points-1625271 |
| S27 | https://community.adobe.com/feature-requests-681/p-fine-adjustment-mode-for-sliders-661565 |
| S28 | https://community.adobe.com/feature-requests-676/p-split-screen-divider-with-movement-capabilities-for-comparing-before-and-after-665366 |
| S29 | https://community.adobe.com/questions-680/before-after-review-suggestion-908874 |
| S30 | https://apps.apple.com/app/439438619 (Snapseed) |
| S31 | https://discuss.pixls.us/t/spektrafilm-darktable-module-implementation-discussion/58744?page=46 |
| S32 | https://chriswright.photography/dxo-filmpack-7-vs-dehancer-film/ |
| S33 | https://apps.apple.com/za/app/id1325756279?l=en-gb (Prequel) |
| S34 | https://nz.trustpilot.com/review/vsco.co |
| S35 | https://www.change.org/p/creators-against-vsco-s-paywall |
| S36 | https://apps.apple.com/gb/app/id1393061654 (Tezza) |
| S37 | https://community.adobe.com/t5/lightroom-classic-discussions/p-information-amp-discussion-regarding-the-recent-january-2025-photography-plan-changes/m-p/15253358/highlight/true |
| S38 | https://fstoppers.com/software/unhappy-about-adobes-50-kick-teeth-heres-what-can-687956?page=1 |
| S39 | https://apps.apple.com/app/id953286746 (Darkroom) |
| S40 | https://www.kevinmullinsphotography.co.uk/blog/fujifilm-recipes-vs-lightroom-presets |
| S41 | https://fujixweekly.com/2026/02/20/why-do-some-people-hate-fujifilm-recipes/ |
| S42 | https://apps.apple.com/us/app/-/id1017098672 (RNI Films) |
| S43 | https://fstoppers.com/gear/film-recipes-shortcut-nostalgia-or-creative-dead-end-661134 |
| S44 | https://www.trustpilot.com/review/dehancer.com |
| S45 | https://apps.apple.com/us/app/vsco-photo-editor/id588013838 (chỉ dùng điểm đánh giá) |
| S46 | https://community.adobe.com/bug-reports-679/p-sliders-default-to-zero-when-touched-662091 (lỗi Chromebook, đã sửa 02/2024; không tính vào F25) |
| S47 | https://fstoppers.com/post-production/film-simulations-vs-recipes-which-gets-look-want-719310 (thông tin nền) |

### Chỉ thấy đoạn trích tìm kiếm (chưa đọc, độ tin thấp hơn)

| Chủ đề | URL |
|---|---|
| Halation của Dehancer bị chê quá tay; so sánh film sim | https://www.dpreview.com/forums/thread/4766920 và các trang DPReview liên quan (đoạn trích không tách rõ từng trang) |
| Xin grain cục bộ trong Capture One | https://support.captureone.com/hc/fr/community/posts/9759973309085-Film-grain-tool-as-local-adjustment-in-layers |
| Xin công cụ tông da trong Capture One | https://support.captureone.com/hc/fr/community/posts/14577027131293-Two-feature-request-for-skin-tones |
| RNI chuyển sang thuê bao, đòi đăng nhập | https://justuseapp.com/en/app/1017098672/rni-films/reviews |
| Phản ứng với điều khoản Adobe 06/2024 | https://news.bloomberglaw.com/ip-law/adobe-responds-to-ai-fears-with-plans-for-updated-legal-terms |
| Photopea tốn RAM, mất việc đang làm | https://www.thephoblographer.com/2021/06/12/photopea-review-free-photoshop-alternative/ |
