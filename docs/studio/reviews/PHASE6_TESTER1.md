# Kiểm thử độc lập, Người 1: chức năng và kỹ thuật

Người kiểm: một AI (Claude), không tham gia làm ứng dụng, không đọc báo cáo khác trong thư mục này. Ngày 2026-12-29.

Bản kiểm: `app.html`, sha1 `2d3661be741f9cf664397212f5b97374fa2024b1`, mở bằng `file://` trong Edge không cửa sổ, Windows 10, card Intel Iris Xe. Ảnh mẫu miền công cộng và ảnh dựng.

## Kết luận lần 1: KHÔNG ĐẠT (bản sửa: ĐẠT, xem mục "Kiểm lại" ở cuối)

Còn **1 lỗi nặng** (N1). Không gặp lỗi rất nặng. Phần lõi vững: file lưu đúng màu, đúng cỡ, sạch vị trí chụp, cả cuộn khớp với ảnh làm lẻ từng điểm ảnh. Sửa N1 rồi kiểm lại là có thể xét đạt.

## Lỗi

Trừ chỗ ghi khác, mọi lỗi dưới đây đã tái hiện ít nhất hai lần.

### N1 (nặng): xem 100% không đúng từng điểm ảnh, ảnh mềm hơn file lưu

- **Bước:** mở ảnh lớn hơn khung xem, bấm `100%`, lưu PNG, so ảnh trên màn hình với đúng vùng đó trong file.
- **Mong đợi (M6, M7):** trung bình ≤ 1/255, lớn nhất ≤ 2/255.
- **Thực tế:** chỉ khớp (0, lớn nhất 1) khi cỡ ảnh và cỡ khung xem cùng chẵn hoặc cùng lẻ theo cả hai chiều. Ở 12 tổ hợp đã thử có hạt, 3 khớp, 9 lệch trung bình 4,5 đến 5,5, lớn nhất tới 42. Trên ảnh thật, tắt hết hiệu ứng:

| Ảnh | Cửa sổ | Lệch trung bình / lớn nhất | Độ gắt của viền, màn hình / file |
|---|---|---|---|
| hk | 1300 × 851 | 0 / 0 | 58,7 / 58,7 |
| hk | 1300 × 850 | 6,7 / 156 | 43,1 / 58,7 |
| hk | 1301 × 850 | 9,4 / 165 | 31,5 / 58,7 |
| forest | 1301 × 850 | 17,8 / 214 | 46,0 / 104,6 |

- Kéo ảnh sang chỗ khác vẫn lệch. Màn hình phóng 125%, 150%, 200%, 300% cũng bị ở phần lớn tổ hợp: họa tiết mịn có độ lệch chuẩn 37,7 trong file chỉ còn 9 đến 20 trên màn hình.
- **Nguyên nhân (suy từ số đo và đọc mã):** góc ảnh rơi vào nửa điểm ảnh, vì hàm `place()` không làm tròn vị trí về điểm ảnh thật; ảnh bị nội suy.
- **Vì sao xếp nặng:** 100% là chỗ duy nhất để xét nét và hạt. Người dùng thấy ảnh mềm tới một nửa so với thật, dễ tăng nét quá tay, và chỉ cần đổi cỡ cửa sổ 1 điểm là ảnh đổi vẻ. Tiêu chí bắt buộc trượt ở phần lớn cỡ cửa sổ.

### Lỗi nhỏ

| # | Bước và kết quả | Mong đợi |
|---|---|---|
| n1 | **Tải lại trang trong khoảng 0,5 giây sau khi sửa, rồi bấm Mở lại: mất lần sửa cuối.** Thử ở 0, 150, 300, 450 ms: mất cả; 700 ms: còn. Gồm cả phần cắt và lệnh hoàn tác. Đóng hẳn tab thì không mất. `localStorage` có giá trị đúng nhưng bị bản nháp cũ ghi đè | M11: còn đủ thông số và phần cắt |
| n2 | **Gõ số vào thanh trượt rồi Enter: số được nhận nhưng ô gõ mở lại ngay**, Ctrl+Z liền sau đó không hoàn tác. Phải bấm Tab hoặc bấm ra ngoài. Bị ở cả ba thanh đã thử | Ô đóng lại |
| n3 | **Tên file sai ảnh:** đang mở ảnh B rất lớn (96 triệu điểm) thì bấm lưu ảnh A dạng PNG 24 triệu điểm. File chứa ảnh A nhưng mang tên B. 3 trong 5 lần, bằng lệnh bấm nhanh hơn tay người; bấm ở tốc độ gần người dùng thì không gặp | Tên của A |
| n4 | **Chấm trắng không đủ sức với ảnh ám mạnh.** Ám b\* tới khoảng 15 thì sạch (trong ±1). Xám (170, 140, 110) còn b\* 4,4; (220, 190, 150) còn 6,4; (150, 165, 140) còn a\* −1,7, b\* 1,2. Thanh đã chạm mức ±150. Có thông báo khi còn lệch trên 3 | M0: a\*, b\* trong ±1. Nên sửa, hoặc ghi rõ giới hạn |
| n5 | **Hạt ở chế độ vừa khung đậm hơn file thu nhỏ quá 15% với ảnh nhỏ.** Hạt cỡ mặc định: ảnh 1500 × 1000 đậm hơn 20%, 900 × 600 hơn 33% (thu nhỏ bằng trung bình diện tích). Từ 3000 × 2000 trở lên đạt với cách này (2 đến 12%); với cách thu nhỏ của trình duyệt thì 10 đến 22% | M6: chênh ≤ 15% |
| n6 | **"Về ảnh gốc" báo "Đã về ảnh gốc" nhưng phần cắt và khung vẫn còn.** Ctrl+Z cũng không hoàn tác được phần cắt và khung | Bỏ cả hai, hoặc nói rõ là chỉ về màu gốc |
| n7 | **Trình duyệt không cho giữ cuộn:** câu cảnh báo "Hãy lưu ảnh trước khi đóng trang" bị câu "Cuộn film có 2 kiểu" thay ngay, người dùng khó kịp đọc | Cảnh báo còn đủ lâu |
| n8 | File `.json` rỗng, hoặc chứa danh sách, bị báo là "File .cube không ghi kích thước LUT 3D hợp lệ" | Báo file .json hỏng |
| n9 | Ảnh dẹt hơn khoảng 90 : 1 (14000 × 40): ảnh nhỏ trong dãy look không cập nhật, có lỗi trong bảng điều khiển. Ảnh vẫn mở và lưu được | Có ảnh nhỏ, không lỗi |
| n10 | Ảnh cực hẹp và cao (rộng 2, 8 hoặc 20, cao từ 5000 điểm): nút đứng ở "Đang tạo file…", không ra file (chờ 6 giây; một lần chờ 60 giây). Đóng hộp được. Rộng từ 40 điểm thì lưu được | Ra file hoặc báo lỗi |
| n11 | Độ đậm 0% với film có sẵn vẫn còn hạt (Tri-X: xám 128 thành 116 đến 142). Look phong cách thì sạch. Chạy hai lần trên hai ảnh. Đọc mã thấy đây là chủ ý | Nên nói rõ trên giao diện |

## Kết quả theo tính năng

| Tính năng | Kết quả | Đã chạy |
|---|---|---|
| Không chỉnh gì | Đạt | File lưu trùng ảnh gốc từng điểm |
| M0 sửa nền | Đạt một phần | Sáng, ấm lạnh, sắc đổi điểm ảnh thật; đổi look không mất. Xem n4 |
| M1 look | Đạt phần đã đo | Đủ 92 look và film, không cặp nào trùng; độ đậm tăng đều qua 5 mức ở 5 look. Không đo lại ΔE sau cân sáng |
| M2 da | Đạt phần đã đo | Giữ da, sửa da đều đổi điểm ảnh, đặt lại đúng. Không đo ngưỡng góc sắc |
| M3 bánh xe | Đạt phần đã đo | Ba vùng, độ sáng, cân bằng, bấm đúp để về 0 |
| M4 whites, blacks, vibrance | Đạt phần đã đo | Có tác dụng, đặt lại đúng |
| M5 đường cong | Đạt phần đã đo | Kéo chuột 4 kênh, mỗi kênh màu chỉ đổi đúng kênh của nó; `.cube` xuất rồi nhập lại lệch trung bình 0,1/255, lớn nhất 3 |
| M6 hạt | **Không đạt** | Bật tắt, độ hạt, cỡ, thô, màu, ba vùng đều thật; cùng mẫu trùng từng byte; đổi mẫu tương quan 0,002; thanh vùng tối không đụng vùng sáng. Trượt vì N1, n5 |
| M7 nét, clarity, vignette, bloom | **Không đạt** | Có tác dụng, ở 0 không đổi; nét 50 vượt viền 3,4 L\*. Trượt vì N1 |
| M8 chép dán, lịch sử, ngẫu nhiên | Đạt | Dán vào cuộn 5 ảnh giữ sáng riêng và phần cắt; hoàn tác được |
| M9 xuất | Đạt | Xem phần dưới |
| M10 điện thoại | Đạt phần đã đo | Giả lập: vuốt dọc không đổi giá trị, vuốt ngang có đổi; nút từng nấc và gõ số chạy (trừ n2) |
| M11 mở lại | Đạt một phần | Ảnh đơn và cuộn 36 ảnh mở lại đủ, trừ n1. Dự án mở lại trùng từng điểm |
| M12, M13 | Đạt phần đã đo | 2 chạm tới một look Nhật; 4 chạm tới khi lưu, không tính bảng chọn file |

**36 thanh trượt** đều đổi điểm ảnh của file lưu. Đặt lại từng thanh trở về đúng file cũ (lệch 0), trừ thanh độ đậm không thử nút đặt lại. "Giữ màu da" không có tác dụng khi chưa chọn look, đúng thiết kế. Tám dải màu đều có tác dụng.

**Hoàn tác, làm lại:** 47 bước trộn (kéo, gõ, look, hạt, đường cong, ngẫu nhiên, dán, đặt lại): 0 bước sai cả hai chiều, về đúng ảnh gốc; bấm dồn 30 lần mỗi chiều vẫn đúng.

**Trước, sau:** "Xem gốc" trùng ảnh gốc; vạch so sánh đúng cả hai bên.

**Xuất:**

- Hướng ảnh 1 đến 8, hai kiểu ghi byte: 16/16 đúng, thẻ hướng về 1.
- Mặc định xóa vị trí; không còn ảnh thu nhỏ, số máy hay ghi chú riêng của máy. Chọn giữ thì tọa độ đúng. Cuộn film cũng vậy. EXIF hỏng ba kiểu vẫn mở và lưu được.
- JPEG có profile sRGB. Ảnh Display P3 đổi về sRGB lệch tối đa 1/255. PNG, WebP không mang EXIF.
- Chất lượng 100 đến 75 cho dung lượng giảm dần. Cỡ 3:4, 4:5, vuông, 9:16, có hoặc không viền đều đúng; ảnh nhỏ hơn thì không phóng to và giao diện ghi đúng cỡ thật.

**Cuộn film:** 5 ảnh khác phần cắt, góc nghiêng, sáng và màu: 5/5 file trùng từng điểm với ảnh làm lẻ. 36 ảnh, ép 1 ảnh lỗi: ra 35 file trong 12,7 giây, nêu đúng tên, thử lại riêng được. Dừng giữa chừng dừng thật.

**File lạ:** xám, xám 8 bit PNG, PNG 16 bit, CMYK, GIF, BMP, AVIF, WebP, sai đuôi, không đuôi, 1 × 1, 8000 × 3 đều mở đúng. Rỗng, cụt, TIFF, HEIC, RAW rỗng, 160 triệu điểm đều bị từ chối bằng câu rõ ràng. Ảnh 96 triệu điểm mở 1,1 giây, lưu JPEG 2,1 giây. PNG trong suốt thành nền đen, không báo trước. 13 file look và dự án, 10 file `.cube` hỏng hoặc lạ không làm treo; giá trị ngoài mức bị ép về giới hạn.

**Khác:** bấm dồn 250 lượt, thả 5 ảnh liên tiếp (ảnh cuối thắng), đổi ảnh khi đang kéo thanh trượt, bộ nhớ bị chặn hoặc đầy, mất mạng đều ổn. Không có yêu cầu mạng nào. Lỗi bảng điều khiển duy nhất do ứng dụng gây ra là n9.

## Không kiểm

- Điện thoại thật, Safari, Firefox, Chrome; thao tác chụm; bảng chia sẻ của iPhone.
- Ngưỡng ΔE của M1, góc sắc da M2, trục xám M3, M4, vệt vignette, mép dải xuất.
- Tốc độ kéo 50 ms, bộ nhớ thật khi lưu 36 ảnh lớn, file RAW thật.
- Hai trang mở cùng lúc, mất card đồ họa, look lưu từ bản cũ: có trong kiểm thử tự động của dự án, tôi không chạy lại.
- Ghép mắt với người thật.

## Cách làm

Bấm và kéo bằng `playwright-core`; phần lớn thanh trượt được đặt giá trị bằng lệnh rồi phát sự kiện như trình duyệt, một số kéo bằng chuột thật. Điểm ảnh đọc từ PNG đã lưu và ảnh chụp màn hình. Lỗi lưu của 1 ảnh trong cuộn và bộ nhớ bị chặn là giả lập bằng cách thay hàm của trình duyệt.

## Kiểm lại: ĐẠT

Cùng ngày, cùng người kiểm (AI). Bản `app2.html`, sha1 `83105943d1cd80ef673fb5ad8f1ad938e9365912`. Không còn lỗi rất nặng hay nặng. Còn hai điểm nhỏ (n4, n12), không cản việc phát hành.

### N1: đã sửa

Edge mở với `--force-device-scale-factor` ở 100, 125, 150, 175, 200, 300%, hai cỡ cửa sổ mỗi mức, ba cỡ ảnh, có hạt, lúc mới bấm 100% và sau khi kéo: **60 lần so, ảnh khớp file, lớn nhất 1/255**. Riêng 175% (một cỡ cửa sổ), 200% và 300% có hàng điểm cuối của khung xem khác file; ở 200% tôi định vị được đúng một hàng, sát thanh nút bên dưới, có vẻ bị thanh nút che. Không ảnh hưởng việc xét nét. Đổi cỡ cửa sổ bốn lần khi đang xem 100% vẫn khớp.

**Về lời giải thích "Playwright giả lập làm tròn khung":** đúng theo số đo của tôi. Với `deviceScaleFactor` giả lập, ảnh nhỏ hơn khung vẫn lệch nhiều. Ở 125%, dịch vùng so một điểm ảnh thì độ lệch từ 46 còn 0,2 đến 0,3; ở 200% dịch một điểm chỉ giảm còn một nửa, tức ảnh nằm ở nửa điểm. Cùng ảnh đó, khi ép tỉ lệ thật thì khớp hoàn toàn, kể cả ở vị trí lẻ. Đây là lỗi của cách đo, không phải của ứng dụng. Điện thoại thật vẫn chưa kiểm.

### Lỗi nhỏ

| # | Kết quả |
|---|---|
| n1 | Đã sửa. 24/24 lần tải lại hoặc rời trang ở 0 đến 450 ms sau khi sửa, hoàn tác, cắt, bấm nấc: còn đủ. Cuộn film 3/3 |
| n2 | Đã sửa trên cả ba thanh; Ctrl+Z liền sau đó chạy |
| n3 | Đã sửa. 3/3 lần ra file đều mang đúng tên A; 2 lần còn lại việc lưu bị dừng vì ảnh mới đã mở |
| n4 | **Không sửa, chấp nhận thu hẹp M0** vì giới hạn đã ghi ra và có nút thật để chỉnh tiếp. Câu mới trong đặc tả chưa đúng hẳn: xám ám lục (150, 165, 140) còn a\* −1,7, thanh sắc đã hết mức, mà app không báo, vì chỉ báo khi còn lệch trên 3. Nên hạ mức báo, hoặc ghi thêm giới hạn cho ám lục |
| n5 | Đã sửa. 7 cỡ ảnh × 4 kiểu hạt, so với trung bình diện tích: 1,00 đến 1,12 lần, mức cho phép 1,15. Cao nhất ở ảnh 900 × 600. File xuất cạnh dài 1080: 1,01 và 1,08 lần |
| n6 | Đã sửa bằng tên và câu báo rõ. Cắt và khung vẫn không hoàn tác được bằng Ctrl+Z |
| n7, n8 | Đã sửa |
| n9 | Đã sửa, ảnh nhỏ có cập nhật, không còn lỗi |
| n10 | Đã sửa, 6/6 file ra trong dưới 1 giây |
| n11 | Đã sửa bằng một dòng trong phần mô tả look |

### Lỗi mới

**n12 (nhỏ), do bản sửa gây ra:** khi trình duyệt chặn `localStorage` nhưng vẫn cho `IndexedDB`, mở lại trang rồi bấm **Bỏ** ở ô "Ảnh đang chỉnh dở": có lỗi trong bảng điều khiển, ảnh dở không bị xóa và lần sau lại hiện. Tái hiện 2/2; bản cũ không bị (2/2). Nguyên nhân đọc trong mã: `dropDraft` gọi `localStorage.removeItem` không có bắt lỗi. Trường hợp hiếm và là giả lập.

Ghi nhận, có từ bản cũ: ảnh có cạnh dài hơn khoảng 8200 điểm, lưu không chỉnh gì, có vài hàng hoặc cột lệch tới 13/255 ở chỗ chuyển gắt. Ảnh 24 triệu điểm: 0 lệch.

### Phần đổi cách đặt ảnh, đã tìm lỗi mới

- **Phóng, kéo:** ở 100, 125, 150%, 180 vị trí lăn chuột đều nằm đúng điểm ảnh; kéo tới được cả góc trên trái và góc dưới phải; bấm đúp phóng đúng chỗ. Chụm hai ngón (giả lập) chạy.
- **Vạch so sánh:** ở 100 và 125%, vừa khung và 100%, trái là gốc, phải là ảnh đã chỉnh, ranh giới đúng vạch. So với look trước cũng đúng.
- **Khung ảnh:** ba kiểu, ở 100 và 125%, ôm sát ảnh, không hở. Trên màn hình viền ngoài cùng của ảnh, dày 1 điểm, bị khung đè mờ; file không bị.
- **Chấm trắng:** 12 ô, chấm sát góc ô, lấy đúng ô cả 12.
- **Cắt:** đúng cỡ, đúng vị trí.
- **"Xem gốc":** tự tắt khi đổi look, kéo thanh hoặc hoàn tác; lưu khi đang xem gốc vẫn ra ảnh đã chỉnh.
- **Chạy lại:** hoàn tác 47 bước, 0 sai; cuộn 5 ảnh trùng từng điểm với ảnh làm lẻ; vị trí chụp bị xóa mặc định; look, dự án, LUT và file hỏng như lần 1. Không có yêu cầu mạng.

Chưa kiểm ở lần này: bố cục cửa sổ thấp và câu chữ mới (phần của Người 2), cuộn 36 ảnh, hướng ảnh 1 đến 8, Display P3. Các mục "Không kiểm" ở trên vẫn giữ nguyên.
