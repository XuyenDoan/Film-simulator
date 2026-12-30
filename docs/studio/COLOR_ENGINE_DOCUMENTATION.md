# Engine màu

Bản 2, 2026-12-29, viết lại theo [phản biện màu](reviews/PHASE3_COLOUR_REVIEW.md) và khớp với code. Hằng số gốc nằm ở mục "Hằng số và công thức" của bản phản biện đó.

## Thứ tự xử lý

```text
ảnh sRGB 8 bit → tuyến tính
 1 phơi sáng × cân bằng trắng (của người dùng, và của film nếu bật)
 2 clarity rồi nét, trên độ sáng của ảnh sau bước 1
 3 quầng halation, bloom (cộng kiểu screen)
 4 mã hóa sRGB
 5 LUT 3D 33³: chỉ 8 dải màu + look, đã trộn theo độ đậm
 6 giữ da: kéo sắc và độ đậm màu về mốc
 7 bảng 1D 1024 điểm từng kênh: tông, whites, blacks, đen phai, trắng dịu, đường cong
 8 độ rực → Oklab: vibrance, bánh xe, sửa da → ép vừa sRGB (giữ sáng và sắc, giảm độ đậm)
 9 tối góc (tuyến tính, chừa mức đen phai)
10 hạt, rồi nhiễu làm tròn ±0,5/255, ghi 8 bit
```

Mọi bước trừ 5 chạy ở từng điểm ảnh trong shader. **`grade.ts` có đúng các công thức đó bằng TypeScript**, dùng để tạo file `.cube`, vẽ đường cong và kiểm thử; sửa một bên phải sửa cả hai. Bài test "the graphics card and the plain maths agree" so hai bên trên 1024 màu × 10 bộ thông số.

- **Vì sao LUT chỉ giữ dải màu và look:** gom hết vào một bảng 33³ thì giữ da phụ thuộc phơi sáng, phải tạo lại bảng mỗi khung khi kéo, và đường cong dốc sai tới 8 ΔE. Bảng 1D cho sai số ≤ 0,02.
- **Mốc da** là ảnh sau phơi sáng và cân trắng **của người dùng**, không gồm cân trắng của film.
- **Cân trắng của film có sẵn vẫn gộp ở bước 1 như bản cũ**, để look cũ không đổi màu (dời đi làm Gold 200 lệch tới 3,27 ΔE).
- **Ảnh đen trắng** (film đen trắng, look 35, độ rực −100): tắt giữ da, đổi sắc da, màu hạt; nhiễu làm tròn giống nhau ở ba kênh.
- Khi kéo dùng bảng 17³; bảng 33³ tạo theo lát 8 ms và thay vào khi xong. Xuất luôn dùng 33³.

## Look phong cách

Một công thức là một bộ thông số `Look` chạy qua chính các hàm trên, không dùng film nền, gộp thành **một phép đổi màu**. Nhờ vậy:
- Độ đậm 0 trả về đúng ảnh nền; độ đậm trộn toàn bộ look.
- Thanh của người dùng ở mức 0 khi đổi look, và nền ảnh không bị mất.
- Hạt, cỡ hạt, quầng, bloom, tối góc đi kèm look được đặt vào thanh tương ứng cho tới khi người dùng tự chỉnh.

## Da

- **Mặt nạ** (Oklab, tính trên mốc): sắc đủ từ 36 đến 88°, hết ở 14° và 114°; độ đậm 0,003 đến 0,135; độ sáng 0,10 đến 1,00, các mép chuyển mềm. Phủ cả da rất sáng và rất sẫm.
- **Giữ da (0 đến 100):** mốc là màu ngay trước look. Mặc định 50 với look phong cách, 50 với film màu, 0 với film đen trắng và LUT; look lưu từ bản cũ giữ mức 0. (a, b) được trộn về mốc theo `w × (1 − (1 − mức)^1,6)`; độ sáng để look quyết định.
- **Sửa da:** đổi sắc về phía hồng hoặc vàng tối đa ±12°, và sáng tối tối đa ±0,08, theo cùng mặt nạ. Mặc định 0.
- **Giới hạn:** gỗ, cát, tường kem được giữ y như da; cỏ khô 71%, gạch 42%, tường vàng 40%. Da rất nhạt không xét góc sắc mà xét Δa\*b\*: đo được tối đa 3,97 ở mức 100 và 5,32 ở mặc định. App không nhận diện khuôn mặt.

## Bánh xe màu

Trong Oklab: cộng (a, b) theo trọng số vùng. Trọng số tối và sáng là hàm mượt của L, bằng 0 tại L\*50 khi cân bằng ở 0; giữa là phần bù. Không đụng đen tuyệt đối và trắng tuyệt đối để điểm đen không ngả màu quá mức. Kèm sáng từng vùng.

## Đường cong

Hermite đơn điệu (Fritsch và Carlson) qua tối đa 8 điểm, miền 0 đến 255. Kênh Chung áp cho cả ba kênh, sau đó tới từng kênh.

## Hạt

- Lưới nhiễu Gauss nội suy, **ba tầng xoay góc khác nhau** để không lộ ô vuông; cỡ tính theo khung hình nên không phụ thuộc điểm ảnh.
- **Độ thô** dời trọng số từ tầng mịn sang tầng to và làm biên độ thay đổi theo từng cụm.
- **Tối / Giữa / Sáng** nhân biên độ theo độ sáng tại chỗ. **Màu hạt** trộn giữa một hạt chung và ba hạt riêng cho R, G, B.
- **Mẫu (seed)** là số nguyên lưu trong look: cùng số, cùng ảnh.
- Khi nhiều hạt rơi vào một điểm ảnh, biên độ giảm theo số hạt, để ảnh thu nhỏ trông giống file lớn được thu nhỏ.

## Lấy chỗ trắng làm chuẩn

Đọc trung bình 5 × 5 điểm trên bản nhỏ của ảnh gốc, tìm Ấm/lạnh và Lục/hồng làm chỗ đó hết màu, từ chối chỗ cháy hoặc quá tối. Hai thanh tới ±150. **Giới hạn:** ảnh ám rất nặng (ví dụ 230, 160, 90 dưới đèn vàng) không sửa hết được, app báo đã chỉnh hết mức.

## Quầng và bloom

Hai hiệu ứng tách nhau. Halation: đốm đỏ cam quanh vùng sáng, trừ phần tự thân. Bloom: vùng sáng tỏa theo màu của chính nó, trộn kiểu screen. Ảnh được thu nhỏ trước khi mờ rộng để đèn nhỏ không thành lưới chấm.

## Nét và clarity

- **Nét:** mặt nạ mờ trên độ sáng, bước lấy mẫu là giá trị lớn hơn giữa 1 điểm ảnh gốc và 1 điểm ảnh đầu ra; giới hạn mức vượt viền.
- **Clarity:** chênh lệch với bản mờ rộng, mạnh nhất ở vùng giữa, giới hạn để không ra quầng.

## Quản lý màu

- Trình duyệt đổi profile của ảnh vào (kể cả Display P3) về sRGB khi đưa lên GPU; màu ngoài sRGB bị cắt.
- File xuất là sRGB. JPEG không có profile thì app chèn profile sRGB nhỏ.
- Đầu vào 8 bit nên đẩy mạnh vẫn có thể thấy bậc; nhiễu làm tròn giảm bớt.
- Không cam kết màu chuẩn trên màn hình chưa cân màu.

## Số đo của bản này (2026-12-29)

| Việc | Kết quả |
|---|---|
| Ảnh lưu so với tính trực tiếp, 3 film | trung bình 0,10 đến 0,18 ΔE, lớn nhất 1,48 |
| Shader so với TypeScript, 10 bộ thông số | trung bình ≤ 0,30, lớn nhất 1,96 |
| Bảng 33³ của 39 look | p95 0,17, lớn nhất 1,45 |
| Hai look gần nhau nhất | khác nhóm 3,01; cùng nhóm 2,08; so với film 2,49 |
| Da, giữ 100% | sắc ≤ 0,16°, độ đậm 0,92 đến 1,01 |
| Da, mặc định 50% | sắc ≤ 5,84°, độ đậm ≤ 1,24 |

Công thức đã khóa: mỗi look có mã kiểm tra trong `test/recipes.json`, đổi số là test hỏng. Muốn đổi màu một look thì thêm phiên bản mới (`@2`).

Xem 100% so với file lưu: lệch trung bình 0,00, lớn nhất 1/255, đo ở mức phóng màn hình 100, 125, 150, 175, 200 và 300%. Hạt khi vừa khung so với file thu nhỏ: lệch 0 đến 3% với ảnh 3000 đến 6000 điểm, so với lấy trung bình ô. Với ảnh 900 × 600, người nghiệm thu đo nhẹ hơn 10 đến 12% so với cách trình duyệt thu nhỏ; ngưỡng là 15%.

Giới hạn: chấm trắng không gỡ hết ảnh ám rất mạnh (trên khoảng b\* 15); đốm sáng nhỏ hơn khoảng 3 px không có quầng; nét 50 và 100 gần như bằng nhau ở cạnh rất gắt. Chưa thử trên chân dung người thật với nhiều tông da.

Đo trên bảng màu dựng sẵn, và xem bằng mắt trên ảnh thật thuộc phạm vi công cộng. Chưa có người thật chấm.

## Da (bổ sung 2026-12-29)

- **Đều màu da** (`skinEven`): trong Oklab, kéo sắc da lệch về vàng, lục tới 80% đoạn đường về 58°. Phía đỏ (da hồng, môi, má) không đổi. Vật có màu giống da, như gỗ hay tường kem, cũng đổi theo.
- **Hạt trên da**: lớp mịn còn 60%, lớp vừa 35%, lớp thô 15%; ảnh đen trắng chỉ giảm bằng 0,4 mức đó. Việc này luôn bật, không có nút tắt. Look có hạt lưu từ bản đang trên web sẽ thấy ít hạt hơn trên da.
- Film màu bắt đầu với Giữ màu da 50, nên sắc da không còn đúng nguyên bảng màu đo của film. Kéo về 0 để có bảng gốc.
