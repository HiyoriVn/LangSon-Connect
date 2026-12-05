# Trạng thái dự án

Mốc đánh giá là nhánh `feat/cloudflare-deployment` ngày 06/12/2026 (sau khi merge `feat/community-admin` vào `main` tại `74372c1`). “Dùng được” trong bảng chỉ áp dụng với phạm vi ghi ở cột cuối.

| Luồng | Trạng thái | Phạm vi quan sát |
| --- | --- | --- |
| Trang chủ, tìm kiếm, điều hướng | Dùng được trực tuyến (Preview) | Đọc dữ liệu thống nhất từ D1 `/api/content`, chỉ fallback JSON tĩnh khi mất kết nối backend. Đã kiểm tra desktop (1280×800) và mobile (390×844) trên Cloudflare Preview. |
| Tài khoản, phiên, hồ sơ & phân quyền | Dùng được trực tuyến (Preview) | Đã kiểm chứng trên Cloudflare edge (PBKDF2 100.000 vòng, cookie `HttpOnly + Secure + SameSite=Lax`, CSRF/Origin, rate limiting nguyên tử trên D1, RBAC 4 vai trò). |
| Cộng đồng (bài viết, bình luận, thích, báo cáo, thông báo) | Dùng được trực tuyến (Preview) | Đã kiểm chứng đăng bài (`pending`), kiểm duyệt, bình luận, thích, báo cáo + ẩn nội dung, chống IDOR và bảo vệ PII (không lộ SĐT). |
| Đánh giá 1–5 sao địa điểm & món ăn | Dùng được trực tuyến (Preview) | Lưu trực tiếp trên D1 (`/api/reviews`), mỗi tài khoản 1 đánh giá/mục (có thể cập nhật), điểm trung bình tính từ dữ liệu đã duyệt. |
| Trang quản trị `#/admin` & CMS đồng bộ | Dùng được trực tuyến (Preview) | Thêm/sửa/xóa Địa danh, Bài học, Từ điển trong `#/admin` phản ánh trực tiếp lên trang công khai, tìm kiếm, flashcard và quiz. Bản nháp (`draft`) bị ẩn khỏi `/api/content`. |
| Kỹ năng số, Khám phá, Thư viện, Flashcard & Quiz | Dùng được trực tuyến (Preview) | Đã kết nối hoàn toàn với `/api/content` (D1) và xác minh ảnh, bài học, lật thẻ, quiz địa danh trên URL Preview. |
| Dịch và giọng nói | Thử nghiệm | Có nhánh dịch Việt–Anh phụ thuộc API trình duyệt. Chưa tích hợp dịch đa ngôn ngữ phía máy chủ. |
| Trợ lý AI | Chưa tích hợp | Chờ Phase 04 tích hợp Gemini API qua Pages Functions. |
| Cẩm nang, thời tiết, media R2, kết bạn/nhắn tin | Chưa triển khai | Chuyển sang các milestone tiếp theo theo lộ trình. |

## Kiểm tra thực tế

- **Cloudflare Preview URL**: https://feat-cloudflare-deployment.langson-connect.pages.dev
- **Cloudflare D1 Preview**: `langson-connect-preview` (`08307b18-5113-4f07-b422-b86a0107df46`, APAC) đã áp dụng đủ 3 migrations (`0001`–`0003`, 91 bản ghi seed).
- **Typecheck & Build**: `npm run typecheck` và `npm run build` đạt **0 lỗi** (41 modules frontend + toàn bộ Pages Functions).
- **Kiểm thử tích hợp cục bộ**: **27/27 đạt** (12 Auth regression + 10 Community/Admin/RBAC + 5 CMS sync & bảo mật).
- **Kiểm thử tích hợp trực tuyến trên Preview HTTPS**: **8/8 đạt** (`/api/health`, `/api/content` 23 mục khám phá / 7 bài học / 58 từ điển, đăng ký PBKDF2-100k + cookie `Secure`/`HttpOnly`, phiên + đăng xuất + đăng nhập lại, bài viết + đánh giá `pending`, duyệt kiểm duyệt + bình luận, CMS Add/Edit/Delete đồng bộ thực tế, dọn sạch tài khoản test).
- **Kiểm thử trình duyệt trực tuyến trên Preview**: desktop (1280×800) và mobile (390×844) đạt **0 lỗi console**, **0 ảnh lỗi**, **0 tràn ngang**, không kích hoạt cảnh báo fallback tĩnh.
- **Phần còn lại để tự động deploy từ GitHub**: kết nối Git repo `HiyoriVn/LangSon-Connect` trong Cloudflare Dashboard của project `langson-connect` (Wrangler CLI chỉ tạo project & deploy trực tiếp, không tự tạo liên kết GitHub OAuth).
