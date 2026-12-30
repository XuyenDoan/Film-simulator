# Nghiệm thu cuối, phase 8

# Vòng 2: ĐẠT

Ngày 2026-12-30. Người nghiệm thu là **AI**, cùng người vòng 1. Bản kiểm: sha1 `793be0f2…`; tự build lại từ cây làm việc ra đúng mã này. ĐẠT nghĩa là đủ tốt để chủ dự án quyết định đưa lên web, **không** có nghĩa là đã thử trên điện thoại thật hay với người thật.

Ba lỗi nặng đã hết. Không còn lỗi rất nặng hay nặng được biết. Có hai điểm vừa mới, không chặn; nên sửa S1 và S2 ở lần cập nhật gần nhất.

## Từng mục của vòng 1

| # | Kết quả | Cách kiểm (bước riêng, ngoài test có sẵn) |
|---|---|---|
| A1 | Đã sửa | Chọn xóa ở hộp ảnh lẻ rồi lưu cuộn, và chọn thẳng ở hộp cuộn: cả hai file không còn tên máy, tác giả, ngày. Bỏ chọn thì có lại, GPS vẫn bị xóa. Tờ ảnh cả cuộn không ghi ngày |
| A2 | Đã sửa | Có cuộn, chỉnh ảnh lẻ, tải lại: app mời ảnh lẻ, có nút xem cuộn. Bỏ một cái thì cái kia hiện ra; tải lại vẫn còn; mở được, đúng số đã chỉnh. Mở cuộn trước rồi quay lại lấy ảnh lẻ cũng được |
| A3 | Đã sửa | Cuộn tạo bằng bản `main`: mở lần một lệch lớn nhất 2/255 so với file bản cũ; tải lại mở lần hai trùng hoàn toàn với lần một. Hoàn tác không đổi màu da. Xem S2 |
| V1 | Đã sửa | Ảnh `zz-mine` cộng 36 ảnh: ảnh đang mở còn trong cuộn, còn trên sân khấu, Sáng vẫn +0,70 |
| V2 | Đã sửa | Ảnh cắt 9:16 hiện đúng 9:16 trong cuộn, cả sau khi tải lại |
| V3 | Đã sửa | Số test chạy lại khớp; mã build của hai người kiểm thử khớp báo cáo của họ |
| N1 | Đã sửa phần đã báo | Chỉnh thêm thì nút biến mất. Còn hai trường hợp nhỏ, xem S3 |
| N2 | Đã sửa | Test có sẵn, và đọc code |
| N3 | Đã sửa | Đọc code: có câu riêng cho cuộn |
| N4 | Đã sửa | Nút Thêm ảnh đang mở vào cuộn, xem dưới |
| Repo | Đã sửa | Báo cáo chân dung không còn trong danh sách sẽ commit; link cá nhân đã bỏ; có toàn văn OFL. Không thấy thông tin riêng trong các file mới |
| Tài liệu | Còn một chỗ | `STYLE_LIBRARY.md` **dòng 51**: "Nhóm Nên thử, mở đầu (8)". Danh sách trong app có 10, dòng này thiếu Chân dung Hàn và Dịu mà tươi |

## Thử kỹ phần mới

- **Thêm ảnh vào cuộn đang có** (cuộn: Sáng +0,40, Ấm +20 cho cả cuộn, một ảnh có sáng riêng -0,25; ảnh lẻ: Sáng +0,70, Ấm -10, cắt vuông): file của các ảnh cũ **trùng từng byte** trước và sau. Ảnh mới có cùng cỡ và cùng trung bình màu như khi lưu lẻ.
- **Hoàn tác sau khi thêm:** lùi hết rồi làm lại hết, cả ba file trùng từng byte. Tải lại trang, mở lại cuộn: cũng trùng.
- **Bấm Cắt rồi thêm vào cuộn ngay:** hộp cắt không mở lạc sang ảnh khác, cuộn đúng 3 ảnh.
- **Màn hình 360 × 560, 844 × 390, 768 × 1024:** ô mời mở lại có ba nút vẫn nằm trọn trong vùng ảnh, nút cao 44 px.
- Không có lỗi JavaScript trong các lượt này.

## Còn lại, không chặn

| # | Mức | Chỗ | Vấn đề | Tái hiện | Cách sửa |
|---|---|---|---|---|---|
| S1 | Vừa | `main.ts`, `loadRoll` (`++rollTurn`) và nút `#rollJoin` | Bấm Thêm ảnh, chọn 5 ảnh, rồi bấm Thêm ảnh đang mở vào cuộn khi app còn đang đọc: **cả 5 ảnh vừa chọn bị bỏ**, không báo. Cuộn chỉ có 3 ảnh. Ảnh gốc còn nguyên, chọn lại được. Ảnh lớn đọc lâu nên dễ gặp hơn | Có | Khóa nút khi đang đọc ảnh, hoặc cho hai lượt nối nhau |
| S2 | Vừa | `store.ts`, `loadLook` | Người từng dùng bản cũ: Giữ màu da 0 được coi là chỉnh tay, nên **mọi look mới họ thử cũng ở mức 0**, không phải 50. App báo "Chỉnh tay của bạn vẫn đi theo" dù họ chưa chỉnh gì. Tính trên hai màu da mẫu, look khác bản chuẩn: Chân dung Hàn 1,5 ΔE, look ở giữa bảng 2,6, Phim phẳng 6,9. Bấm **Bỏ chỉnh tay** một lần là hết | Có | Chỉ giữ 0 cho look đang dở; khi người dùng chọn look hay film khác thì lấy mức của look đó |
| S3 | Nhỏ | `main.ts`, `commit` và `travel` | (a) Về màu gốc, bấm Ctrl+Z, rồi bấm Hoàn tác còn trên câu báo: lùi thêm một bước nữa. (b) Xóa một look đã lưu rồi chạm một thanh: nút Hoàn tác của việc xóa biến mất sớm, không lấy lại look được | Có, cả hai | (a) `travel` cũng ẩn nút. (b) Chỉ ẩn nút gắn với bước chỉnh màu |
| S4 | Nhỏ | `main.ts:603-606` | Đang thêm ảnh lẻ vào cuộn mà chạm một ảnh khác trong cuộn: ảnh vẫn vào cuộn nhưng mất ánh sáng đã chỉnh (+0,70 thành 0). Phần cắt cũng vậy, chỉ đọc code. Khoảng hở ngắn | Có, bấm bằng lệnh | Ghi lại ánh sáng và phần cắt ngay khi bấm |

Chủ dự án sẽ gặp S2 nếu trình duyệt đó từng chỉnh bằng bản cũ: khi thử look mới lần đầu, hãy bấm **Bỏ chỉnh tay**, hoặc kéo Giữ màu da về 50, rồi mới đánh giá màu da.

## Test tự động, tôi chạy lại

Engine 33, trình duyệt 65 (chạy từng phần tư), bố cục 8 cỡ, máy chủ: đều qua.

## Vẫn chưa kiểm

Như mục "Chưa kiểm, cần người thật" của vòng 1: iPhone và Android thật, Safari, Firefox, NEF thật, da rất sậm và rất trắng, trình đọc màn hình, và người thật. Nên thử ít nhất trên điện thoại của chủ dự án ngay sau khi lên web: mở ảnh, chỉnh, lưu, chuyển app rồi quay lại.

---

# Vòng 1

## Kết luận: KHÔNG ĐẠT

Ngày 2026-12-30. Người nghiệm thu là **AI**, không tham gia viết app. Bản kiểm: sha1 `48e98416…`; tự build lại từ cây làm việc ra đúng mã này.

Không có lỗi rất nặng. Có ba lỗi nặng, đều nhỏ về mã và đều tái hiện được:

1. Đã chọn xóa tên máy và ngày chụp, nhưng lưu cuộn thì file vẫn còn đủ.
2. Từng có cuộn rồi chỉnh một ảnh lẻ: tải lại trang thì app mời mở cuộn, không nhắc tới ảnh đang chỉnh.
3. Look và cuộn đang dùng ở bản web hiện nay tự đổi màu da sau khi tải lại hoặc hoàn tác.

Sửa ba mục này và mục V1, thêm test cho từng mục, rồi chỉ cần kiểm lại phần đó.

## Rất nặng

Không tìm thấy.

## Nặng

### A1. "Xóa cả tên máy, ngày chụp, thông số" không có tác dụng khi lưu cuộn

- **Chỗ:** `src/ui/main.ts:741` (chỉ xét ô GPS, không xét `choiceNow.noInfo`); `src/ui/main.ts:712` và hộp `rollBox` trong `src/ui/index.html` không có ô này.
- **Các bước:** mở ảnh có EXIF; Lưu ảnh, tích ô xóa thông tin, lưu. Vào Nhiều ảnh, thêm một ảnh khác, lưu cả cuộn dạng JPEG.
- **Kết quả:** file lẻ sạch. Cả hai file của cuộn còn tên máy, tên tác giả và ngày chụp. Hộp lưu cuộn không báo gì. Lựa chọn này được app nhớ, nên người dùng có lý do tin là vẫn còn hiệu lực. Ảnh lẻ vừa đưa vào cuộn cũng mất luôn cách xóa.
- **GPS:** bị xóa đúng ở cả hai đường lưu.
- **Cách sửa:** thêm ô vào hộp lưu cuộn, dùng chung lựa chọn, gọi `repick` khi đổi, và truyền `null` thay cho `exif`.

### A2. Bản nháp ảnh lẻ bị cuộn cũ che mất

- **Chỗ:** `src/ui/main.ts:526` (`leaving`) và `:554` (`rollMeta` luôn ghi giờ hiện tại); lời mời chọn mục mới hơn ở `:581`.
- **Các bước:** mở 2 ảnh thành cuộn; Về ảnh; mở một ảnh lẻ; chọn film, chỉnh sáng; đợi 2,5 giây; tải lại trang, hoặc đóng rồi mở lại.
- **Kết quả:** app mời "Cuộn film đang dở", không nhắc ảnh lẻ. Mỗi lần rời trang, bản chép nhanh của cuộn được đóng dấu giờ mới, dù cuộn không đổi. Bấm Bỏ cuộn rồi tải lại **lần nữa** mới thấy ảnh lẻ. Nếu mở ảnh khác trước đó thì bản nháp bị ghi đè, mất hẳn phần chỉnh.
- **Đối chứng:** chặn riêng bản chép nhanh của cuộn thì app mời đúng ảnh lẻ. Vậy lỗi do phần mới thêm.
- **Trái với:** M11 trong đặc tả, "Tải lại trang: còn ảnh, phần cắt và thông số".
- **Cách sửa:** chỉ chép nhanh cuộn khi ảnh đang mở thuộc cuộn, hoặc giữ giờ của lần đổi cuối. Nên mời cả hai khi có cả hai.

### A3. Look và cuộn đang dở từ bản web cũ đổi màu da

- **Chỗ:** `src/ui/store.ts`, `loadLook`: để `skin` là 0 nhưng bỏ `skin` khỏi `own`. Lần đọc sau, `sanitize` (`src/engine/look.ts`, vòng `for (const k of FOLLOW)`) thấy không thuộc `own` nên đặt thành 50.
- **Các bước:** ở bản `main`, tạo cuộn 3 ảnh với Kodak Gold 200, tắt hạt. Mở bản mới, mở lại cuộn: đúng màu, lệch lớn nhất 2/255 so với file bản cũ. Tải lại trang, mở lại cuộn lần nữa.
- **Kết quả:** Giữ màu da nhảy từ 0 lên 50. Trên ảnh phố không có người, lệch tới 38/255 ở màu giống da. Tính trên hai màu da mẫu, Gold 200 lệch khoảng 6 ΔE, Portra 400 và Velvia 50 khoảng 3 ΔE.
- Cũng bị khi: đổi một thanh rồi Hoàn tác; hoặc bấm Lưu look lúc đang ở trạng thái này (look vừa lưu hiện 0, tải lại thành 50).
- **Look đã đặt tên ở bản cũ thì giữ đúng**, kể cả sau khi tải lại.
- **Cách sửa:** đừng bỏ `skin` khỏi `own` khi đọc; nếu muốn film sau mang mức của nó thì đánh dấu theo cách khác, không để `skin: 0` thiếu dấu.

## Vừa

### V1. Thêm 36 ảnh "vào cùng ảnh đang mở" thì chính ảnh đang mở bị bỏ

- **Chỗ:** `src/ui/main.ts:590-593`: danh sách được xếp theo tên rồi mới cắt còn 36.
- **Các bước:** mở `zz-mine.jpg`, Sáng +0,70; Nhiều ảnh; Thêm ảnh vào cùng ảnh đang mở; chọn 36 ảnh tên `a0` tới `a35`.
- **Kết quả:** cuộn không có `zz-mine.jpg`, sân khấu chuyển sang `a0.jpg`, Sáng về 0. Câu báo chỉ nói "1 ảnh bị bỏ lại", không nói là ảnh nào.
- **Cách sửa:** giữ chỗ cho ảnh đang mở trước khi cắt danh sách.

### V2. Ảnh đã cắt vào cuộn thì tờ ảnh hiện bản chưa cắt

- **Chỗ:** `src/ui/main.ts:596` tạo ảnh nhỏ từ ảnh nguyên; `:601-603` gắn phần cắt mà không cắt ảnh nhỏ.
- **Các bước:** cắt ảnh 9:16, rồi thêm vào cuộn cùng ảnh khác.
- **Kết quả:** sân khấu và file lưu đúng 1036 × 1842. Ô trong cuộn là 250 × 360, tức cả ảnh; ảnh nhỏ này cũng dùng cho hộp lưu và file tờ ảnh cả cuộn. Mở lại cuộn vẫn vậy. Mở Cắt và bấm Xong lại một lần thì ảnh nhỏ được làm lại (phần này chỉ đọc code).

### V3. Báo cáo kiểm thử không nói về bản sắp phát hành

`QA_REPORT.md` ghi build `09078547…`; bản này là `48e98416…`. Hai người kiểm thử cho ĐẠT **trước** các thay đổi của chuyên gia chân dung và mười persona. Phải ghi rõ, và đưa kết quả của bản này vào. Các chỗ khác ở mục "Tài liệu".

## Nhỏ

| # | Chỗ | Lỗi | Tái hiện |
|---|---|---|---|
| N1 | `main.ts:291`, `:318` | Nút Hoàn tác trong câu báo lùi bước **mới nhất**, không phải việc nó nói. Về màu gốc, kéo Tương phản 30, bấm Hoàn tác trong câu báo: chỉ Tương phản mất, màu gốc vẫn còn, app báo "Đã lấy lại" | Có |
| N2 | `main.ts:216`, `:219`, `:263` | Câu báo "chỉnh tay vẫn đi theo" chỉ hiện lại sau khi kéo thanh. Đã báo một lần, chọn kính lọc Đỏ ở film đen trắng rồi sang film màu: cả 8 dải màu bị lệch theo kính Đỏ mà không báo | Có |
| N3 | `main.ts:291` | Trong cuộn, Về màu gốc bỏ look của **cả cuộn**, câu báo không nói. Hoàn tác lấy lại đủ | Có |
| N4 | `index.html`, `#rollEmpty` | Khi đã có một cuộn, mở ảnh lẻ thì không còn nút thêm ảnh đó vào cuộn, và không có câu giải thích | Có |

## Tài liệu: chỗ cũ, sai hoặc nói quá

| File | Ghi | Thực tế |
|---|---|---|
| `QA_REPORT.md` | Engine 32, trình duyệt 56 | Chạy hôm nay: 33 và 60, đều qua |
| `QA_REPORT.md` | "Chưa giải thích EV trong giao diện" | Chữ EV đã bỏ; mục này hết đúng |
| `PROJECT_STATUS.md` | Trình duyệt 59/59 | 60 |
| `PROJECT_STATUS.md` | Phase 7 chưa bắt đầu, chờ chuyên gia chân dung | `USABILITY_REPORT.md` đã có hai lượt persona; báo cáo chân dung đã xong |
| `COLOR_ENGINE_DOCUMENTATION.md`, mục Da | Giữ da mặc định "0 với film" | Film màu là 50. Cuối file có ghi đúng, nên file tự mâu thuẫn |
| `COLOR_ENGINE_DOCUMENTATION.md` | Da nhạt 3,7 và 5,0; bảng 33³ p95 0,16 | Test in ra 3,97 và 5,32; 0,17. Vẫn trong ngưỡng 4 và 6 |
| `COLOR_ENGINE_DOCUMENTATION.md` | Hạt vừa khung lệch 1 đến 3%, từ 900 × 600 | Đúng với ảnh 3000 và 6000 (tôi đo 0 đến 2%, so với lấy trung bình ô). Ảnh 900 × 600 tôi đo hạt trên màn hình nhẹ hơn khoảng 10 đến 12% so với bản thu nhỏ của trình duyệt; vẫn dưới ngưỡng 15%. Cách đo có thể khác, nên ghi rõ cách đo |
| `FEATURE_SPECIFICATION.md` | Film giữ da 0; Gợi ý 8 look | Film màu 50; hàng Nên thử có 10 ô (8 look, 2 film). M11 chưa đạt vì A2 |
| `STYLE_LIBRARY.md` | Nên thử có 8 | 10, có thêm Chân dung Hàn và Dịu mà tươi |
| `USABILITY_REPORT.md` | Chạy lại "bảy người gặp nhiều vướng nhất", bỏ ba vai "nhẹ nhất" | Bảng lượt 1 không cho thấy vậy: vai chân dung có một việc chỉ xong một phần, vai chỉnh kỹ cần 51 thao tác. Nên bỏ chữ "nhẹ nhất" |
| `USABILITY_REPORT.md` | "không ai còn mất ảnh vì khung cắt cũ" | Không kiểm được: repo không có báo cáo gốc của từng persona |

Đúng khi kiểm: 53 film, 39 look; điểm trung bình 7,3 và 7,3 lên 7,6; ảnh lưu so với phép tính 0,10 đến 0,18 ΔE, lớn nhất 1,48; shader so với TypeScript lớn nhất 1,96; khoảng cách look 3,01, 2,08 và 2,49; sắc da 0,16° và 5,84°.

Điểm tốt: các báo cáo nói rõ người thử là AI, và nói rõ chưa có điện thoại thật hay người thật.

## Repo công khai

- Không thấy token, mật khẩu, email, số điện thoại, địa chỉ tunnel, đường dẫn trong máy hay ảnh trong các file sẽ commit.
- **Chủ dự án nên quyết:** `reviews/PORTRAIT_EXPERT.md` mô tả da, môi, trang phục của người trong 12 ảnh thử lấy từ ảnh riêng. Không có tên hay ảnh, nhưng là người thật. An toàn nhất là không commit file này, hoặc chỉ giữ phần nói về look.
- `research/R1_VIETNAM.md` có link kèm tên tài khoản mạng xã hội của vài cá nhân. Link công khai; có thể bỏ nếu không cần.
- Giấy phép: t3mujinpack và Archivo có ghi ở `THIRD-PARTY.md`, và có dòng ghi công trong file HTML. Toàn văn OFL của Archivo chưa có trong repo, trong khi file HTML nhúng phông này; nên thêm. Đây là thiếu sót có từ trước.

## Đã xem, đúng

- Toàn bộ test tự động: engine 33, trình duyệt 60, bố cục 8 cỡ màn hình, máy chủ, kiểm tra kiểu.
- Xem 100% với hạt Mạnh, nét, tối góc, đều màu da: lệch trung bình 0,0004/255 so với file PNG.
- JPEG, PNG, WebP với cả bốn loại khung: đúng cỡ, màu khớp nhau. PNG có gắn sRGB.
- Về màu gốc: file ra bằng trung bình màu ảnh gốc; hoàn tác lấy lại đủ.
- Đen trắng, kính lọc Đỏ, hạt Mạnh: xuất look rồi mở ở máy trống, dữ liệu giống từng ký tự.
- Đưa ảnh đang mở vào cuộn: ánh sáng, film và file lưu giữ nguyên, cả với ảnh lấy từ bản nháp. Ảnh mẫu không có nút này. Hủy bảng chọn file rồi chọn bằng nút khác: không bị lẫn ảnh.
- Tải lại ngay sau khi chỉnh: ảnh lẻ và cuộn đều giữ số cuối.
- Cuộn thật từ bản `main` mở được, đúng film, đúng sáng riêng, đúng look đã lưu (trừ A3).
- Không có lỗi JavaScript trong các lượt trên.

## Chưa kiểm, cần người thật

- **iPhone và Android thật:** lưu vào Ảnh, tờ chia sẻ, chuyển app rồi quay lại, hết bộ nhớ, vuốt và chụm. Safari và Firefox.
- **Ít nhất 5 người thật** theo `TEST_PLAN.md`, kể cả bài ghép mắt look. Điểm 7,6 của AI không thay được.
- **Da:** da rất sậm, rất trắng, trẻ nhỏ, flash; hạt Mạnh trên mặt; ảnh in.
- **File thật:** NEF từ máy của chủ dự án, RAW hãng khác, ảnh HEIC, ảnh P3 của iPhone.
- Trình đọc màn hình thật.
- Tôi không chạy: mất card đồ họa giữa lúc lưu, đầy bộ nhớ, hai trang cùng mở (ngoài các test có sẵn); không mở ảnh cá nhân, nên không kiểm lại số đo của chuyên gia chân dung. Trường hợp đưa ảnh vào cuộn sau khi mở **dự án**: chỉ đọc code, không thấy lỗi.
