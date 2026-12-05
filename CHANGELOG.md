# Lịch sử thay đổi

## v0.4.0-ai-translation — 06/12/2026 (nhánh `feat/ai-translation`)

- Merge `feat/cloudflare-deployment` (`517a2fc`) vào `main`.
- Xây dựng **Trợ lý Xứ Lạng** (`functions/_lib/assistant.ts`, `functions/api/assistant/chat.ts`, `src/assistant.tsx`): truy xuất dữ liệu đã công bố từ D1 (địa danh, ẩm thực, văn hóa, bài học kỹ năng số, từ điển Tày/Nùng/Dao, cẩm nang an toàn, gợi ý lịch trình) kèm nguồn nội bộ, giới hạn 500 ký tự, rate limit theo IP/tài khoản và quota ngày toàn hệ thống. Không sử dụng Gemini Developer API do điều khoản độ tuổi <18 và không bịa thông tin.
- Xây dựng kiến trúc **Dịch đa ngôn ngữ** (`functions/_lib/translation.ts`, `functions/api/translation/config.ts`, `functions/api/translation/text.ts`): hỗ trợ provider chính thức (`google-cloud-v2`, `libretranslate`), timeout, quota ngày, xử lý 429/503 và hiển thị trạng thái chưa cấu hình trung thực (503) khi chưa có credential.
- Nâng cấp giao diện dịch (`src/translation.tsx`): chọn ngôn ngữ nguồn/đích, tự động nhận diện (khi provider hỗ trợ), đảo chiều, sao chép, TTS/STT, **OCR ảnh phía trình duyệt** (`tesseract.js`), **trích xuất PDF/DOCX/TXT phía trình duyệt** (`pdfjs-dist`, `mammoth`) không gửi tệp riêng tư lên server, cùng liên kết Từ điển Tày/Nùng/Dao đã kiểm chứng.
- Thêm GitHub Actions workflow `.github/workflows/deploy.yml` (CI build/typecheck, Preview deploy qua Wrangler và Production deploy có phê duyệt thủ công với D1 riêng).
- Cập nhật `wrangler.toml`, `.dev.vars.example`, `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `ROADMAP.md` và `DEPLOYMENT.md`.

## v0.3.5-cms-cloudflare-preview — 06/12/2026 (đã merge vào `main`)

- Kết nối toàn bộ trang công khai với D1 `/api/content` (`src/contentStore.tsx`), bổ sung Sửa CRUD trong `#/admin`, tạo D1 `langson-connect-preview`, triển khai Cloudflare Pages Preview và thêm `docs/DEPLOYMENT.md`.

## v0.3.0-community-admin — 06/12/2026 (đã merge vào `main`)

- Migration `0002_community_admin.sql`, seed lặp lại an toàn `0003_seed_initial_content.sql`, diễn đàn Cộng đồng, đánh giá 1–5 sao D1, báo cáo, thông báo, kiểm duyệt và trang quản trị `#/admin` bảo vệ bằng RBAC.

## v0.2.0-backend-foundation — 06/12/2026 (đã merge vào `main`)

- Cấu hình Wrangler, Pages Functions, D1 migration `0001_backend_foundation.sql`, xác thực SĐT + username + PBKDF2-SHA256, cookie phiên `HttpOnly`, CSRF/Origin, rate limiting, hồ sơ cá nhân và phân quyền vai trò.

## v0.1.0-preview — 06/12/2026

- Đóng mốc preview React, Vite và TypeScript.
