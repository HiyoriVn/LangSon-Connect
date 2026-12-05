# Lộ trình

| Mức | Công việc | Trạng thái | Tiêu chí xong |
| --- | --- | --- | --- |
| P0 | Nền tảng Backend (Wrangler, Pages Functions, D1), Xác thực (PBKDF2-100k, HttpOnly/Secure, CSRF, rate limit nguyên tử, RBAC). | Đã hoàn thành (`main`) | 12/12 kiểm thử cục bộ + kiểm thử trực tuyến Cloudflare edge đạt. |
| P1 | Cộng đồng, Đánh giá 1–5 sao D1, Trang quản trị `#/admin`, Kiểm duyệt & Đồng bộ CMS `/api/content`. | Đã hoàn thành (`main`) | 27/27 kiểm thử cục bộ + 8/8 kiểm thử trực tuyến Preview đạt. |
| P0 | **Phase 04**: Trợ lý Xứ Lạng (tra cứu D1 an toàn cho người <18), Kiến trúc Dịch đa ngôn ngữ (`/api/translation/*`), OCR ảnh (`tesseract.js`), PDF/DOCX/TXT phía trình duyệt, TTS/STT & GitHub Actions CI/CD. | Đã hoàn thành (`feat/ai-translation`) | 35/35 kiểm thử cục bộ + 8/8 kiểm thử trực tuyến Preview đạt. Chờ credential nhà cung cấp dịch trả phí nếu bật dịch máy chủ. |
| P1 | **Phase 05**: Media Cloudflare R2 (tải ảnh/video có giới hạn dung lượng, kiểm tra định dạng, gắn kiểm duyệt), Kết bạn & Nhắn tin (có chặn/báo cáo bảo vệ người nhỏ tuổi). | Tiếp theo | Upload R2 an toàn, kết bạn/nhắn tin có kiểm soát quyền riêng tư. |
| P1 | Phát hành Production (tạo D1 `langson-connect-prod`, cấu hình GitHub Secrets & Environment `production` manual approval). | Chờ phê duyệt nhóm | Production chạy độc lập với Preview DB. |
| P1 | Cẩm nang an toàn mở rộng, thời tiết có nguồn thực, hoàn thiện bài học có thực hành/câu hỏi và đối chiếu quyền ảnh. | Đang chờ nội dung nhóm | Nội dung đã xác minh và nguồn ảnh đầy đủ. |
