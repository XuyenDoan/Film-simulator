# Film Look Lab

Ứng dụng tạo màu film cho ảnh, chạy trong trình duyệt trên máy tính và điện thoại. Trả lời bằng tiếng Việt, ngắn gọn.

Repo này **công khai**: không ghi tên thật, email, mật khẩu, token hay địa chỉ tunnel vào bất kỳ file nào, kể cả ghi chú.

## Lệnh

    npm install
    npm run build            # kiểm tra kiểu + tạo film-look-lab.html
    npm test                 # tất cả: engine, browser, layout, server
    npm test -- engine       # một phần; browser:1/4 là một phần tư bài test trình duyệt

Phải build trước khi test: `browser` và `layout` chạy trên `film-look-lab.html`. File này là kết quả build, không commit, không sửa tay.

## Cấu trúc

- `src/engine/`: màu, film, LUT, đọc ảnh/EXIF, khung và contact sheet. `look.ts` tính màu và tạo LUT; `renderer.ts` (WebGL2) áp LUT, phơi sáng, halation và hạt. Công thức phơi sáng có ở cả hai (`applyGain` và `g()` trong shader): sửa thì sửa cùng lúc.
- `src/ui/`: giao diện, TypeScript thuần, không framework.
- `films.data.ts` được tạo bởi `scripts/make-films.mjs`, không sửa tay.
- `deploy/server.mjs`: máy chủ, tự tải bản mới. Chi tiết ở `deploy/README.md`.

## Quy tắc

- Không chép mã từ NOVA (có Commons Clause) hay M-Film (GPL-2.0). Chỉ tham khảo ý tưởng. Dữ liệu film lấy từ t3mujinpack (MIT), ghi ở `THIRD-PARTY.md`.
- Ảnh chỉ xử lý trên thiết bị, không tải lên đâu. Trang phải chạy được khi không có mạng, từ một file HTML.
- Giao diện không được vỡ ở 6 cỡ màn hình trong `test/shots.mjs`.
- Chỉ iPhone/iPad mở bảng chia sẻ khi lưu; thiết bị khác tải thẳng.
- Push hoặc merge vào `main` là đưa lên web thật. Chỉ commit/push khi được yêu cầu.
- Không dùng self-hosted runner: repo công khai, pull request của người lạ có thể chạy mã trên máy.
- `deploy/server.mjs` không tự cập nhật: sửa xong phải chép sang `D:\Dev\WebServer\apps\film-look-lab` và khởi động lại task, sau khi được đồng ý. Đọc `D:\Dev\WebServer\CLAUDE.md` trước khi đụng tới thư mục đó.
- Máy GitHub không có GPU nên test trình duyệt chạy chậm: chờ theo điều kiện, không chờ thời gian cố định.

## Từ khóa

- **resume project** (và khi bắt đầu session): đọc `docs/PROJECT_STATE.md`, tiếp tục việc dang dở. Chỉ đọc session gần nhất khi cần. Ghi chú mâu thuẫn với thực tế thì báo và xác minh trước.
- **checkpoint**: cập nhật `docs/PROJECT_STATE.md` và ghi chú session: đã xong, chưa xong, kết quả kiểm thử thực tế.
- **handoff**: đưa việc đang chạy về trạng thái an toàn, checkpoint, rồi in prompt bàn giao ngắn.

`PROJECT_STATE.md` giữ ngắn, thay nội dung cũ thay vì nối thêm. Mỗi session một file `docs/sessions/SESSION_NNN.md`, tạo từ `_TEMPLATE.md`. Không đánh dấu hoàn thành việc chưa làm hoặc chưa xác minh.
