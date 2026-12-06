# Trạng thái dự án

Mốc đánh giá: **Content Accuracy & Live Media Activation (`feat/final-integration`)** — ngày 06/12/2026.

- Đối chiếu đủ **27/27 mã yêu cầu**: [docs/REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) (`15 Đầy đủ`, `10 Một phần`, `1 Chờ cấu hình`, `1 Chờ xác nhận`, `0 Chưa làm`).
- Kiểm kê toàn bộ **131 tệp gốc**, chuẩn hóa **54 mục Khám phá + 5 album cùng chủ thể** và tích hợp đủ **47/47 ảnh bài học Kỹ năng số duy nhất (40 bước)**: [docs/FULL_ASSET_INVENTORY.md](FULL_ASSET_INVENTORY.md), [docs/LESSON_ASSET_MAPPING.md](LESSON_ASSET_MAPPING.md), [docs/CONTENT_AUDIT.md](CONTENT_AUDIT.md).
- Kiến trúc `MediaStorageProvider` hỗ trợ **Cloudinary Free** (không cần thẻ thanh toán) + giữ nguyên **R2**: [docs/ARCHITECTURE.md](ARCHITECTURE.md).
- Tài liệu bàn giao & nghiệm thu: [docs/UAT_CHECKLIST.md](UAT_CHECKLIST.md), [docs/USER_GUIDE.md](USER_GUIDE.md), [docs/ADMIN_GUIDE.md](ADMIN_GUIDE.md), [docs/DEPLOYMENT.md](DEPLOYMENT.md).

## Kết quả kiểm thử (`feat/final-integration`)

- **Cloudflare Preview URL**: https://feat-final-integration.langson-connect.pages.dev
- **Typecheck & Production Build**: `npm run typecheck` và `npm run build` đạt **0 lỗi**.
- **Bảo mật phụ thuộc (`npm audit`)**: **0 lỗ hổng**.
- **Bộ kiểm thử tích hợp (`npm run test:integration`)**: **55/55 kịch bản đạt** (7 suite, gồm `phase08-explore-media-provider.test.mjs` xác minh 54 mục Khám phá, 5 album cùng chủ thể và 47 ảnh bài học).
- **Kiểm chứng trực tiếp trên trình duyệt Preview (Desktop 1440×900 & Mobile 390×844)**: `54` mục Khám phá (`15 + 18 + 4 + 14 + 3`), CapCut `13` bước & TikTok `8` bước với lưới nhiều ảnh + Lightbox phóng to, **0 ảnh lỗi**, **0 lỗi console/CSP**, **0 tràn ngang mobile**.
- **Ảnh hưởng D1 Preview dùng chung**: Tất cả bản Cloudflare Pages Preview nhánh (`feat/release-candidate`, `feat/frontend-restoration`, `feat/ui-polish-v3`, `feat/final-integration`) dùng chung một D1 `langson-connect-preview`. Các migration `0005`–`0009` đều chỉ bổ sung (`ALTER TABLE ADD COLUMN`, `INSERT OR IGNORE`, trường JSON không phá vỡ tương thích), nên các bản Preview cũ vẫn chạy ổn định không lỗi SQL và tự động hiển thị bộ 54 mục Khám phá + bài học đã cập nhật.
- **Thời tiết thực tế**: `GET /api/weather` (Open-Meteo) hoạt động thực tế cho TP. Lạng Sơn kèm nguồn, giờ cập nhật và xử lý lỗi (không dùng dữ liệu giả).
- **CSP & Security Headers**: `public/_headers` đã đóng gói thành `dist/_headers` và kiểm chứng trực tiếp trên Cloudflare Pages Preview.

## Đánh giá Go / No-Go cho Production

- **Khuyến nghị hiện tại**: **NO-GO cho Production công khai** (sẵn sàng **GO cho UAT/Nghiệm thu nội bộ trên Preview**).
- **Lý do chưa Go Production**:
  1. Còn 2 mục nội dung Khám phá thiếu ảnh gốc đúng món/chủ đề (`vit-quay`, `hat-then`), 2 từ trùng trong từ điển (`Nùng: mỏ`, `Dao: mài`) và luật chơi dân gian cần nhóm duyệt; nhóm chưa ký biên bản nghiệm thu theo [docs/UAT_CHECKLIST.md](UAT_CHECKLIST.md).
  2. Chưa tạo D1 Production riêng (`langson-connect-prod`) và chưa cấu hình GitHub Actions Secrets / Environment `production`.
  3. Chưa gắn 3 secret **Cloudinary Free** (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) trên Cloudflare Pages nên upload ảnh/video cộng đồng đang ở trạng thái `503` trên Preview (đã thay thế yêu cầu bắt buộc kích hoạt R2).
  4. Chưa có `TRANSLATION_API_KEY` cho dịch đa ngôn ngữ phía máy chủ và nhóm chưa chốt quy trình an toàn trước khi mở `MESSAGING_ENABLED=true`.
