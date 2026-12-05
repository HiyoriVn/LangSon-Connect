# Trạng thái dự án

Mốc đánh giá: **Release Candidate (`feat/release-candidate`)** — ngày 06/12/2026 (sau khi merge `feat/product-polish` vào `main` tại `e3930c6`).

- Đối chiếu đủ **27/27 mã yêu cầu**: [docs/REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) (`14 Đầy đủ`, `11 Một phần`, `1 Chờ cấu hình`, `1 Chờ xác nhận`, `0 Chưa làm`).
- Kiểm kê nội dung & tài nguyên: [docs/CONTENT_AUDIT.md](CONTENT_AUDIT.md).
- Rà soát bảo mật độc lập: [docs/SECURITY_AUDIT.md](SECURITY_AUDIT.md) (`0 Critical/High`, `6 Medium/Low` đã khắc phục toàn bộ).
- Hướng dẫn triển khai Cloudflare & CI/CD: [docs/DEPLOYMENT.md](DEPLOYMENT.md).

## Kết quả kiểm thử Release Candidate

- **Cloudflare Preview URL (RC)**: https://feat-release-candidate.langson-connect.pages.dev
- **Typecheck & Production Build**: `npm run typecheck` và `npm run build` đạt **0 lỗi**.
- **Bảo mật phụ thuộc (`npm audit`)**: **0 lỗ hổng** trên toàn bộ cả runtime lẫn build/dev dependencies.
- **Bộ kiểm thử tích hợp trong repository (`npm run test:integration`)**: **50/50 kịch bản đạt** (6 suite: `auth`, `community-admin`, `cms-sync`, `phase04-ai-translation`, `phase05-media-social`, `phase07-security-weather`) + **10/10 đạt** ở lượt `MESSAGING_ENABLED=true`.
- **Thời tiết thực tế**: `GET /api/weather` (Open-Meteo) hoạt động thực tế cho TP. Lạng Sơn kèm nguồn, giờ cập nhật và xử lý lỗi (không dùng dữ liệu giả).
- **CSP & Security Headers**: `public/_headers` đã đóng gói thành `dist/_headers` và kiểm chứng trực tiếp trên Cloudflare Pages Preview.

## Đánh giá Go / No-Go cho Production

- **Khuyến nghị hiện tại**: **NO-GO cho Production công khai** (sẵn sàng **GO cho UAT/Nghiệm thu nội bộ trên Preview**).
- **Lý do chưa Go Production**:
  1. Chưa có tài liệu/tài nguyên gốc trong `reference/original/` (logo 7 ứng dụng, ảnh từng bước bài học, ảnh `vit-quay` và `hat-then`) và chưa có xác nhận bản quyền ảnh + nghiệm thu của nhóm.
  2. Chưa tạo D1 Production riêng (`langson-connect-prod`) và chưa cấu hình GitHub Actions Secrets / Environment `production`.
  3. Cloudflare R2 chưa được kích hoạt trên Dashboard (`code: 10042`) nên upload ảnh/video cộng đồng đang ở trạng thái `503` trên Preview.
  4. Chưa có `TRANSLATION_API_KEY` cho dịch đa ngôn ngữ phía máy chủ và nhóm chưa chốt quy trình an toàn trước khi mở `MESSAGING_ENABLED=true`.
