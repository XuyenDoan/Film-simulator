# Tự động triển khai

    merge vào main → GitHub Actions: build + test → tạo release → máy chủ ở nhà tải bản mới (kiểm tra mỗi phút)

- Test hỏng thì không có release, web giữ nguyên bản cũ.
- Máy chủ (`server.mjs`) chỉ tải **một file HTML**, đối chiếu SHA-256 rồi mới đưa lên. Không chạy mã nào từ repo, không mở cổng ra Internet, không cần token.
- Không dùng self-hosted runner, vì repo công khai: pull request của người lạ có thể chạy mã trên máy.

| Việc | Cách làm |
|---|---|
| Xem bản đang chạy | `http://127.0.0.1:3003/healthz` |
| Xem nhật ký | `releases/deploy.log`, cạnh `server.mjs` |
| Quay lại bản cũ | `git revert` commit lỗi rồi merge vào `main` |
| Đổi cổng, địa chỉ | biến `PORT`, `HOST`, `CHECK_SECONDS`, `SOURCE` |

`server.mjs` không tự cập nhật. Khi sửa file này, chép lại vào máy chủ rồi khởi động lại.
