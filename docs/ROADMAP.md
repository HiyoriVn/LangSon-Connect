# Lộ trình

| Mức | Công việc | Trạng thái | Tiêu chí xong |
| --- | --- | --- | --- |
| P0 | Cài phụ thuộc từ registry, khóa `package-lock.json`, xác minh TypeScript, build và giao diện desktop/mobile. | Đã hoàn thành | Build sạch từ checkout mới, xác minh 1280×800 và 390×844. |
| P0 | Nền tảng Backend (Wrangler, Pages Functions, D1) & Xác thực (đăng ký SĐT + username, phiên HttpOnly, CSRF, rate limit, RBAC, hồ sơ). | Đã hoàn thành cục bộ (đã merge `main`) | 12/12 kiểm thử API + kiểm thử trình duyệt đạt. Chờ tạo D1 production trên Cloudflare. |
| P1 | Cộng đồng (bài viết, bình luận, thích, báo cáo, thông báo), Đánh giá công khai 1–5 sao trên D1, Trang quản trị `#/admin`, Kiểm duyệt & CMS cơ bản. | Đã hoàn thành cục bộ (`feat/community-admin`) | 10/10 kiểm thử API mới + 12/12 regression auth + kiểm thử trình duyệt desktop/mobile đạt. |
| P0 | Tích hợp Trợ lý AI (Gemini API qua server) và Dịch văn bản đa ngôn ngữ phía máy chủ (kèm giới hạn request). | Tiếp theo | Trả kết quả thật qua Pages Functions, xử lý lỗi dịch vụ rõ ràng, không lộ API key ở frontend. |
| P1 | Lưu trữ Media trên Cloudflare R2 (tải ảnh/video có giới hạn dung lượng, kiểm tra định dạng và gắn với kiểm duyệt). | Tiếp theo | Tải tệp an toàn qua R2 và cách ly nội dung chưa duyệt. |
| P1 | Triển khai Cloudflare Pages Preview & Production (cấu hình D1 thật, migration `--remote`, secrets, domain). | Chờ tài khoản Cloudflare | Preview URL chạy đầy đủ API và D1 thực tế. |
| P1 | Cẩm nang an toàn, thời tiết có nguồn thực, hoàn thiện bài học có thực hành/câu hỏi và đối chiếu quyền ảnh. | Đang chờ nội dung nhóm | Nội dung đã xác minh và nguồn ảnh đầy đủ. |
| P2 | Dịch ảnh/tài liệu, audio từ điển xác thực, trò chơi dân gian, kết bạn và nhắn tin (có kiểm duyệt). | Sau các mốc cốt lõi | Thực hiện theo phạm vi nhóm chốt. |
