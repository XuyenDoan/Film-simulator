# R4. Đối thủ: ma trận tính năng

Ngày nghiên cứu: 29/12/2026. Bổ sung cho bản phân tích đối thủ trước (Silver Halide, SpektraLab, RapidRAW và nhóm xử lý cả bộ ảnh đã có ở đó, không lặp lại). Xu hướng màu: [R3_TRENDS](R3_TRENDS.md).

**Quy ước:** "?" là chưa xác minh, không có nghĩa là không có. [Cxx] tra ở mục 8. **(t)** là chỉ thấy đoạn trích tìm kiếm. Chưa cài thử sản phẩm nào. Giá là USD, cửa hàng Mỹ, đổi theo vùng.

## 1. Kết luận chính

1. **Snapseed là mối đe dọa miễn phí lớn nhất** với bản điện thoại: curves, HSL, Color Grade, film, hạt, halation, bloom, nhập LUT, xử lý hàng loạt, không quảng cáo, không thu tiền [C01]. Chỉ "có film, có hạt, miễn phí" thì không còn là khác biệt.
2. **Hạt của phần lớn app khá đơn giản.** Trong 10 sản phẩm, chỉ Dehancer được xác minh có chỉnh hạt riêng theo vùng tối, giữa, sáng [C02].
3. **Điểm đau lặp lại là thu phí và mất bản sửa**, không phải thiếu bộ lọc (mục 6).
4. **Khoảng trống hợp với ta:** chạy ngay trong trình duyệt trên cả máy tính và điện thoại, không cài, không tài khoản, dùng được khi mất mạng, có hạt và film nghiêm túc. Không thấy sản phẩm nào trong 10 cái được xác minh có đủ cả tổ hợp này; nhiều ô còn "?" nên đây là giả thuyết.
5. **Hai giá trong bản trước cần cập nhật:** Lightroom 1TB là 14,99/tháng (không còn 11,99) với người mua mới từ 20/03/2026 [C03 (t)]; VSCO có hai bảng giá lệch nhau (mục 5).

## 2. Công cụ màu

| Sản phẩm | Cân bằng trắng | Sáng / tối | Curves | HSL | Bánh xe màu | Da |
|---|---|---|---|---|---|---|
| **Lightroom** | Có [C04 (t)] | Có [C05] | Có trong bản desktop, từ kiến thức chung; mobile ? | Có, Color Mixer [C04 (t)] | Tối, giữa, sáng, kèm Blending và Balance [C06 (t)] | Mặt nạ và làm mịn; thanh riêng ? |
| **Capture One** | ? (chưa đọc tài liệu) | ? | Có, gồm kênh R, G, B [C07 (t)] | Color Editor: Basic, Advanced, Skin Tone [C08 (t)] | Master và 3-way [C09 (t)] | **Mạnh nhất:** tab Skin Tone, thanh Uniformity cho hue, saturation, lightness [C08 (t)] |
| **VSCO** | Có [C10] | Có, Tone [C10] | ? | Có [C10] | Không thấy; có Split Tone [C10] | Skin Tone [C10], làm mịn da [C11] |
| **RNI Films** | ? | Có [C12] | Có [C12] | Có [C12] | ? | ? |
| **Dehancer Desktop** | Temperature, Tint; bù cho nguồn [C13] | Darks, Lights; Film Compression [C13] | Không thấy trong sách hướng dẫn [C13] | Không thấy [C13] | Không thấy; thay bằng Color Head CMY theo vùng [C13] | Smart Skin Mask, dùng cho độ nét [C13] |
| **DxO FilmPack 8** | ? | Có [C14] | Có hơn 10 curve mẫu cho film quét; curve tự do ? [C15] | Có [C15] | Không thấy; có split toning [C15] | ? |
| **Darkroom** | Temperature, Tint, Auto, ống hút [C16] | Có [C17] | RGB và **HSL curves** [C16] | Có [C16] | Tối, giữa, sáng [C16] | ? |
| **Snapseed** | Có [C01] | Có, Tonality [C01] | Có [C01] | Có, Color HSL [C01] | Có Color Grade; dạng giao diện ? [C01] | Portrait [C01] |
| **Tezza** | ? | ? | ? | Có [C18] | ? | ? |
| **Prequel** | ? | ? | ? | ? | ? | ? ("bộ công cụ chỉnh nâng cao" có trả phí [C19]) |

## 3. Preset, film, hạt

| Sản phẩm | Preset | Mô phỏng film | Thanh hạt, đúng tên | Halation / bloom |
|---|---|---|---|---|
| **Lightroom** | Rất nhiều; 12 preset gợi film dựng sẵn [C05] | Preset, không phải mô hình film | **Amount, Size, Roughness** [C20 (t)] | Không có halation sẵn [C21]; có hiệu ứng glow [C05] |
| **Capture One** | Styles | Style | **Type** (Fine Grain, Silver Rich, Soft, Cubic, Tabular, Harsh), **Impact, Granularity** [C22, bản 8, khoảng 2014]; tài liệu hiện hành xác nhận Type, Impact, Granularity [C23 (t)] | ? |
| **VSCO** | 15 miễn phí, hơn 200 trả phí [C24] | Film X | **Strength, Size, Color** [C25] | Halation: **Strength, Size, Range, Tint** [C26]; Bloom: Strength, Size, Range [C27 (t)] |
| **RNI Films** | Gói film âm bản, dương bản, lấy ngay, đen trắng, cổ [C12] | Có, là lõi sản phẩm | Grain 2.0: mô tả cấu trúc, màu, độ phân giải; **tên thanh ?** [C12] | Có cả hai [C12] |
| **Dehancer** | 86 preset trên iOS [C28] | Profile film và giấy in | **Film Type, Processing Mode, Size, Amount, Shadows, Midtones, Highlights, Film Resolution, Chroma**; mẫu 8, 16, 35, 65 mm với ISO 50, 250, 500 [C02] | Halation 10 mục điều khiển, có Source Limiter, Local/Global Diffusion, Hue, Blue Comp. [C13] |
| **DxO FilmPack 8** | 153 kiểu film và 4 kiểu máy số [C15] | Theo đường đáp ứng film đo được, theo lời hãng [C29] | Chỉnh được [C29]; tên thanh ở bản 8 **?**. Bản 3 có Intensity, Size [C30 (t)] | Light leak có [C29]; halation ? |
| **Darkroom** | Nhóm Kodak, Fuji, Ilford, Vintage [C17] | Preset | Một thanh **Grain** [C17]; thanh phụ ? | Có cả hai [C17] |
| **Snapseed** | Looks, nhập preset và LUT [C01] | 11 film trong camera; hãng nêu Kodak, Fuji, Agfa, Polaroid, Technicolor [C31] | Grainy Film: **Grain, Style Strength** [C32, tài liệu cũ]; công cụ Grain mới: thanh ? | Có cả hai [C01] |
| **Tezza** | Hơn 40 [C18] | Hiệu ứng và khung film | Có Grain; thanh ? [C18] | ? |
| **Prequel** | Hơn 800 hiệu ứng, bộ lọc [C19] | Bộ lọc như Night Film [C19] | Có bộ lọc Grain [C33 (t)]; thanh ? | ? |

Lưu ý: tài liệu Adobe mô tả Roughness không thống nhất: nơi là độ đều của hạt, nơi là độ sắc [C20 (t)]. Ta nên đặt tên thanh theo điều mắt thấy, ví dụ "Thô" hoặc "Đều".

## 4. Nền tảng và xuất ảnh

| Sản phẩm | Điện thoại | Máy tính | Xuất ảnh |
|---|---|---|---|
| **Lightroom** | iOS, Android | Mac, Windows, web | ? (chưa đọc tài liệu xuất) |
| **Capture One** | iPad, iPhone [C34] | Mac, Windows | ? |
| **VSCO** | iOS đủ tính năng; bảng giá ghi gói Pro "iOS and desktop only" [C24] | Có [C24] | ? |
| **RNI Films** | iOS 15 trở lên; Android ? | Mac chip M1 trở lên [C12] | Có HDR; định dạng khác ? [C12] |
| **Dehancer** | **iOS 26 trở lên** [C28] | Desktop, plugin, bản online [C35] | Desktop: **JPEG, TIFF 8/16 bit**, giữ metadata, xuất cả dự án [C13] |
| **DxO FilmPack 8** | Không thấy | Windows, macOS; plugin PhotoLab, Photoshop, Lightroom [C29] | ? |
| **Darkroom** | iPhone, iPad | Mac, Vision Pro; **chỉ có Apple** [C16] | AVIF, JPEG XL, TIFF nén, PNG, Display P3, watermark; Quick Save bỏ qua bảng xuất [C36] |
| **Snapseed** | iOS 17 trở lên, Android | Không thấy | ? |
| **Tezza** | iOS 17.2 trở lên; Android ? | ? | Một người dùng nói ảnh ra chỉ khoảng 3 megapixel, 2023 [C18] |
| **Prequel** | iOS 16 trở lên; Android ? | ? | ? |

Nền tảng của Lightroom, Capture One và Snapseed Android ghi theo hiểu biết chung và các bài đã xem, chưa đối chiếu trang yêu cầu hệ thống.

## 5. Giá và giới hạn

| Sản phẩm | Giá | Giới hạn đáng chú ý |
|---|---|---|
| **Lightroom** | 1TB: 14,99/tháng cam kết năm, 22,49 theo tháng, 149,99/năm trả trước, người mua mới từ 20/03/2026 [C03 (t)]. Mobile: 1,99 đến 7,99/tháng, 19,99 đến 49,99/năm tùy dung lượng [C05] | Mobile miễn phí thiếu masking, healing, RAW, hàng loạt [C37 (t)]. App Store vẫn liệt kê gói 1TB 9,99 [C05]: chưa rõ còn bán không |
| **Capture One** | Pro 28/tháng, 216/năm, 349 mua đứt; All in One 38/tháng, 296,04/năm [C38, bên thứ ba, 21/11/2026] | Trang chính thức không hiện giá [C34]. Một trang theo dõi khác ghi mua đứt 508 (t), mâu thuẫn. Bản mua đứt không có cập nhật mới [C34] |
| **VSCO** | Web: Pro 59,99/năm hoặc 12,99/tháng; One 499,99/năm [C24]. App Store: Plus 39,99/năm, Pro 69,99/năm hoặc 14,99/tháng [C11] | Miễn phí: 15 preset, 1 Recipe [C24]. Trang web không còn nêu Plus, App Store vẫn có |
| **RNI Films** | Miễn phí kèm gói mở đầu; gói film 3,99 mua đứt; Pro 9,99/năm hoặc 0,99 đến 1,99/tháng [C12] | Phần nào thuộc Pro: ? |
| **Dehancer** | Desktop mua đứt 449, 2 máy [C39]; Studio 49/tháng tính theo năm (588) [C35]. iOS: 89,99/năm không giới hạn, 49,99/năm chỉ ảnh [C28]. Plugin ảnh mua đứt 249 (t) | iOS thu tiền ở bước **xuất** |
| **DxO FilmPack 8** | 149,99; nâng cấp 89,99; mua đứt [C14]. Đang giảm đến 50%, hết 03/01 [C29] | Thử 30 ngày đủ tính năng [C29] |
| **Darkroom** | 9,99/tháng, 39,99/năm, 99,99 trọn đời [C16] | Dùng thử công cụ trả phí được, trả tiền khi **xuất**; curves, color grading, bloom, halation là trả phí [C40] |
| **Snapseed** | 0 | Không thuê bao, quảng cáo, watermark [C01] |
| **Tezza** | Pro 6,99/tháng, 39,99/năm; Luxe 9,99/tháng, 59,99/năm; tuần 4,99 [C18] | Có preset phải theo dõi Instagram mới mở [C18] |
| **Prequel** | Tuần 2,99 đến 5,99; năm 14,99 đến 39,99 [C19] | Nhãn miễn phí và trả phí bị chê khó phân biệt [C19] |

## 6. Phàn nàn của người dùng

**Cẩn trọng:** trang App Store chỉ hiện vài đánh giá, nhiều cái đã cũ, và điểm trung bình các app có hiện điểm đều từ 4,7 trở lên (Dehancer iOS chưa đủ đánh giá để hiện). Bảng này cho thấy loại vấn đề, không cho biết tỉ lệ.

| Vấn đề | Bằng chứng | Loại | Tin cậy |
|---|---|---|---|
| Thuê bao, bị tính tiền, khó hủy | Prequel 09/2021 và 07/2023 [C19]; Tezza 10/2025 [C18] | Lặp lại qua 2 app | Vừa |
| Thứ từng miễn phí thành trả phí | Prequel 07/2023, 02/2024 [C19]; RNI 01/2022 về watermark ngày tháng, hãng đã sửa [C12] | Lặp lại qua 2 app | Vừa |
| Treo, văng, mất bản sửa | Tezza 05/2022 và một đánh giá không rõ năm [C18]; Darkroom 08/2023 sau 10 đến 20 ảnh trong phiên khoảng 1.500 ảnh [C36]; ghi chú bản vá của RNI sửa lỗi "My Edits" biến mất [C12] | Lặp lại qua 3 app | Vừa |
| Bảng điều khiển che ảnh | Snapseed sau khi đổi giao diện: 2 đánh giá, ngón tay và thanh công cụ che ảnh, xin bản cũ [C01] | Lặp lại trong 1 app | Vừa |
| Ép theo dõi mạng xã hội hoặc tạo tài khoản | Tezza 01/2023, 10/2025 [C18]; RNI đòi đăng nhập Apple, 2022 [C12] | Lặp lại | Vừa |
| Preset cháy sáng, quá rực | Lightroom mobile 09/2024 [C05]; bên bán preset cũng nêu lỗi lục chói, da cam [C41] | 1 người + 1 bên bán hàng | Thấp |
| Hạt trong preview khác bản xuất | Lightroom [C21] | Chuyên gia | Vừa |
| Hạt không làm theo lớp được | Capture One: có vài yêu cầu trong diễn đàn [C42 (t)]; hiện trạng ? | Lặp lại | Vừa |
| Tăng giá | Capture One tăng 6% năm 2026 [C38] | Sự kiện; phản ứng người dùng 2026 chưa đọc được | Vừa |
| FilmPack: preview chậm trên máy cũ, trình duyệt ảnh thiếu lọc | [C14] | Một người đánh giá | Vừa |
| Dehancer iOS: video tụt khung hình, 06/2024 | [C28] | Cá nhân | Thấp |

## 7. Thiếu gì, và ta nên làm gì

| Sản phẩm | Thiếu hoặc yếu (đã xác minh) | Điều ta học hoặc khai thác |
|---|---|---|
| Lightroom | Không có halation sẵn [C21]; thuê bao | Halation và hạt đúng ở bản xuất |
| Capture One | Đắt; điện thoại nằm trong gói All in One [C38] | Mượn ý tưởng "đồng đều màu da" bằng một thanh đơn giản |
| VSCO | Bản miễn phí chỉ 15 preset | Cho đủ film ngay từ đầu |
| RNI Films | Hệ Apple là chính, Android ? | Trình duyệt chạy được nhiều máy |
| Dehancer | Không thấy HSL, curves [C13]; cần iOS 26 [C28] | Hạt theo vùng sáng, nhưng gói sau nút "nâng cao" |
| DxO FilmPack | Không thấy bản điện thoại | Cùng một look trên điện thoại và máy tính |
| Darkroom | Chỉ Apple [C16] | Cho **thử hết rồi mới xuất**; HSL curves là ý hay cho sau này |
| Snapseed | Giao diện mới bị chê che ảnh [C01] | **Ảnh luôn thấy trọn khi kéo thanh** |
| Tezza, Prequel | Nặng 792 MB và 444 MB [C18, C19]; ép trả phí | Nhẹ, mở là dùng, không tài khoản |

**Bộ thông số hạt đề xuất** (giả thuyết, rút từ mục 3): mặc định 2 thanh *Lượng* và *Cỡ*; phần nâng cao có *Độ thô*, *Màu hạt*, *Tối / Giữa / Sáng*. Preview ở cỡ thật phải khớp bản xuất.

**Mức tối thiểu để không bị coi là thiếu** (giả thuyết): cân bằng trắng, sáng/tối, curves RGB, HSL, tách màu ba vùng, hạt, halation, sao chép chỉnh sửa, xuất JPEG chất lượng cao giữ đúng kích thước gốc. Snapseed và Darkroom có gần đủ bộ này theo tài liệu của họ.

**Không nên làm:** đua số bộ lọc với Prequel (hơn 800) hay DxO (153); khóa tính năng sau khi đã cho miễn phí.

## 8. Nguồn

Tất cả tra ngày 29/12/2026. "Đọc" là mở được trang; "trích" là chỉ thấy đoạn tóm tắt tìm kiếm.

| Mã | Nguồn | Ngày trang | Mức |
|---|---|---|---|
| C01 | https://apps.apple.com/us/app/snapseed/id439438619 | bản 4.2.5, 15/12 | Đọc |
| C02 | https://www.dehancer.com/learn/article/grain | ? | Đọc, chính thức |
| C03 | https://helpx.adobe.com/lightroom/desktop/kb/lightroom-1tb-plan-faq.html | 2026 | Trích, trang chặn (403) |
| C04 | https://helpx.adobe.com/au/lightroom/web/edit-photos/apply-effects/adjust-color.html | ? | Trích |
| C05 | https://apps.apple.com/us/app/id878783582 | 12/2026 | Đọc |
| C06 | https://blog.adobe.com/en/publish/2020/10/20/introducing-color-grading | 20/10/2020 | Trích |
| C07 | https://support.captureone.com/hc/en-us/articles/360002594857 và 360002612118 (chưa chắc trang nào nói về Curve) | ? | Trích |
| C08 | https://support.captureone.com/hc/en-us/articles/360002596077 | ? | Trích, trang chặn (403) |
| C09 | https://support.captureone.com/hc/en-us/articles/360002594937 | ? | Trích |
| C10 | https://intercom.help/vsco/en/articles/12698508 | 25/11/2026 | Đọc, chính thức |
| C11 | https://apps.apple.com/us/app/vsco-photo-editor-presets/id588013838 | 12/2026 | Đọc |
| C12 | https://apps.apple.com/us/app/id1017098672 | bản 5.60.0, 18/12 | Đọc |
| C13 | https://www.dehancer.com/learn/article/desktop-manual | ? | Đọc, chính thức |
| C14 | https://www.slrlounge.com/dxo-film-pack-8-review/ | 12/03/2026 | Đọc |
| C15 | https://www.dxo.com/dxo-filmpack/features/ | ? | Đọc, chính thức |
| C16 | https://darkroom.co/llms.txt | ? | Đọc, chính thức |
| C17 | https://darkroom.co/help/guide/vintage-film.md | ? | Đọc, chính thức |
| C18 | https://apps.apple.com/us/app/id1393061654 | 12/2026 | Đọc |
| C19 | https://apps.apple.com/us/app/id1325756279 | bản 2.107.0, 21/12 | Đọc |
| C20 | https://helpx.adobe.com/camera-raw/using/vignette-grain-effects-camera-raw.html và trang mobile "adjust effects" | ? | Trích, trang chặn (403) |
| C21 | https://fstoppers.com/education/how-make-digital-photos-look-film-lightroom-902358 | 14/05/2026 | Đọc |
| C22 | https://www.captureone.com/blog/film-grains-photorealistic-right-way | khoảng 11/2014 | Đọc, chính thức nhưng cũ |
| C23 | https://support.captureone.com/hc/en-us/articles/360002616398 | ? | Trích |
| C24 | https://www.vsco.co/subscribe/plans | 12/2026 | Đọc, chính thức |
| C25 | https://www.vsco.co/features/photo-grain | ? | Đọc, chính thức |
| C26 | https://www.vsco.co/features/halation | ? | Đọc, chính thức |
| C27 | https://www.vsco.co/features/bloom | ? | Trích |
| C28 | https://apps.apple.com/us/app/id6443648413 | 12/2026 | Đọc |
| C29 | https://www.dxo.com/dxo-filmpack/ | 12/2026 | Đọc, chính thức |
| C30 | https://www.imaging-resource.com/ir-archive/software-reviews/software-review-dxo-filmpack-3/ | bản 3, cũ | Trích |
| C31 | https://www.digitaltrends.com/photography/google-releases-big-v4-0-update-for-its-popular-snapseed-editing-app-on-android/ | 08/05/2026 | Đọc |
| C32 | https://support.google.com/snapseed/answer/6158233?hl=en | ?, có vẻ trước bản 4 | Đọc, chính thức |
| C33 | https://apps.apple.com/sg/app/id1325756279?l=zh-cn | ? | Trích |
| C34 | https://www.captureone.com/en/pricing | 12/2026 | Đọc, chính thức |
| C35 | https://www.dehancer.com/pricing | 12/2026 | Đọc, chính thức |
| C36 | https://apps.apple.com/us/app/id953286746 | bản 7.8, 21/12 | Đọc |
| C37 | https://helpx.adobe.com/lightroom/mobile/get-started/adobe-lightroom-on-mobile-faq.html | ? | Trích |
| C38 | https://thepostflow.com/post-production/software-plugins/capture-one-pricing/ | 21/11/2026 | Đọc, bên thứ ba |
| C39 | https://www.dehancer.com/pricing/lifetime/desktop | 12/2026 | Đọc, chính thức |
| C40 | https://darkroom.co/help/membership/darkroom+ | ? | Đọc, chính thức |
| C41 | https://mastinlabs.com/blogs/photoism/best-fujifilm-lightroom-presets-in-2026-what-actually-works-and-what-doesn-t | 2026 | Đọc, bên bán preset |
| C42 | https://support.captureone.com/hc/fr/community/posts/360012482897-Film-Grain-as-Layer-Adjustable-Tool | ? | Trích |

**Không đọc được, không tìm cách vượt:** helpx.adobe.com, support.captureone.com, petapixel.com, androidauthority.com, newsshooter.com (403); northlight-images.co.uk (401); trang mua plugin ảnh của Dehancer (500).

**Việc còn nợ:** cài thử Snapseed, VSCO, Darkroom bản miễn phí để điền các ô "?" về thanh hạt và xuất ảnh; đọc diễn đàn (Reddit chưa tìm được bài nào) trước khi kết luận về mức độ phổ biến của phàn nàn.
