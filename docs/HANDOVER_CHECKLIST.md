# Danh mục Bàn giao Production (HANDOVER_CHECKLIST)

**Quyết định 13/12/2026:** BLOCKED. Sử dụng [cổng release hiện hành](RELEASE_CHECKLIST.md), [kết quả kiểm thử](PRODUCTION_TEST_MATRIX.md) và [việc của chủ dự án](OWNER_ACTION_REQUIRED.md). Danh sách dưới ghi nhận đợt bàn giao trước.

Ngày lập: **13/12/2026** — Phiên bản: **X-LEARN V1.1** (`https://x-learn-chz.pages.dev`).

## 1. Hạng mục Kỹ thuật đã Hoàn thành

- [x] Khởi tạo project Cloudflare Pages `x-learn` → https://x-learn-chz.pages.dev (`APP_ENV=production`).
- [x] Kết nối D1 Production hiện có `langson-connect-prod` (`0001`–`0016`, `0` mất dữ liệu: `6` users, `2` posts, `1` review, `54` văn hóa, `9` công nghệ số, `58` từ điển, `16` sinh kế, `21` hội thoại).
- [x] Sao lưu D1 Production ra tệp SQL ngoài Git (`221.205` bytes) và kiểm chứng khôi phục thử trên SQLite độc lập (`PRAGMA integrity_check = ok`).
- [x] Cấu hình chuyển hướng tự động từ https://langson-connect.pages.dev → https://x-learn-chz.pages.dev bảo toàn đường dẫn, query và `#hash` (không xóa project cũ).
- [x] Xác minh live trên Production: Workers AI Translation (`@cf/meta/m2m100-1.2b`), Trợ lý Xứ Lạng D1, Open-Meteo Weather, CSRF (`403`), CSP/Security headers, `0px` tràn ngang Desktop (`1440`/`1280`) & Mobile (`390`).
- [x] Gia cố bảo vệ chi phí 0 đồng: kiểm tra thời lượng MP4 từ binary `mvhd` (`≤ 60s`), nén ảnh đại diện (`≤ 300 KB` Media / `≤ 150 KB` D1 fallback), ảnh bài viết (`≤ 1 MB`), video (`≤ 10 MB`), chặn cứng băng thông trên `GET /api/media/[id]`, kill switches `MEDIA_UPLOADS_PAUSED` / `MEDIA_DELIVERY_PAUSED`.
- [x] Đồng bộ toàn bộ 9 tài liệu phát hành và lập đủ 7 tài liệu nghiệm thu & bàn giao.

## 2. Hạng mục Cần Chủ dự án / Nhóm tác giả Hoàn tất để Đạt `FINAL ACCEPTED`

- [ ] **Chủ dự án (Kích hoạt Cloudinary Free trên `x-learn`)**: Chạy 3 lệnh sau trên máy cá nhân (không gửi secret vào chat), sau đó kiểm thử upload ảnh đại diện, ảnh bài viết, video cộng đồng, xóa media và quyền truy cập:
  ```sh
  npx wrangler pages secret put CLOUDINARY_CLOUD_NAME --project-name x-learn
  npx wrangler pages secret put CLOUDINARY_API_KEY --project-name x-learn
  npx wrangler pages secret put CLOUDINARY_API_SECRET --project-name x-learn
  ```
- [ ] **Chủ dự án (Kiểm thử tài khoản thật trên tên miền mới)**: Đăng nhập tài khoản quản trị trên `https://x-learn-chz.pages.dev/#/account`, kiểm tra `#/admin`, thử đăng bài/bình luận/nhắn tin giữa 2 tài khoản nhóm.
- [ ] **Nhóm tác giả (Như, Tú, Hà Anh — Rà soát nội dung `pending_verification`)**: Xem [PRIVACY_AND_CONTENT_REVIEW.md](PRIVACY_AND_CONTENT_REVIEW.md) để duyệt chuyên môn & bản quyền ảnh (`SlimCRM`, `gcs.vn`, `aquaculture-carp.jpg`, `54` văn hóa, `16` sinh kế, `58` từ điển, `21` hội thoại) trực tiếp trong CMS `#/admin`.
