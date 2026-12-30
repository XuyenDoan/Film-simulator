# Giai đoạn 6: người kiểm thử 2 (trải nghiệm và hình thức)

Ngày 2026-12-29. Người viết là **AI**, không tham gia xây ứng dụng và không đọc báo cáo kiểm thử khác. Bản thử: file dựng sẵn, sha1 `2d3661be…`, mở bằng `file://` trong Edge do Playwright điều khiển. Máy tính bảng và điện thoại là **mô phỏng** (cỡ màn hình, chạm giả lập), không phải máy thật.

## Kết luận lượt đầu: KHÔNG ĐẠT

Bản sau đã được kiểm lại và **ĐẠT**, xem [Kiểm lại](#kiểm-lại) ở cuối.

Còn **1 lỗi nặng** (N1). Không gặp lỗi rất nặng. Phần còn lại ổn định: không tràn ngang, không lỗi JavaScript trong các lượt chạy. Sửa N1 rồi kiểm lại là có thể đạt.

## Lỗi nặng

### N1. "Xem gốc" bị khóa lại, sau đó chọn look hay kéo thanh thì ảnh không đổi

- **Chỗ:** thanh dưới ảnh, mọi cỡ màn hình. Tái hiện ở 1440×900 (chuột) và 390×844 (chạm).
- **Các bước:** mở ảnh, bấm nhanh "Xem gốc" một lần, chọn look khác hoặc bấm "Tăng Sáng" 12 lần.
- **Thấy:** ảnh chụp vùng ảnh trước và sau trùng nhau hoàn toàn, dù look đã được khoanh và Sáng đã là +0,60 EV. Bấm "Xem gốc" lần nữa thì mọi thay đổi mới hiện ra. Không có thông báo nào.
- **File lưu khác ảnh đang thấy:** chọn Tri-X 400, bấm "Xem gốc", bấm Lưu. Màn hình là ảnh màu, file lưu là ảnh đen trắng.
- **Nút cũng khó nhận ra đang bật:** ngay sau khi bấm, khi con trỏ còn trên nút, chữ `#171717` nằm trên nền `#444`, tương phản khoảng **1,8:1**, trông như nút bị tắt. Trong mô phỏng chạm, trạng thái này còn lại sau khi nhấc tay tới lần chạm kế tiếp.
- **Vì sao nặng:** chọn look và chỉnh tay là việc chính. Người dùng dễ nghĩ ứng dụng hỏng, chỉnh quá tay, rồi lưu ra ảnh khác ảnh vừa nhìn.
- **Gợi ý sửa:** tự tắt "Xem gốc" khi đổi look, thông số, khung, hoàn tác hoặc lưu. Khi đang bật, ghi nhãn "Đang xem ảnh gốc" trên ảnh. Giữ nền trắng cho nút đang bật cả khi có con trỏ (`:hover` đang đè lên `[aria-pressed=true]`).

## Lỗi nhỏ

| # | Chỗ và cách gặp | Vì sao đáng sửa | Gợi ý |
|---|---|---|---|
| 1 | Nút đang bật trên thanh dưới ảnh ("So sánh", "100%") cũng còn 1,8:1 khi con trỏ ở trên | Không đọc được trạng thái | Sửa cùng N1 |
| 2 | Từ 1280 px trở lên: thông báo che "Cuộn film", "Vừa khung", "100%" khoảng 4 đến 5 giây. Bấm "100%" qua thông báo chỉ làm thông báo mất, ảnh vẫn 62% | Mất lần bấm đầu | Đặt thông báo cao hơn thanh nút |
| 3 | Thông báo che ô look ở 1000×700, 1024×768, 960×540; che nút Look/Film ở 640×360, 844×390, đúng lúc nó bảo "Chạm một ô" | Che chỗ cần chạm | Đặt trong vùng ảnh |
| 4 | Máy bàn: chọn look đầu tiên thì mục "Vừa dùng" chen vào, nhóm xuống dòng, ô look tụt 34 px (đo ở 1280, 1440, 1920) | Lần bấm kế dễ trúng ô khác | Để sẵn chỗ, hoặc đặt "Vừa dùng" ở cuối |
| 5 | Cửa sổ rộng 821 đến 1000 px nằm ngang: không có nút "Vừa khung", "100%" (thử 1000×700, 960×540, 900×600) | Chỉ còn cách bấm đúp vào ảnh | Hiện mục "Xem ảnh" ở cỡ này |
| 6 | 960×540 (bằng 1920×1080 phóng 200%): ảnh ngang chỉ còn 42% chiều cao, 15% màn hình | Khó xem màu | Dùng bố cục điện thoại ngang cho cửa sổ thấp |
| 7 | Điện thoại ngang: chế độ Film không có lối vào "Kệ film" | Mất một tính năng khi xoay máy | Thêm nút chữ |
| 8 | Hộp lưu: mở "Tùy chọn" ở 360×640, 844×390 thì ô Định dạng, Chất lượng nằm khuất sau hàng nút dưới | Tưởng không có gì mở ra | Tự cuộn tới phần vừa mở |
| 9 | Lưu cuộn trên điện thoại dọc: ô "Xóa vị trí chụp (GPS)" rời khỏi chữ, chữ rơi xuống dòng dưới | Trông thô | Không cho dòng này xuống hàng |
| 10 | 360×640: "Bỏ cuộn" rơi xuống hàng riêng, sát lề trái; nút "Lắp cuộn film" bị cắt mép dưới | Lệch hàng | Thu gọn hàng nút và lề trên |
| 11 | Khi mở cuộn, phím Tab vẫn vào nút "Ảnh tiếp theo" nằm khuất phía sau | Mất dấu tiêu điểm | Ẩn hai nút này khi mở cuộn |
| 12 | Phím L giấu cả cột look, không báo và không có nút để hiện lại | Bấm nhầm thì mất cột | Thêm thông báo hoặc nút |
| 13 | Tên look bị cắt: "Điện ảnh Hong K…", "Chân dung vàng …"; ở 1280 là "Kodachrome … Ko…" | Khó phân biệt | Nới ô, bỏ tên hãng khi thiếu chỗ |
| 14 | Vùng chạm dưới 44 px: nút Look/Film 48×36, số của thanh trượt cao 34, thanh nghiêng khi cắt cao 34, dải màu 31×44 ở điện thoại ngang | Dễ chạm trượt | Tăng vùng chạm, giữ cỡ hình |
| 15 | Chữ: "Sáng" là tên của một thanh, một nhóm và một nút đường cong; nơi ghi "JPG", nơi ghi "JPEG"; "contact sheet", "LUT", "EV", "Rec.709", "cyan", "teal", "moody" không được giải thích | Người mới khó hiểu | Đổi tên nhóm thành "Sáng tối", thống nhất "JPEG", thêm chú thích ngắn |
| 16 | Đưa file `.txt` thường vào thì báo "File .cube không ghi kích thước LUT 3D hợp lệ" (nạp file qua ô chọn ảnh bằng script) | Lạc đề | Nói "Đây không phải ảnh" |

## Kết quả theo cỡ màn hình

"Đạt" nghĩa là không tràn, không đè cố định, dùng được; chưa tính N1, vốn có ở mọi cỡ. Phần trăm là chiều cao ảnh trên chiều cao màn hình.

| Cỡ | Chiều cao ảnh | Kết quả |
|---|---|---|
| 1440×900 | 58% ảnh ngang, 82% ảnh gần vuông | Đạt, nhỏ 2, 4 |
| 1280×720 | 62%, 81% | Đạt, nhỏ 2, 4, 13 |
| 1920×1080 | 78%, 87% | Đạt, nhỏ 4 |
| 700×900 (cửa sổ hẹp) | 48 đến 50% | Đạt |
| 1000×700, 900×600 | 55%, 48% | Đạt, nhỏ 3, 5 |
| 768×1024 dọc | 48% | Đạt |
| 820×1180 dọc | 45% ảnh ngang | Đạt |
| 1024×768 ngang | 59% | Đạt, nhỏ 3 |
| 360×640 | 35% ảnh ngang, 41% ảnh dọc | Đạt, nhỏ 8, 10 |
| 390×844 | 29% ảnh ngang, 44 đến 55% ảnh dọc | Đạt, nhỏ 9 |
| 430×932 | 29% ảnh ngang | Đạt |
| 320×568 (thêm) | 35% ảnh ngang | Đạt |
| 640×360 ngang | 59 đến 69% | Đạt, nhỏ 3, 7 |
| 844×390 ngang | 71% | Đạt, nhỏ 3, 7, 8 |
| 932×430 ngang | 74% | Đạt, nhỏ 7 |

Trên điện thoại dọc, chiều ngang màn hình giới hạn ảnh ngang, không phải do bảng chỉnh chiếm chỗ.

## Đã kiểm và đạt

- **Đường chính:** mở ảnh, chọn look, đổi độ đậm, lưu JPEG: xong, cũng làm được chỉ bằng bàn phím ở 1280×720.
- **Cuộn không đổi số:** 72 lượt vuốt dọc và chéo trên bốn bảng ở 390×844, không thanh nào đổi giá trị. Lăn chuột trên bảng ở máy bàn cũng không đổi.
- **Bàn phím:** viền tiêu điểm thấy rõ ở mọi điểm dừng đã đi qua. Hộp lưu, tất cả look, cắt, giới thiệu đóng bằng Esc và trả tiêu điểm về nút cũ. Kệ film, vùng cắt, chấm điểm trắng dùng được bằng phím.
- **Tương phản:** đo ở bảng chính (mở hết nhóm), hộp lưu, tất cả look, kệ film, cuộn: chữ đạt 4,5:1 (chữ lớn 3:1), trừ nút đang bật ở trên và phần đang bị tắt.
- **Trình đọc màn hình (chỉ xét mã):** nút và ô nhập đang hiện đều có tên; thanh trượt có giá trị bằng chữ; nhóm có trạng thái mở, đóng. Ảnh chính không có mô tả riêng.
- **Phóng 200%** (mô phỏng bằng cửa sổ nhỏ đi một nửa) từ 1440×900 và 1280×720: dùng được, không tràn.
- **Giảm chuyển động:** kệ film đổi cuộn và đóng ngay, không có hoạt cảnh.
- **Lỗi và trống:** ảnh hỏng, file rỗng, JSON hỏng báo rõ và giữ ảnh cũ. Cuộn 3 file có 1 file hỏng vẫn mở 2 ảnh và nêu tên file hỏng. Tìm không thấy có gợi ý. Cuộn trống có hướng dẫn.
- **Mở lại việc dở:** tải lại trang thì có hộp "Mở lại", ảnh và look trở về đúng.
- **Đã mở và xem hình:** bảy thẻ, tất cả look, kệ film, cắt, đường cong, bánh xe, điểm trắng, giới thiệu, lưu thường, lưu đăng mạng, cuộn, lưu cuộn, khung Polaroid và 35mm.

## Nhận xét hình thức (ý kiến)

Trông như công cụ chuyên dụng, không phải bản nháp: nền xám trung tính hợp với chỉnh màu, dải look kiểu phim và vòng khoanh đỏ có cá tính, kệ film làm kỹ. Hai loại chữ dùng nhất quán.

Còn thô ở: thông báo đè lên nút, nút đang bật khó đọc, hộp lưu cuộn lệch hàng, và cột phải máy bàn dài với nhiều thanh giống nhau. Các ô look nhỏ khá giống nhau trên ảnh tối, nên tên look bị cắt càng đáng sửa.

## Chưa kiểm

- Điện thoại, máy tính bảng thật; Safari, Firefox, Chrome Android; bàn phím ảo; tai thỏ.
- Trình đọc màn hình thật (NVDA, VoiceOver, TalkBack).
- Bảng chia sẻ của điện thoại, cuộn đủ 36 ảnh, dừng và thử lại khi lưu cuộn.
- Trạng thái đang mở ảnh: ảnh 48 MP mở trong chưa tới 1 giây nên không chụp kịp.
- Độ đúng của màu, chất lượng file, tốc độ kéo thanh.
- Mất card đồ họa, bộ nhớ đầy, hai trang cùng mở.
- Người thật dùng thử.

## Kiểm lại

Bản mới, sha1 `83105943…`, cùng ngày, cùng người kiểm (AI), cùng cách chạy; cỡ điện thoại vẫn là mô phỏng.

### Kết luận: ĐẠT

N1 đã sửa. Không còn lỗi rất nặng hay nặng nào đang mở. Có 2 lỗi nhỏ mới.

### N1: đã sửa

Thử ở 390×844, 844×390 (chạm) và 1440×900 (chuột):

- Bật "Xem gốc" rồi đổi look, bấm nấc Sáng, hoàn tác, làm lại, đổi khung, đổi kiểu hạt, kéo bánh xe, cắt, về ảnh gốc: lần nào cũng tự tắt và ảnh đổi ngay. Kéo thanh Sáng (thử ở 390×844): tắt ngay khi đang kéo.
- Mở hộp lưu cũng tắt. Chọn Tri-X 400, bật "Xem gốc", lưu: cả ba file ra đen trắng, đúng look đã chọn.
- Nhãn "Đang xem ảnh gốc" hiện trên ảnh. Nút đang bật là chữ đen trên nền trắng, kể cả khi con trỏ còn ở trên.

### Lỗi nhỏ lượt đầu

| # | Kết quả |
|---|---|
| 1 | Đã sửa |
| 2, 3 | Đã sửa: thông báo nằm trọn trong vùng ảnh ở cả 18 cỡ đã thử; bấm "100%" khi có thông báo thì ăn ngay |
| 4 | Đã sửa: ô look không dời ở 1280, 1440, 1920 |
| 5 | Đã sửa ở 1000×700, 900×600 |
| 6 | Đã sửa: ở 960×540 ảnh ngang tăng từ 42% lên 79% chiều cao |
| 7 | Đã sửa: có chữ "Kệ film" ở 844×390, 960×540; bấm mở được kệ ở 844×390 |
| 8 | Đã sửa ở 360×640, 844×390 |
| 9, 10 | Đã sửa ở 360×640 |
| 11 | Đã sửa |
| 12 | Đã sửa: có thông báo cách hiện lại; dưới 1280 px phím L không làm gì |
| 13 | Gần hết: tên look không còn bị cắt; còn "Ektachrome 100 GX" ở 1000 và 1280 px |
| 14 | Một phần: nút Look/Film cao 42, số của thanh trượt vẫn cao 34 |
| 15 | Một phần: đã có "Sáng tối", "JPEG", "tờ ảnh"; "EV" và "LUT" chưa giải thích |
| 16 | Đã sửa: "note.txt không phải ảnh, cũng không phải look hay LUT." |

### Lỗi nhỏ mới

| # | Chỗ và cách gặp | Vì sao đáng sửa | Gợi ý |
|---|---|---|---|
| M1 | Bấm nút + của "Sáng" rồi bấm "Xem gốc" trong khoảng nửa giây: ảnh gốc hiện ra rồi tự tắt. Gặp ở 1440×900 và 390×844 khi cách 0 đến 450 ms, không gặp từ 700 ms. Dùng phím mũi tên hoặc kéo chuột thì không gặp | Chỉnh xong xem lại ngay là thao tác tự nhiên, nút như bị hụt. Bấm lại là được | Ghi thay đổi đang chờ trước khi bật "Xem gốc" |
| M2 | 320×568: bảy tên thẻ dưới đáy sát nhau, gần như không còn khoảng cách, từ khi "Sáng" thành "Sáng tối" | Khó đọc trên máy rất nhỏ | Giảm cỡ chữ hoặc cho cuộn ngang ở cỡ này |

Bật cùng lúc "So sánh" và "Xem gốc" thì hai nửa ảnh giống nhau. Có nhãn báo nên không tính là lỗi.

### Phóng to và đặt ảnh

- Chuột ở 1440×900, 960×540, 900×600, 1280×720, với mật độ điểm ảnh 1, 2, 1,25 và 1,5: bấm đúp tới 100%, kéo ảnh, lăn phóng tới tối đa rồi thu về, xem gốc và so sánh khi đang phóng, đổi cỡ cửa sổ khi đang phóng. Ảnh luôn nằm đúng chỗ, về vừa khung đúng tỉ lệ.
- Chạm ở 390×844: chụm hai ngón phóng, xoay ngang rồi xoay lại, chụm thu về: đúng.
- Đã đi lại toàn bộ hộp và trình chỉnh ở 844×390, 360×640, 960×540, 900×600: không thấy tràn hay đè mới. Không có lỗi JavaScript.

### Chưa kiểm lại

Các mục ở "Chưa kiểm" phía trên vẫn chưa kiểm. Lượt này không chạy lại 72 lượt vuốt, đường chỉ dùng bàn phím, giảm chuyển động và mở lại việc dở.
