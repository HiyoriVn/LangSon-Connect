# Trạng thái dự án

Mốc đánh giá là nhánh `feat/community-admin` ngày 06/12/2026. “Dùng được” trong bảng chỉ áp dụng với phạm vi ghi ở cột cuối.

| Luồng | Trạng thái | Phạm vi quan sát |
| --- | --- | --- |
| Trang chủ, tìm kiếm, điều hướng | Dùng được | Đã kiểm tra trực tiếp trên trình duyệt desktop (1280×800) và mobile (390×844), không lỗi console, không vỡ bố cục ngang. |
| Tài khoản, phiên, hồ sơ & phân quyền | Dùng được cục bộ (Wrangler + D1) | Đã merge vào `main` (`d985820`) và nâng cấp rate limiting nguyên tử trên D1 (`auth_rate_limits`). Không công khai SĐT, password hash hay session ở API công khai. |
| Cộng đồng (bài viết, bình luận, thích, báo cáo, thông báo) | Dùng được cục bộ (Wrangler + D1) | Đã triển khai migration `0002_community_admin.sql` và đầy đủ API + giao diện `#/community`: đăng/sửa/xóa bài viết, bình luận, lượt thích, báo cáo vi phạm, thông báo cơ bản, phân trang, rate limiting, chống IDOR. Nội dung thành viên mới mặc định chờ kiểm duyệt trước khi hiển thị công khai. |
| Đánh giá 1–5 sao địa điểm & món ăn | Dùng được cục bộ (Wrangler + D1) | Đã thay cơ chế `localStorage` bằng API D1 (`/api/reviews`): mỗi tài khoản 1 đánh giá/mục (có thể cập nhật), kèm nhận xét, điểm trung bình và lượt đánh giá tính từ dữ liệu đã duyệt trong D1. |
| Trang quản trị `#/admin` & CMS | Dùng được cục bộ (Wrangler + D1) | Bảo vệ bằng RBAC phía máy chủ (`admin`, `moderator`, `editor`): thống kê thực tế, quản lý tài khoản/vai trò/khóa tài khoản, kiểm duyệt bài viết/bình luận/đánh giá, xử lý báo cáo (kèm ẩn nội dung), CRUD nội dung Khám phá/Bài học/Từ điển (đã seed lặp lại an toàn từ JSON qua `0003_seed_initial_content.sql`) và Audit log. |
| Kỹ năng số | Dùng được một phần | Có bảy hướng dẫn, YouTube, bài viết giới thiệu và bốn chủ đề an toàn. Đã seed sang D1 để quản trị chỉnh sửa. |
| Khám phá | Dùng được một phần | Có năm nhóm nội dung, lọc địa danh, trang chi tiết, liên kết bản đồ và đánh giá công khai từ D1. Vịt quay và hát Then chưa có ảnh phù hợp. |
| Từ điển và hội thoại | Dùng được trong preview | Có 20 dòng mỗi tiếng đã seed sang D1 để quản trị kiểm chứng/sửa, và 11 cụm hội thoại Việt–Anh. Chưa có audio từ điển xác thực. |
| Flashcard và quiz ảnh | Dùng được trong preview | Có flashcard ba tiếng và quiz địa danh, trang phục. Chưa có quiz văn hóa và trò chơi dân gian. |
| Dịch và giọng nói | Thử nghiệm | Có nhánh dịch Việt–Anh phụ thuộc API trình duyệt. Chưa tích hợp dịch phía máy chủ, đa ngôn ngữ, ảnh hoặc tệp. |
| Trợ lý AI | Chưa tích hợp | Đang giữ khung trạng thái trên `#/community`, chờ tích hợp Gemini API qua server. |
| Cẩm nang, thời tiết, media R2, kết bạn/nhắn tin | Chưa triển khai | Chuyển sang các milestone tiếp theo theo lộ trình. |

## Kiểm tra thực tế

- Môi trường kiểm thử: Windows, Node.js `v26.12.1`, npm `11.20.0`, Vite `6.4.6`, TypeScript `5.7+`, Wrangler `4.171.0` với D1 cục bộ.
- `npm run typecheck` (`tsc --noEmit && tsc -p tsconfig.functions.json --noEmit`) và `npm run build` đều đạt 0 lỗi.
- Áp dụng thành công 3 migration trên D1 cục bộ (`0001_backend_foundation.sql`, `0002_community_admin.sql`, `0003_seed_initial_content.sql`).
- Regression test Authentication: **12/12 đạt**.
- Integration test Phase 03 (Community, Reviews, Reports, Moderation, RBAC 4 vai trò, IDOR, CMS CRUD, Audit log): **10/10 đạt**.
- Kiểm thử trình duyệt đầu cuối (`http://127.0.0.1:8788`, desktop 1280×800 và mobile 390×844): xác minh điểm trung bình 4.0/5 từ D1 trên `#/explore?category=places&item=mau-son`, đăng ký tài khoản mới, đăng bài hiển thị trạng thái `Chờ kiểm duyệt`, chặn user thường tại `#/admin`, không lỗi console, không vỡ bố cục ngang.
- Phần còn phụ thuộc dịch vụ bên ngoài: tạo D1 database trên Cloudflare, cập nhật `database_id` trong `wrangler.toml`, chạy migration `--remote` và triển khai Cloudflare Pages Preview/Production.
