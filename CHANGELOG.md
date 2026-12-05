# Lịch sử thay đổi

## v0.7.0-rc1 — 06/12/2026 (nhánh `feat/release-candidate`)

- Merge `feat/product-polish` (`e3930c6`) vào `main`.
- Tích hợp API thời tiết thực tế TP. Lạng Sơn qua **Open-Meteo** (`functions/api/weather.ts`, `src/weather.tsx`), hiển thị trên `#/explore` và trong Cẩm nang an toàn `#/community` kèm nguồn, giờ cập nhật và trạng thái lỗi.
- Thực hiện rà soát bảo mật độc lập ([docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)) và khắc phục toàn bộ 6 phát hiện (`SEC-01`..`SEC-06`): rollback R2 khi D1 insert lỗi, xóa D1 trước R2 khi xóa media, thu hồi phiên cũ khi đăng nhập lại, thêm `public/_headers` (CSP, `X-Frame-Options`, `nosniff`, `Permissions-Policy`), bổ sung `media` vào `GET /api/community/posts/[id]` và dọn R2 khi xóa bài viết, ẩn bớt SĐT trong `GET /api/admin/users`, thêm liên kết Quy tắc cộng đồng & Quyền riêng tư ở footer.
- Hiệu chỉnh [docs/REQUIREMENTS_MATRIX.md](docs/REQUIREMENTS_MATRIX.md) đủ chính xác **27/27 mã yêu cầu**, tách biệt rõ 5 mức trạng thái (lập trình, test local, online Preview, đáp ứng yêu cầu, nghiệm thu nhóm).
- Bổ sung bộ kiểm thử `tests/phase07-security-weather.test.mjs` nâng tổng `npm run test:integration` lên **50/50 kịch bản đạt** và `npm audit` toàn bộ phụ thuộc **0 lỗ hổng**.

## v0.6.0-product-polish — 06/12/2026 (đã merge vào `main`)

- Tạo `REQUIREMENTS_MATRIX.md` & `CONTENT_AUDIT.md`, bổ sung Quiz văn hóa Lạng Sơn, định dạng đậm/nghiêng Trợ lý Xứ Lạng, Cẩm nang an toàn, xác nhận xóa & tab Báo cáo tin nhắn trong `#/admin`, skip-link bàn phím và đưa 5 bộ kiểm thử vào `tests/`.

## v0.5.0-media-social — 06/12/2026 (đã merge vào `main`)

- Migration `0004_media_social_quota.sql`, lưu trữ R2, Bạn bè & Chặn (`#/friends`), Nhắn tin riêng D1/REST (`#/messages`, tắt mặc định bằng `MESSAGING_ENABLED=false`) và bảo vệ chi phí dịch thuật nguyên tử (450.000 ký tự/tháng).

## v0.4.0-ai-translation — 06/12/2026 (đã merge vào `main`)

- Trợ lý Xứ Lạng (tra cứu D1 an toàn <18), kiến trúc Dịch đa ngôn ngữ, OCR ảnh (`tesseract.js`), trích xuất PDF/DOCX/TXT phía trình duyệt và GitHub Actions workflow `.github/workflows/deploy.yml`.

## v0.3.5-cms-cloudflare-preview — 06/12/2026 (đã merge vào `main`)

- Đồng bộ toàn bộ trang công khai với D1 `/api/content`, bổ sung Sửa CRUD trong `#/admin`, triển khai Cloudflare Pages Preview và thêm `docs/DEPLOYMENT.md`.

## v0.3.0-community-admin — 06/12/2026 (đã merge vào `main`)

- Diễn đàn Cộng đồng, đánh giá 1–5 sao D1, báo cáo, thông báo, kiểm duyệt và trang quản trị `#/admin` bảo vệ bằng RBAC.

## v0.2.0-backend-foundation — 06/12/2026 (đã merge vào `main`)

- Cấu hình Wrangler, Pages Functions, D1 migration `0001_backend_foundation.sql`, xác thực SĐT + username + PBKDF2-SHA256, cookie phiên `HttpOnly`, CSRF/Origin, rate limiting, hồ sơ cá nhân và phân quyền vai trò.

## v0.1.0-preview — 06/12/2026

- Đóng mốc preview React, Vite và TypeScript.
