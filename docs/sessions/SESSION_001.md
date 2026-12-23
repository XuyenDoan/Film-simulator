# SESSION_001 (2026-12-23)

## Mục tiêu

Làm ứng dụng màu film, đưa lên GitHub, chạy trên máy chủ ở nhà và tự triển khai khi merge vào `main`.

## Đã thực hiện

- Viết ứng dụng (`baf5fab`), chia test trình duyệt ra 4 máy (`ab092e5`), sửa Lưu trên Android (`d7ef04e`), thêm cuộn film và khung (`412b772`), làm test ổn định hơn (`9a45173`).
- Dựng máy chủ ở `D:\Dev\WebServer\apps\film-look-lab` (127.0.0.1:3003) và Quick Tunnel, chạy bằng hai Scheduled Task `WebServer film-look-lab` và `WebServer film-look-lab tunnel`. Người dùng đã đồng ý mở tunnel.
- Thêm mục film-look-lab vào `DEPLOYMENTS.md` và `INFRA_STATE.md` của WebServer.
- Tạo `CLAUDE.md`, `docs/PROJECT_STATE.md` và ghi chú này.

## Quyết định và lý do

- TypeScript thuần + WebGL2, đóng thành một file HTML: mở được không cần mạng, cùng một bản cho máy tính và điện thoại.
- Viết mới phần xử lý màu, không chép NOVA/M-Film: tránh ràng buộc giấy phép.
- Máy chủ tự kéo bản mới thay vì self-hosted runner: repo công khai.
- Chỉ iOS/iPadOS dùng bảng chia sẻ khi lưu; Android tải thẳng.
- NEF dùng ảnh JPEG có sẵn trong file, không tráng RAW.
- Commit bằng địa chỉ noreply của GitHub để không lộ email.

## Kết quả kiểm thử

- Lần chạy đầy đủ cuối trên máy: engine 15, server 1, browser 15 đạt; bố cục đạt ở 6 cỡ màn hình; không có lỗi.
- Pipeline của `9a45173`: tất cả đạt, đã lên web.
- Độ lệch màu ảnh lưu so với phép tính: ΔE trung bình 0,07–0,16; `.cube` 0,008–0,077.
- Tắt thử máy chủ: tự lên lại sau 46 giây. Sau khi máy khởi động lại lúc 18:18, web và tunnel cũng tự lên.
- Khi viết ghi chú này không chạy lại test, vì không đổi mã.

## Lỗi và cách xử lý

- Pipeline lần đầu hỏng vì WebGL phần mềm vượt 60 giây: chia test, tăng giới hạn.
- Pipeline `412b772` hỏng ở `browser:1/4`, không tái hiện được trên máy. Đổi chờ cố định thành chờ theo điều kiện và tăng thời gian thì đạt. Nguyên nhân có lẽ là chờ quá ngắn, chưa chứng minh được.

## Còn dang dở

Không có việc đang làm dở. Phần chưa kiểm chứng và đề xuất: xem `docs/PROJECT_STATE.md`.

## Hướng dẫn tiếp tục

Mở Claude Code tại `D:\Dev\Projects\film-look-lab`, gõ "resume project".
