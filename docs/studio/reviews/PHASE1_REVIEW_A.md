# Phản biện giai đoạn 1, người đọc A

Ngày 2026-12-29. Góc nhìn: nữ 31 tuổi, nền nhiếp ảnh số, ảnh du lịch và đời sống, mạng xã hội, văn hóa hình ảnh. Đây là **lăng kính đọc**, không phải bằng chứng về phụ nữ hay người trẻ.

**Kết luận: APPROVE AFTER FIXES.** Dữ liệu thô khá trung thực về giới hạn. Lỗi nằm ở bước tổng hợp: kết luận số 1 gán sai nguyên nhân, và đặc tả chưa đủ để thiết kế phần look.

Đã làm: đọc báo cáo, đặc tả, đối chiếu tính năng, R1 đến R4; mở lại 3 trang Lemon8 (L7, L8, L9) và T01; tìm web 3 lượt; đọc `src/ui/crop.ts`, `src/ui/main.ts` để kiểm vài điểm. Chưa chạy app, chưa xem ảnh nào. Trang web đọc qua công cụ trích xuất.

## BLOCKING

### B1. Điểm đau số 1 bị gán sai nguyên nhân
- **Báo cáo nói:** da ám vàng, cam, xám, xanh "sau khi áp màu" (`RESEARCH_REPORT.md` dòng 7); "Da hỏng khi áp màu", Việt Nam "Mạnh nhất" (dòng 29).
- **Nguồn nói khác:** cả 3 trang đứng sau R1-2 đều quy ám vàng cho **ảnh gốc hoặc nắng**, không phải preset.
  - L7: "Ảnh biển hay bị ám vàng vì nắng".
  - L8: "Vì chụp ngoài trời nắng nên ảnh dễ bị ám vàng".
  - L9: ảnh gốc vừa tối vừa ám vàng; cách sửa là kéo nhiệt độ về xanh.
- **Phía quốc tế cũng lẫn ba chuyện:** F3 là đổi profile máy ảnh, F4 là kéo sáng da tối màu, chỉ F5 là preset film đẩy da ngả xanh (và tác giả vẫn hài lòng). R1-3 là màu nền lan sang da, chỉ có đoạn trích cũ.
- **Hệ quả:** thanh "Giữ màu da" (M2) giữ nguyên da đang vàng thì vẫn vàng. Nó không giải quyết điều các nguồn Việt Nam mô tả. R1 mục 4 ghi nhu cầu mạnh nhất là **chỉnh** da: sáng, bớt vàng, giữ sắc hồng và chi tiết.
- **Sửa:**
  1. Tách thành hai điểm đau: (a) ảnh gốc ám màu, thiếu hoặc dư sáng làm da xấu; (b) look làm lệch da. Ghi (b) là bằng chứng yếu hơn, cộng với số đo riêng của dự án (cần dẫn file, dòng 29 hiện chưa dẫn).
  2. Sửa dòng 7 và 29; chấm lại điểm ở mục 6.
  3. M2 thành hai việc: **sửa nền trước look** (sáng, ấm lạnh, có gợi ý tự động hoặc chấm điểm trắng) và **giữ da khi áp look**. Thêm chỉnh da vàng/hồng và sáng/tối theo hai chiều, không mặc định trắng hồng (R1-5: có người muốn da nâu khỏe).
  4. Ảnh thử phải có cảnh biển nắng ám vàng, không chỉ bảng màu da.

### B2. "37 look" chưa phải một yêu cầu kiểm được
- **Không có danh sách:** M1 (`FEATURE_SPECIFICATION.md` dòng 9) nhắc 37 look nhưng không file nào trong `docs/studio` liệt kê. R3 mục 4f chỉ có **28** bộ số. Tôi không thể duyệt các look còn lại.
- **Bằng chứng không đều:** báo cáo dòng 20 tự ghi Hàn, Đài Loan, tối giản là "rất yếu", nhưng M1 đòi mọi look như nhau.
- **Tiêu chí ΔE chưa đủ:** chỉ lệch sáng cũng qua ngưỡng, dù mắt vẫn thấy "cùng một màu". R3 mục 6 có phép thử đoán tên look; đặc tả đã bỏ mất.
- **Trùng với kho có sẵn:** app đã có film Portra 400, Gold 200, Ektar 100, ColorPlus 200, Provia, Velvia, Astia. Thêm look cùng cảm hứng mà không nói quan hệ thì người dùng thấy hai "Portra".
- **Sửa:** thêm bảng 37 dòng gồm tên hiển thị, nhóm, một câu mô tả, dấu hiệu nhận ra, film nền, mức bằng chứng, look dễ nhầm nhất. Đạt khi: (1) ΔE đo **sau khi cân bằng độ sáng**; (2) người xem ghép đúng ảnh với mô tả ở mức đặt trước. Look không qua thì chỉnh lại; muốn gộp thì phải hỏi chủ dự án vì danh sách là yêu cầu của họ.

## IMPORTANT

### I1. Thiếu hẳn phần tìm và chọn look
- 53 film cộng 37 look là khoảng 90 lựa chọn. R2-F42 có người mệt vì quá nhiều công thức giống nhau; F31 có người bị choáng; R4 dòng 115 khuyên không đua số lượng. Đặc tả không có dòng nào về cách tìm.
- **Sửa, thêm M12:** mở đầu bằng 6 đến 8 look đại diện; ảnh nhỏ là **chính ảnh của người dùng**; lọc theo cảnh (chân dung, biển, phố đêm, cà phê) và cảm giác (trong trẻo, trầm, ấm); yêu thích và vừa dùng áp dụng cho cả look lẫn film. Look là lối vào chính, film là lớp sâu.

### I2. Thiếu phần đăng mạng xã hội
- Báo cáo nhắm "người đăng ảnh" (dòng 50) nhưng không nghiên cứu tỉ lệ, cỡ hay luồng đăng. TikTok, Threads, Facebook đều chưa đọc được (R1 mục 1).
- Instagram nhận 3:4 bên cạnh 4:5 và 1:1 từ tháng 5/2025: https://www.socialmediatoday.com/news/instagram-adds-support-phone-camera-aspect-ratio-images/749205/
- App đã có các tỉ lệ, nhưng mức "1080" là **cạnh dài** (`main.ts`, đoạn `$('save').onclick`). Ảnh 3:4 sẽ ra 810 × 1080, trong khi nhiều hướng dẫn nêu bề ngang 1080, tức 1080 × 1440 (nguồn thứ cấp, nên thử thật).
- **Sửa, thêm vào M9:** cỡ "Đăng dọc 3:4 (1080 × 1440)", "4:5 (1080 × 1350)", "Vuông", "Story 9:16"; tùy chọn thêm viền để không phải cắt; xem trước vùng cắt; nhớ lựa chọn lần trước.

### I3. Không có mục tiêu cho năm phút đầu
- Không mục nào tả đường đi từ mở trang đến lưu tấm đầu tiên, dù định vị là "mở là dùng".
- **Sửa:** thêm luồng đạt được: mở, chọn ảnh, thấy look trên ảnh mình, kéo độ đậm, so sánh, lưu. Đo số chạm và thời gian với người thật (R1 mục 6 đề nghị 5 đến 8 người). Lớp nhanh chỉ nên có look, độ đậm, sáng, ấm lạnh; hạt và da đứng ngay sau.

### I4. Khác biệt được viết chắc hơn dữ liệu
- "Giữ da" được 5/5 về khác biệt (dòng 64). R4 mục 2 cho thấy Capture One có tab Skin Tone "mạnh nhất", VSCO có Skin Tone, Snapseed có Portrait, và nhiều ô còn "?".
- R4 dòng 12 gọi khoảng trống "web, không cài, có film" là **giả thuyết**; báo cáo dòng 54 bỏ mất chữ đó. Chưa đối thủ nào được cài thử (R4 dòng 5).
- **Sửa:** hạ còn 3 hoặc 4, ghi "giả thuyết", cài thử Snapseed và VSCO bản miễn phí trước khi chốt định vị.

### I5. Phần xu hướng bỏ sót flash, CCD và nhu cầu Kodachrome
- R3 T06 xếp flash và máy số cũ mức "Vừa", có hai bộ số riêng, nhưng mục 4 báo cáo không nhắc. Tìm thêm cũng ra cùng hướng, ví dụ https://eu.36kr.com/en/p/3868312037817219 (bộ lọc cổ điển, "CCD" trên Xiaohongshu; tôi chỉ thấy đoạn tóm tắt).
- T01 có 4/26 công thức Kodachrome và Tri-X hạng 7. App đã có cả hai film, báo cáo không khai thác.
- "Hàn gần như không hạt" (dòng 43) là suy luận trong R3, và R3 nêu cả nhánh Hàn "90s film" tối hơn.
- **Sửa:** bổ sung ba ý, ghi đúng mức tin cậy; đưa Kodachrome và một film đen trắng vào nhóm mở đầu.

### I6. Dẫn nguồn sai ở kết luận 3
- Dòng 9 dẫn R1-8 và F17 đến F22 cho "mất việc đang làm". R1-8 là lag và lưu lâu; F17 đến F22 là đồng bộ và xuất loạt lỗi. Bằng chứng mất bản sửa nằm ở R4 dòng 87 (3 app) và F32.
- **Sửa:** tách ba ý: bị khóa, chậm hoặc bỏ sót khi làm loạt, mất bản sửa; dẫn đúng nguồn.

## MINOR

- **m1.** R2 xếp trả phí hạng 1, da hạng 4; báo cáo đảo lại mà không nói cách gộp. Thêm một câu giải thích.
- **m2.** "6 trang" về loạt (dòng 32) và "3 trang" về chạm nhầm (dòng 34) đều là Adobe Community. Ghi "cùng một cộng đồng".
- **m3.** Dòng 10, 12: "không có tách màu thì look không khác nhau rõ" là suy luận kỹ thuật, không phải phát hiện từ người dùng. Ghi nhãn.
- **m4.** Mục 6 không nêu điểm cắt của MVP: bloom và clarity 17 điểm được vào, dehaze 14 thì không. Nêu ngưỡng.
- **m5.** Snapseed có film, hạt, halation là theo trang cửa hàng, chưa cài thử. Ghi "theo mô tả của hãng".

## Trả lời các câu hỏi

1. **Khớp xu hướng?** Phần lớn: film, hoài niệm, Fuji và Kodak. Thiếu flash và CCD. Bằng chứng về Hàn, Đài yếu; chưa có dữ liệu trực tiếp từ TikTok hay Xiaohongshu.
2. **Tính năng có đáng muốn?** Có với look, độ đậm, chép thông số, xuất loạt tin cậy. Bánh xe màu và đường cong cần cho engine và người sửa sâu; R2 mục 7 không tìm được thảo luận nào về chúng trên điện thoại.
3. **Nhu cầu bị thiếu?** Sửa nền trước look, chỉnh da hai chiều, tìm look, cỡ để đăng, luồng lần đầu, chia sẻ công thức có số dễ đọc (R1-14).
4. **Bằng chứng hay giả định?** Loại vấn đề: có bằng chứng định tính. Thứ hạng, điểm số, khác biệt, lý do yêu thích, mọi bộ số look: giả định. Chưa có người dùng thật.
5. **Thiết yếu:** sửa nền, giữ và chỉnh da, look có mô tả xem trên ảnh mình, độ đậm, so sánh, yêu thích, hạt khớp file lưu, chép và dán, xuất theo cỡ đăng, chống chạm nhầm, giữ việc đang dở.
6. **Không cần trong MVP:** look ngẫu nhiên (tự chấm 18, không có nguồn nào xin; nếu chủ dự án yêu cầu thì để ở góc phụ), hạt màu tùy chọn và clarity ở lớp nhanh. Đường cong từng kênh nên nằm ở lớp sâu.
7. **Khác biệt khả dĩ (giả thuyết):** "cân ảnh trước, tráng màu sau" với da đẹp trên nhiều màu da; mô tả look trung thực kèm "hợp với" và "không hợp với"; một look dùng y nhau trên điện thoại và máy tính.

## Look dễ trùng nhau

Đọc từ thông số R3 mục 4f, **chưa đo ΔE**. Chỉ gồm 28 look có dữ liệu.

| Nhóm dễ trùng | Cách giữ khác nhau |
|---|---|
| Nhật, Hàn, Đài Loan, Pastel, Tối giản | Nhật: trời ngả cyan, lục nhạt, có hạt mịn. Hàn: trắng trung tính, da hồng, không hạt. Đài: lục ẩm, sáng ấm, tương phản hơn. Pastel: tối ngả hồng, nhạt nhất. Tối giản: màu phụ gần xám, trắng sạch |
| Nostalgic Neg., Hoài niệm ấm, Gold 200, ColorPlus, Film cổ | Nostalgic: chỉ vùng sáng hổ phách, tối vẫn sâu. Hoài niệm: ấm toàn ảnh, đen nâng. Gold: rực, vàng ngả cam. ColorPlus: nhạt hơn, hạt thô. Film cổ: đen nâng mạnh, màu phai |
| Portra 400, Chân dung, Astia | Portra: ấm, có hạt, lục ngả vàng. Chân dung: gom sắc da, nền gần trung tính. Astia: lục và lam vẫn tươi, gần như không hạt |
| Cinematic, Moody, Đô thị lạnh, Đêm | Cinematic: tối teal, sáng cam. Moody: thiếu sáng, lục rút màu. Đô thị: lam, không có cam. Đêm: quầng đỏ quanh đèn |
| Provia, Du lịch, Velvia, Ektar | Provia: mốc trung tính. Du lịch: mở tối, trời cyan. Velvia: tối sâu, rực đều. Ektar: nhấn đỏ, lam đậm |
| Classic Chrome, Đường phố | Chrome: nén hồng, tối lạnh. Đường phố: tương phản gắt, hạt to, giữ đỏ |
| Hồng Kông, Classic Neg. | Hồng Kông: sáng vàng, quầng đèn. Classic Neg.: sáng ngả hồng, tối ngả lục lam, không quầng |

**Tên look:** đặt tên gợi cảnh kèm dòng mô tả bằng từ người Việt dùng trong R1 (trong trẻo, nhẹ nhàng, hoài cổ, trầm, ấm). Ví dụ "Phố đèn: vàng, đỏ, tối ngả lục; hợp ảnh đêm có biển hiệu". "Đẹp da" không nên có nghĩa là "trắng da".

## Điều kiện duyệt

Sửa B1 và B2; đưa I1, I2, I3 vào đặc tả; sửa câu chữ ở I4, I5, I6. Không cần làm lại nghiên cứu từ đầu. Thử với 5 đến 8 người thật vẫn là khoảng trống lớn nhất, nên làm sớm ở giai đoạn thiết kế.

## Kiểm lại bản 2

Ngày 2026-12-29. Đọc lại toàn văn báo cáo bản 2, đặc tả bản 2 và `STYLE_LIBRARY.md`, không dựa vào mục 8 của báo cáo. Phần trên giữ nguyên, số dòng ở đó thuộc bản 1.

**Kết luận mới: APPROVE để sang thiết kế**, kèm ba điều kiện bên dưới, phải xong trước khi viết code look.

| Ý | Trạng thái | Thấy gì trong văn bản |
|---|---|---|
| B1 | Đã xử lý | Kết luận 1 gán đúng cho ảnh gốc và nắng; bảng điểm đau tách hạng 1 và hạng 4; có M0 và M2 hai chiều |
| B2 | Một phần | Có đủ 39 look, ΔE đo sau khi cân độ sáng, nói rõ quan hệ với 53 film. **Phép thử ghép mắt chỉ có trong mục 8, không có trong M1** |
| I1 | Đã xử lý | M12: 8 look mở đầu, ảnh của người dùng, lọc theo cảnh, tối đa 3 chạm |
| I2 | Đã xử lý | M9 có 3:4, 4:5, vuông, 9:16 và thêm viền. Nên ghi thêm số điểm ảnh cho vuông, 9:16 và xem trước vùng cắt |
| I3 | Đã xử lý | M13: tối đa 6 chạm |
| I4 | Đã xử lý | Khác biệt ghi là giả thuyết, nêu Capture One và VSCO, hạ điểm |
| I5 | Đã xử lý | Có flash, CCD, nhánh Hàn "90s"; Kodachrome và Tri-X ở nhóm mở đầu |
| I6 | Đã xử lý | Ba ý tách riêng, dẫn đúng nguồn |

**Điều kiện trước khi viết code look**

1. **Ghi phép thử ghép mắt vào M1:** số người, số ảnh, mức đạt, và trạng thái "chưa kiểm chứng" cho tới khi người thật làm.
2. **Thêm cột "Không hợp với" vào `STYLE_LIBRARY.md`.** Báo cáo mục 5 hứa mỗi look nói rõ hợp và không hợp ảnh nào, nhưng bảng mới có "Hợp với".
3. **Sửa tiêu chí không áp được cho look Đen trắng (35):** sắc và độ đậm da ở M2 không có nghĩa khi ảnh hết màu, còn ΔE ≥ 2 so với 12 film đen trắng có thể khó đạt sau khi cân độ sáng. Cần tiêu chí riêng, và ghi rõ "cân độ sáng" là cân trung bình cả bảng hay từng ô.

**Góp ý nhỏ:** "Phim ấm" (12) và "Film ấm" (36) gần như cùng tên, nên đổi một tên. Chấm điểm trung tính (M0) nên nằm ở lớp nhanh vì đó là câu định vị "cân ảnh trước".

**Thử ghép mắt có chặn thiết kế không?** Không. Thiết kế chỉ cần tên, mô tả, nhóm và luồng. AI chỉ chuẩn bị được bộ ảnh và phiếu trả lời; không được tự làm rồi ghi là đạt. Phép thử nên chặn việc tuyên bố "các look phân biệt được bằng mắt" và phải nằm trong danh sách chủ dự án nghiệm thu.

Không phản đối giữ look ngẫu nhiên, lịch sử, bloom, clarity: đó là yêu cầu của chủ dự án.
