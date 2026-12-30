# Nhật ký quyết định

| Mã | Ngày | Quyết định | Ai quyết | Lý do |
|---|---|---|---|---|
| S-001 | 2026-12-29 | Nâng cấp Film Look Lab, không viết app mới | AI, theo quyền chủ dự án giao | Yêu cầu nói dùng dự án có sẵn; engine WebGL2, 53 film, cuộn film và bộ test dùng lại được |
| S-002 | 2026-12-29 | Làm trên nhánh `studio`, không commit hay push khi chưa được đồng ý | AI | Push `main` là triển khai thật |
| S-003 | 2026-12-29 | Yêu cầu mới của chủ dự án thay điều "chưa làm tính năng trước khi có người thật thử" | Chủ dự án | Bản yêu cầu ngày 2026-12-29 đòi app đầy đủ. Bằng chứng từ người thật vẫn thiếu, phải ghi rõ |
| S-004 | 2026-12-29 | Look mới dùng tên riêng và ghi "lấy cảm hứng", không nói là mô phỏng chính thức | Chủ dự án | Mục 5.3 của bản yêu cầu |
| S-005 | 2026-12-29 | Duyệt giai đoạn nghiên cứu | AI, sau hai phản biện độc lập | Lỗi chặn đã sửa; khoảng trống còn lại là chưa có người dùng thật |
| S-006 | 2026-12-29 | Giữ cách gộp cân trắng của film có sẵn; look phong cách có cân trắng trong công thức | AI, theo số đo của phản biện B | Dời đi làm Gold 200 lệch tới 3,27 ΔE |
| S-007 | 2026-12-29 | Giữ da mặc định 50% cho look phong cách, 0% cho film có sẵn | AI | Look mới cần da đẹp; film cũ phải đúng màu |
| S-008 | 2026-12-29 | Giữ nhận diện "bàn soi phim" xám trung tính, chỉ đổi bố cục | AI | Đã có bản sắc riêng; xám trung tính không làm lệch mắt |
| S-009 | 2026-12-29 | LUT chỉ giữ 8 dải màu và look; các bước khác tính trong shader | AI, theo phản biện màu B2 | Kéo thanh nhanh, đường cong dốc vẫn đúng |
| S-010 | 2026-12-29 | Chưa bao giờ dùng app thì ảnh đầu tiên mở ở màu Gốc | AI | Người mới cần thấy ảnh của mình trước khi thấy màu |
| S-011 | 2026-12-29 | Trong cuộn, Sáng, Ấm/lạnh, Lục/hồng mặc định chỉ cho ảnh đang mở | AI, theo phản biện UX B4 | Mỗi ảnh một ánh sáng khác nhau |
| S-012 | 2026-12-29 | Xóa vị trí chụp bật sẵn khi lưu | AI | Người đăng ảnh thường không biết file có GPS |
| S-013 | 2026-12-29 | Sửa hai lỗi có sẵn trên bản web ngay trong bản mới, không vá riêng | Chủ dự án | "Làm mới trước đi, trong bản mới sửa luôn lỗi cũ" |
| S-014 | 2026-12-29 | Thay 15 công thức look và khóa mọi công thức bằng mã kiểm tra | AI, theo phản biện màu | Look cũ người dùng đã lưu không được đổi màu |
| S-015 | 2026-12-29 | Mỗi lúc chỉ một trang đang mở được ghi cuộn hoặc ảnh dở; trang kia được báo | AI, theo phản biện kiến trúc R2 | Hai trang ghi chồng làm mất ảnh |
| S-016 | 2026-12-29 | Lưu cả cuộn dùng bộ dựng ảnh riêng | AI, theo phản biện code C1 | Dùng chung làm lẫn dải ảnh khác vào file |
| S-017 | 2026-12-29 | Ánh sáng của ảnh lẻ và của cả cuộn tách nhau; màu thì đi theo | AI, theo phản biện code M4 | Ảnh này sáng không có nghĩa cuộn kia cần sáng |
| S-018 | 2026-12-29 | Hạt nhỏ và nhẹ lại trên da; bớt hạt ở 11 look; sửa sắc đỏ của 4 look | AI, theo chuyên gia chân dung (chủ dự án yêu cầu) | Hạt loang trên mặt trông như da bị nám |
| S-019 | 2026-12-29 | Sửa thẳng công thức `@1`, khóa lại mã kiểm tra | AI | Các look này chưa từng lên web, chưa ai lưu |
| S-020 | 2026-12-29 | Film màu mặc định Giữ màu da 50; look lưu từ bản cũ vẫn để 0 | AI, theo chuyên gia chân dung | Nhiều film làm da cam, đỏ; look đã lưu không được đổi màu |
| S-021 | 2026-12-29 | Thêm thanh Đều màu da; chưa làm chỉnh riêng khuôn mặt | AI | Look "Da đều màu" hứa mà không làm được; chỉnh riêng mặt là phần lớn, để lộ trình |
| S-022 | 2026-12-30 | Chỉnh tay vẫn đi theo look mới, nhưng báo một lần kèm nút bỏ | AI, theo persona | Năm người bất ngờ; một người lại thích, nên không tự xóa |
| S-023 | 2026-12-30 | Ảnh mới luôn mở hộp lưu ở Ảnh đầy đủ | AI, theo persona | Khung 9:16 nhớ từ ảnh trước cắt mất ảnh sau |
| S-024 | 2026-12-30 | Đổi pha hạt thô: bớt lớp to, thêm lớp mịn | AI, theo persona | Hạt đặt mạnh loang thành mảng |
| S-025 | 2026-12-30 | Chỉnh riêng khuôn mặt, biểu đồ sáng, mã QR để bản sau | AI | Mỗi cái là phần lớn, chưa có người thật xác nhận cần |
| S-026 | 2026-12-30 | Look từ bản web cũ giữ da ở mức 0 cho tới khi bấm Bỏ chỉnh tay | AI, theo nghiệm thu | Màu cũ không được tự đổi |
| S-027 | 2026-12-30 | Không đưa báo cáo chân dung và link bài cá nhân lên repo công khai | AI, theo nghiệm thu | Liên quan tới người thật |
| S-028 | 2026-12-30 | Trong cuộn, tông sáng tối thuộc từng ảnh; đường cong, màu và hiệu ứng vẫn thuộc cả cuộn, có ghi rõ | AI, theo hai chuyên gia | Đủ cho việc hay gặp nhất mà không phải viết lại cách giữ cuộn |
| S-029 | 2026-12-30 | Rực rỡ lên bản 2; bản 1 giữ cho look đã lưu | AI, theo chuyên gia nhiếp ảnh | Màu đỏ rực bị bệt |
| S-030 | 2026-12-30 | Không đổi đường màu của 53 film, chỉ sửa lời giới thiệu | AI, theo chuyên gia màu | Dữ liệu mở, đang dùng trên web, chưa có ảnh quét để đối chiếu |
| S-031 | 2026-12-30 | Màn hình điện thoại chỉ dùng bảng màu 17; mỗi cỡ bảng một texture cố định; bảng 33 được so với bảng 17 sau mỗi lần nạp | AI, theo lỗi chủ dự án báo và người thử | Điện thoại thật chớp ảnh rồi đen. Bảng 17 lệch trung bình 0,08 ΔE, mắt không thấy. Chưa tái hiện được trên máy tính nên nguyên nhân mới là suy luận |
