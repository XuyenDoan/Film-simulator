# Báo cáo kiểm thử

Cập nhật 2026-12-30 (nhánh `studio`, chưa đưa lên web). Hai người kiểm thử xem build `83105943…`; test tự động chạy trên build `2594bc43…`, bản chuẩn bị phát hành. Người nghiệm thu cho ĐẠT build `793be0f2…`, trước ba sửa đổi nhỏ cuối cùng.

## Kết luận

Hai người kiểm thử độc lập, đều là **AI**, cho **ĐẠT** ở lượt kiểm lại. Không còn lỗi rất nặng hay nặng được biết. Hai lỗi nhỏ họ tìm thấy ở lượt cuối được sửa sau đó, có test riêng, chưa ai trong hai người xem lại. Các thay đổi sau đó (màu da, hạt, và sửa theo persona) cũng chưa qua hai người này, mà do người nghiệm thu cuối xem: [báo cáo](reviews/PHASE8_ACCEPTANCE.md).

## Test tự động trên bản này

| Phần | Kết quả |
|---|---|
| Engine | 33/33 |
| Trình duyệt (Edge) | 65/65 |
| Bố cục, 8 cỡ màn hình | Đạt |
| Máy chủ | Đạt |

## Kết quả theo người kiểm

| Người | Lượt 1 | Lượt 2 |
|---|---|---|
| 1, chức năng ([báo cáo](reviews/PHASE6_TESTER1.md)) | Không đạt: xem 100% mềm hơn file lưu | Đạt. 60 phép so ở 100 đến 300%: lệch lớn nhất 1/255 |
| 2, giao diện ([báo cáo](reviews/PHASE6_TESTER2.md)) | Không đạt: "Xem gốc" kẹt lại, chỉnh không thấy đổi | Đạt |

Trước đó code bị người duyệt trả về hai lần ([báo cáo](reviews/PHASE5_CODE_REVIEW.md)). Lỗi nặng nhất: lưu cả cuộn có thể trộn dải của ảnh khác vào file.

## Còn lại, đã biết

- Ảnh ám màu rất mạnh: chấm trắng không gỡ hết, app báo còn lệch.
- Ô số của thanh trượt cao 34 px trên màn hình chạm, chưa tới 44.
- "Về màu gốc" không bỏ phần cắt và khung; hai thứ này không hoàn tác được bằng Ctrl+Z.
- Đốm sáng nhỏ hơn khoảng 3 px không có quầng sáng.
- Nét 50 và 100 gần như bằng nhau ở cạnh rất gắt.
- Ảnh có cạnh trên khoảng 8200 px, không chỉnh gì: vài hàng điểm ảnh lệch tới 13/255 ở cạnh gắt.
- Mở ảnh khác đúng lúc ảnh đang mở được thêm vào cuộn: ảnh vừa thêm mất phần sáng riêng.
- Xóa một look đã lưu rồi kéo thanh chỉnh: nút Hoàn tác việc xóa biến mất.
- Look "Phim phẳng" làm môi hơi tím; "Neon Hong Kong" làm mặt hơi đỏ.
- Mặt tối dưới nắng gắt chỉ cứu được một phần, vì chưa chỉnh riêng được khuôn mặt.

## Chưa kiểm

- **Điện thoại thật, iPhone thật**, Safari, Firefox. Mọi kết quả trên điện thoại là giả lập trong Edge.
- Người thật dùng app, và người thật chấm màu các look.
- Chân dung người thật với nhiều tông da. Có một lượt thử trên ít tông da, báo cáo chân dung chỉ giữ trên máy của chủ dự án vì tả ảnh riêng.
- Trình đọc màn hình thật, file RAW thật của nhiều hãng, tờ chia sẻ thật của điện thoại.
