# Trạng thái dự án

Mốc đánh giá: **Release Candidate 2 (`v1.0.0-rc.2`, nhánh `feat/release-candidate`)** — ngày 06/12/2026.

- Đối chiếu đủ **27/27 mã yêu cầu**: [docs/REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) (`15 Đầy đủ`, `10 Một phần`, `1 Chờ cấu hình`, `1 Chờ xác nhận`, `0 Chưa làm`).
- Kiểm kê nội dung & tài nguyên (đã khôi phục 27 ảnh gốc + 7 logo SVG): [docs/CONTENT_AUDIT.md](CONTENT_AUDIT.md).
- Rà soát bảo mật độc lập: [docs/SECURITY_AUDIT.md](SECURITY_AUDIT.md) (`0 Critical/High`, `6 Medium/Low` đã khắc phục toàn bộ).
- Tài liệu bàn giao & nghiệm thu: [docs/UAT_CHECKLIST.md](UAT_CHECKLIST.md), [docs/USER_GUIDE.md](USER_GUIDE.md), [docs/ADMIN_GUIDE.md](ADMIN_GUIDE.md), [docs/DEPLOYMENT.md](DEPLOYMENT.md).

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
  1. Còn 2 mục nội dung Khám phá thiếu ảnh gốc đúng món/chủ đề (`vit-quay`, `hat-then`), 2 từ trùng trong từ điển (`Nùng: mỏ`, `Dao: mài`) và luật chơi dân gian cần nhóm duyệt; nhóm chưa ký biên bản nghiệm thu theo [docs/UAT_CHECKLIST.md](UAT_CHECKLIST.md).
  2. Chưa tạo D1 Production riêng (`langson-connect-prod`) và chưa cấu hình GitHub Actions Secrets / Environment `production`.
  3. Cloudflare R2 chưa được kích hoạt trên Dashboard (`code: 10042`) nên upload ảnh/video cộng đồng đang ở trạng thái `503` trên Preview.
  4. Chưa có `TRANSLATION_API_KEY` cho dịch đa ngôn ngữ phía máy chủ và nhóm chưa chốt quy trình an toàn trước khi mở `MESSAGING_ENABLED=true`.
