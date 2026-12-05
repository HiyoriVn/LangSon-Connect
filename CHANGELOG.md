# Lịch sử thay đổi

## v0.6.0-product-polish — 06/12/2026 (nhánh `feat/product-polish`)

- Merge `feat/media-social` (`6da7542`) vào `main`.
- Tạo [docs/REQUIREMENTS_MATRIX.md](docs/REQUIREMENTS_MATRIX.md) đối chiếu trung thực toàn bộ 26 mã yêu cầu (`H01–H04`, `K01–K06`, `N01–N05`, `C01–C06`, `G01`, `T01–T05`) và [docs/CONTENT_AUDIT.md](docs/CONTENT_AUDIT.md) kiểm kê toàn bộ ảnh, bài học và 2 mục từ trùng trong từ điển.
- Bổ sung **Quiz văn hóa Lạng Sơn** (có điểm số, giải thích từ dữ liệu đã kiểm chứng và chơi lại) trong `src/pages.tsx` (`#/games`).
- Cải thiện hiển thị **Trợ lý Xứ Lạng** (`src/assistant.tsx`): định dạng chữ in đậm/in nghiêng an toàn (không hiện ký tự `**` thô).
- Bổ sung khối **Cẩm nang an toàn du lịch & trực tuyến** trên `#/community` (`src/community.tsx`).
- Bổ sung xác nhận trước khi xóa nội dung và tab **Báo cáo tin nhắn** (kèm chính sách riêng tư + audit log) trong `#/admin` (`src/admin.tsx`).
- Cải thiện Accessibility: thêm liên kết bỏ qua cho bàn phím (`.skip-link`) trong `src/main.tsx` và tinh chỉnh chiều rộng ô tìm kiếm.
- Đưa toàn bộ 5 bộ kiểm thử tích hợp (45 kịch bản) vào thư mục `tests/` cùng lệnh `npm run test:integration`.

## v0.5.0-media-social — 06/12/2026 (đã merge vào `main`)

- Migration `0004_media_social_quota.sql`, lưu trữ R2 (magic bytes, kiểm duyệt, quota), Bạn bè & Chặn (`#/friends`), Nhắn tin riêng D1/REST (`#/messages`, khóa mặc định bằng `MESSAGING_ENABLED=false`) và bảo vệ chi phí dịch thuật nguyên tử (450.000 ký tự/tháng).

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
