# SESSION_005 (2026-12-29 đến 2026-12-30)

## Mục tiêu

Nâng app thành studio chỉnh màu: nghiên cứu, thiết kế, engine, code, duyệt độc lập, kiểm thử, persona.

## Đã thực hiện

- 39 look tự pha, chỉnh tay đầy đủ (đường cong, bánh xe, dải màu, da, kính lọc đen trắng), hạt 4 mức, so sánh, lịch sử, dự án, lưu JPEG/PNG/WebP và khung đăng mạng.
- Duyệt: thiết kế, màu, kiến trúc, code (3 vòng), hai người kiểm thử (2 lượt), chuyên gia chân dung (2 lượt), persona (10 + 7). Tất cả là AI.

## File tạo / chỉnh sửa

Engine: `styles.ts`, `grade.ts`, `renderer.ts`, `look.ts`. Giao diện: `src/ui/*`. Tài liệu: `docs/studio/`. Công thức look khóa ở `test/recipes.json`.

## Quyết định và lý do

`docs/studio/DECISION_LOG.md`.

## Kết quả kiểm thử

Engine 33/33, trình duyệt 65/65, bố cục 8 cỡ và máy chủ đạt. Chi tiết: `docs/studio/QA_REPORT.md`.

## Còn dang dở

- Đã push vào `main`, lên web là bản 13. Chủ dự án thử trên điện thoại: chọn look thì ảnh chớp rồi đen; đã sửa trên máy (S-031), chờ đưa lên và thử lại trên đúng máy đó.
- Chưa thử trên điện thoại thật, Safari, Firefox; chưa có người thật dùng.

## Hướng dẫn tiếp tục

Đọc `docs/studio/PROJECT_STATUS.md`. Sửa màu ở `grade.ts` thì sửa cả shader trong `renderer.ts`. Không đổi công thức look đã lên web: thêm phiên bản mới.
