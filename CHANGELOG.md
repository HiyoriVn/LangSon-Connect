# Lịch sử thay đổi

## v0.2.0-backend-foundation — 06/12/2026 (nhánh `feat/backend-foundation`)

- Cấu hình Wrangler (`wrangler.toml`), mẫu biến môi trường cục bộ (`.dev.vars.example`), kiểm tra kiểu cho Pages Functions (`tsconfig.functions.json`) và script npm (`typecheck`, `db:migrate:local`, `pages:dev`).
- Tạo migration D1 đầu tiên (`migrations/0001_backend_foundation.sql`) với các bảng `users`, `sessions`, `auth_rate_limits` và `audit_logs`.
- Triển khai Cloudflare Pages Functions tại `functions/api/`:
  - `GET /api/health` kiểm tra kết nối D1 và trạng thái schema.
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
  - `GET /api/profile`, `PATCH /api/profile`, `POST /api/profile/password`.
  - `GET /api/admin/users`, `PATCH /api/admin/users/[id]/role` có kiểm tra phân quyền vai trò (`admin`).
- Bổ sung bảo mật máy chủ: hash mật khẩu PBKDF2-SHA256 (100.000 vòng + salt ngẫu nhiên + so sánh hằng thời gian), phiên lưu dạng hash SHA-256 trong D1, cookie `HttpOnly` + `SameSite=Lax` + `Secure` trên HTTPS, kiểm tra `Origin`/`Referer`/`Sec-Fetch-Site`, giới hạn tần suất (rate limit) trên D1 và tiêu đề bảo mật HTTP. Không tạo tài khoản quản trị mật khẩu mặc định trong mã nguồn.
- Kết nối giao diện React (`src/auth.tsx`, `src/main.tsx`, `src/style.css`): giữ nguyên toàn bộ nội dung công khai cho khách chưa đăng nhập, thêm trang `#/account` (đăng nhập, đăng ký, cập nhật hồ sơ, tải/nén ảnh đại diện, đổi mật khẩu, đăng xuất) và cập nhật trạng thái tài khoản trên `#/community`.
- Sửa lỗi kiểm tra kiểu TypeScript sẵn có tại `src/main.tsx`.

## v0.1.0-preview — 06/12/2026

- Đóng mốc preview React, Vite và TypeScript.
- Có tìm kiếm toàn trang, bài hướng dẫn kỹ năng số và YouTube, khám phá theo chuyên mục, liên kết bản đồ và chấm sao trên thiết bị.
- Có từ điển, flashcard Tày, Nùng, Dao, hội thoại Việt–Anh và quiz đoán địa danh, trang phục.
- Có giao diện thử nghiệm dịch Việt–Anh dùng API trình duyệt, với trạng thái báo khi môi trường chưa hỗ trợ.
- Thêm tài liệu bàn giao, quy tắc cho coding agent và quy tắc loại file sinh ra hoặc nhạy cảm khỏi Git.
