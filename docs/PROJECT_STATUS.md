# Trạng thái dự án

Mốc đánh giá là nhánh `feat/backend-foundation` ngày 06/12/2026. “Dùng được” trong bảng chỉ áp dụng với phạm vi ghi ở cột cuối.

| Luồng | Trạng thái | Phạm vi quan sát |
| --- | --- | --- |
| Trang chủ, tìm kiếm, điều hướng | Dùng được | Đã kiểm tra trực tiếp trên trình duyệt desktop (1280×800) và mobile (390×844), không lỗi console, không vỡ bố cục ngang. |
| Tài khoản, phiên, hồ sơ & phân quyền | Dùng được cục bộ (Wrangler + D1) | Đã triển khai Cloudflare Pages Functions + D1 (`migrations/0001_backend_foundation.sql`): health check (`/api/health`), đăng ký SĐT + username duy nhất + mật khẩu (PBKDF2-SHA256 100.000 vòng), đăng nhập (username/SĐT), đăng xuất, cookie `HttpOnly` (`SameSite=Lax`, tự bật `Secure` trên HTTPS), kiểm tra Origin/CSRF, rate limiting trên D1, phân quyền `user`/`editor`/`moderator`/`admin`, hồ sơ cá nhân, ảnh đại diện và đổi mật khẩu. Khách chưa đăng nhập vẫn xem được toàn bộ nội dung công khai. Chưa cấu hình D1 production trên Cloudflare. |
| Kỹ năng số | Dùng được một phần | Có bảy hướng dẫn, YouTube, bài viết giới thiệu và bốn chủ đề an toàn. Chưa đủ logo và ảnh từng bước, bài thực hành và câu hỏi. |
| Khám phá | Dùng được một phần | Có năm nhóm nội dung, lọc địa danh, trang chi tiết và liên kết tìm trên bản đồ. Vịt quay và hát Then chưa có ảnh phù hợp. Nội dung và quyền ảnh đang chờ xác nhận. |
| Chấm sao | Dùng được trên thiết bị | Kiểm tra lưu và đọc lại sao trong trình duyệt. Còn thiếu đánh giá công khai, bình luận, ảnh và video. |
| Từ điển và hội thoại | Dùng được trong preview | Có 20 dòng mỗi tiếng, một số mục còn trùng hoặc cần kiểm chứng, và 11 cụm hội thoại Việt–Anh. Chưa có audio từ điển xác thực. |
| Flashcard và quiz ảnh | Dùng được trong preview | Có flashcard ba tiếng và quiz địa danh, trang phục. Chưa có quiz văn hóa và trò chơi dân gian. |
| Dịch và giọng nói | Thử nghiệm | Có nhánh dịch Việt–Anh phụ thuộc API trình duyệt, nhập giọng nói và nghe tùy thiết bị. Chưa tích hợp dịch phía máy chủ, đa ngôn ngữ, ảnh hoặc tệp. |
| Trợ lý AI và cộng đồng | Đang triển khai nền tảng | Đã kết nối trạng thái đăng nhập và hồ sơ cá nhân. Chưa tích hợp diễn đàn bài viết, bình luận, đánh giá công khai, báo cáo/kiểm duyệt, trang quản trị hoặc trợ lý AI qua server. |
| Cẩm nang, thời tiết | Chưa triển khai | Chưa có nội dung cẩm nang được xác minh hoặc nguồn thời tiết thực. |
| Bố cục mobile, desktop | Đã kiểm tra cơ bản | Đã kiểm thử trực tiếp trên trình duyệt ở 1280×800 và 390×844 (trang chủ, khám phá, cộng đồng, tài khoản). |

## Kiểm tra thực tế

- Môi trường kiểm thử: Windows, Node.js `v26.12.1`, npm `11.20.0`, Vite `6.4.6`, TypeScript `5.7+`, Wrangler `4.171.0` với D1 cục bộ.
- `npm run typecheck` (`tsc --noEmit && tsc -p tsconfig.functions.json --noEmit`) và `npm run build` đều đạt không có lỗi (đã sửa lỗi kiểu sẵn có ở `src/main.tsx`).
- Đã áp dụng migration `migrations/0001_backend_foundation.sql` thành công trên D1 cục bộ bằng `npx wrangler d1 migrations apply langson-connect-db --local`.
- Kiểm thử tích hợp API (12/12 kịch bản đạt trên `wrangler pages dev dist --port 8788`): `/api/health`, security headers, chặn CSRF/Origin/Sec-Fetch-Site, validation SĐT/username/mật khẩu, đăng ký và kiểm tra trùng lặp (`+84` chuẩn hóa), cookie phiên `HttpOnly`, `/api/auth/me`, `GET/PATCH /api/profile`, RBAC `403` trên `/api/admin/users`, đổi mật khẩu, đăng xuất thu hồi phiên, đăng nhập bằng SĐT định dạng `+84` và rate limiting trả về `429` + `Retry-After`.
- Kiểm thử trình duyệt đầu cuối (desktop 1280×800 & mobile 390×844): đăng ký tài khoản mới, lưu hồ sơ, tải lại trang giữ phiên, kiểm tra trạng thái đăng nhập ở trang Cộng đồng, đăng xuất và bố cục đáp ứng.
- Phần còn phụ thuộc dịch vụ bên ngoài: tạo tài nguyên Cloudflare D1 production/preview thật, cập nhật `database_id` trong `wrangler.toml` và triển khai lên Cloudflare Pages.
