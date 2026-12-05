# Lộ trình

| Mức | Công việc | Trạng thái | Tiêu chí xong |
| --- | --- | --- | --- |
| P0 | Cài phụ thuộc, khóa `package-lock.json`, xác minh TypeScript, build và giao diện desktop/mobile. | Đã hoàn thành | Build sạch từ checkout mới, xác minh 1280×800 và 390×844. |
| P0 | Nền tảng Backend (Wrangler, Pages Functions, D1) & Xác thực (SĐT + username, phiên HttpOnly/Secure, CSRF, rate limit nguyên tử, RBAC, hồ sơ). | Đã hoàn thành (đã merge `main`) | 12/12 kiểm thử cục bộ + kiểm thử trực tuyến trên Cloudflare edge đạt. |
| P1 | Cộng đồng, Đánh giá 1–5 sao D1, Trang quản trị `#/admin`, Kiểm duyệt & Đồng bộ CMS hoàn chỉnh (`/api/content` cho toàn bộ trang công khai, tìm kiếm, flashcard, quiz). | Đã hoàn thành (đã merge `main`) | 27/27 kiểm thử cục bộ + 8/8 kiểm thử trực tuyến trên Preview đạt. |
| P1 | Triển khai Cloudflare Pages Preview & D1 Preview riêng (`langson-connect-preview`), tài liệu `docs/DEPLOYMENT.md`. | Đã hoàn thành Preview (`feat/cloudflare-deployment`) | Preview URL hoạt động đầy đủ frontend + Functions + D1. Còn bước kết nối GitHub auto-deploy và tạo D1 Production trên Cloudflare Dashboard. |
| P0 | Tích hợp Trợ lý AI (Gemini API qua server) và Dịch văn bản đa ngôn ngữ phía máy chủ (kèm giới hạn request). | Tiếp theo (Phase 04) | Trả kết quả thật qua Pages Functions, xử lý lỗi dịch vụ rõ ràng, không lộ API key ở frontend. |
| P1 | Lưu trữ Media trên Cloudflare R2 (tải ảnh/video có giới hạn dung lượng, kiểm tra định dạng và gắn với kiểm duyệt). | Tiếp theo | Tải tệp an toàn qua R2 và cách ly nội dung chưa duyệt. |
| P1 | Cẩm nang an toàn, thời tiết có nguồn thực, hoàn thiện bài học có thực hành/câu hỏi và đối chiếu quyền ảnh. | Đang chờ nội dung nhóm | Nội dung đã xác minh và nguồn ảnh đầy đủ. |
| P2 | Dịch ảnh/tài liệu, audio từ điển xác thực, trò chơi dân gian, kết bạn và nhắn tin (có kiểm duyệt). | Sau các mốc cốt lõi | Thực hiện theo phạm vi nhóm chốt. |
