# Phản biện giai đoạn 1, góc nhìn B (nhiếp ảnh, chỉnh màu, mô phỏng film)

Ngày 2026-12-29. Đã đọc: RESEARCH_REPORT (RR), FEATURE_SPECIFICATION (FS), GAP_AUDIT, R1 đến R4, `src/engine/*`, phần liên quan của `src/ui/main.ts`. Góc nhìn này là lăng kính đánh giá, không phải bằng chứng về người dùng.

**Cách đo.** Mục có nhãn [ĐO] do tôi chạy trực tiếp engine hiện tại bằng một script tạm ngoài repo. Mảng màu: 24 ô kiểu ColorChecker; da: 10 mức Monk và 2 ô da ColorChecker (sáng, sẫm). Sai khác là CIEDE2000 (ΔE), chỉ tính màu, không hạt và halation. Đây là mảng phẳng, chưa phải ảnh thật.

## Phán quyết: APPROVE AFTER FIXES

Nghiên cứu trung thực về giới hạn và hướng chính đúng. Chưa duyệt được vì tính năng số một chưa khớp với nhu cầu nó viện dẫn, "độ đậm" chưa chạy với look mới, và tiêu chí đạt của M1 đến M7 phần lớn chưa đo được.

## 1. Trả lời câu hỏi

1. **Khớp xu hướng?** Phần lớn có. Họ Kodak và Classic Chrome có số liệu, nhưng chỉ là lượt xem một trang. Bánh xe màu, bloom, halation nay là mức chuẩn: Snapseed miễn phí đã có, kèm một phần RAW và xử lý loạt (tôi mở lại trang App Store, khớp R4 dòng 9). Look Hàn, Đài Loan, tối giản gần như không có bằng chứng.
2. **Tính năng có thật sự đáng muốn?** Có: da, chép và dán, xuất loạt tin cậy, độ đậm, hạt, chống chạm nhầm. Chưa chứng minh: look ngẫu nhiên, danh sách lịch sử, lưu dự án ra file.
3. **Thiếu nhu cầu nào?** Cân nền trước look (I1), màu đúng khi vào và ra file (I2), làm da đỡ vàng (B1), xem hạt đúng khi thu nhỏ (I4).
4. **Bằng chứng hay giả định?** Danh sách vấn đề có bằng chứng định tính. Thứ hạng, cột điểm, 28 bộ số look và điểm khác biệt là phán đoán. RR mục 2 nói khá rõ điều này, nhưng mục 1 và mục 6 viết chắc hơn mức đó.
5. **Thiết yếu:** M1 (ít look hơn nhưng khác nhau thật), M2, M3, M4, đường cong, hạt, chép và dán, xuất, thao tác điện thoại, cân nền.
6. **Không cần cho MVP:** look ngẫu nhiên, lưu dự án ra file, bloom (đã có halation). Clarity có thể sau nét. Lịch sử dạng danh sách để sau, vì đã có hoàn tác.
7. **Có thể khác biệt:** da có số đo công khai trên nhiều màu da; xem trước khớp file có số đo; cùng một look trên điện thoại và máy tính mà không cài. Hạt theo vùng thì Dehancer đã có (R4 dòng 10); giữ da thì Capture One và VSCO đã có công cụ (R4 dòng 20, 21).

## 2. BLOCKING

**B1. "Giữ màu da" không giải đúng nhu cầu mà báo cáo viện dẫn.**
- Bằng chứng Việt Nam là muốn **sửa** da: sáng, bớt vàng, vẫn hồng (R1 dòng 34, 36, 72). Một thanh kéo da về màu gốc sẽ giữ luôn ám vàng của ảnh gốc.
- Nguồn quốc tế cũng không nói thẳng về look: F3 do profile máy ảnh, F4 do nâng sáng, F5 lệch nhẹ và tác giả vẫn hài lòng (R2 dòng 42 đến 44). RR dòng 7 gộp tất cả thành "da ám màu sau khi áp màu" là **nói quá**.
- Nhu cầu kỹ thuật vẫn có thật [ĐO]: 41 film màu làm độ đậm màu của ô da sáng tăng trung vị 1,41 lần, cao nhất 2,03 lần (Gold 200); sắc da lệch tới 14 đến 17 độ. RR dòng 29 "gần gấp đôi" đúng cho film nặng nhất nhưng không dẫn nguồn.
- *Sửa:* viết lại kết luận 1. M2 gồm (a) giữ da khi áp look; (b) cân da: bớt vàng hoặc đỏ, sáng nhẹ, mặc định 0, không mặc định làm trắng. Nếu (b) để sau thì ghi rõ là nhu cầu chưa đáp ứng.

**B2. M2 không làm được chỉ trong bảng màu 3D hiện tại.**
- Cân bằng trắng, gồm phần riêng của film (Gold 200: +22), được nhân **trước** bảng màu (`look.ts` 55 đến 61, `renderer.ts` dòng `c = g(c)`). Bảng màu không thấy màu da gốc nên không biết phải giữ về đâu.
- *Sửa:* FS ghi mốc so: màu da sau chỉnh nền của người dùng, trước phần do look gây ra. Kiến trúc phải tách cân trắng của look khỏi của người dùng.

**B3. "Độ đậm" là thanh ở lớp nhanh (FS dòng 23) nhưng không tác động lên look mới.**
- Bộ số R3 mục 4f dùng nền `film: none`; `strength` chỉ trộn film hoặc cube (`look.ts` dòng 103). [ĐO] độ đậm 0 và 100 của look Hồng Kông cho ΔE = 0.
- *Sửa:* thêm vào M1: độ đậm co giãn mọi thành phần của look, không đụng phần chỉnh nền. Đạt khi 0% trùng ảnh đã chỉnh nền (ΔE ≤ 0,5) và ΔE tăng đơn điệu qua 0, 25, 50, 75, 100%. Look cũ phải giữ nguyên nghĩa thanh cũ.

**B4. Tiêu chí M1 đến M7 chưa đo được.** "Ngưỡng ΔE đặt trước", "ít nhất có thể", "không gãy sắc" (FS dòng 9, 10, 12) chưa có số. *Sửa:* dùng bảng mục 5 hoặc số khác có lý do, chốt **trước** khi viết code.

**B5. 37 look chưa có đủ dữ liệu và nhiều look trùng nhau.**
- R3 mục 4f chỉ có 28 bộ số; 9 look còn lại không có gì.
- [ĐO] tôi thêm tách màu tối, sáng gần đúng vào 28 bộ số: 11 trong 378 cặp vẫn dưới ΔE 2, 33 cặp dưới 3. Gần nhất: Velvia và Ektar 1,1; Provia và Du lịch 1,3; Provia và Astia 1,5; Portra 400 và Chân dung 1,6.
- App đã có film đo sẵn cho Portra, Gold, Ektar, ColorPlus; FS không nói look mới quan hệ thế nào với chúng.
- *Sửa:* lập bảng đủ 37 look: nền là film đo sẵn hay thanh chỉnh, nguồn, độ tin cậy. Look không qua ngưỡng thì chỉnh lại. Không cố ép đủ số bằng bản gần trùng; nếu danh sách là yêu cầu cứng thì báo chủ dự án cặp nào giống nhau.

## 3. IMPORTANT

**I1. Mất bước cân nền.** RR dòng 8 kết luận cần nó, R2 F6, F7 ủng hộ, nhưng bảng ưu tiên và M1 đến M11 không có. *Sửa:* thêm M0: sáng, ấm lạnh, chạm điểm trung tính, đặt trước look; đổi look không làm mất. Chạm lên điểm xám: a*, b* sau chỉnh trong khoảng ±1.

**I2. Bỏ sót lỗi màu khi vào và ra file.** R2 xếp "màu lệch sau khi xuất" hạng 6, tin cậy cao (R2 dòng 114, 135: sRGB kèm profile), nhưng RR mục 3 và M9 không nhắc. Ảnh nguồn được đưa về sRGB 8 bit (`renderer.ts`, `SRGB8_ALPHA8`), nên màu P3 nằm ngoài sRGB sẽ bị cắt. *Sửa:* M9 thêm: file gắn profile sRGB, đọc lại lệch ≤ 1/255 trước khi nén; thử một ảnh Display P3 và ghi giới hạn.

**I3. WebP trên Safari.** `toBlob` âm thầm trả PNG khi không hỗ trợ ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)); lỗi Safari đã được [báo cho WebKit](https://bugs.webkit.org/show_bug.cgi?id=226950) và [caniuse](https://caniuse.com/mdn-api_offscreencanvas_converttoblob_option_type_parameter_webp) vẫn ghi iOS chưa hỗ trợ ở API tương tự (tôi chỉ thấy đoạn trích). `encode()` hiện chỉ gắn EXIF cho JPEG và không kiểm tra `blob.type`. *Sửa:* ẩn WebP nếu thử mã hóa không ra WebP; ghi rõ định dạng nào giữ EXIF. Xóa GPS phải kiểm bằng cách đọc lại file: không còn byte tọa độ, kể cả trong XMP nếu có giữ.

**I4. M6 né đúng lỗi người dùng nêu.** F11 (R2 dòng 55) chê hạt sai ở **cỡ xem trước**, còn M6 chỉ đòi khớp ở 100%. *Sửa:* thêm tiêu chí ở chế độ vừa khung và khi xuất cỡ nhỏ (mục 5).

**I5. GAP_AUDIT và RR nói sai về hạt hiện tại.** Hạt đã thay đổi theo độ sáng (`renderer.ts`: `.4 + 2.4*y*(1-y)`) và đã có 22% màu; thiếu là **thanh điều khiển**. *Sửa:* GAP_AUDIT dòng 11, RR dòng 33.

**I6. Điểm ưu tiên có ô trái với dữ liệu.** Phép cộng đúng cả 18 dòng, nhưng:
- Bánh xe màu TS 3; đường cong và Whites, Vibrance TS 2, trong khi R2 dòng 166 nói không tìm được thảo luận nào đủ cụ thể. Nên là 1. Chúng vẫn vào MVP vì là **điều kiện kỹ thuật** và mức chuẩn, hãy nói vậy.
- Giữ da KB 5 trong khi đối thủ đã có công cụ: nên 3 đến 4.
- Cột NHẸ gần như toàn 4, 5 nên ít phân biệt. Xuất loạt tin cậy, mở lại việc dở, cân nền không được chấm dù là điểm đau hạng 3, 4 hoặc có trong đặc tả.
- *Sửa:* chỉnh ô, thêm dòng thiếu, và ghi điểm chỉ để tham khảo.

**I7. "Phần thiếu lớn nhất" đúng hướng nhưng quá lời (RR dòng 10).** [ĐO] tách màu nâng trung vị ΔE giữa các look từ 4,3 lên 5,3 và giảm cặp dưới 3 từ 87 xuống 33. Nhưng Hồng Kông với cinematic chỉ từ 3,3 lên 3,8. *Sửa:* "cần nhưng chưa đủ; phải chỉnh từng look".

**I8. M8, M9 thiếu số cho hàng loạt**, dù R2 xếp hạng 2 và lỗi nặng nhất là "báo xong mà bỏ sót". *Sửa:* thử 36 ảnh có 1 file hỏng: đúng 35 file ra, 1 lỗi nêu tên, thử lại riêng được; dán cho 35 ảnh thì 35/35 ảnh trùng thông số. Ghi thời gian và bộ nhớ trên một điện thoại thật.

## 4. MINOR

- **R3 dòng 33:** ghi Classic Chrome 12/26, có hạng 5. Tôi mở lại trang qua công cụ trích thì hạng 5 không nêu simulation, tức 11/26. Kiểm lại; kết luận không đổi.
- **RR dòng 41** nói phải tách "màu Nhật" thành ba, nhưng R3 mục 4f chỉ có một bộ số Nhật.
- **RR dòng 35** "ảnh chỉ chiếm chừng nửa màn hình" không có số đo kèm theo.
- **RR dòng 53** hứa "xem trước khớp file lưu" như khác biệt trước khi có phép thử.
- **Ngân sách tốc độ** chưa có. Đề nghị: kéo thanh ≤ 50 ms mỗi khung trên điện thoại tầm trung, đo trên máy thật.
- **Hiệu ứng quá tay** (R2 hạng 8) chưa vào RR. Nên ghi mặc định: bloom, clarity, nét bằng 0.

## 5. Ngưỡng đề xuất cho M1 đến M7

Cơ sở: ΔE khoảng 1 thường được coi là vừa nhận ra với mảng phẳng; trong ảnh thật ngưỡng thay đổi và tôi không tìm được chuẩn riêng cho da. Vì vậy các số dưới đây dựa thêm vào phép đo engine và **phải xác nhận bằng mắt người**. So xem trước với file lưu luôn thực hiện **trước khi nén**.

| # | Ngưỡng đạt | Lý do |
|---|---|---|
| M1 | Trung bình ΔE trên 24 ô, tắt hạt và halation: **≥ 3** giữa hai nhóm, **≥ 2** trong cùng nhóm và so với film có sẵn. Thử mắt: ít nhất 5 người ghép đúng ≥ 70% ở các cặp gần nhất | 6 cặp film đo thật đang có cũng dưới 2, nên 3 cho mọi cặp là quá chặt; dưới 2 thì ảnh thu nhỏ khó phân biệt |
| M2 | 12 ô da, giữ da 100%: sắc lệch **≤ 3 độ**, độ đậm màu **0,90 đến 1,15 lần**. Mức mặc định: **≤ 6 độ**, **≤ 1,25 lần**. Độ sáng được đổi nhưng thứ tự sáng tối giữ nguyên. Ô ngoài vùng sắc da: đổi **≤ 1 ΔE** so với khi tắt. Báo riêng kết quả gỗ, gạch, cát | Hiện là 1,41 lần trung vị và tới 17 độ. Tách sắc khỏi độ sáng vì look được phép đổi tương phản. Gỗ và gạch trùng màu da nên chỉ đo và công bố, không hứa |
| M3 | Mọi bánh xe ở 0: không đổi. Một bánh xe tối hoặc sáng ở 50%: xám L*50 lệch **≤ 1 ΔE**, xám L*20 hoặc L*80 tương ứng lệch **≥ 3**. Trục xám 256 mức không đảo sáng | Vừa bảo vệ vùng giữa vừa chứng minh thanh có tác dụng; thay cho "chỉnh nhẹ" |
| M4 | 256 mức xám không giảm ở mọi giá trị cực; Whites đổi L*50 **≤ 2**, Blacks cũng vậy. Vibrance +100: màu nhạt tăng tỉ lệ **≥ 2 lần** màu đậm, sắc da lệch **≤ 2 độ** | Thay "không gãy sắc" bằng phép thử máy chạy được |
| M5 | Đường thẳng: không đổi. Bảng 33 điểm so với tính trực tiếp: p95 **≤ 0,5**, lớn nhất **≤ 2 ΔE**; vượt thì dùng bảng 1D riêng. Vùng chạm điểm **≥ 44 px**, phím mũi tên dời 1/255 | [ĐO] trục xám với đường cong gắt đạt 0,19, nhưng chỉnh 8 dải cực mạnh lên tới 3,45, nên cần kiểm khi chồng nhiều công cụ |
| M6 | Cùng seed, cùng máy: trùng từng byte. 100% so với file: trung bình **≤ 1/255**, lớn nhất **≤ 2/255**. Vừa khung so với file thu nhỏ cùng cỡ: độ lệch chuẩn của hạt chênh **≤ 15%**. Đổi seed: tương quan **< 0,05**. Thanh vùng tối chỉ đổi hạt ở L*80 **≤ 10%** | Hai card đồ họa có thể làm tròn khác, nên không đòi trùng byte giữa các máy. Hạt là ngẫu nhiên nên khi thu nhỏ so bằng thống kê |
| M7 | 100% so với file: như M6. Bán kính tính theo khung ảnh; nét xuất cỡ nhỏ tính theo điểm ảnh đầu ra. Giá trị 0: không đổi. Nét mức 50: viền vượt **≤ 5% thang L***. Clarity 50: sắc da **≤ 2 độ**. Vignette trên nền xám: bậc giữa hai điểm kề **≤ 1/255**, không thấy vệt ở 100%. Mép dải xuất 512 px không lộ | Các bộ lọc này nhìn điểm lân cận nên dễ lệch giữa xem trước, file và mép dải, khác với phép đổi màu từng điểm |

## 6. Điều kiện để đổi sang APPROVE

Sửa B1 đến B5 trong RR và FS, đưa ngưỡng vào FS, xử lý hoặc ghi lý do từ chối I1 đến I8. Không cần làm lại nghiên cứu. Khoảng trống lớn nhất vẫn là chưa có người dùng thật; đề nghị của R1 dòng 115 (5 đến 8 người chỉnh ảnh của chính họ) nên là cổng trước phát hành.

## Kiểm lại bản 2

Ngày 2026-12-29. Đối chiếu với chính văn bản RR bản 2, FS bản 2, STYLE_LIBRARY bản 1 và GAP_AUDIT, không dựa vào lời khai ở RR mục 8. Look ngẫu nhiên, lịch sử, bloom, clarity là yêu cầu của chủ dự án nên tôi rút đề nghị bỏ.

**Phán quyết mới: APPROVE (có điều kiện).** Nghiên cứu được duyệt, có thể sang thiết kế. Năm điều kiện C1 đến C5 là sửa câu chữ trong FS, phải xong **trước khi viết engine màu**.

| Ý | Kết quả | Căn cứ |
|---|---|---|
| B1 | Đã xử lý | RR dòng 7, 8, 32, 35 tách ảnh gốc xấu với look làm lệch da; M2 có cả sửa và giữ da |
| B2 | Một phần | Mốc so "màu sau sửa nền" chỉ có ở RR mục 8, **chưa có trong FS**. Xem C1, C2 |
| B3 | Đã xử lý | M1: 0% là ΔE ≤ 0,5 và tăng đều |
| B4 | Phần lớn | M0 đến M7 có số. Còn chỗ chưa định nghĩa: C3, C4 |
| B5 | Đã xử lý về phạm vi | Đủ 39 look, có quan hệ với 53 film, cặp không đạt thì báo chủ dự án. Khác nhau thật hay không phải chờ đo |
| I1 | Đã xử lý | M0 và dòng đầu bảng ưu tiên |
| I2 | Một phần | M9 có P3 và đọc lại PNG, nhưng **thiếu "file gắn profile sRGB"** dù RR mục 8 ghi đã nhận. C5 |
| I3 | Phần lớn | Đã ẩn WebP khi không tạo được, đã kiểm GPS. Chưa nói WebP, PNG có giữ EXIF không |
| I4 | Đã xử lý | M6 có tiêu chí vừa khung |
| I5 | Đã xử lý | GAP_AUDIT dòng 11, RR dòng 12 |
| I6 | Đã xử lý | Điểm đã sửa, thêm dòng thiếu, phép cộng đúng, ghi rõ chủ quan |
| I7 | Đã xử lý | RR dòng 11 |
| I8 | Một phần | M9 có phép thử 36 ảnh. M8 chưa có số cho dán hàng loạt; chưa đo thời gian, bộ nhớ. C5 |

### Các ngưỡng đã đổi có thử được không

[ĐO] bằng engine hiện tại và 28 bộ số cũ ở R3, tách màu gần đúng.

- **ΔE sau khi cân độ sáng: thử được và hợp lý hơn bản của tôi**, vì hai look không còn được tính là khác chỉ do sáng hơn. Tôi cân bằng một hệ số ánh sáng tuyến tính sao cho L* trung bình của 24 ô bằng ảnh gốc: 14 trong 378 cặp dưới 2, thấp nhất 0,96 (Velvia và Ektar). FS chưa ghi cách cân và STYLE_LIBRARY **chưa có cột nhóm**, nên chưa biết cặp nào dùng 3, cặp nào dùng 2.
- **Look Đen trắng (35):** 34 trong 66 cặp film đen trắng có sẵn đã dưới 2 với nhau, nên đòi khác mọi film ≥ 2 có thể không đạt. Nó cũng không thể đạt độ đậm màu da 0,90.
- **Mức giữ da mặc định chỉ cho look phong cách:** thử được và hợp lý, vì film có sẵn phải giữ màu cũ. Nhưng FS chưa ghi mặc định là bao nhiêu %, và film có sẵn mặc định 0.
- **Lỗi trong ngưỡng của chính tôi:** góc sắc 3 độ không có nghĩa với da gần xám. Bốn trong mười mức Monk có độ đậm màu chỉ 4 đến 8, khi đó 3 độ chỉ là khoảng 0,2 đến 0,4 đơn vị Lab.
- **"Look cũ ΔE trung bình ≤ 0,3" mâu thuẫn với cách tách cân trắng nếu làm nối tiếp đơn giản.** Với Gold 200, nhân cân trắng film sau phần của người dùng thay vì gộp: trung bình tới 0,82, lớn nhất 3,27 (ấm lạnh -40).

### Điều kiện

- **C1.** M2 ghi: mốc so là màu sau M0, trước look; "đổi ≤ 1 ΔE" là so với khi tắt giữ da; mặc định bao nhiêu % cho look phong cách và 0 cho film có sẵn.
- **C2.** Ràng buộc look cũ: giữ cách gộp hệ số cũ cho film có sẵn, hoặc có đường xử lý riêng cho look đã lưu; thêm trần lớn nhất ≤ 1 ΔE và thử cả khi có chỉnh ấm lạnh, phơi sáng.
- **C3.** Ghi công thức cân độ sáng (đề nghị như trên) và thêm cột nhóm vào STYLE_LIBRARY. Look 35: miễn tiêu chí da về màu, chỉ so với film đen trắng gần nhất và công bố số.
- **C4.** Tiêu chí sắc da theo góc chỉ áp cho ô có độ đậm màu Lab ≥ 10; ô nhạt hơn dùng chênh sắc và độ đậm (Δa*, Δb*) ≤ 1,5 khi giữ da 100%, ≤ 3 ở mặc định. Hai thanh sửa da cần một phép thử: ở 0 không đổi, hướng đúng và đơn điệu trên 12 ô, ô ngoài vùng da ≤ 1 ΔE.
- **C5.** M9 thêm: file gắn profile sRGB; định dạng nào giữ EXIF. M8 thêm: dán cho 35 ảnh thì 35/35 trùng thông số; ghi thời gian và bộ nhớ của loạt 36 ảnh.
