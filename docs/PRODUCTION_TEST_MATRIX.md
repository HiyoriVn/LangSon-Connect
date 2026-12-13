# Ma trận Kiểm thử Production (PRODUCTION_TEST_MATRIX)

Môi trường kiểm thử chính: **https://x-learn-chz.pages.dev** (Production) kết hợp bộ kiểm thử tích hợp cục bộ `npm run test:integration` (`70/70` kịch bản) nhằm tránh tạo tài khoản/bài viết rác lên D1 Production.

Quy ước trạng thái: **PASS** (đã xác minh thực tế đạt) | **FAIL** (lỗi) | **BLOCKED** (chặn do thiếu cấu hình/dịch vụ ngoài) | **NOT TESTED** (chưa thực hiện trực tiếp trên Production để bảo vệ dữ liệu thật).

| # | Nhóm chức năng | Kịch bản kiểm thử | Môi trường | Kết quả | Bằng chứng quan sát thực tế |
| --- | --- | --- | --- | --- | --- |
| 1 | Hạ tầng & Health | `GET /api/health` | Production | **PASS** | `200 OK`, `environment: "production"`, `database: "connected"`, `schemaReady: true`, `missingTables: []`. |
| 2 | Bảo mật HTTP & CSRF | Cross-origin `POST` (`Origin: https://evil.example`) + Security headers | Production | **PASS** | Trả `403 ORIGIN_MISMATCH`; có `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`. |
| 3 | Chuyển hướng tên miền cũ | Truy cập `https://langson-connect.pages.dev/#/livelihood?domain=livestock` | Production (Browser) | **PASS** | Tự động chuyển sang `https://x-learn-chz.pages.dev/#/livelihood?domain=livestock`, bảo toàn đường dẫn & `#hash`. |
| 4 | Trang chủ & Nhận diện X-LEARN | Kiểm tra logo, 7 đề mục mới, Hero, 3 lối tắt bài học, Desktop `1440`/`1280` & Mobile `390` | Production (Browser) | **PASS** | `0` lỗi console, `0px` tràn ngang trên cả 3 kích thước; canonical `<link href="https://x-learn-chz.pages.dev/">`. |
| 5 | Học tập công nghệ số (9 ứng dụng) | Kiểm tra 9 ứng dụng (`CapCut..YouTube`, `NotebookLM`, `Claude AI`), cảnh báo 18+ | Production + API | **PASS** | `/api/content` trả `9` bài học; ảnh đã che PII, Claude AI hiện rõ quy định `18+`. |
| 6 | Tri thức văn hóa Xứ Lạng (54 mục) | Kiểm tra 5 danh mục (`15+18+4+14+3`) | Production + API | **PASS** | `/api/content` trả đủ `54` mục, `0` lỗi ảnh. |
| 7 | Học tập và sinh kế (16 bài + 5 video) | Kiểm tra 4 lĩnh vực, 16 bài (`4` tổng quan + `12` ví dụ), phát video HTML5 `goat.mp4` | Production (Browser) | **PASS** | `goat.mp4` (`200 OK`, `0:57`) và `poster` (`200 OK`) tải sạch; không có số đếm cứng; `0` rò `verificationNote`. |
| 8 | Từ điển Tày – Nùng – Dao (58 mục) | Kiểm tra dữ liệu D1 & lối tắt từ điển | Production + API | **PASS** | `/api/content` trả `58` mục từ duy nhất. |
| 9 | Hội thoại 3 ngôn ngữ (21 cặp) | Mở `#/library?mode=phrases`, kiểm tra 5 chủ đề, 21 cặp VI–EN–ZH (`谅山`) + Pinyin + TTS | Production (Browser) | **PASS** | Mở rộng Câu 1 hiển thị đủ 3 ngôn ngữ, Pinyin và nút nghe phát âm. |
| 10 | Dịch thuật Workers AI (Inference thật) | `POST /api/translation/text` dịch `"Chào mừng bạn đến Lạng Sơn và Đỉnh Mẫu Sơn."` (VI→EN) | Production | **PASS** | `200 OK` → `"Welcome to Lạng Sơn and Đỉnh Mẫu Sơn."` (`@cf/meta/m2m100-1.2b`, `estimatedNeurons: 2`, giữ nguyên tên riêng). |
| 11 | Trợ lý Xứ Lạng (D1 Retrieval thật) | `POST /api/assistant/chat` hỏi `"Kỹ thuật nuôi dê ở Lạng Sơn"` | Production | **PASS** | `200 OK`, `mode: "d1-retrieval"`, trả đúng nguồn `#/livelihood?domain=livestock&item=livestock-goat`. |
| 12 | Thời tiết thực tế Open-Meteo | `GET /api/weather` + kiểm tra widget `compact` trong cột phải `#/community` | Production (Browser) | **PASS** | `200 OK`, widget `289×156px` hiển thị `16.7°C`, `Độ ẩm 96%`, `Gió 6.1 km/h`, không vỡ cột. |
| 13 | Đăng ký / Đăng nhập / Hồ sơ / Avatar (D1 fallback) | Luồng Auth đầy đủ, xoay phiên, rate limit, đổi mật khẩu | Local D1 (`auth.test.mjs`) | **PASS (Local) / NOT TESTED (Prod write)** | `12/12` kịch bản PASS trên local; không tạo tài khoản rác trên Production (`6` users thật được giữ nguyên). |
| 14 | Cộng đồng, Bình luận, Đánh giá, Bạn bè, Nhắn tin | Đăng bài/duyệt/like/comment/review/kết bạn/nhắn tin không cần allowlist | Local D1 (`community-admin`, `phase05`, `phase10`) | **PASS (Local) / NOT TESTED (Prod write)** | Đạt `100%` trong `70/70` test tích hợp; không tạo bài viết rác lên Production (`2` posts thật được giữ nguyên). |
| 15 | Quản trị CMS & Phân quyền RBAC | `GET /api/admin/dashboard` (khách → `401`); CRUD Explore/Lesson/Dict/Livelihood/Phrases | Production (`401`) + Local D1 (RBAC/CRUD) | **PASS** | Khách bị chặn `401` trên Production; RBAC `403` user thường và CRUD tách `status`/`verificationStatus` PASS `100%` trên `cms-sync` & `phase11`. |
| 16 | Upload Ảnh / Video cộng đồng (Cloudinary Free) | `POST /api/media/upload` trên Production | Production | **BLOCKED** | Trả `503 MEDIA_NOT_CONFIGURED` vì chưa nạp 3 secret `CLOUDINARY_*` vào project `x-learn`. Cơ chế chữ ký SHA-1 & delivery đã PASS trên mock (`phase08`). |
