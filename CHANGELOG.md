# Lịch sử thay đổi

## v0.5.0-media-social — 06/12/2026 (nhánh `feat/media-social`)

- Merge `feat/ai-translation` (`6fcfdc4`) vào `main`.
- Thêm migration D1 `migrations/0004_media_social_quota.sql` (`media_objects`, `friendships`, `user_blocks`, `conversations`, `direct_messages`, `message_reports`, `usage_quotas`).
- Triển khai **Cloudflare R2 Media Storage** (`functions/_lib/media.ts`, `functions/api/media/upload.ts`, `functions/api/media/[id].ts`, `functions/api/admin/media/cleanup.ts`, `src/media.tsx`): kiểm tra chữ ký binary thực tế (JPEG/PNG/WebP ≤5 MB, MP4 ≤20 MB), chặn HTML/SVG, nén ảnh & xóa EXIF phía client, cách ly media chưa duyệt, đồng bộ kiểm duyệt với bài viết/đánh giá, hạn mức dung lượng user/hệ thống và dọn media mồ côi.
- Triển khai **Bạn bè & Chặn** (`functions/api/friends/*`, `src/social.tsx` `#/friends`): tìm kiếm theo username/tên hiển thị (chặn tìm bằng SĐT), gửi/chấp nhận/từ chối/hủy lời mời, hủy kết bạn, chặn/bỏ chặn.
- Triển khai **Nhắn tin riêng D1/REST** (`functions/api/messages/*`, `functions/api/admin/message-reports.ts`, `src/social.tsx` `#/messages`): tắt mặc định bằng `MESSAGING_ENABLED=false` vì an toàn trẻ em; khi bật chỉ cho bạn bè hai chiều, chỉ văn bản, polling 8s dừng khi tab ẩn, đếm tin chưa đọc trên header, báo cáo tin nhắn và kiểm duyệt chỉ xem tin bị báo cáo có audit log.
- Nâng cấp **Bảo vệ chi phí dịch thuật nguyên tử** (`functions/_lib/quota.ts`, `functions/api/translation/text.ts`): kiểm tra và trừ quota ký tự nguyên tử trước khi gọi provider (10k/IP/ngày, 20k/user/ngày, 15k/ngày và 450.000 ký tự/tháng toàn hệ thống).
- Cập nhật `wrangler.toml`, `.dev.vars.example`, `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `DEPLOYMENT.md`.

## v0.4.0-ai-translation — 06/12/2026 (đã merge vào `main`)

- Xây dựng Trợ lý Xứ Lạng (tra cứu D1 an toàn <18), kiến trúc Dịch đa ngôn ngữ, OCR ảnh (`tesseract.js`), trích xuất PDF/DOCX/TXT phía trình duyệt và GitHub Actions workflow `.github/workflows/deploy.yml`.

## v0.3.5-cms-cloudflare-preview — 06/12/2026 (đã merge vào `main`)

- Kết nối toàn bộ trang công khai với D1 `/api/content` (`src/contentStore.tsx`), bổ sung Sửa CRUD trong `#/admin`, tạo D1 `langson-connect-preview`, triển khai Cloudflare Pages Preview và thêm `docs/DEPLOYMENT.md`.

## v0.3.0-community-admin — 06/12/2026 (đã merge vào `main`)

- Migration `0002_community_admin.sql`, seed lặp lại an toàn `0003_seed_initial_content.sql`, diễn đàn Cộng đồng, đánh giá 1–5 sao D1, báo cáo, thông báo, kiểm duyệt và trang quản trị `#/admin` bảo vệ bằng RBAC.

## v0.2.0-backend-foundation — 06/12/2026 (đã merge vào `main`)

- Cấu hình Wrangler, Pages Functions, D1 migration `0001_backend_foundation.sql`, xác thực SĐT + username + PBKDF2-SHA256, cookie phiên `HttpOnly`, CSRF/Origin, rate limiting, hồ sơ cá nhân và phân quyền vai trò.

## v0.1.0-preview — 06/12/2026

- Đóng mốc preview React, Vite và TypeScript.
