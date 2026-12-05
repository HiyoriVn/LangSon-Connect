# Lịch sử thay đổi

## v0.3.5-cms-cloudflare-preview — 06/12/2026 (nhánh `feat/cloudflare-deployment`, CMS đã merge vào `main` tại `74372c1`)

- Thêm `src/contentStore.tsx` (`ContentProvider`) kết nối toàn bộ trang công khai (Trang chủ, Tìm kiếm, Kỹ năng số, Khám phá, Thư viện số, Flashcard & Quiz) với nguồn dữ liệu chính từ D1 `/api/content`; chỉ fallback JSON tĩnh kèm thông báo khi không kết nối được backend, không fallback khi danh sách D1 rỗng hợp lệ.
- Hoàn thiện chức năng sửa trực tiếp (Add/Edit/Delete) trong `#/admin` cho Khám phá, Bài học và Từ điển, tự động làm mới dữ liệu công khai và giữ nguyên ID ổn định để bảo toàn liên kết đánh giá.
- Merge `feat/community-admin` vào `main` (`74372c1`) sau khi đạt 27/27 kiểm thử tích hợp cục bộ.
- Tạo D1 database riêng cho preview (`langson-connect-preview`, APAC), tạo Cloudflare Pages project `langson-connect`, áp dụng migrations `0001–0003` từ xa và triển khai thành công Preview URL tại `https://feat-cloudflare-deployment.langson-connect.pages.dev`.
- Xác minh trực tuyến 8/8 kịch bản API (PBKDF2 100.000 vòng, cookie `HttpOnly + Secure + SameSite=Lax`, CMS CRUD, kiểm duyệt) và kiểm thử trình duyệt desktop/mobile trên Preview URL.
- Thêm tài liệu triển khai `docs/DEPLOYMENT.md` và cập nhật `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `ROADMAP.md`.

## v0.3.0-community-admin — 06/12/2026 (đã merge vào `main`)

- Thêm migration D1 `0002_community_admin.sql` và seed lặp lại an toàn `0003_seed_initial_content.sql` (`scripts/generate-seed.mjs`).
- Triển khai API & giao diện Cộng đồng (`#/community`), Đánh giá 1–5 sao trên D1 thay thế `localStorage`, Báo cáo vi phạm, Thông báo, Kiểm duyệt và Trang quản trị `#/admin` bảo vệ bằng RBAC.
- Nâng cấp rate limiting trên D1 sang truy vấn nguyên tử.

## v0.2.0-backend-foundation — 06/12/2026 (đã merge vào `main`)

- Cấu hình Wrangler, Pages Functions, D1 migration `0001_backend_foundation.sql`, xác thực SĐT + username + PBKDF2-SHA256, cookie phiên `HttpOnly`, CSRF/Origin, rate limiting, hồ sơ cá nhân và phân quyền vai trò.

## v0.1.0-preview — 06/12/2026

- Đóng mốc preview React, Vite và TypeScript với tìm kiếm toàn trang, kỹ năng số, khám phá Lạng Sơn, từ điển/flashcard Tày–Nùng–Dao, hội thoại Việt–Anh và quiz ảnh.
