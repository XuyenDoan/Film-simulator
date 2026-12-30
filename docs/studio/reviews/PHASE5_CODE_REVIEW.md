# Phản biện code, phase 5

Ngày 2026-12-29. Người phản biện là **AI**, không tham gia viết code này. Phạm vi: thay đổi chưa commit của nhánh `studio` so với `main` trong `src/`, `scripts/`, `test/`.

## Kết luận: REJECTED

Lưu cuộn có thể cho ra file trộn hai ảnh mà không báo lỗi. Ngoài ra iPhone không lưu được một ảnh lẻ của cuộn, có đường lộ vị trí chụp, và nút Đóng của trang "Xem tất cả" không hoạt động. Sửa mục nghiêm trọng và các mục lớn, thêm test cho từng mục, rồi phản biện lại. Phần toán màu không thấy lỗi lớn; 32 test engine đều qua.

"Tái hiện" nghĩa là đã chạy `film-look-lab.html` trong Edge và thấy lỗi. Các mục iPhone dùng Edge giả lập iPhone, chưa thử trên máy thật.

## Nghiêm trọng

| # | Chỗ | Lỗi | Tái hiện | Cách sửa |
|---|---|---|---|---|
| C1 | `main.ts:60-63`, `562-571`, `662-679` | **File lưu bị trộn ảnh khác.** Chọn look rồi lưu cuộn ngay: bảng 33³ làm xong thì `queue()` gọi `printRoll()`, nạp ảnh nhỏ của ảnh khác vào renderer phụ đang in dở. File của ảnh A (xám 60) có dải của ảnh B (xám 200), app vẫn coi là lưu được. | Có, 2 lần trong 18 lần thử, ảnh 12 và 24 MP, CPU giảm tốc 4 và 6 lần. Tùy thời điểm; điện thoại chậm dễ gặp hơn | Không cho `printRoll` chạy khi đang in, xong mới vẽ lại; hoặc dùng renderer riêng cho xuất |

## Lớn

| # | Chỗ | Lỗi | Tái hiện | Cách sửa |
|---|---|---|---|---|
| M1 | `main.ts:358` | Nút **Đóng** của "Xem tất cả" chết: lệnh gán `onclick` nằm sau `//` trên cùng dòng. Điện thoại không có phím Esc nên phải chọn một look mới ra được. | Có | Đưa lệnh ra khỏi chú thích |
| M2 | `main.ts:677`, `691`; `export.ts:12, 24` | iPhone: khi hệ thống đòi chạm lại (`NotAllowedError`), lưu **một** ảnh của cuộn báo "Không lưu được"; thử lại vẫn đi đúng đường đó. Contact sheet hiện chữ "tap again". Chỉ hộp lưu ảnh đơn xử lý `TapAgain`. Bản `main` lùi về tải file. | Có, với `navigator.share` giả trả lỗi này | Giữ file lại và đổi nút thành "Chia sẻ" ở cả hai chỗ |
| M3 | `main.ts:652` | **Lộ GPS.** iPhone: ảnh cuộn đã tạo xong với vị trí được giữ, người dùng tích lại "Xóa vị trí chụp" rồi bấm Chia sẻ thì file cũ vẫn còn GPS. Ô `rollPlace` không gọi `repick`. | Có, cả 2 file còn tọa độ | Thêm `rollPlace` vào danh sách gọi `repick` |
| M4 | `main.ts:431` | Ánh sáng lẫn giữa ảnh đơn và cuộn. (a) Ảnh đơn +1 EV rồi mở cuộn: cả cuộn sáng +1 EV (100 thành 131) mà thanh vẫn ghi 0. (b) Mở một ảnh đơn thì mất ánh sáng đã chỉnh cho cả cuộn. | Có, cả hai | Tách ánh sáng của ảnh đơn và của cuộn; đặt lại khi lắp cuộn mới, khôi phục khi quay về cuộn |
| M5 | `main.ts:430`, `180` | Bấm nút +/− của Sáng rồi sang ảnh khác trong 0,8 giây: `current` đổi trước khi ghi nhận. Bước đó không vào lịch sử và **không lưu xuống máy** (màn hình +0,30 EV, IndexedDB ghi 0), mở lại cuộn là mất. | Có | Gọi `flush()` trước khi đổi `current` |
| M6 | `main.ts:114-125`, `156-159` | Lấy điểm trắng trên điện thoại: ngón tay xê dịch vài điểm ảnh khi bấm **Xong** thì sự kiện nổi lên `#stage`, app đo chỗ nằm dưới nút. Ấm/lạnh nhảy từ 0 xuống −150. | Có, chạm lệch 3 px | Bỏ qua `pointermove`, `pointerup` bắt đầu từ `#pickBar`; chỉ đo khi lần chạm bắt đầu trên ảnh |
| M7 | `main.ts:173`, `425` | Đang lấy điểm trắng mà mở ảnh khác (kéo thả, dán): chế độ đo không tắt. Bấm Hủy thì ánh sáng ảnh cũ áp vào ảnh mới (+1 EV, ấm 50). | Có | Kết thúc chế độ đo trong `open()` |
| M8 | `main.ts:283-284` | **Mất look đã lưu.** Tên tự đặt dựa vào số look đang có: lưu 2, xóa cái đầu, lưu tiếp thì trùng tên và đè look còn lại, không hỏi. Gõ trùng tên cũng đè im lặng. Có từ `main`. | Có | Tìm tên chưa dùng; trùng tên gõ tay thì cho hoàn tác |
| M9 | `main.ts:30`, `431`, `445` | Người mới mở file look hoặc chỉnh thanh trên ảnh mẫu, rồi mở ảnh của mình: mọi thứ về gốc. `newcomer` chỉ tắt khi bấm ô look. | Có, với file look | Tắt `newcomer` ở mọi thay đổi của người dùng |
| M10 | `main.ts:574` | Sau "Bỏ cuộn", ảnh vẫn trên sân khấu nhưng không thuộc cuộn cũng không là ảnh đơn: chỉnh tiếp không được giữ, tải lại không mời mở; vẫn hiện "Ảnh này / Cả cuộn", lịch sử ghi "kiểu 0". | Có | Chuyển ảnh đó thành ảnh đơn (`single`, `current = null`, lưu nháp) |

## Nhỏ

| # | Chỗ | Lỗi | Tái hiện | Cách sửa |
|---|---|---|---|---|
| N1 | `dom.ts:10`, `main.ts:703` | Nhóm nút `role="radio"` không dùng được phím mũi tên; bấm mũi tên khi đang ở "Theo look / Nhẹ / Tắt hạt" lại **đổi film**. | Có | Mũi tên đổi lựa chọn trong nhóm và chặn phím tắt chung |
| N2 | `main.ts:701` | Gõ L khi đang ở ô chọn Cảnh làm đổi bố cục trang. | Có | Bỏ qua khi tiêu điểm ở `select` |
| N3 | `main.ts:704` | Kệ "Của tôi": mũi tên phải chỉ nhảy qua lại giữa Gốc và look đầu. | Có | Nhớ id ô vừa chọn, không dựa vào `look.film` |
| N4 | `grade.ts:14` | Đường cong có hai đầu dời dọc đường chéo, như (20,20), bị coi là thẳng: hình vẽ có sàn 20 nhưng ảnh không đổi. (20,21) thì đen thành 21. | Có | Chỉ coi là thẳng khi đầu ở 0,0 và cuối ở 255,255 |
| N5 | `main.ts:470` | Máy hết chỗ thì ảnh nháp ngừng lưu im lặng, và không thử lại với ảnh sau. Kiến trúc hứa "báo một câu". | Có, giả lỗi hết chỗ | Báo một lần; thử lại khi mở ảnh mới |
| N6 | `main.ts:446` | Mở dự án không cắt lên ảnh đang cắt: phần cắt cũ vẫn còn mà app báo "Đã mở dự án". | Có | Áp cả `crop: null` |
| N7 | `main.ts:615`, `425-432` | Bấm Lưu khi ảnh mới đang mở: hộp lưu vẫn mở, ghi cỡ ảnh cũ sau khi ảnh đã đổi. Nếu đổi đúng lúc đang in thì có thể trộn như C1. | Phần ghi sai cỡ: có. Phần trộn: chỉ đọc code | Chờ mở xong mới cho lưu, hoặc đóng hộp khi đổi ảnh |
| N8 | `main.ts:404-407` | `show()` không kiểm tra lượt sau khi thu nhỏ ảnh: ảnh lớn thu xong muộn có thể đè ảnh mở sau và ghi sai bản nháp. | Không, thử 1 lần không gặp | Kiểm tra `opening` sau mỗi `await` |
| N9 | `main.ts:662-679` | Dừng rồi lưu lại ngay: lượt cũ mở ảnh xong muộn vẫn nạp vào renderer chung và gọi `clear()`. | Không, thử 7 lần không gặp | Kiểm tra `stopped()` trước khi dùng renderer |
| N10 | `main.ts:263` | "Về ảnh gốc" trong cuộn tạo hai bước, trong khi app nói bấm Hoàn tác là lấy lại. | Chỉ đọc code | Gộp một bước hoặc sửa câu |
| N11 | `exif.ts:5` | Giữ tên tác giả và bản quyền trong EXIF; giao diện và tài liệu không nói. | Chỉ đọc code | Nói rõ trong hộp lưu hoặc bỏ hai trường |
| N12 | `lut.ts` | Nhận `.cube` tới 129³, kiến trúc ghi 65³. | Chỉ đọc code | Thống nhất một số |

## Test

- `test/styles.test.ts`, "released recipes do not change": chỉ in hash, không có `assert`, nên **không thể trượt**. Công thức đã phát hành đang không được khóa như tài liệu nói. Cần so với hash ghi sẵn (nay là `939b15b9c2b7`), nên theo từng look.
- Test iPhone chỉ thử `navigator.share` thành công. Cần thêm trường hợp `NotAllowedError` và hủy.
- Chưa có test nào soát điểm ảnh của file cuộn khi đổi look ngay trước lúc lưu (C1).
- `npm test -- layout` hiện **trượt** vì M1: hộp "Xem tất cả" không đóng nên bước sau hết giờ chờ. Chưa chạy lại toàn bộ test trình duyệt và server.

## Đã xem, không thấy lỗi

Tên file, tên look và tên LUT vào trang bằng `textContent`. CSP chặn mạng. EXIF bỏ GPS, ảnh thu nhỏ và MakerNote. File look hỏng hoặc quá lớn bị từ chối có lời giải thích.

## Chưa kiểm

Máy iPhone thật, Safari, trình đọc màn hình, rò bộ nhớ khi dùng lâu, và phần thử ghép mắt của người thật trong đặc tả.

## Kiểm lại lần 2

Người kiểm là **AI**, cùng người phản biện lần 1. Bản kiểm: build từ cây làm việc, sha1 `ef4a9376…`; tự build lại ra đúng mã này. Số dòng dưới đây theo bản mới.

### Kết luận: REJECTED

Còn một lỗi lớn: M5 mới sửa một nửa, chỉnh sửa vẫn có thể mất. Các mục khác đã sửa, trừ N8 còn một đường. Có 5 lỗi nhỏ còn lại hoặc mới, không chặn. Sửa R1, thêm test cho nó, rồi chỉ cần kiểm lại phần đó.

### Từng mục

| # | Kết quả | Cách kiểm |
|---|---|---|
| C1 | Đã sửa | Chạy lại 4 lượt với các thiết lập từng gây lỗi: không trộn. Log cho thấy tờ ảnh vẫn được vẽ lại giữa lúc in, nhưng ở renderer khác. Cho việc in dùng lại renderer cũ thì test mới trượt đúng chỗ |
| M1 | Đã sửa | Bấm Đóng: hộp đóng |
| M2 | Đã sửa, còn R4 | Một ảnh và contact sheet đều chuyển sang nút Chia sẻ |
| M3 | Đã sửa | Đổi ô GPS thì nút về "Lưu 2 ảnh", file cũ bị bỏ; test mới soát file sau đó không còn GPS |
| M4 | Đã sửa | Hai chiều, cả sau khi tải lại và mở lại cuộn: sáng riêng 40, cả cuộn 60 đều đúng |
| M5 | **Sửa một nửa** | Nút +/− đã đúng (đĩa ghi 30). Kéo thanh thì vẫn mất, xem R1 |
| M6 | Đã sửa | Chạm lệch 3 px trên Xong: ấm/lạnh giữ 0 |
| M7 | Đã sửa | Mở ảnh khác thì chế độ đo tắt, ảnh mới giữ 0 |
| M8 | Đã sửa | Tên tự đặt nhảy sang số 3, look cũ còn |
| M9 | Đã sửa | Look nhập vào còn nguyên sau khi mở ảnh |
| M10 | Đã sửa | Ảnh thành ảnh đơn, tải lại thì được mời mở |
| N1 | Đã sửa | Mũi tên không đổi film |
| N2 | Đã sửa | Gõ L ở ô Cảnh không đổi bố cục. **Đính chính:** lần 1 tôi ghi "tái hiện: có", nhưng ở cỡ màn hình đó tiêu điểm có thể chưa vào ô chọn, vì vậy hãy coi là chỉ đọc code |
| N3 | Đã sửa | Đi lần lượt C, B, A |
| N4 | Đã sửa | (20,20) cho đen 5 thành 20 |
| N5 | Đã sửa | Báo khi hết chỗ, và thử lại với ảnh sau |
| N6 | Đã sửa | Dự án không cắt đưa ảnh về đủ cỡ |
| N7 | Đã sửa | Hộp lưu đóng khi ảnh đổi |
| N8 | Sửa một phần | Mở ảnh đè mở ảnh: có kiểm tra lượt, đọc code. Còn R3 |
| N9 | Đã sửa cho việc trộn ảnh | Đọc code. Còn R5 |
| N10 | Đã sửa | Một lần Hoàn tác lấy lại cả màu và sáng |
| N11 | Đã sửa | Đọc code: hộp lưu có nói tên tác giả |
| N12 | Đã sửa | Tài liệu ghi 129³ |
| Test công thức | Đã sửa | Có so từng look với `test/recipes.json` |

### Còn lại hoặc mới

| # | Mức | Chỗ | Lỗi | Tái hiện | Cách sửa |
|---|---|---|---|---|---|
| R1 | **Lớn** | `main.ts:450`; cùng kiểu ở `542`, `570`, `606` | Bấm sang ảnh khác rồi **kéo thanh** trong lúc ảnh mới đang mở. `flush()` chỉ ghi khi có hẹn giờ của nút +/−, không ghi khi đang kéo. Trong cuộn: ảnh cũ hiện +1,33 EV nhưng đĩa ghi 0 và không có bước hoàn tác, mở lại là mất. Ảnh đơn: `enter()` ghi đè `committed`, nên tương phản 67 không có bước riêng để hoàn tác. | Có, cả hai, với ảnh mở chậm thêm 0,9 giây. Chỗ `542`, `570`, `606` chỉ đọc code | Gọi `commit()` thay cho `flush()` trước khi đổi ảnh, và dừng thao tác kéo đang dở để nó không ghi tiếp vào ảnh mới |
| R2 | Nhỏ | `main.ts:570`, `266`, `193` | Lắp cuộn mới thì lịch sử còn bước của cuộn cũ, ghi "Sáng riêng kiểu 0". Hoàn tác bỏ qua các bước đó nhưng danh sách vẫn đếm, nên bấm một bước thì lùi quá xa, về tận đầu. Làm lại thì lấy lại được. | Có | Lọc bước của ảnh không còn trong cuộn khi lắp cuộn mới, như `rollClear` đã làm |
| R3 | Nhỏ | `main.ts:467`, `51` | Mở dự án rồi mở ảnh khác ngay: ảnh cũ đọc xong muộn đè lên. Tên là `b.png` nhưng trên màn hình là ảnh `a`. Khôi phục card đồ họa có cùng kiểu chờ. | Có với dự án, làm chậm việc đọc ảnh cũ 1,2 giây; phần card đồ họa chỉ đọc code | So `source` trước và sau khi chờ, như phần cắt |
| R4 | Nhỏ | `main.ts:684`, `725` | iPhone: bỏ chọn hết ảnh rồi lưu contact sheet, nếu máy đòi chạm lại thì nút "Chia sẻ 1 ảnh" bị khóa. | Có, giả lập | `saveRoll.disabled = !n && !share.length` |
| R5 | Nhỏ | `main.ts:713` | Bấm Dừng khi đang in thì ảnh lớn còn nằm trên card đồ họa tới lần lưu sau. | Có, 4 giây sau vẫn còn | Dọn khi không có lượt mới thay thế |
| R6 | Nhỏ | `main.ts:541`, `session.ts:35` | Cuộn trên máy đã mất hết ảnh: app báo đã bị xóa, nhưng mục lục không bị xóa vì thuộc phiên trước, nên lần nào mở trang cũng mời lại. Nút Bỏ thì xóa được. | Có, 2 lần tải lại | Gọi `forgetRoll(true)` ở chỗ này |

### Phần được hỏi riêng

- **`enter()` và lịch sử:** màu đi theo, ánh sáng tách đúng khi đi từ cuộn sang ảnh đơn rồi quay lại. Lỗi tìm thấy là R1 và R2. Bước chỉnh sáng cả cuộn không còn trong lịch sử sau khi ghé ảnh đơn; đây là hệ quả của cách làm.
- **`travel()` với bước gộp:** hoàn tác và làm lại qua ranh giới cuộn và ảnh đơn đều đúng trong chuỗi đã thử.
- **Hai trang cùng mở:** test hai trang qua. Bỏ kiểm tra chủ ở phần ảnh đơn thì test này trượt. Phần kiểm tra chủ của cuộn chưa thử bỏ riêng; đọc code không thấy lỗi ngoài R6.

### Đã chạy

Engine 32/32. Trình duyệt 42/42, chạy từng phần tư. Bố cục đạt ở 8 cỡ màn hình. Chưa chạy lại test server. Chưa có iPhone hay Safari thật.

## Kiểm lại lần 3

Người kiểm là **AI**, cùng người phản biện hai lần trước. Bản kiểm: sha1 `ad0717e0…`; tự build lại từ cây làm việc ra đúng mã này.

### Kết luận: APPROVED

R1 đã sửa, không còn lỗi chặn. Tìm thêm một lỗi nhỏ là R7, nên sửa nhưng không cần chờ.

| # | Kết quả | Cách kiểm |
|---|---|---|
| R1 | Đã sửa | Kéo thanh trong lúc ảnh sau đang mở. Trong cuộn: ảnh cũ +1,33 EV cả trên màn hình lẫn trên đĩa, ảnh mới giữ 0, có bước hoàn tác. Ảnh đơn: có bước "Tương phản +67" riêng. Kéo dở rồi lắp cuộn mới: thay đổi còn, hoàn tác về 0. Chỗ mở lại cuộn và chỗ dẹp cuộn chỉ đọc code |
| R2 | Đã sửa | Cuộn mới không còn bước "kiểu 0"; bấm một bước thì về đúng bước đó |
| R3 | Đã sửa | Dự án đọc muộn không còn đè ảnh mới. Mất card đồ họa rồi mở ảnh khác ngay: ảnh mới hiện đúng, nhưng tôi không ép được đúng lúc hai việc chồng nhau, nên phần này chủ yếu là đọc code |
| R4 | Đã sửa | Bỏ chọn hết ảnh, nút "Chia sẻ 1 ảnh" vẫn bấm được (iPhone giả lập) |
| R5 | Đã sửa | 4 giây sau khi bấm Dừng còn 1 ảnh lớn trên card đồ họa, bằng trước khi in. Chưa có test tự động |
| R6 | Đã sửa | Cuộn đã mất chỉ được mời một lần |

### Bước hoàn tác thừa

Không thấy. Tôi ép ghi sau từng thao tác bằng cách ẩn trang và bấm Lưu:

- Lúc mở trang, 5 kiểu dữ liệu đã lưu (trống, bản cũ, khác thứ tự, film đã mất, hỏng): hai nút hoàn tác và làm lại vẫn khóa.
- 130 thao tác ngẫu nhiên (thanh trượt, film, hạt, look ngẫu nhiên, hoàn tác, làm lại), 70 với ảnh đơn và 60 với cuộn: không có bước thừa. Hoàn tác về tận đầu rồi làm lại tới cuối đều được.
- Chưa thử theo cách này: đường cong, bánh xe màu và look nhập từ file.

### Còn lại

| # | Mức | Chỗ | Lỗi | Tái hiện | Cách sửa |
|---|---|---|---|---|---|
| R7 | Nhỏ | `main.ts`, `travel()` và dòng `const undo` | Hoàn tác khi thay đổi chưa kịp ghi (vừa bấm nút +/−, hoặc còn đang giữ thanh kéo) thì **không làm lại được**. Lý do: `travel(past, future)` nhận danh sách `future` cũ, rồi `finishAll()` bên trong thay `future` bằng danh sách mới, nên bước làm lại rơi vào danh sách cũ. Chiều ngược lại: bấm +/− rồi bấm Làm lại ngay thì app nhảy tới nhánh cũ đáng lẽ đã bỏ. Phần nút +/− đã có ở bản lần 2 mà tôi bỏ sót; phần đang kéo là do `finishAll()` mới thêm. | Có: bấm + rồi hoàn tác sau 0 và 0,3 giây thì nút Làm lại khóa, sau 2,5 giây thì đúng. Ctrl+Z khi đang giữ thanh cũng vậy | Gọi `finishAll()` trước khi lấy danh sách: `undo = () => { finishAll(); travel(past, future); }`, `redo` tương tự. Thêm test |

### Đã chạy

Engine 32/32. Trình duyệt 48/48, chạy lần lượt từng phần tư. Bố cục đạt ở 8 cỡ màn hình. Test server qua. Lỗi trộn ảnh C1 không gặp lại sau 3 lượt. Chưa có iPhone hay Safari thật.
