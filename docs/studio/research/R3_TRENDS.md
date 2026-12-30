# R3. Xu hướng hình ảnh và đặc điểm màu

Ngày nghiên cứu: 29/12/2026. Đối thủ: xem [R4_COMPETITORS](R4_COMPETITORS.md).

## 0. Cách đọc

| Ký hiệu | Nghĩa |
|---|---|
| **[Txx]** | Mã nguồn, tra ở mục 7 (URL, ngày, đã đọc trang hay chỉ thấy đoạn trích) |
| **NG** | Có nguồn nói rõ |
| **SL** | Suy luận của người viết, chưa kiểm chứng |
| Loại **P / R / I / H** | Hãng hoặc chuyên gia khuyên / phản hồi lặp lại / sở thích một người / giả thuyết |
| Tin cậy **Cao / Vừa / Thấp** | Cao: hãng mô tả sản phẩm của họ. Vừa: vài nguồn hoặc một chuyên gia. Thấp: một nguồn yếu hoặc suy luận |

**Giới hạn cần biết trước**
- Trang web được đọc qua công cụ trích nội dung, không phải nhìn ảnh mẫu. Hai PDF của Kodak đọc nguyên văn.
- **Mọi con số ở mục 4 là SL**, để làm điểm khởi đầu. Phải chỉnh lại bằng mắt trên ảnh thật.
- Không tìm được số đo màu độc lập nào cho các phong cách theo vùng (Nhật, Hàn, Đài, Hồng Kông). Đó là nhãn thẩm mỹ, mỗi người dùng một nghĩa.

## 1. Kết luận chính

1. **Họ màu Kodak qua Classic Chrome có bằng chứng ưa chuộng mạnh nhất:** 12/26 công thức được xem nhiều nhất trên Fuji X Weekly từ tháng 1 đến 7/2026 dùng Classic Chrome; Reggie's Portra đứng đầu [T01]. Lượt xem một trang tiếng Anh về máy Fujifilm, không phải toàn thị trường. (R, Vừa)
2. **Không có công thức nào trong 26 mục được ghi là dùng Velvia, Provia hay Astia** (ba mục không nêu simulation) [T01]. Nên làm ba look này sau.
3. **Tách màu vùng tối và vùng sáng là đặc điểm phân biệt nhiều look nhất**, có nguồn cho Classic Neg., Nostalgic Neg., Classic Chrome, Hồng Kông, cinematic. Bộ thông số hiện tại trong `src/engine/look.ts` chưa có mục này. Đây là phần thiếu quan trọng nhất.
4. **Nhật và Đài dễ bị làm giống nhau.** Nguồn cho Đài Loan rất yếu; nên gọi là "cảm hứng" và cho người bản địa xem trước khi đặt tên.
5. **Hạt nên khác nhau theo film, có thang tham chiếu:** Print Grain Index của Kodak (mục 3).
6. **Đẹp trên da là điều kiện chung.** Lỗi hay bị nêu: da ngả cam, xanh lá chói, vùng sáng cháy [T30]; đẩy cam mạnh làm hỏng da sẫm màu [T31].

## 2. Bằng chứng về độ phổ biến

| Nhận định | Bằng chứng | Loại | Tin cậy |
|---|---|---|---|
| Classic Chrome dẫn đầu | 12/26: hạng 1 đến 6, 12, 15, 18, 21, 24, 26 [T01] | R | Vừa |
| Classic Neg. đứng thứ hai | 4/26, có Pacific Blues hạng 10 [T01] | R | Vừa |
| Reala Ace 3/26, Nostalgic Neg. 2/26, Eterna 1/26, Acros 1/26 | [T01]; 3 mục không nêu simulation | R | Vừa |
| Portra là tên film được tìm nhiều nhất trong nhóm này | 5/26 mang tên hoặc mô phỏng Portra; Kodachrome 4; Gold 200 có 2 [T01] | R | Vừa |
| Danh sách khác cũng đặt Reggie's Portra đầu, Gold 200 thứ 3 | Không công bố cách khảo sát [T02] | I | Thấp |
| App thêm nhòe và hạt đang nở rộ | Bài báo không có số tải, chỉ là quan sát [T03] | I | Thấp |
| Tông xanh lạnh | Pinterest: "icy blue" +50%, "glacier aesthetic" +35%; đo thời trang, đồ uống, **không phải ảnh** [T04] | R | Thấp với ảnh |
| Hoài niệm vật lý năm 2027 | Pinterest: "physical media aesthetic" +65% [T05, trích] | R | Thấp với ảnh |
| Flash trực diện và máy số cũ quay lại | Nhiều bài xu hướng 2026, phần lớn từ bên bán preset [T06, trích] | P | Vừa |
| "Cảm giác Đài Loan" trên TikTok | Báo Đài Loan 2025 nói về quay phố, bộ lọc cổ điển [T07, trích, trang chặn] | I | Thấp |

Không tìm được số liệu độ phổ biến cho: Hàn, Nhật, tối giản, moody, pastel, đường phố, du lịch, chân dung. Đừng ghi "phổ biến nhất" cho các look này.

## 3. Thang hạt theo film (số của Kodak)

Print Grain Index: 25 là ngưỡng mắt bắt đầu thấy; chênh 4 đơn vị là vừa đủ nhận ra với 90% người xem; khoảng nhìn 14 inch [T08, T09].

| Film 35mm | In 4x6 | In 8x10 | In 16x20 | Nguồn |
|---|---|---|---|---|
| Ektar 100 | dưới 25 | 38 | 66 | NG, PDF 01/2025 [T08] |
| Portra 400 | 37 | 59 | 89 | NG, PDF 01/2025 [T09] |
| Gold 200 | 44 | ? | ? | Dẫn lại qua bài đánh giá; cỡ in không ghi rõ, có thể là 4x6 [T10] |
| ColorPlus 200 | ? | ? | ? | Kodak chưa công bố [T10] |

- **Ý nghĩa (SL):** nếu Ektar là mức 8 thì Portra 400 khoảng 18 đến 22, Gold khoảng 25 đến 30. Gold 200 thô hơn Portra 400 dù ISO thấp hơn.
- Hạt phải tính theo **cỡ hiển thị hoặc in**, không theo điểm ảnh. Preview hạt không khớp bản xuất là lỗi được nêu với Lightroom [T11].

## 4. Đặc điểm từng look

### 4a. Quy ước thông số (đều là SL)

Theo khoảng giá trị trong `src/engine/look.ts` (chỉ đọc, không sửa):

| Thông số | Quy ước |
|---|---|
| EV | Phơi sáng, 100 = 1 stop |
| C / HL / SH | Tương phản / vùng sáng / vùng tối, -100 đến 100; SH dương là nâng tối |
| F / W | Nâng đen / hạ trắng, 0 đến 100. F25 đưa điểm đen lên khoảng 10/255 |
| T / Ti / S | Ấm dương; hồng dương, xanh lá âm; bão hòa |
| Tối, Sáng | **Chưa có trong engine.** Góc màu OKLab @ độ mạnh. 25 đỏ, 58 cam, 75 hổ phách, 105 vàng, 143 lục, 195 ngọc, 257 lam. Mạnh 1 nhẹ, 2 rõ, 3 đậm (khoảng 0,01 chroma mỗi mức) |
| Dải màu | Sắc/bão hòa/sáng. Sắc dương đi theo chiều đỏ, cam, vàng, lục, ngọc, lam, tím; 100 khoảng 32 độ |
| G / Q | Hạt và cỡ / quầng đỏ halation, 0 đến 100 |

Một mốc có nguồn: hướng dẫn film cổ của Darkroom nâng điểm đen 10 đến 15%, giảm bão hòa 15 đến 30, tối ngả hổ phách, sáng ngả vàng đào [T12]. Quy đổi ra F khoảng 62 đến 94, khá mạnh, chỉ hợp look cổ.

### 4b. Theo vùng

| Look | Đặc điểm NG | Đặc điểm SL | Vì sao thích | Tin cậy |
|---|---|---|---|---|
| **Nhật, trong trẻo** | Hạ nhiệt độ màu; nâng phơi sáng, tối, đen; hạ sáng và trắng để giữ trời; trời ngả xanh lục lam, cây ngả vàng lục nhạt; chỉnh nhẹ cả hai vùng sang vàng nhạt; thêm hạt [T13]. Hạ mạnh tím và hồng; lam hạ sáng và bão hòa, ngả cyan [T14] | Da giữ đào nhạt, chỉ hạ bão hòa cam rất ít; không halation | Nhẹ, thoáng, không gắt (H) | Vừa |
| **Hồng Kông điện ảnh** | Đỏ, lục, hổ phách chủ đạo; đèn ấm; vùng tối sâu [T15]. Vàng và lục, neon bão hòa, đèn có sẵn [T16]. Hướng dẫn ảnh hoài cổ: thêm lục vào vùng tối, nâng sáng, tăng nhẹ tương phản, hạ clarity [T17] | Đỏ đậm và hơi tối; lam ngả ngọc; hạt thô; quầng quanh đèn | Màu kể cảm xúc, sự không hoàn hảo của thành phố [T18] (I) | Vừa |
| **Hàn, sạch và mềm** | Màu dịu, sạch; lục nhạt, hồng nhạt; da hồng ấm, bóng nhẹ; tăng phơi sáng, fade nhẹ. Có nhánh "90s film" tối và tương phản hơn [T19] | Trắng phải thật trắng, không ám vàng; hạt gần bằng 0 | Da sáng, ảnh gọn, hợp mạng xã hội (H) | Thấp: một bài giới thiệu preset |
| **Đài Loan** | Phim "Blue Gate Crossing" (2002): nắng, hè, bể bơi; lam là màu chính; gợi trào lưu "tiểu thanh tân" [T20] | Lục ẩm hơi vàng, tối ngả ngọc, sáng ấm; tương phản hơn look Nhật; đỏ biển hiệu giữ nguyên | Gợi tuổi trẻ, tự nhiên, không kịch [T20] (I) | Thấp: một bài về một phim |

### 4c. Fujifilm

Mọi mô tả NG ở bảng này là của Fujifilm. Trang có biểu đồ vị trí nhưng văn bản không cho đọc vị trí.

| Simulation | Đặc điểm NG | Đặc điểm SL |
|---|---|---|
| **Provia** | Kiểm soát hồng: trời trong, hoàng hôn rực, cây tươi; cam nhạt đi để da đẹp [T21] | Mốc trung tính của cả nhóm |
| **Velvia** | Tối sâu, màu rực, không màu nào trội hơn màu khác [T22] | Dễ hỏng da: hạn chế bão hòa cam |
| **Astia** | Chuyển sáng tối mượt, vẫn giữ bão hòa [T23]; dịu hơn [T24] | Da hơi hồng, lục và lam vẫn sống |
| **Classic Chrome** | Trầm, nén hồng, **tối lạnh** [T25]; màu dịu, tối tương phản hơn [T24] | Lam ngả cyan và tối; đỏ hơi cam; lục ngả ô liu |
| **Classic Neg.** | Film âm bản phổ thông: **tối ngả lục lam, sáng ngả hồng**, tương phản và đối màu mạnh, có cảm giác lo-fi [T26] | Lục ngả ngọc và tối; đỏ đậm |
| **Nostalgic Neg.** | **Sáng ngả hổ phách**, tối giàu sắc độ [T24]; tối không chìm vào lam hay lục mà giữ hổ phách; hãng nói chỉ chỉnh cân bằng trắng thì hổ phách mất tự nhiên [T27] | Phải làm bằng tách màu, không bằng nhiệt độ |
| **Eterna** | Dải tông khá phẳng, màu nhạt [T28]; tối giàu sắc độ, kiểu phim [T24] | Vùng sáng cuộn rất mềm |

Mâu thuẫn: trang tổng quan nói Classic Neg. "enhanced color" [T24], một trang khác của hãng lại nói giảm bão hòa [T29, trích]. Có thể hiểu là đối màu mạnh nhưng tổng bão hòa không cao (SL).

Thông số công thức có thật, dùng làm điểm tham chiếu. Đơn vị của máy Fujifilm; **Shadow dương là tối hơn**, ngược với SH của ta:

| Công thức | Nền | Sáng / tối / màu | Cân bằng trắng | Hạt | DR |
|---|---|---|---|---|---|
| Reggie's Portra [T32] | Classic Chrome | -1 / -1 / +2 | Auto, đỏ +2, lam -4 | Weak, Small | Auto |
| Kodak Gold 200 [T33] | Classic Chrome | -1,5 / +0,5 / +3 | Daylight, đỏ +4, lam -5 | Strong, Small | 400 |
| CineStill 800T [T34] | Eterna | 0 / +2 / +4, clarity -5 | Fluorescent 3, đỏ -6, lam -4 | Strong, Large | 400 |
| Pacific Blues [T35] | Classic Neg. | -2 / +3 / +4 | 5800K, đỏ +1, lam -3 | Strong, Large | 400 |
| Pro 400H dư sáng [T36] | Provia | -2 / +4 / +1, EV từ +1 2/3 đến +2 1/3 | Auto, đỏ +2, lam +2 | Weak | 400 |

Mẫu chung (SL): hạ vùng sáng, nền ít bão hòa rồi tăng màu lại, ấm bằng cách giảm lam nhiều hơn tăng đỏ.

### 4d. Kodak

| Film | Đặc điểm NG | Bất đồng và SL |
|---|---|---|
| **Portra 400** | Da tự nhiên, hạt mịn nhất nhóm tốc độ cao [T09]; tương phản mềm, sáng cuộn mượt, màu tiết chế [T37] | Kodak nói bão hòa "exceptional", người đánh giá nói tiết chế: lấy theo hướng tiết chế. SL: lục hơi vàng, lam hơi cyan |
| **Gold 200** | Ấm, hoài niệm, hạt vừa [T37]; rực hơn film chuyên nghiệp một chút, dải sáng hẹp hơn [T38] | SL: vàng ngả cam, bóng ấm |
| **Ektar 100** | Bão hòa cao, "ultra-vivid", hạt mịn nhất [T08]; nhấn đỏ, dễ làm da đỏ cam [T38] | Phải có chế độ giữ da khi dùng cho chân dung |
| **ColorPlus 200** | Ấm, ám vàng, kém chi tiết hơn Gold [T38]; màu mềm, bão hòa thấp, ấm rõ khi nắng [T10] | Nguồn thứ ba thấy màu vừa phải, khá thật [T39]. Lấy: nhạt hơn Gold |

### 4e. Theo không khí và chủ đề

| Look | Đặc điểm NG | Đặc điểm SL | Vì sao thích | Tin cậy |
|---|---|---|---|---|
| **Film cổ** | Tương phản thấp, đen nâng, tối hổ phách, sáng vàng đào, giảm bão hòa, hạt nhẹ [T12] | Trắng ngả kem, lam nhạt đi trước | Giống ảnh gia đình cũ (H) | Vừa |
| **Cinematic** | Tối ngả teal, sáng cam; giữ trung tính ở giữa vì là vùng da [T31, trích]; tối giữa cyan và lục [T40] | Đen hơi nâng, sáng cuộn mềm | Da nằm vùng cam nên tách khỏi nền lạnh [T41] (P) | Vừa |
| **Hoài niệm ấm** | Tối hổ phách, sáng vàng nhạt [T40] | Gần Nostalgic Neg., lam giảm mạnh | Giờ vàng, ký ức (H) | Vừa |
| **Đô thị lạnh** | Tối lam hoặc teal, sáng trung tính hoặc lam rất nhạt [T40] | Lục giảm mạnh, đỏ giữ làm điểm nhấn | Thành phố gọn và hiện đại (H) | Vừa |
| **Tối giản** | Không tìm được nguồn riêng | Trắng sạch, ít màu, không hạt; giảm bão hòa trừ màu chủ thể | Mắt nghỉ, chủ thể rõ (H) | Thấp |
| **Moody** | Thiếu sáng nhẹ, đen sâu mà còn chi tiết, đen có thể nâng nhẹ, tối teal bão hòa thấp 10 đến 20% [T42, trích]. Một ví dụ dùng bão hòa -40, vibrance +25 [T43] | Lục tối và nhạt; da là vùng ấm duy nhất | Kịch tính, riêng tư (H) | Vừa |
| **Pastel mềm** | Pro 400H dư 3 đến 5 stop ra màu pastel; lam và lục có chiều sâu; da ít đỏ cam hơn Portra; được thợ cưới ưa, tác giả cũng gọi là sáo mòn [T44]. Lục ngả lam, tối nâng ngả hồng nhẹ, da hồng đào [T30] | Sáng cuộn sớm, không để cháy | Nhẹ, lãng mạn | Vừa |
| **Flash** | Tiền cảnh dư sáng, nền tối, sáng cháy, tối bệt, nhiễu số, chi tiết mềm [T45] | Hai nhánh: máy dùng một lần thì ấm, máy số CCD thì lạnh [T46, trích] | Tự phát, tiệc tùng, thật (H) | Vừa |
| **Đường phố** | ColorPlus được một cây bút gọi là hợp nhất để chụp phố [T47, trích] | Tương phản vừa đến cao, bão hòa thấp, hạt rõ, đỏ giữ | Tư liệu, có nhịp (H) | Thấp |
| **Du lịch** | Kodak khuyên Ektar và Portra cho du lịch [T08, T09]; Pacific Blues cho biển nắng [T35] | Trời cyan sạch, lục không chói, da ấm | Nhớ chuyến đi đẹp hơn (H) | Vừa |
| **Đêm** | CineStill 800T cân bằng 3200K; quầng đỏ quanh đèn, mạnh yếu theo cảnh [T48] | Tối lam ngọc, giữ màu đèn, bảo vệ vùng cháy | Dễ nhận ra, có chất phim [T48] (P) | Cao với quầng |
| **Chân dung** | Portra: tương phản mềm, sáng cuộn mượt [T37]; hạ clarity cho da mềm [T17] | Đỏ và cam nén sắc về gần nhau, sáng cam nâng nhẹ | Người trong ảnh thích da mình (H) | Vừa |

### 4f. Bộ số khởi đầu (toàn bộ SL)

Nền `film: none`, trừ khi app đã có film đo sẵn cho loại đó; khi ấy dùng film đo và chỉ thêm phần nhỏ. Tuyệt đối không ghi các số này là "đo từ film".

| Look | EV | C | HL | SH | F/W | T/Ti | S | Tối | Sáng | Dải màu | G/cỡ | Q |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Nhật | +35 | -22 | -25 | +25 | 28/6 | -8/-3 | -12 | 200@1 | 100@1 | Lục -10/-25/+12; Lam -18/-15/+5; Tím 0/-45/-10 | 10/30 | 0 |
| Hồng Kông | -10 | +20 | -15 | -8 | 14/10 | +10/-10 | +5 | 160@2,5 | 70@2 | Đỏ -4/+12/-10; Vàng 0/+5/-5; Lam -30/-10/-10 | 35/50 | 35 |
| Hàn | +25 | -12 | -15 | +18 | 10/0 | -2/+5 | -10 | 257@0,5 | 20@0,5 | Cam -3/-10/+12; Vàng 0/-25/+8; Lục +8/-35/+10 | 0 | 0 |
| Đài Loan | +15 | -5 | -20 | +12 | 20/8 | +4/-6 | -6 | 185@1,5 | 90@1 | Lục -8/-15/-3; Lam -20/-5/0 | 18/40 | 5 |
| Provia | 0 | +5 | 0 | 0 | 0/0 | 0/-2 | +5 | 0 | 0 | Cam 0/-6/+4 | 5/25 | 0 |
| Velvia | 0 | +22 | 0 | -18 | 0/0 | 0/+3 | +28 | 0 | 0 | Cam 0/-15/0 | 5/20 | 0 |
| Astia | +5 | -8 | -12 | +8 | 3/0 | 0/+3 | +5 | 0 | 0 | Cam -3/-5/+5; Lam 0/+8/0 | 5/25 | 0 |
| Classic Chrome | 0 | +10 | -10 | -12 | 5/3 | 0/-4 | -20 | 235@1 | 95@0,5 | Đỏ +6/-10/-5; Lục -12/-20/-5; Lam -15/-12/-12; Hồng 0/-35/0 | 12/30 | 0 |
| Classic Neg. | 0 | +22 | -5 | -12 | 8/5 | 0/0 | -5 | 175@2 | 345@1 | Đỏ 0/+10/-8; Lục +18/-15/-12; Lam -10/0/-5 | 18/35 | 3 |
| Nostalgic Neg. | +5 | +5 | -20 | +5 | 12/10 | 0/0 | 0 | 65@1,2 | 78@2,5 | Vàng -8/+8/0; Lam -8/-15/0 | 18/35 | 3 |
| Eterna | 0 | -25 | -30 | +8 | 12/8 | 0/-2 | -28 | 200@0,5 | 0 | Đỏ 0/-10/0 | 8/30 | 0 |
| Portra 400 | +20 | -8 | -22 | +10 | 8/5 | +8/+2 | -5 | 80@0,5 | 70@1 | Cam 0/-5/+6; Lục -10/-15/0; Lam -10/-10/+3 | 20/35 | 5 |
| Gold 200 | +15 | +8 | -12 | -3 | 8/8 | +18/0 | +8 | 60@1 | 88@2 | Vàng -8/+10/0; Lam -8/-15/0 | 28/42 | 6 |
| Ektar 100 | 0 | +18 | -8 | -10 | 0/0 | 0/+3 | +22 | 250@0,5 | 0 | Đỏ 0/+8/-3; Cam 0/-15/0; Lam 0/+10/-8 | 8/22 | 0 |
| ColorPlus 200 | +10 | -2 | -12 | 0 | 14/10 | +14/-3 | -12 | 110@1 | 95@1,5 | Vàng 0/+4/0; Lam -8/-20/0 | 30/45 | 6 |
| Film cổ | +5 | -18 | -20 | +10 | 55/25 | +12/0 | -22 | 65@1,5 | 90@2 | Lam -10/-30/0 | 30/50 | 8 |
| Cinematic | -5 | +10 | -22 | -5 | 12/8 | 0/0 | -8 | 195@2 | 62@1,5 | Lục +20/-30/-5; Lam -25/-5/0 | 12/35 | 10 |
| Hoài niệm ấm | +10 | -8 | -20 | +8 | 25/15 | +10/0 | -5 | 60@1,5 | 80@2 | Lục -15/-15/0; Lam -5/-25/0 | 22/42 | 8 |
| Đô thị lạnh | -5 | +15 | -10 | -10 | 6/0 | -14/-3 | -15 | 225@2 | 240@0,5 | Vàng 0/-30/0; Lục +20/-45/-5; Đỏ 0/+5/0 | 10/30 | 5 |
| Tối giản | +20 | -5 | -8 | +10 | 5/0 | -2/0 | -25 | 0 | 0 | Vàng 0/-15/+8; Lục 0/-20/+5 | 0 | 0 |
| Moody | -30 | +15 | -25 | -12 | 15/10 | -5/-2 | -25 | 205@1,5 | 65@1 | Lục -10/-45/-15; Cam 0/+8/+5 | 20/40 | 3 |
| Pastel | +45 | -28 | -30 | +25 | 25/3 | -2/+4 | -10 | 330@0,5 | 50@0,5 | Cam -4/-10/+10; Lục +20/-20/+15; Lam -12/-10/+12 | 10/30 | 0 |
| Flash ấm | +15 | +30 | +15 | -25 | 6/0 | +10/+3 | +10 | 170@0,5 | 85@1 | Đỏ 0/+8/0 | 32/50 | 10 |
| Flash lạnh (CCD) | +10 | +25 | +20 | -18 | 0/0 | -12/-3 | +8 | 250@1 | 0 | Lam 0/+10/0 | 15/15 | 0 |
| Đường phố | 0 | +22 | -12 | -8 | 8/5 | +3/-2 | -18 | 200@0,5 | 85@0,5 | Đỏ 0/+10/-5; Lục -8/-25/-5 | 28/42 | 3 |
| Du lịch | +8 | +8 | -18 | +8 | 3/0 | +6/0 | +10 | 0 | 80@0,5 | Cam 0/-10/+3; Lục -8/-8/0; Lam -12/+8/-5 | 8/30 | 0 |
| Đêm | 0 | +12 | -28 | +5 | 8/5 | -18/-5 | +5 | 225@2 | 40@0,5 | Đỏ 0/+10/0; Lam -10/+5/-5 | 32/48 | 50 |
| Chân dung | +12 | -8 | -20 | +10 | 6/3 | +5/+2 | -5 | 0 | 65@0,5 | Đỏ +10/-10/+3; Cam -2/-8/+6; Lục 0/-25/-3 | 8/30 | 3 |

## 5. Việc nên đưa vào thiết kế

| Đề xuất | Vì sao | Loại |
|---|---|---|
| Thêm tách màu tối/sáng, có thanh cân bằng | Nguồn ở mục 4c, 4e; không có nó thì nhiều look bị giống nhau | P + SL |
| Hạt: giữ cỡ theo khung ảnh, thêm hạt theo vùng sáng | Dehancer có Shadows, Midtones, Highlights (R4) | P |
| Halation chỉ bám nguồn sáng mạnh, mặc định 0 với look ban ngày | [T48] | P |
| Giữ da: giới hạn thay đổi ở dải cam, thử với nhiều màu da | [T30], [T31] | P |
| Flash không dùng được cho mọi ảnh: ghi rõ "hợp với ảnh chụp có đèn" | Look không tạo được hướng sáng | SL |
| Nút độ mạnh cho mọi look | Bộ số trên chưa hiệu chỉnh | SL |

## 6. Cách kiểm chứng trước khi phát hành

1. Mỗi look thử trên ít nhất 8 cảnh: da sáng, da sẫm, trời, cây, đêm neon, trong nhà đèn vàng, tuyết hoặc tường trắng, flash.
2. Cho người xem đoán tên look từ ảnh. Hai look bị nhầm thường xuyên thì gộp hoặc tách rõ hơn (nghi ngờ nhất: Nhật với Đài, Nostalgic Neg. với Hoài niệm ấm).
3. Kiểm tra vùng sáng không bệt và da không ngả cam trước khi xét "có chất".

## 7. Nguồn

"Đọc" là đã mở trang và lấy được nội dung; "trích" là chỉ thấy đoạn tóm tắt kết quả tìm kiếm. "?" là trang không ghi ngày. Tất cả tra ngày 29/12/2026.

| Mã | Nguồn | Ngày | Mức |
|---|---|---|---|
| T01 | https://fujixweekly.com/2026/08/03/top-26-most-popular-fujifilm-recipes-of-2026-so-far-summer-edition/ | 03/08/2026 | Đọc |
| T02 | https://www.shuttergroove.com/reviews/photography/most-popular-fujifilm-recipes-of-all-time/ | sửa 12/12/2026 | Đọc |
| T03 | https://www.digitalcameraworld.com/tech/apps/are-film-photography-apps-that-add-blur-and-grain-to-perfect-photos-the-2026-antidote-to-ai-imagery | 29/03/2026 | Đọc |
| T04 | https://newsroom.pinterest.com/news/pinterest-predicts-nonconformity-self-preservation-and-escapism-drive-21-trends-for-2026/ | 09/12/2025 | Đọc |
| T05 | https://business.pinterest.com/pinterest-predicts/ và các bài về Pinterest Predicts 2027 | 2026 | Trích |
| T06 | https://petapixel.com/2026/01/22/the-top-five-photography-trends-of-2026/ (chặn), https://www.pixpa.com/blog/photography-trends và kết quả cùng lượt tìm | 2026 | Trích |
| T07 | https://wantrich.chinatimes.com/news/20250729900660-420501 | 29/07/2025 | Trích |
| T08 | https://www.kodakprofessional.com/sites/default/files/2025-07/e4046.pdf | 01/2025 | Đọc PDF |
| T09 | https://www.freestylephoto.com/static/pdf/product_pdf/kodak/e4050_Kodak_Portra_400.pdf (bản lưu của nhà bán lẻ) | 01/2025 | Đọc PDF |
| T10 | https://www.digitalcameraworld.com/cameras/film-cameras/kodak-colorplus-200-film-review-its-fine | 14/09/2025 | Đọc |
| T11 | https://fstoppers.com/education/how-make-digital-photos-look-film-lightroom-902358 | 14/05/2026 | Đọc |
| T12 | https://darkroom.co/help/guide/vintage-film.md | ? | Đọc |
| T13 | https://www.dcfever.com/column/read.php?id=5238 | 11/11/2018 | Đọc |
| T14 | https://www.dcfever.com/column/read.php?id=5430 | 29/05/2019 | Đọc |
| T15 | https://colorculture.org/cinematography-analysis-of-in-the-mood-for-love/ | ? | Đọc |
| T16 | https://colorculture.org/cinematography-analysis-of-chungking-express/ | ? | Đọc |
| T17 | https://www.dcfever.com/column/read.php?id=6182 | 11/01/2022 | Đọc |
| T18 | https://independent-photo.com/news/wong-kar-wai-color-obsession/ | 02/12/2020 | Đọc |
| T19 | https://gridfiti.com/korean-preset-lightroom/ | 03/11/2024 | Đọc |
| T20 | https://www.thepaper.cn/newsDetail_forward_20043936 | 25/09/2022 | Đọc |
| T21 | https://www.fujifilm-x.com/en-us/products/film-simulation/provia/ | ? | Đọc |
| T22 | https://www.fujifilm-x.com/en-us/products/film-simulation/velvia/ | ? | Đọc |
| T23 | https://www.fujifilm-x.com/en-us/products/film-simulation/astia/ | ? | Đọc |
| T24 | https://fujifilm-x.com/global/products/film-simulation/ | ? | Đọc |
| T25 | https://www.fujifilm-x.com/en-us/products/film-simulation/classic-chrome/ | ? | Đọc |
| T26 | https://www.fujifilm-x.com/en-us/products/film-simulation/classic-neg/ | ? | Đọc |
| T27 | https://www.fujifilm-x.com/en-us/products/film-simulation/nostalgic-neg/ | ? | Đọc |
| T28 | https://www.fujifilm-x.com/en-us/products/film-simulation/eterna/ | ? | Đọc |
| T29 | Trang Fujifilm trong kết quả tìm "film simulation modes official characteristics", không xác định được URL cụ thể | ? | Trích |
| T30 | https://mastinlabs.com/blogs/photoism/best-fujifilm-lightroom-presets-in-2026-what-actually-works-and-what-doesn-t (bên bán preset, có lợi ích riêng) | 2026 | Đọc |
| T31 | Kết quả tìm "teal and orange cinematic look", gồm https://pixflow.net/blog/teal-and-orange-color-grading/ | ? | Trích |
| T32 | https://fujixweekly.com/2022/06/11/fujifilm-x-trans-iv-film-simulation-recipe-reggies-portra/ | 11/06/2022 | Đọc |
| T33 | https://fujixweekly.com/2023/10/24/kodak-gold-200-fujifilm-x-t5-x-trans-v-film-simulation-recipe/ | 24/10/2023 | Đọc |
| T34 | https://fujixweekly.com/2024/04/16/cinestill-800t-fujifilm-x-trans-v-film-simulation-recipe/ | 16/04/2024 | Đọc |
| T35 | https://fujixweekly.com/2022/12/06/pacific-blues-fujifilm-x-t5-x-trans-v-film-simulation-recipe/ | 06/12/2022 | Đọc |
| T36 | https://fujixweekly.com/2020/02/26/my-fujifilm-x-t30-fujicolor-pro-400h-overexposed-film-simulation-recipe/ | 26/02/2020 | Đọc |
| T37 | https://www.uniquephoto.com/photoinsider/film-stock-comparisons-color-rendition-grain-and-compatibility (nhà bán lẻ) | 10/10/2026 | Đọc |
| T38 | https://casualphotophile.com/2018/10/29/kodak-film-guide/ | 29/10/2018 | Đọc |
| T39 | https://www.35mmc.com/26/07/2023/kodak-colorplus-200-colour-negative-film-mini-review/ | 26/07/2023 | Đọc |
| T40 | https://darkroom.co/help/guide/color-grading-mood.md | ? | Đọc |
| T41 | https://www.adobe.com/creativecloud/video/hub/features/why-use-orange-teal-grading | ? | Đọc |
| T42 | https://imagen-ai.com/post/dark-lightroom-presets/ (bản .md trả lỗi 404) | ? | Trích |
| T43 | https://digital-photography-school.com/step-by-step-how-to-make-a-moody-desaturated-image-in-lightroom/ | khoảng 2016 | Đọc |
| T44 | https://casualphotophile.com/2018/11/28/fujifilm-fujicolor-pro-400h-film-profile/ | 28/11/2018 | Đọc |
| T45 | https://www.vsco.co/learn/digital-camera-effect | ? | Đọc |
| T46 | Kết quả tìm "direct flash photography look" (trang mẫu của các công cụ AI) | ? | Trích |
| T47 | https://thephoblographer.com/2025/07/08/kodak-color-plus-200-review-the-best-film-for-street-photography | 08/07/2025 | Trích |
| T48 | https://www.uniquephoto.com/photoinsider/cinestill-800t-profile-tungsten-film-halation-glow-and-night-streets (nhà bán lẻ) | 26/09/2026 | Đọc |

**Công thức tiếng Việt đã xem:** https://gearvn.com/blogs/thu-thuat-giai-dap/cong-thuc-chinh-mau-lightroom (30/08/2022, đọc) có 7 bộ số đầy đủ. Ví dụ "xanh pastel": sáng -100, tối +70, trắng -71, đen +63, tương phản -45, phơi sáng +1. Giá trị rất mạnh, không dùng làm chuẩn; chỉ cho thấy kiểu công thức đang được chia sẻ là hạ sáng, nâng tối thật mạnh.

**Trang không đọc được (không tìm cách vượt):** petapixel.com, dcard.tw, chinatimes.com, analog.cafe, bhphotovideo.com, bwillcreative.com, lomography.com (403); slrlounge pastel, vocus.cc, imagen-ai .md (404); hai bài zhihu và hai bài diyphotography mở được nhưng không có nội dung. Mất đáng tiếc nhất: bài PetaPixel 17/11/2025 so màu các film 35mm phổ biến; kết quả tìm kiếm chỉ nói Portra 400 thuộc nhóm ít bão hòa, ColorPlus thuộc nhóm bão hòa hơn, trái với [T10].
