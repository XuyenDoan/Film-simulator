# Phản biện kiến trúc, giai đoạn 3

Người duyệt: kiến trúc sư độc lập (AI), 2026-12-29. Duyệt bản 1 của TECHNICAL_ARCHITECTURE và COLOR_ENGINE_DOCUMENTATION, đối chiếu FEATURE_SPECIFICATION bản 3 và mã nguồn hiện tại. Không sửa mã.

**Kết luận: APPROVE AFTER FIXES.** Hướng đi đúng (TypeScript thuần, WebGL2, một LUT chung cho xem và xuất). Có 3 điểm chặn, đều sửa được trên thiết kế, không cần đổi công nghệ.

## Đã đo

Máy bàn có GPU Intel Iris Xe, Node 22 và Edge. **Chưa đo trên điện thoại nào.** "Công thức lồng" là mô phỏng: look (8 dải màu, tông, độ rực) → chỉnh của người dùng (cũng vậy), mỗi tầng thêm hai lượt Oklab thay cho bánh xe, vibrance, da. Mã thật có thể nhanh hoặc chậm hơn.

| Tạo LUT, trung vị | 17³ | 33³ |
|---|---|---|
| Film Portra 400, thanh ở 0 | 4,6 ms | 30 ms |
| Film + 8 dải màu + tông + tầng Oklab | 23 ms | 163 ms |
| Công thức lồng | **39 ms** | **284 ms** |
| Có lưu kết quả tầng look, chỉ tính lại toàn bộ tầng người dùng | 20 ms | 160 ms |
| Như trên, chỉ có tông thay đổi | 4 ms | 31 ms |

- Ảnh nhỏ 17³: 53 film hết 206 ms; 39 look (công thức một tầng) hết 800 ms.
- Sai số LUT, ΔE p95 / lớn nhất: công thức lồng 33³ 0,33 / 1,87; 17³ 0,86 / 4,11. Đường cong rất dốc (toàn bộ dải sáng dồn vào 0,4 đến 0,6) ở 33³: 0,75 / 2,26, **trượt M5**.
- Ảnh 24 MP (dựng, dải màu mịn): mở 0,25 s, lưu JPEG 0,9 s với shader hiện tại.
- Edge tự gắn ICC vào JPEG và WebP từ canvas. Chưa kiểm Safari, Firefox.
- Test `engine`, `finish`, `crop`: 19 bài, khoảng 1 giây.

## BLOCKING

**B1. Tạo LUT không có đường đạt 50 ms mỗi khung.** Bản nháp 17³ đã tốn 39 ms trên máy bàn, chưa kể vẽ; điện thoại chậm hơn 1,3 lần là vượt. Thả tay thì bản 33³ khóa giao diện khoảng 0,3 s. "Đo trước rồi tính" không còn đủ vì số đo đã sát ngưỡng.
Sửa, theo thứ tự:
1. Chia hàm màu thành tầng và lưu giá trị từng điểm lưới sau tầng look (8 dải màu → look → giữ da → độ đậm). Kéo tông, đường cong, bánh xe, độ rực thì chỉ tính các tầng sau. Không thêm sai số vì vẫn tính đúng tại điểm lưới; đừng nội suy LUT chồng LUT.
2. Gộp các bước Oklab liền nhau, không quay về sRGB giữa chừng; bảng tra sẵn cho `toLinear` tại điểm lưới; không cấp phát mảng mỗi điểm.
3. Bản 33³ tạo theo lát, tối đa 8 ms mỗi khung, bỏ dở khi có thay đổi mới. Lúc xuất thì chờ bản 33³ xong.
4. Worker chỉ khi sau ba bước trên 17³ vẫn quá 25 ms trên máy thật. Engine là hàm thuần nên chuyển sau được bằng Blob URL; CSP nhớ có `worker-src blob:`.

**B2. Bản nháp ảnh đơn có thể xóa cuộn film, hoặc bị cuộn xóa.** `session.ts` có một kho `roll`; `keep()` xóa mọi khóa không thuộc cuộn, `forget()` xóa sạch kho. Đặt ảnh đơn vào đó là mất dữ liệu. Nâng version 1 → 2 cũng có bẫy: `onupgradeneeded` gọi `createObjectStore` vô điều kiện nên sẽ lỗi với người đang có cuộn; không có `onversionchange` nên tab cũ chặn nâng cấp; quay lại bản cũ thì gặp `VersionError` và mất chỗ lưu cuộn.
Sửa: dùng **database riêng** `film-look-lab-draft`, version 1, giữ nguyên database cuộn. Ghi rõ trong thiết kế:
- Một bản nháp: `{v, at, file, crop, look, finish, name}`. Ghi ảnh một lần, thông số ghi riêng và gộp nhịp khoảng 500 ms.
- Có cả cuộn và nháp thì mời mở cái mới hơn, không tự xóa cái còn lại.
- Hết chỗ: báo một câu, vẫn chỉnh tiếp, không đụng cuộn. `onversionchange` thì đóng kết nối, cho cả hai database.

**B3. Mô hình dữ liệu của look chưa đủ để giữ đúng màu về sau.**
- `style:<id>` chỉ là tham chiếu. Sửa một công thức là mọi look đã lưu đổi màu, trái ràng buộc trong đặc tả. Sửa: id bất biến, có số bản (`style:tokyo@1`); đã phát hành thì không sửa mà thêm bản mới, giữ bản cũ; test khóa hash bảng màu của từng bản.
- "Cho tới khi người dùng tự kéo" (da, hạt, cỡ hạt, quầng, bloom, tối góc) cần được **lưu**. Mã hiện tại đoán bằng cách so giá trị halation với mặc định của film: người dùng kéo đúng bằng số đó thì bị coi là chưa kéo. Sửa: trường `own: string[]` chỉ nhận tên trong danh sách cho phép. File cũ không có `own`: suy ra một lần khi đọc.
- `sanitize` tính lại `grain` từ film khi `grainMode` là `film`; phải biết look phong cách, nếu không hạt thành 0 sau khi tải lại.
- Tab còn mở bản cũ hoặc bản quay lui đọc `fll.looks`, bỏ trường mới, đổi look lạ thành `none` khi dùng, rồi ghi đè. Sửa: ghi khóa mới `fll.v2.look`, `fll.v2.looks`; lần đầu nhập từ khóa cũ và **không xóa** khóa cũ.
- JSON đang ghi `version: 1` nhưng không ai đọc. Ghi 2, đọc được 1 và 2; số lớn hơn thì báo "tạo bởi bản mới hơn", không lặng lẽ bỏ trường.

## IMPORTANT

**I1. Xóa GPS và ảnh thu nhỏ: byte cũ vẫn nằm trong file.** Đã thử: `cleanExif` chỉ gỡ liên kết IFD1, byte ảnh thu nhỏ còn nguyên trong đầu ra (ảnh **trước khi cắt**), GPS cũng còn. Nếu chỉ gỡ con trỏ GPS thì phép kiểm "đọc lại không còn tọa độ" vẫn đạt mà dữ liệu vẫn lộ. MakerNote cũng có thể chứa ảnh xem trước hoặc vị trí.
Sửa: **dựng EXIF mới từ danh sách cho phép** (hãng, máy, ống kính, ngày giờ, tốc độ, khẩu, ISO, tiêu cự, hướng = 1), thêm GPS khi người dùng chọn giữ. Không chép MakerNote, IFD1, XMP, IPTC. Test tìm chuỗi byte trong toàn file. Nên mặc định xóa GPS. Bản hiện hành cũng mắc lỗi ảnh thu nhỏ nên sửa sớm.

**I2. Mất kết nối card đồ họa làm treo xuất loạt.** Đã thử: làm mất context của renderer phụ (`darkroom`) rồi lưu cuộn 2 ảnh; nút kẹt ở "Đang in ảnh 2/2…", hộp thoại không đóng, không báo lỗi. Lý do: renderer hỏng được dùng lại mãi và `printRoll()` ném lỗi ngoài `try`.
Sửa: `lab()` tạo mới khi `isContextLost()`; ảnh đang xuất thử lại một lần; dọn trạng thái trong `finally`. Sân khấu chính nghe `webglcontextrestored` và dựng lại shader, texture từ `source()`, thay vì bắt tải lại trang. Test bằng `WEBGL_lose_context`.

**I3. Bộ nhớ đệm LUT bị xoay vòng và khóa dễ sót.** Kho giữ 80 bảng theo vào trước ra trước, trong khi 53 film + 39 look + "không film" = 93: vẽ lần lượt cả tờ thì **không trúng lần nào**, và mỗi lần mở ảnh hay lật cuộn lại tạo hết (khoảng 1 giây CPU ở đây). Khóa hiện liệt kê tay từng trường; quên một trường mới là hiện màu cũ.
Sửa: kho ảnh nhỏ riêng giữ đủ mọi look; kho 33³ tối đa 8 bảng, bỏ theo lâu chưa dùng, và dùng chung cho hai renderer (hiện tới khoảng 34 MB mỗi renderer). Khóa = toàn bộ look **trừ** danh sách trường chỉ dùng ở shader; khi giữ da > 0 với film có cân trắng riêng thì thêm phơi sáng, nhiệt độ, sắc.

**I4. Bộ nhớ ở 24 MP và loạt 36 ảnh.** Ước tính: bitmap 96 MB, texture kèm mipmap 128 MB cho **mỗi** renderer, canvas xuất 96 MB, canvas cắt 96 MB. `cut()` đóng bitmap nhưng canvas đã cắt không được giải phóng sau `setImage`. Trên iPhone, loạt còn giữ mọi file trong RAM để chia sẻ một lần.
Sửa: đặt cỡ 0 cho canvas ngay sau khi nạp texture; xóa texture của renderer phụ khi xong loạt; dùng lại một bộ đệm cho các dải. iPhone: chia sẻ theo lô, dừng ở khoảng 150 MB hoặc 10 ảnh, hoặc mặc định cạnh dài 2048 khi có trên 10 ảnh. Dùng một hàng đợi, cấm mở ảnh khác khi đang xuất.

**I5. Quy tắc cho các lượt shader mới chưa được viết.** Xuất theo dải 512 dòng chỉ không lộ mép khi mọi phép nhìn lân cận đọc từ ảnh gốc hoặc bản mờ của **cả ảnh**, không đọc từ dải đang vẽ. Chốt:
- Nét tính chênh lệch độ sáng từ `src` sau phơi sáng, trước quầng, để khỏi tính quầng cho từng mẫu; tối đa 4 mẫu phụ. Clarity và bloom đọc bản mờ 640 px.
- Hạt, nhiễu làm tròn, tối góc dùng tọa độ của ảnh, không dùng `gl_FragCoord` của khung nhìn hay dải; nếu không M6, M7 trượt. Nhiễu giữ dưới 0,5 bậc.
- `updateHalo` hiện chạy ở mỗi `setLook`; thêm khóa riêng cho quầng, bloom, clarity.
- Bộ lọc nào bằng 0 thì bỏ qua. Khi kéo trên máy chậm, hạ tỉ lệ điểm ảnh khung xem.
- Trên điện thoại chia dải nhỏ hơn (128 đến 256 dòng) và nhường khung giữa các dải: giao diện không đứng, có nút Dừng, giảm nguy cơ mất context.

**I6. Giới hạn iOS Safari cần ghi thành hành vi.**
- **Diện tích canvas:** WebKit nay là 8192 × 8192 trên iOS; bản cũ 4096 × 4096 [1][2]. App đang khóa 16,7 triệu điểm, nên ảnh 24 MP trên iPhone ra 16,7 MP. Giữ mức này là an toàn nhưng phải nói rõ; muốn cao hơn thì thử tạo canvas và đọc lại một điểm, lỗi thì lùi.
- **WebP:** Safari không tạo được [3]; `toBlob` khi đó trả về PNG [4]. Kiểm `blob.type` lúc khởi động để ẩn, và kiểm lại trước khi đặt đuôi file. `encode()` hiện không kiểm.
- **Lưu trữ:** Safari xóa IndexedDB **và** localStorage sau 7 ngày không tương tác, trừ web app ở màn hình chính [5]. Vì vậy look đã lưu cũng có thể mất. Gọi `navigator.storage.persist()` nếu có, không hứa kết quả; thêm "Xuất tất cả look". Trang mở qua `http://` trong mạng nhà không có API này và không có bảng chia sẻ.
- **LUT số thực:** RGBA16F lọc tuyến tính được theo chuẩn ES 3.0 nhưng vẽ vào thì cần phần mở rộng [6]; đường lùi RGBA8 đã có. Bloom, clarity phải thử cả đường lùi này.

**I7. "Không gửi yêu cầu mạng" chưa được cưỡng chế.** Trang không có CSP. Đã thử bản build với thẻ meta sau: trang chạy, đủ 54 khung look, font tải được, `fetch` ra ngoài bị chặn.
`default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src blob: data:; font-src data:; worker-src blob:; base-uri 'none'; form-action 'none'`
`build.mjs` tính hash trên đúng nội dung cuối, sau khi đổi CRLF thành LF. Thẻ meta không nhận `frame-ancestors`; muốn có thì thêm header ở máy chủ, việc này cần chủ dự án đồng ý. Chưa thử tải file, chia sẻ, và khi chạy trong trang chủ Claude (`window.claude`): phải thử, cần thì tạo bản riêng cho nơi đó.

**I8. File không tin cậy: nêu con số.** `.cube` và JSON hiện đọc hết vào bộ nhớ trước khi kiểm. Đề xuất: từ chối trước khi đọc khi `.cube` > 20 MB, JSON > 5 MB, RAW > 200 MB; `.cube` tối đa 65³, dừng ngay khi quá số dòng. Đọc kích thước từ đầu file JPEG, PNG, WebP và từ chối trên 150 MP trước khi giải mã. Đường cong: 2 đến 8 điểm, x tăng ngặt và cách nhau ≥ 4, nếu không thì về đường thẳng (hai x trùng nhau gây chia cho 0). Tên 60 ký tự, id look phải khớp mẫu. Nhập JSON có `cube.id` trùng nhưng dữ liệu khác thì cấp id mới; hiện đang dùng nhầm LUT cũ.

## MINOR

- **M-1. Vòng nhập:** `styles.ts` nên là dữ liệu thuần; hàm chạy công thức đặt ở `look.ts`. Nếu `film.ts` gọi lại `look.ts` sẽ có vòng.
- **M-2. Đường cong dốc** có thể trượt M5 ở 33³. Ghi rõ bộ đường cong dùng để đo, và công bố số của trường hợp dốc thay vì hứa cho mọi đường.
- **M-3. `main.ts` 58 KB:** tách thêm phần xuất và cuộn trước khi thêm tính năng; đó là nơi có lỗi I2.
- **M-4. Mốc da** tính ngược từ `y` chỉ đúng khi điểm ảnh không bị quầng, nét, clarity đổi. Chấp nhận được, nhưng bỏ chữ "chính xác".
- **M-5. XSS:** mọi `innerHTML` hiện là chuỗi cố định, tên dùng `textContent`: ổn. Thêm bài test với tên look, tiêu đề `.cube` chứa thẻ HTML.
- **M-6. File dự án** chứa tên file ảnh; nói rõ trên giao diện vì người dùng có thể chia sẻ file.
- **M-7. Safari, Firefox:** nếu JPEG không có ICC thì chèn APP2 sau APP0/APP1, tránh chèn hai lần.

## Kiểm thử và CI

- Tiêu chí ΔE để ở `engine` (JS, khoảng 1 giây), không qua trình duyệt.
- Trình duyệt: so shader với JS trên ảnh ≤ 600 px, thêm một ảnh cao hơn 512 dòng để lộ mép dải. Ảnh 24 MP và loạt 36 ảnh lớn chạy ở máy có GPU, ghi vào QA_REPORT, không đưa vào mỗi pull request vì máy CI vẽ bằng CPU.
- Phải có: look cũ (file mẫu thật của bản hiện hành) so ΔE; có cuộn từ bản cũ rồi mở bản mới; hai tab; mất context khi xem và khi xuất; hết chỗ lưu; CSP; file hỏng sinh ngẫu nhiên cho EXIF, RAW, `.cube`, JSON (hạt giống cố định, dưới 5 giây).
- Playwright WebKit không thay được iPhone thật. Tốc độ, bộ nhớ và chia sẻ trên iPhone giữ nhãn **chưa kiểm chứng**.

## Điều kiện để thông qua

Cập nhật hai tài liệu thiết kế theo B1, B2, B3 và chốt cách làm cho I1 đến I8. Sau khi viết xong tầng màu, đo lại bảng ở đầu bài trước khi làm giao diện.

## Nguồn

1. WebKit, `CanvasBase.cpp`: https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/html/CanvasBase.cpp
2. WebKit bug 271002 (sửa 03/2024): https://bugs.webkit.org/show_bug.cgi?id=271002
3. MDN browser-compat-data, HTMLCanvasElement: https://github.com/mdn/browser-compat-data/blob/main/api/HTMLCanvasElement.json
4. MDN, `toBlob`: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob
5. WebKit, Tracking Prevention: https://webkit.org/tracking-prevention/
6. Khronos ES 3.0, `glTexStorage3D`: https://registry.khronos.org/OpenGL-Refpages/es3.0/html/glTexStorage3D.xhtml

# Kiểm lại 2026-12-29

Đối chiếu mã thật và bản build có SHA-256 bắt đầu `191c0633fcbe2737`. Edge không giao diện, Intel Iris Xe, ảnh 24 MP (6000 × 4000). "Mô phỏng" là khung 390 × 844, mật độ 3, CPU chậm 4 lần; GPU vẫn là của máy bàn nên **không thay được điện thoại thật**.

**Kết luận: NOT APPROVED.** Tốc độ, EXIF, CSP đạt. Còn 3 lỗi làm sai ảnh, mất dữ liệu hoặc kẹt màn hình (R1, R2, R3), đều sửa nhỏ, không cần đổi kiến trúc.

## Phải sửa

**R1. Lưu cả cuộn có thể ghép dải của ảnh khác vào ảnh đang lưu, không báo lỗi.** `renderSlowly` nhường khung giữa các dải, nhưng `queue()` vẫn gọi `printRoll()`, hàm này nạp ảnh nhỏ khác vào **cùng** renderer phụ. `queue()` chạy khi bảng 33³ vừa tạo xong, tức là khi chọn look rồi lưu ngay.
- Tự nhiên: gặp 1 lần (CPU chậm 6 lần, lưu ngay sau khi chọn look): ảnh 1 sai liên tục từ dòng 2055 tới hết. Nhiều lần thử lại sau đó không gặp, vì phải trùng thời điểm.
- Ép `queue()` chạy đúng lúc đang in dải: sai cả 2/2 lần; ảnh đỏ có dải xanh lục và xanh lam, app vẫn báo "Đã lưu 3/3".
- Sửa: khóa renderer phụ khi đang xuất. `printRoll`, `toCrop`, contact sheet phải chờ hoặc bỏ qua, in lại khi loạt xong. Trong `strips`, ném lỗi nếu `src` đổi giữa chừng. Thêm test ép đúng thời điểm này.

**R2. Hai tab làm mất dữ liệu.** Cả ba đã tái hiện:
- **Cuộn:** tab A có cuộn 2 ảnh, tab B mở cuộn 3 ảnh, rồi A khoanh một ảnh. Kho chỉ còn danh sách, **mất ảnh của cả hai cuộn**; mở lại thì báo "Trình duyệt đã xóa cuộn này".
- **Ảnh đơn:** A mở `aaa`, B mở `bbb`, A chỉnh tiếp. Kho giữ ảnh `bbb` với màu (và phần cắt) của A.
- **Look đã lưu:** A lưu một look, B lưu một look. Chỉ còn look của B.
- Sửa: cuộn và nháp mang mã phiên; trong cùng một transaction, chỉ ghi hoặc xóa khi mã trong kho là của mình, nếu không thì ngừng lưu và báo một câu. Danh sách look, LUT, yêu thích: đọc lại từ localStorage ngay trước khi ghi rồi gộp theo tên hoặc id; nghe sự kiện `storage`.

**R3. Nút Đóng của trang "tất cả look" không chạy.** `main.ts` dòng 358: `$('allClose').onclick` nằm sau `//` nên thành chú thích. Đã thử: bấm Đóng, hộp vẫn mở. Trên iPhone không có phím Esc. Sửa: xuống dòng, thêm test bấm nút.

## Từng mục

| Mục | Trạng thái | Ghi chú |
|---|---|---|
| B1 | **Đóng** | Kéo thanh đạt trên máy này; bảng số ở dưới |
| B2 | **Một phần** | Database riêng, có cả cuộn và nháp thì mời cái mới hơn, bỏ nháp không đụng cuộn: đúng. Còn R2. Ghi nháp lỗi thì app im lặng, trái với thiết kế |
| B3 | **Đóng** | Id có số bản và test khóa hash, `own`, khóa `fll.v2.*`, giữ khóa cũ, từ chối JSON mới hơn |
| I1 | **Đóng** | File lưu không còn byte của ảnh thu nhỏ, MakerNote, số máy, XMP, IPTC, GPS; chọn giữ thì chỉ GPS có lại. Có ICC |
| I2 | **Đóng** | Đọc mã và có test riêng; tôi không chạy lại test đó |
| I3 | **Đóng** | Kho 10 bảng 33³, đủ mọi bảng 17³ |
| I4 | **Đóng, trừ iPhone** | Đã giải phóng; chia lô 10 ảnh hoặc 150 MB chưa thử trên máy thật |
| I5 | **Một phần** | Quy tắc shader đúng; nhường khung giữa các dải sinh ra R1 |
| I6 | **Một phần** | WebP, báo thu nhỏ, xuất tất cả look: có. Chưa gọi `navigator.storage.persist()` |
| I7 | **Đóng** | Không vi phạm khi mở kệ film, cắt ảnh, lưu file. Trang Claude **chưa thử** |
| I8 | **Một phần** | 20.000 khối EXIF/RAW hỏng: không lỗi. `.cube` 100³ vẫn được nhận (1,3 s), thiết kế ghi tối đa 65³. Id look dài 1 triệu ký tự không bị cắt |

## Số đo

| Việc | Máy bàn | Mô phỏng |
|---|---|---|
| Kéo độ đậm, phơi sáng, tương phản, da: giữa hai khung, trung vị / p95 | 17 / 17–18 ms | 17–37 / 20–67 ms |
| Kéo một dải màu | 16–17 / 17–21 ms | **41–44 / 68–74 ms** |
| Chọn look phong cách tới bảng 33³ | 75–101 ms | **1,7–2,0 s** |
| Chọn film tới bảng 33³ | 16–17 ms | 146 ms |
| Mở ảnh 24 MP | 0,8–0,9 s | 3,4 s |
| Lưu JPEG 24 MP: look và hạt / đủ hiệu ứng | 0,5–0,6 / 0,7 s | chưa đo |

- Mỗi thanh kéo 2 lượt, 45 khung; máy bàn chạy cả bài hai lần. 17 ms là nhịp màn hình.
- **Khóa giao diện trên 50 ms, máy bàn:** kéo và chọn look: không có; mở ảnh: 323–346 ms và 65–71 ms; lưu: 53–98 ms; mở cắt ảnh: 84 ms; lưu cuộn: tới 288 ms, trung vị 84 ms. Mô phỏng: mở ảnh tới 1,8 s, thả thanh 108–207 ms.
- **Loạt 36 ảnh cỡ gốc** (một lượt): 36/36 file, 42 s. Bộ nhớ riêng, trước khi lưu → đỉnh → 5 s sau: trang 182 → 454 → 240 MB; GPU 469 → 1192 → 639 MB. Không thấy tăng dồn theo số ảnh.
- **Đóng trang khi đang ghi cuộn 12 ảnh:** mở lại được 6 ảnh nguyên vẹn, không hỏng kho.
- Một lần trang bị sập khi mô phỏng CPU chậm 6 lần, lưu nhiều loạt PNG 24 MP. Chưa rõ nguyên nhân, không lặp lại ở lượt 4 lần (lượt đó hết giờ trước khi xong). Cần thử trên điện thoại thật.

## Nên sửa, không chặn

- Đóng trang trong 500 ms sau lần chỉnh cuối thì nháp mất lần chỉnh đó; mở lại nháp rồi đóng ngay thì mất phơi sáng (đã tái hiện cả hai). Ghi ngay khi `pagehide` và `visibilitychange`; lúc mở lại, ghi nháp sau khi đã đặt look.
- `.cube` tối đa 65³ và dừng sớm; id look tối đa 80 ký tự; gọi `persist()`; báo khi không ghi được nháp.

**Để được duyệt:** sửa R1, R2, R3, mỗi lỗi có test tái hiện, rồi chạy lại ba kịch bản trên.

# Kiểm lại lần 2

2026-12-29, bản build SHA-1 bắt đầu `ef4a9376`. Tôi chạy lại kịch bản của mình, không dựa vào test có sẵn (bộ test đó tôi chỉ đọc).

**Kết luận: APPROVED.** R1, R2, R3 đã sửa đúng. Không thấy lỗi chặn mới. Điều kiện cũ còn nguyên: chưa có gì được kiểm trên điện thoại thật.

| Mục | Trạng thái | Bằng chứng |
|---|---|---|
| R1 (I5) lưu cả cuộn | **Đóng** | Ép vẽ lại tờ xem trước ở mỗi hai dải khi lưu 4 ảnh 24 MP, 2 lượt: 8/8 file đúng màu ở mọi điểm lấy mẫu. Bấm Dừng rồi lưu lại ngay: 4/4 đúng |
| R1 contact sheet | **Đóng** | Vẫn dùng renderer xem trước, **không** qua `press()`, nhưng mỗi ô nạp ảnh và vẽ xong trong một lượt đồng bộ nên không gì chen vào được. File bị quấy mỗi 3 ms trùng từng byte với file bình thường, 2/2 lần |
| R2 cuộn (B2) | **Đóng** | Tab mất chỗ được báo và không đụng kho; cuộn 3 ảnh của tab kia mở lại đủ. Hai tab cùng ghi cuộn 14 ảnh: kho chỉ có một cuộn, danh sách khớp ảnh. Trang thứ ba tiếp quản rồi trang đầu bấm Bỏ cuộn: cuộn còn nguyên |
| R2 ảnh đơn (B2) | **Đóng** | Ảnh `bbb` giữ đúng màu của `bbb`. Không ghi được nháp: báo đúng một lần |
| R2 look, LUT, yêu thích | **Đóng** | Lưu, xóa, nhập xen kẽ ở hai tab: không mất, look đã xóa không sống lại |
| R3 | **Đóng** | Bấm Đóng, hộp đóng |
| I6 | **Đóng** | `persist()` được gọi một lần khi giữ cuộn. Safari thật chưa thử |
| I8 | **Đóng** | Tài liệu và mã cùng ghi 129³, id look cắt ở 80 ký tự (đọc mã). Chấp nhận: có giới hạn 20 MB, file 100³ trước đó mất 1,3 s |

**Trang bị sập ở lần kiểm trước: nhiều khả năng do cách đo của tôi, không phải lỗi app.** Lệnh `timeout` tắt trình duyệt giữa chừng và Playwright báo thành "Page crashed". Đặt giới hạn 45 s thì 3/3 lần "sập" ở giây 46; để đủ thời gian thì cùng kịch bản chạy xong. Chạy lại CPU chậm 6 lần, 6 look × 3 ảnh PNG 24 MP, trong 3,5 phút: không sập, không lẫn ảnh.

## Nên sửa, không chặn

1. **Mở lại nháp rồi đóng gần như tức thì vẫn có thể mất phơi sáng, ấm lạnh:** 2 trong 5 lần. `open()` ghi nháp với ánh sáng đã về 0, rồi màu đúng mới ghi sau; ghi lúc `pagehide` không chắc kịp. Sửa: khi mở lại nháp, ghi thẳng trạng thái cũ, không ghi bản trung gian. Trường hợp đóng ngay sau khi chỉnh đã ổn, 4/4 lần.
2. **Bấm Dừng khi đang lưu cuộn thì renderer lưu vẫn giữ ảnh 24 MP** (khoảng 128 MB) tới lần lưu sau, vì `clear()` chỉ chạy khi loạt còn hiệu lực. Sửa: dọn cả khi đã dừng mà không có loạt mới. Đáng làm trước khi thử iPhone, vì nay có 3 renderer.
3. **Tab mất chỗ chỉ biết khi nó ghi lần kế tiếp.** Đóng luôn thì không được báo. Có thể dùng `BroadcastChannel` để báo ngay.
