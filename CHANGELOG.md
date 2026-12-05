# Lịch sử thay đổi

## v0.3.0-community-admin — 06/12/2026 (nhánh `feat/community-admin`)

- Merge `feat/backend-foundation` (`d985820`) vào `main` và nâng cấp bộ đếm rate limiting trên D1 sang truy vấn nguyên tử (`ON CONFLICT ... DO UPDATE ... RETURNING`) để an toàn khi có request đồng thời.
- Thêm migration D1 mới `migrations/0002_community_admin.sql` (giữ nguyên `0001_backend_foundation.sql`) với các bảng `community_posts`, `community_comments`, `community_post_likes`, `item_reviews`, `content_reports`, `notifications`, `cms_explore_items`, `cms_lessons`, `cms_dictionary`.
- Thêm script `scripts/generate-seed.mjs` và migration seed lặp lại an toàn `migrations/0003_seed_initial_content.sql` (`INSERT OR IGNORE`) từ dữ liệu JSON hiện có.
- Triển khai API Cộng đồng, Đánh giá, Báo cáo, Thông báo và CMS công khai (`functions/api/community/*`, `functions/api/reviews*`, `functions/api/reports.ts`, `functions/api/notifications.ts`, `functions/api/content.ts`).
- Triển khai API Quản trị & Kiểm duyệt bảo vệ bằng RBAC (`functions/api/admin/dashboard.ts`, `moderation.ts`, `reports.ts`, `audit-logs.ts`, `users/[id]/status.ts`, `content/explore.ts`, `content/lessons.ts`, `content/dictionary.ts`).
- Thay cơ chế đánh giá `localStorage` trong `src/pages.tsx` bằng đánh giá công khai từ D1 (`src/reviews.tsx`), mỗi người dùng 1 đánh giá/mục (có thể cập nhật), tính điểm trung bình thực tế từ D1.
- Xây dựng giao diện Diễn đàn Cộng đồng (`src/community.tsx`) và Trang Quản trị `#/admin` (`src/admin.tsx`).

## v0.2.0-backend-foundation — 06/12/2026 (đã merge vào `main`)

- Cấu hình Wrangler (`wrangler.toml`), mẫu biến môi trường cục bộ (`.dev.vars.example`), kiểm tra kiểu cho Pages Functions (`tsconfig.functions.json`) và script npm (`typecheck`, `db:migrate:local`, `pages:dev`).
- Tạo migration D1 đầu tiên (`migrations/0001_backend_foundation.sql`) với các bảng `users`, `sessions`, `auth_rate_limits` và `audit_logs`.
- Triển khai Cloudflare Pages Functions cho health check, xác thực (SĐT + username + PBKDF2-SHA256), cookie phiên `HttpOnly`, CSRF/Origin, rate limiting, hồ sơ cá nhân, đổi mật khẩu và phân quyền vai trò.
- Kết nối giao diện React (`src/auth.tsx`, `src/main.tsx`, `src/style.css`) và sửa lỗi TypeScript sẵn có tại `src/main.tsx`.

## v0.1.0-preview — 06/12/2026

- Đóng mốc preview React, Vite và TypeScript.
- Có tìm kiếm toàn trang, bài hướng dẫn kỹ năng số và YouTube, khám phá theo chuyên mục, liên kết bản đồ và chấm sao trên thiết bị.
- Có từ điển, flashcard Tày, Nùng, Dao, hội thoại Việt–Anh và quiz đoán địa danh, trang phục.
- Có giao diện thử nghiệm dịch Việt–Anh dùng API trình duyệt, với trạng thái báo khi môi trường chưa hỗ trợ.
- Thêm tài liệu bàn giao, quy tắc cho coding agent và quy tắc loại file sinh ra hoặc nhạy cảm khỏi Git.
