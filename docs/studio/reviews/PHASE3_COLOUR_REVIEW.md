# Phản biện giai đoạn 3: engine màu

Ngày 2026-12-29. Đã đọc: COLOR_ENGINE_DOCUMENTATION, FEATURE_SPECIFICATION, STYLE_LIBRARY, TECHNICAL_ARCHITECTURE, R3 mục 4, `src/engine/*`.

**[ĐO]**: chạy bằng script tạm ngoài repo, gọi thẳng engine hiện tại cộng bản dựng thử phần mới. Phép đo dùng mảng màu và nhiễu tính bằng số, **chưa nhìn ảnh thật, chưa chạy shader mới**. **[ĐỀ NGHỊ]**: số khởi đầu từ kinh nghiệm, chưa đo. Bộ look thử là 28 bộ số ở R3 mục 4f, chưa phải đủ 39 look.

## Phán quyết: APPROVE AFTER FIXES

Hướng đúng: ánh sáng tuyến tính cho phơi sáng và quầng, Oklab cho bánh xe và da, một đường chung cho xem trước và xuất. Sửa B1, B2, B3 trong tài liệu trước khi viết code; không cần thiết kế lại từ đầu.

## BLOCKING

### B1. Mặt nạ da bỏ sót phần lớn sắc da
[ĐO] Trọng số theo số trong thiết kế (tâm 55°, ±35°, độ đậm từ 0,02; phần dốc còn thiếu do tôi điền):

| | M1 | M2 | M3 | M4 | M5 | M6 | M7 | M8 | M9 | M10 | da sáng | da sẫm |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Góc sắc Oklab | 68 | 68 | 85 | 85 | 78 | 70 | 54 | 44 | 60 | 61 | 46 | 44 |
| Độ đậm C | ,015 | ,021 | ,037 | ,046 | ,060 | ,070 | ,062 | ,048 | ,018 | ,011 | ,060 | ,050 |
| Trọng số thiết kế | 0 | 0 | ,01 | ,06 | ,28 | ,59 | 1 | ,75 | 0 | 0 | ,82 | ,76 |
| **Trọng số đề nghị** | ,92 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | ,50 | 1 | 1 |

Với mặt nạ thiết kế, giữ da 100% vẫn để sắc lệch 13,4° và độ đậm 1,72 lần: M2 trượt. Tức là app chỉ bảo vệ da tông giữa, bỏ da rất sáng và rất sẫm. Dùng số ở mục "Hằng số". Kết quả với số mới, giữ da 100%: lệch ≤ 0,2°, độ đậm 0,92 đến 1,01 lần, 28/28 đạt.

**Mức 50% nếu trộn thẳng vẫn trượt** ở 5/28 bộ số (Hồng Kông, Nostalgic, Gold, Hoài niệm ấm, Flash ấm; tới 1,36 lần). Dùng `k = 1 − (1 − giữ)^1,6`: 50% thành 0,67; lệch ≤ 3,7°, ≤ 1,24 lần, 28/28 đạt. Thanh vẫn ghi 50.

### B2. Gom giữ da và mọi thanh vào một LUT 33³ không giữ được độ chính xác lẫn tốc độ
- [ĐO] Dốc của mặt nạ ở vùng gần xám hẹp hơn một ô lưới. Giữ da 100% trong LUT 33 điểm: ô Monk 10 sai 3,0 ΔE, chỗ tệ nhất 5,8. Không có giữ da: lớn nhất chỉ 0,9, p95 0,17.
- [ĐO] Tạo LUT một look phong cách: 33 điểm **191 ms**, 17 điểm 31 ms, trên máy bàn này (gồm cả bước ép gam màu). Kéo bánh xe hay phơi sáng không thể ≤ 50 ms trên điện thoại; bản 17 điểm lại làm sai mặt nạ hơn nữa.
- **Mốc da tính ngược không cần nữa.** Công thức trong thiết kế đúng về toán, nhưng shader đã có sẵn ảnh gốc và hệ số `u`, nên tính thẳng mốc rồi giữ da sau LUT. Bỏ được phụ thuộc vào phơi sáng. [ĐO] Gold 200 trên 12 ô da: sai lớn nhất 0,71 so với 1,04; CineStill +1 EV: 1,37 so với 2,27.
- *Sửa:* LUT 33³ chỉ chứa **8 dải màu + look**. Độ đậm, giữ da, tông, đường cong, bánh xe, độ rực, vibrance, sửa da chạy trong shader bằng uniform và một bảng 1D. Xem "Thứ tự đề nghị".
- [ĐO] **Look cũ vẫn đúng:** tách như vậy, chỉnh vừa phải lệch so với bản cũ ≤ 0,44 ΔE (trung bình ≤ 0,04). Chỉnh cực mạnh (tương phản +60, tối −50, rực +40) lệch tới 2,1, vì bản **mới** thường gần phép tính trực tiếp hơn. FS cần ghi mốc của "look cũ ≤ 1" là phép tính trực tiếp hay bản vẽ cũ, và miễn trường hợp cực trị này.
- **Pitfall:** từ đây có hai bản công thức (TS để xuất `.cube` và kiểm, GLSL để vẽ). Bắt buộc test: 4.000 màu ngẫu nhiên × 10 bộ thanh, GLSL so với TS + LUT 33, lệch ≤ 1/255 khi tắt nhiễu.

### B3. Quy tắc giảm hạt khi thu nhỏ trượt M6
[ĐO] Độ lệch chuẩn thật khi lấy trung bình `q` ô hạt trong một điểm ảnh, so với `1/max(1, q)` hiện dùng:

| q | 0,5 | 1 | 1,5 | 2 | 3 | 4 | 6 |
|---|---|---|---|---|---|---|---|
| Đo | 0,94 | 0,82 | 0,66 | 0,56 | 0,41 | 0,31 | 0,22 |
| Hiện dùng | 1 | 1 | 0,67 | 0,50 | 0,33 | 0,25 | 0,17 |
| `1/sqrt(1 + (q/1,4)²)` | 0,94 | 0,81 | 0,68 | 0,57 | 0,42 | 0,33 | 0,23 |

Bản hiện dùng sai tới 23%, công thức mới trong khoảng 7%. **Tính riêng từng tầng**: `q = (số ô / số điểm ảnh) × tỉ lệ tầng`, vì tầng to giảm ít hơn tầng mịn. Dùng chung một hệ số sẽ làm ảnh thu nhỏ mất hạt to.

## IMPORTANT

- **I1. Clarity và nét phải đứng trước quầng và bloom.** Bản mờ của clarity lấy từ ảnh chưa có quầng; tính sau quầng thì phần sáng của quầng bị coi là chi tiết và được đẩy mạnh. Đúng vật lý hơn: chi tiết thuộc ảnh, quầng thuộc film.
- **I2. Kernel mờ hiện tại rỗ khi bán kính lớn.** 25 mẫu, bước σ/4,8. [ĐO] với đèn rộng 1 điểm ảnh, σ 11,5 px (cỡ quầng 100 hiện nay) cho giá trị từ 0 đến 2,4 lần đường Gauss đúng, tức thành lưới chấm; σ 26 px tới 5,5 lần. Neon đêm và bloom sẽ lộ. *Sửa:* tách vùng sáng ở 640 px, thu nhỏ bằng mipmap cho tới khi σ ≤ 5 px, rồi mới làm mờ (σ 5 px: sai ≤ 5%).
- **I3. Look đen trắng phải tắt giữ da.** Mặc định 50 sẽ kéo màu da trở lại ảnh xám. Đặt cờ `mono` cho look 35, film đen trắng và độ rực −100: giữ da = 0, đổi sắc da = 0, màu hạt = 0. Sáng tối da vẫn chạy.
- **I4. Ép gam màu bằng cắt từng kênh làm lệch sắc.** [ĐO] tăng độ đậm 1,4 lần: cắt kênh lệch sắc p95 12,4°, sáng đổi tới 0,06; giữ L và h, giảm C cho vừa sRGB: ≤ 0,23° và 0. Dùng cách sau cho look phong cách, bánh xe, vibrance, sửa da. **Riêng thanh độ rực giữ cắt kênh** để look cũ không đổi.
- **I5. M5 cần phân rõ phạm vi.** Đường cong nằm trong LUT 33: cong thường ≤ 0,5; cong gần dựng đứng p95 3,4, lớn nhất 8,0 [ĐO], và lưới 65 vẫn tới 5,1. Bảng 1D 1024: ≤ 0,02. Film có sẵn ở 33 điểm **đã** p95 0,82 (Gold), 1,29 (CineStill), lớn nhất 2,6, trên ngưỡng M5. Đừng tăng lưới film lên 49: ô xám của CineStill sẽ đổi 1,75 ΔE, phạm ràng buộc look cũ. Ghi: M5 áp cho đường cong và look phong cách; film có sẵn chỉ công bố.
- **I6. Tách look bằng sắc của từng dải màu, không bằng tăng độ rực.** [ĐO] 28 bộ số sau cân độ sáng, giữ da 50%, tách màu 0,018 mỗi mức: 18 cặp < 2, 70 cặp < 3. Chỉnh 7 look (bảng dưới) còn 10 và 50. FS yêu cầu ≥ 3 khác nhóm nên **còn nhiều việc chỉnh**, và chưa đo với 39 look.
- **I7. Nhiễu làm tròn phải theo tọa độ ảnh.** `gl_FragCoord` lặp lại ở mỗi dải xuất 512 px và lật trục ở màn hình, làm trượt M6. Dùng `floor(uv × pixels)`. Không cộng khi xem ảnh gốc.
- **I8. Ngưỡng da nhạt chưa có trong FS.** Da nhạt (độ đậm Lab < 10) không xét góc, nhưng tỉ lệ độ đậm của chúng cũng vô nghĩa. Đo |Δa\*b\*|: với số đề nghị tối đa 3,9 ở giữ da 100% và 5,2 ở mặc định (Monk 10, look Đô thị lạnh). Đề nghị ngưỡng ≤ 4 và ≤ 6. Kéo chặt hơn buộc mặt nạ phủ cả màu xám, tường trắng sẽ loang.

## Thứ tự đề nghị

```text
src sRGB8 → tuyến tính (GPU)
1  c = applyGain(src, G)          ref = applyGain(src, u)   (G = u khi look phong cách)
2  hệ số chi tiết k (clarity, nét) tính từ độ sáng của c;  c *= k, ref *= k
3  halation, bloom: áp cùng lớp sáng cho c và ref (không thì giữ da sẽ xóa quầng trên da)
4  mã hóa sRGB → LUT 33³ [8 dải màu → look, độ đậm 100]
5  giữ da về ref (Oklab) → trộn độ đậm: mix(nền, look, s) trên sRGB
6  bảng 1D 1024: tông → whites, blacks → đường cong chung → R, G, B
7  Oklab: độ rực → vibrance → bánh xe → sửa da (mặt nạ từ ref) → ép gam
8  tối góc (tuyến tính) → hạt → nhiễu làm tròn → 8 bit
```

- Độ đậm 0 phải giữ nguyên 8 dải màu của người dùng, như bản cũ. Vì dải màu nằm trong LUT, nền ở bước 5 là `mixer(enc(c))`: tính 8 dải trong shader cho nền, **hoặc** với film và `.cube` giữ cách cũ là trộn độ đậm khi tạo LUT. Tôi nghiêng về cách sau cho mọi look (đổi độ đậm của look phong cách bằng cách trộn hai LUT đã tạo, gần như miễn phí). Khi đó giữ da nhân thêm `s`: `k × s`.
- Khi kéo 8 dải màu với look phong cách: tạo look một lần thành LUT rồi `sample(LUT, mixer(c))` ở lưới 17, buông tay thì tạo lại 33.
- Hạt, cỡ, quầng của look đặt vào thanh: hợp lý, nhưng "độ đậm 0 trả về đúng ảnh nền" chỉ đúng về màu. Nhân các mức do look đặt với `s`, trừ khi người dùng đã tự chỉnh.

## Hằng số và công thức

`S(a, b, x)` là smoothstep. Oklab: L 0 đến 1, C độ đậm, h độ.

**Mặt nạ da** [ĐO], tính trên `ref`:
```text
d = góc(h − 64), trong −180..180
wh = d < 0 ? 1 − S(28, 50, −d) : 1 − S(24, 50, d)     // đủ 36..88°, hết ở 14° và 114°
wC = S(0,003, 0,018, C) × (1 − S(0,090, 0,135, C))
wL = S(0,10, 0,22, L) × (1 − S(0,96, 1,00, L))
w  = wh × wC × wL
```
- Vết nối: mặt nạ là hàm liên tục của **màu**, không có biên trong không gian. [ĐO] độ khuếch đại chênh màu p99 = 1,51 ở mặc định so với 1,46 khi tắt; ở 100% p99 1,87, lớn nhất 4,1 tại vùng tối gần xám. Đừng làm dốc wC hẹp hơn 0,015. Không làm mờ mặt nạ theo không gian: sẽ sinh viền.
- 24 ô ngoài hai ô da: đổi ≤ 0,005 ΔE. Ô cam (C 0,142) có trọng số 0.
- Phải công bố: gỗ 1,0; cát 1,0; tường kem 1,0; cỏ khô 0,71; gạch 0,42; tường vàng 0,40; môi 0. Da dưới đèn vàng (C ~0,11) chỉ 0,59. Tường kem không ngả theo look trong khi tường trắng tuyệt đối thì có.

**Giữ da:** `ab = mix(ab_look, ab_ref, w × (1 − (1 − keep)^1,6))`, giữ L của look. Trộn vectơ (a, b), không trộn góc.

**Sửa da** [ĐO], `t` = −1..1: xoay (a, b) một góc `12° × t × w` (dương về vàng); `L += 0,08 × t × w`. Kết quả ±100: sắc 9,7 đến 11,6°, sáng 4,6 đến 9,3 L\*; 12/12 ô trong ngưỡng M2.

**Bánh xe** [ĐO], `p = 0,569 + 0,15 × cân bằng` (0,569 là L\*50):
```text
ws = 1 − S(0,15, p, L);  wh = S(p, 0,95, L);  wm = 1 − ws − wh
màu:  ab += S(0, 0,15, L) × (1 − S(0,94, 1, L)) × 0,08 × (ws·Vs + wm·Vm + wh·Vh)     // |V| ≤ 1
sáng: L  += S(0, 0,35, L) × (1 − S(0,72, 1, L)) × 0,06 × (ws·ls + wm·lm + wh·lh)
```
Mức 50%: L\*20 đổi ≥ 8,1, L\*80 ≥ 9,1, L\*50 = 0,00. Trục xám không đảo ở mọi tổ hợp cực. Dùng chung chốt hẹp của phần màu cho phần sáng thì **đảo** tới 0,2 L\*; biên độ sáng 0,08 cũng còn đảo nhẹ. Số "@1, @2" của R3 = 0,01 đến 0,02 C, tức 12 đến 25% bánh xe.

**Whites, Blacks** [ĐO], áp **nối tiếp** sau `toneFn` (không cộng vào đa thức cũ, để tính đơn điệu được bảo toàn), `p = 0,466`:
```text
q = S(p, 1, y);  r = 1 − S(0, p, y)
y' = clamp(y + 0,16 × whites × q² + 0,12 × blacks × r²)
```
Đơn điệu ở mọi cực trị kể cả tương phản, sáng, tối ±100; L\*50 đổi 0. Whites +100 cháy từ L\*90; muốn dịu thì 0,12. Blacks −100: L\*10 còn 1,3.

**Vibrance** [ĐO]: `C' = C × (1 + 0,9 × v × (1 − S(0,03, 0,18, C)) × (1 − 0,5 × w))`. Mức +100: màu nhạt tăng 73 đến 85%, màu đậm 3 đến 22%, da tối đa 81% (Monk nhạt), sắc da lệch 0,8°; đơn điệu theo C. Có 0,5 × w vì da là màu nhạt nên bị đẩy mạnh nhất.

**Đường cong:** `spline` loại 2 trong `film.ts` đã là Fritsch và Carlson, dùng lại được. Bảng RGBA16F hoặc R32F 1024 điểm, lấy mẫu `x × 1023/1024 + 0,5/1024`. Ghép tông vào cùng bảng **trước khi** lượng tử. Ép hai điểm cách nhau ≥ 1/255 để tránh chia 0.

**Hạt** [ĐỀ NGHỊ, trừ phần giảm]: tỉ lệ tầng 1 / 0,55 / 0,30; góc 15° / 45° / 75° (cách đều trong chu kỳ 90° của lưới).
```text
trọng số g = mix((0,80, 0,55, 0,24), (0,35, 0,60, 0,72), độ thô), chuẩn hóa Σg² = 1
cụm: m = exp(s·n − s²), s = 0,35 × độ thô, n = nhiễu tỉ lệ 0,12, chặn ±2,5     // E[m²] = 1, tổng hạt không đổi
vùng: z = ws·2^(tối/50) + wm·2^(giữa/50) + wh·2^(sáng/50), ws, wh như bánh xe
```
- ws = 0 từ L\*50 trở lên nên thanh tối đổi hạt ở L\*80 đúng 0%. Tính vùng trên màu **trước hạt**.
- Chuẩn hóa sau khi đã giảm từng tầng là sai, vì xóa mất phần giảm. Mẫu: băm `seed` rồi cộng số riêng mỗi tầng; `seed + 1` thẳng dễ trùng tầng. Xoay làm tọa độ âm: ép `ivec2 → uvec2` giữ nguyên bit nên băm vẫn đúng.
- Ba tầng xoay × bốn kênh × bốn nút là 48 lần băm; đo trên điện thoại, chỉ lấy hạt màu cho tầng mịn nếu chậm.

**Nét** [ĐO trên cạnh 1D]: `d = 3,2 × mức × (Y − blur121(Y))`, `Y' = Y + 0,03 × tanh(d/0,03)`, Y là độ sáng đã mã hóa. Mức 50: vượt ≤ 1,8 L\* phía sáng, 2,6 phía tối; không chặn thì 5,0 và 6,0. Look tương phản cao nhân thêm phần vượt nên M7 đo cả với look mạnh nhất.

**Clarity** [ĐỀ NGHỊ]: B = Y mờ, σ 2% cạnh dài; `Y' = Y + 0,6 × mức × 4Y(1−Y) × 0,12 × tanh((Y−B)/0,12)`. Cả hai áp bằng tỉ lệ `k = dec(Y')/max(dec(Y), 1e-4)`, chặn 0,5 đến 2, nhân lên RGB tuyến tính: giữ nguyên sắc, trừ chỗ bị cắt.

**Halation và bloom** [ĐỀ NGHỊ]: hai hiệu ứng khác nhau, đừng dùng chung bản mờ một kênh.

| | Ngưỡng (tuyến tính) | σ, cạnh dài | Màu | Lượng ở 100 |
|---|---|---|---|---|
| Halation | 0,35 → 0,95, trừ 0,6 phần tự thân | 0,3 đến 1,8% (như cũ) | (1, 0,26, 0,05) | như cũ |
| Bloom | 0,55 → 1,0, độ dốc mềm | 1,5 đến 4% | màu của nguồn, bản mờ RGB | 0,35, kiểu screen |

**Tối góc** [ĐỀ NGHỊ]: giữ sau look để cường độ không đổi theo look. `r` = 1 ở góc ảnh đã cắt, `v = 1/(1 + mức × r²)²`, tức −2 EV ở góc khi 100. Nhân thẳng làm mất đen phai ở góc ([ĐO] 11,5/255 còn 2,9), nên trừ rồi cộng lại mức `lo` của Fade.

**Nhiễu làm tròn:** đều, ±0,5/255, độc lập từng kênh. [ĐO] LUT 16 bit sai tối đa 0,06 mức nên ở thông số 0 có khoảng 2% điểm lệch 1/255; cần "0 = không đổi" tuyệt đối thì bỏ qua LUT và nhiễu khi look trung tính.

## Chỉnh để tách look [ĐO]

Dải màu ghi sắc/rực/sáng; các thông số khác giữ như R3.

| Look | Đổi thành |
|---|---|
| Velvia | S +30, C +24; Lục 14/25/−12; Lam 14/12/−14; Tím 10/20/−8; Vàng 6/12/0; tối 290@1 |
| Ektar | S +16, T +3; Đỏ −8/20/−8; Lam −22/10/−10; Lục −14/−12/−4; Vàng −8/4/0; tối 230@1, sáng 80@0,6 |
| Du lịch | S +12, T +8; Lam −34/14/8; Ngọc −10/12/6; Lục −20/5/6; Cam 0/−10/3; sáng 80@1 |
| Astia | Đỏ −10/−8/6; Hồng 0/14/6; Lục 22/12/8; Lam 8/12/8; Cam −6/−8/6; sáng 350@0,8 |
| Chân dung | S −14; Đỏ 14/−14/5; Cam −4/−8/8; Vàng −14/−25/4; Lục 14/−45/−6; Ngọc 0/−35/0; Lam 0/−40/0; sáng 35@1 |
| Portra | Cam 0/−5/6; Vàng −6/4/2; Lục −22/−12/4; Lam −20/−8/6 |
| Provia | tối 250@0,4 |

Velvia và Ektar 0,85 → 3,53; Du lịch và Provia 1,10 → 2,31; Chân dung và Portra 1,28 → 3,77; Astia và Provia 1,46 → 2,55. **Astia (7,0°) và Chân dung (6,7°) khi đó vượt 6° ở da**: giảm sắc của Đỏ và Cam. Giữ tự nhiên: |sắc| ≤ 35, đổi sáng ≤ 15, tách màu ≤ 0,05 C, đổi Lục, Lam, Ngọc trước, Cam và Đỏ sau cùng.

## MINOR

- **Profile:** [chuẩn HTML](https://html.spec.whatwg.org/multipage/canvas.html) buộc `toBlob` gắn profile với định dạng hỗ trợ. [ĐO] Edge 159: JPEG và WebP có, PNG không thấy khối màu nào. Chưa thử Safari, Firefox. Kiểm chuỗi `ICC_PROFILE\0` trong file; thiếu thì chèn APP2 sau APP0 và APP1, độ dài gồm 2 byte, kèm số đoạn 1/1.
- **P3 vào:** [chuẩn WebGL](https://registry.khronos.org/webgl/specs/latest/1.0/) đổi về `unpackColorSpace` (mặc định sRGB), áp cả cho ImageBitmap; đừng đặt `UNPACK_COLORSPACE_CONVERSION_WEBGL` thành NONE. Màu ngoài sRGB bị cắt cứng. Phép thử của tôi chưa kết luận được; test M9 nên dùng màu P3 nằm trong sRGB, không dùng đỏ thuần.
- **Công thức một phép đổi màu:** đúng hướng, gồm cân trắng riêng. Ghi nó bằng `Look` cộng bánh xe để người dùng mở ra đọc được. Kiểm mỗi look: trục xám không đảo, 10 mức Monk giữ thứ tự sáng (28/28 đạt), độ đậm tăng đều (28/28 đạt).
- Mười mã Monk đối chiếu với [Wikipedia](https://en.wikipedia.org/wiki/Monk_Skin_Tone_Scale). Đó là mảng phẳng, không thay được ảnh người thật.

## Điều kiện đổi sang APPROVE

1. COLOR_ENGINE_DOCUMENTATION nhận B1, B2, B3 và thứ tự mới; TECHNICAL_ARCHITECTURE sửa dòng "Màu" và phần LUT.
2. FS ghi I5, I8 và mốc của "look cũ".
3. I1 đến I4, I6, I7 xử lý khi viết code, kiểm lại ở phản biện code bằng ảnh thật và shader thật.

## Kiểm lại 2026-12-29

Đối chiếu bản 2 với `look, grade, styles, tables, renderer.ts`. Đo bằng đúng lớp `Renderer` của dự án trong Edge, card Intel Iris Xe; shader và công thức look trong file HTML đã dựng khớp mã nguồn. Chưa đo trên điện thoại, Safari, Firefox.

### Phán quyết: NOT APPROVED

**Engine đạt, không còn lỗi chặn. Chưa duyệt là vì công thức look**: 15 trong 39 look không đúng mô tả của chính nó, mà công thức sắp bị khóa. Thay bằng bộ số cuối mục này thì tôi duyệt, không cần đo lại engine.

| Mục | Kết quả | Căn cứ |
|---|---|---|
| B1 mặt nạ da | Đóng | Giữ 100%: sắc ≤ 0,16°, độ đậm 0,92 đến 1,01. Mặc định: ≤ 5,6°, ≤ 1,22 |
| B2 tách khỏi LUT | Đóng | Mốc da và mọi thanh nằm trong shader; bảng look p95 0,16, lớn nhất 1,45 |
| B3 giảm hạt | Đóng | Vừa khung so với file 4200 px thu nhỏ 2 đến 12 lần: lệch 0 đến 10% (ngưỡng 15%), 5 cặp cỡ và độ thô |
| I1 thứ tự | Đóng | Clarity, nét đứng trước quầng, bloom |
| I2 lưới chấm | Đóng | Đèn 3 đến 200 px: sáng giảm đều khi ra xa, vòng tròn lệch ≤ 13/255, không có chấm |
| I3 đen trắng | Đóng | Giữ da, đổi sắc da và màu hạt đều tắt |
| I4 ép gam | Đóng | Giữ sáng và sắc; thanh độ rực vẫn cắt kênh như đã thống nhất |
| I5, I8 đặc tả | Đóng | FS đã ghi phạm vi M5, ngưỡng da nhạt, mốc look cũ |
| I6 tách look | Đóng về số | Gần nhất 3,21 / 2,32 / 2,49. Nhưng tách bằng cách làm sai màu xám và trắng, xem dưới |
| I7 nhiễu làm tròn | Đóng | Theo tọa độ ảnh. Xem 100% so với file: trung bình 0,0002, lớn nhất 1/255 |

**Đo thêm trên shader thật**
- Đổi mẫu hạt: tương quan lớn nhất 0,004. Cùng mẫu: trùng từng byte. Hạt không có hướng (tương quan 0,12 đến 0,13 ở 0°, 45°, 90°).
- Thanh hạt tối ±100: L\*20 đổi 0,49 đến 2,95 lần, L\*80 đổi 0%. Thanh sáng tương tự ở chiều kia.
- Nét 50: vượt tối đa 3,0 L\* phía sáng, 3,7 phía tối; với tương phản +60 là 3,7 và 4,6. Đạt ≤ 5.
- Tối góc 100 cùng đen phai 60: đen giữ 24/255 ở cả góc và giữa; bậc giữa hai điểm kề ≤ 1, không đảo.
- File 20,7 MP, bật mọi hiệu ứng: dải 512 so với dải 397 lệch tối đa 1/255 ở 0,006% số giá trị. Bước nhảy tại mép dải nằm trong khoảng của các hàng khác. 0,6 giây.

**MINOR, không chặn**
- Đèn rất nhỏ (≤ 3 px trên ảnh 3000 px) không có quầng, vì ảnh bị thu về 640 px trước khi lọc vùng sáng. Đèn 8 px có quầng yếu. Muốn đêm phố đẹp hơn thì lọc vùng sáng ở 1280 px rồi mới thu nhỏ.
- Trên viền mạnh, nét 50 và 100 cho cùng mức vượt vì đã chạm giới hạn; thanh chỉ còn tác dụng ở chi tiết nhạt.

### Xem 39 look trên ảnh thật

Tôi xem 9 ảnh (chó con, Hong Kong đêm, Tokyo, rừng, biển, người phụ nữ, quán ăn, hai con vật). **Chỉ một ảnh có mặt người, nhỏ và đã chỉnh màu sẵn**, nên da mới được kiểm bằng số. Rồi đo sắc Lab của màu xám đi qua look (0 hồng, 45 đỏ cam, 75 đến 90 hổ phách và vàng, 160 lục, 270 lam, 320 tím).

| Look | Mô tả nói | Thực tế, cũ → mới |
|---|---|---|
| Điện ảnh Hong Kong | sáng hổ phách | trắng ngả hồng: 60° → 86° |
| Hổ phách | sáng hổ phách | trắng ngả hồng: 63° → 75°; giữa ngả lam → trung tính |
| Ấm nâu | ấm cả ảnh | **vùng giữa ngả lam**: 266° → 66° |
| Vàng nắng | ấm, vàng cam | tối ngả đỏ mận: 44° → 66°; trắng 73° → 80° |
| Hoàng hôn phim | tối nâu | tối ngả đỏ tím: 45° → 60° |
| U tối | lục rút bớt | tối bị nhuộm lục: 157° → 212°; trắng hồng 61° → 79° |
| Đô thị trầm | lam thép | tối lục, giữa tím: 187°, 294° → 239°, 257° |
| Âm bản cổ điển | sáng ngả hồng | ngả tím: 318° → 2° |
| Pastel Nhật | hồng nhạt | cả ảnh tím nhạt: 314° → 359° |
| Dịu mà tươi | không nói ngả màu | trắng ngả tím, độ đậm 4,4 → 2,4 |
| Ảnh cũ | phai, ngả kem | vùng giữa xanh lục: 165° → 95° |
| Cuộn bình dân | ấm | trắng ngả lục: 109° → 99° |
| Rực rỡ | màu rực đều | tối ngả tím, độ đậm 5,4 → 2,6 |
| Nhật trong trẻo | trong, thoáng | trắng ngả lục bạc hà, độ đậm 5,7 → 3,3 |
| Điện ảnh | sáng cam | trắng vàng kem: 81° → 75° (đổi ít, chủ yếu để còn khác Điện ảnh Hong Kong) |

24 look còn lại đúng tên và mô tả trong phạm vi các ảnh này.

**Bộ số thay thế** (chỉ phần `recipe`, hiệu ứng giữ nguyên). Đã chạy bộ test look của dự án trên bản sao: 11/11 đạt; khác nhóm 3,01, cùng nhóm 2,08, so với film 2,49; da ở 100% Δa\*b\* ≤ 3,97, mặc định 5,84° và 1,24 lần. Các biên này sát ngưỡng, nên phải áp cả 15 cùng lúc, đừng chọn lẻ.

```text
hongkong-cinema: {exposure: -10, contrast: 19, highlights: -15, shadows: -8, fade: 12, white: 10, temp: 4, tint: -10, saturation: 5, lo: [172, 30], hi: [80, 32], mix: {R: [-4, 10, -10], O: [4, 2, 0], Y: [3, -11, 1], G: [1, -8, 0], A: [2, -1, 0], B: [-30, -16, -12], P: [-2, -4, 0], M: [0, -1, 0]}}
amber: {exposure: 5, contrast: 7, highlights: -20, shadows: 5, fade: 7, white: 10, lo: [93, 25], hi: [73, 41], tint: -8, saturation: -2, mix: {R: [-10, 3, 0], O: [-4, -16, 0], Y: [-26, 14, -3], G: [7, -1, 1], A: [0, -27, 0], B: [-10, 1, 0], P: [0, 15, 0], M: [0, 3, 8]}, mid: [358, 2]}
warm-brown: {exposure: 10, contrast: -9, highlights: -20, shadows: 8, fade: 29, white: 15, temp: 7, saturation: -7, lo: [58, 33], hi: [93, 36], tint: 1, mid: [63, 12], mix: {R: [-3, -22, 5], O: [0, 16, 0], Y: [10, -12, -8], G: [-8, 3, -2], A: [-4, 17, -4], B: [-4, -30, -2], P: [1, -1, 3], M: [-1, -1, 2]}}
gold-sun: {exposure: 15, contrast: 13, highlights: -12, shadows: -3, fade: 4, white: 8, temp: 16, saturation: 5, lo: [62, 22], hi: [80, 38], mid: [70, 11], mix: {R: [0, 6, 1], O: [-1, -5, 0], Y: [-8, 2, 0], G: [-6, -8, 1], A: [-3, 0, 0], B: [0, -21, 0], P: [4, -2, -2], M: [-2, 11, -4]}}
sunset-film: {exposure: 2, highlights: -26, shadows: 4, fade: 25, white: 10, temp: 12, tint: 7, lo: [58, 30], hi: [64, 47], mid: [60, 9], mix: {O: [-3, 1, 0], Y: [-1, -11, 0], G: [-25, -19, -4], A: [0, -2, 0], B: [0, -28, -4], P: [-2, 5, 0], M: [-1, 0, -3]}}
moody: {exposure: -30, contrast: 22, highlights: -25, shadows: -12, fade: 15, white: 10, temp: -1, tint: 1, saturation: -19, lo: [208, 26], hi: [78, 28], mix: {R: [2, 4, 1], O: [1, 13, 8], Y: [0, 1, 2], G: [-10, -49, -15], A: [0, 1, 3], B: [-1, 0, 0], P: [-3, 9, 0], M: [0, 12, -1]}}
urban-moody: {exposure: -22, contrast: 12, highlights: -28, shadows: -6, fade: 13, white: 8, temp: -14, saturation: -39, lo: [230, 21], hi: [240, 10], mid: [257, 8], mix: {O: [0, 5, 3], Y: [-1, -35, -4], G: [27, -42, -10], A: [0, -1, 0], P: [1, 0, 0], M: [0, 0, 1]}}
negative-classic: {contrast: 21, highlights: -5, shadows: -12, fade: 8, white: 5, saturation: -3, lo: [172, 31], hi: [2, 20], tint: 2, mid: [26, 10], mix: {R: [2, 10, -8], O: [0, 2, 0], Y: [4, 2, 0], G: [19, -16, -15], A: [1, -1, 0], B: [-9, 1, -5], P: [-3, 0, -2], M: [0, -2, 0]}}
japan-pastel: {exposure: 40, contrast: -23, highlights: -28, shadows: 24, fade: 22, white: 2, temp: 1, tint: 7, saturation: -9, lo: [348, 24], hi: [0, 14], mix: {R: [-8, -12, 10], O: [5, 0, 1], Y: [2, 6, 1], G: [14, -31, 15], A: [10, -7, 0], B: [10, -24, 11], P: [0, 0, 1], M: [0, 22, 8]}}
soft-vivid: {exposure: 5, contrast: -8, highlights: -12, shadows: 8, fade: 3, tint: 2, saturation: 5, hi: [350, 9], mix: {R: [-6, -8, 6], O: [-3, -6, 5], Y: [1, 0, 0], G: [22, 12, 9], B: [9, 12, 8], M: [0, 14, 7]}}
old-photo: {exposure: 5, contrast: -26, highlights: -20, shadows: 10, fade: 57, white: 25, temp: 10, saturation: -30, lo: [62, 42], hi: [92, 45], mid: [99, 10], tint: -1, mix: {R: [-21, -15, 0], Y: [4, -6, 0], G: [7, 1, 0], A: [-1, -1, 1], B: [-11, -37, 0], P: [-1, -5, 0], M: [-1, -8, -1]}}
everyday-roll: {exposure: 10, contrast: 2, highlights: -12, fade: 14, white: 10, temp: 17, tint: -7, saturation: -10, lo: [120, 25], hi: [102, 33], mix: {R: [0, -5, 2], Y: [7, 9, 0], G: [0, 2, 0], A: [1, 8, 0], B: [-8, -27, 0], P: [2, 1, -1], M: [-3, -1, 3]}}
vivid: {contrast: 24, shadows: -18, tint: 3, saturation: 30, lo: [285, 10], mix: {O: [0, -15, 0], Y: [6, 12, 0], G: [14, 25, -12], B: [14, 12, -14], P: [10, 20, -8]}}
japan-clear: {exposure: 35, contrast: -21, highlights: -25, shadows: 25, fade: 29, white: 6, temp: -8, tint: -4, saturation: -12, lo: [202, 22], hi: [118, 12], mix: {R: [0, -1, 0], O: [0, -1, 1], Y: [4, 0, 0], G: [-10, -25, 13], A: [0, 1, 0], B: [-19, -10, 5], P: [0, -45, -11]}}
teal-orange: {exposure: -5, contrast: 13, highlights: -22, shadows: -5, fade: 15, white: 8, saturation: -7, lo: [187, 33], hi: [75, 35], temp: -1, tint: 2, mix: {R: [-1, 0, 0], O: [1, 2, 0], Y: [2, -6, 0], G: [26, -37, -5], A: [-3, -4, -1], B: [-31, -6, 3], P: [-13, 15, 4], M: [-9, -9, 0]}}
```

### Điều kiện để thành APPROVED

1. Áp cả 15 công thức, chạy lại `test/styles.test.ts`, tạo lại ảnh kiểm và cập nhật bảng số đo ở COLOR_ENGINE_DOCUMENTATION.
2. Chỉ khóa công thức sau bước 1.
3. Ghi rõ trong QA: chưa có ảnh chân dung người thật nhiều sắc da, chưa có người thật chấm.

## Kiểm lại lần 2

Ngày 2026-12-29. **Phán quyết: APPROVED.** Ba điều kiện của lần trước đã xong.

| Kiểm | Kết quả |
|---|---|
| Công thức | So từng giá trị trong `styles.ts` với khối chữ ở trên: **15/15 trùng**. 24 look còn lại, hiệu ứng và mô tả của cả 39 look không đổi |
| Khóa | `test/recipes.json` có đủ 39 mã, tính trên công thức và hiệu ứng. Đổi số hay bỏ look đã phát hành thì test hỏng; chế độ `RELEASE` chỉ thêm, không ghi đè |
| Test look, tự chạy lại | 11/11. Khác nhóm 3,01; cùng nhóm 2,08; so với film 2,49. Da 100%: 0,16°, 0,92 đến 1,01, Δa\*b\* 3,97. Mặc định: 5,84°, 1,24 lần, 5,24. Bảng: p95 0,16, lớn nhất 1,45 |
| Bản dựng `r3.html` | Chứa đúng shader hiện tại và các bánh xe màu mới. Shader không đổi từ lần đo trước nên tôi không đo lại engine |
| Mã màu đổi thêm | `isStraight` nay đòi đường cong chạm cả hai đầu: đúng, vì đường thẳng bị cắt đầu vẫn làm đổi màu. Tên look dài bị cắt ở 80 ký tự: không ảnh hưởng màu |
| Tài liệu | Số đo mới và các giới hạn đã ghi ở COLOR_ENGINE_DOCUMENTATION |

**Nhìn 5 bảng ảnh mới:** Điện ảnh Hong Kong hết trắng hồng, Ấm nâu ấm cả vùng giữa, Đô thị trầm ra lam thép, U tối hết nhuộm lục, Âm bản cổ điển ngả hồng thay vì tím. Hai điểm nhẹ, không cần sửa: trên nền tuyết vốn ngả tím, Pastel Nhật và Dịu mà tươi vẫn hơi tím vì ảnh gốc đã vậy; Hoàng hôn phim có trắng màu đào, hợp với "sáng cam".

**Còn lại, không chặn:** biên tách look và biên da sát ngưỡng, nên look mới sau này phải chạy lại toàn bộ phép so. Đốm sáng rất nhỏ chưa có quầng: chấp nhận vì đã ghi rõ. Chưa đo trên điện thoại, Safari, Firefox; chưa có chân dung người thật nhiều sắc da; chưa có người thật chấm. Duyệt này là về kỹ thuật màu, không thay cho phép thử ghép mắt ở M1.
