# Rà soát Quyền riêng tư & An toàn Nội dung (PRIVACY_AND_CONTENT_REVIEW)

**Tình trạng 13/12/2026:** public content mẫu không chứa `verificationNote`. Kiểm tra đăng nhập/role chỉ xác nhận trong phạm vi ma trận. Quy trình xóa dữ liệu, chính sách đối tượng học sinh và bản quyền chờ chủ dự án và tác giả xác minh. [Phân công](OWNER_ACTION_REQUIRED.md).

Ngày rà soát: **13/12/2026** — Nền tảng **X-LEARN V1.1** (`https://x-learn-chz.pages.dev`).

## 1. Bảo vệ Quyền riêng tư & Người dùng Dưới 18 tuổi

- **Tối thiểu hóa dữ liệu cá nhân (PII)**:
  - Số điện thoại được ẩn một phần trong trang Quản trị (`GET /api/admin/users` mask SĐT) và **cấm tuyệt đối** tra cứu bạn bè bằng SĐT (`/api/friends/search` chỉ tìm theo `username` / `displayName`).
  - Mật khẩu băm `PBKDF2-SHA256` (`100.000` vòng + salt riêng); phiên đăng nhập lưu hash SHA-256 trong D1, cookie `HttpOnly; SameSite=Lax; Secure`.
  - Toàn bộ ảnh chụp bài học đã rà soát và che PII (`youtube-4.jpg`, `notebooklm-step-3.jpg`, `notebooklm-step-4.jpg`, `claude-step-5.jpg`, `claude-step-6.jpg`).
- **Quy định độ tuổi trên bài học AI**:
  - Bài **Claude AI** hiển thị khung cảnh báo nổi bật: quy định **từ đủ 18 tuổi trở lên** theo Consumer Terms của Anthropic — **không** hướng dẫn học sinh chưa đủ tuổi tự đăng ký.
  - **Dịch thuật Workers AI (`@cf/meta/m2m100-1.2b`)**: chạy trên hạ tầng Cloudflare (Zero Data Retention, No Training). **Trợ lý Xứ Lạng** giữ mặc định `d1-retrieval` (`0%` bịa đặt, không gửi dữ liệu người dùng sang LLM bên thứ ba).
- **Kiểm duyệt cộng đồng, Báo cáo & Quyền truy cập Media**:
  - Bài đăng và bình luận của thành viên mới mặc định ở trạng thái `pending` (chờ Moderator/Admin duyệt) nhằm ngăn nội dung xấu tiếp cận học sinh.
  - Có nút **Báo cáo** bài viết, bình luận, tin nhắn và **Chặn** người dùng hai chiều.
  - Media chưa duyệt (`pending`) trả `404` cho khách và người khác qua `/api/media/[id]`, chỉ chủ sở hữu và Moderator xem được (`Cache-Control: private, no-store`). Chủ sở hữu và Moderator có thể xóa media (`DELETE /api/media/[id]`) và bài viết/bình luận của mình.
- **Lưu ý trước khi kích hoạt Cloudinary Free**: Chủ dự án cần rà soát Điều khoản sử dụng & Chính sách quyền riêng tư của Cloudinary đối với nội dung do học sinh tải lên trước khi nạp 3 secret `CLOUDINARY_*`.

## 2. Danh sách Nội dung `pending_verification` cần Nhóm tác giả Xác nhận

> [!IMPORTANT]
> Không một mục nào dưới đây được tự động chuyển sang `verified` khi chưa có căn cứ xác minh chuyên môn hoặc bản quyền từ nhóm tác giả (Như, Tú, Hà Anh).

| Phân hệ | Số lượng `pending_verification` | Hạng mục cụ thể cần nhóm tác giả rà soát trong CMS (`#/admin`) |
| --- | --- | --- |
| **Tri thức văn hóa Xứ Lạng (`cms_explore_items`)** | **54 / 54** mục | Đối chiếu lịch âm/dương lễ hội, địa chỉ chi tiết và nguồn ảnh; bổ sung `verified_source` khi duyệt. |
| **Học tập và sinh kế (`cms_livelihood`)** | **16 / 16** bài (`4` tổng quan + `12` ví dụ) | Xác minh chuyên môn nông – lâm – ngư; kiểm tra lại URL nguồn bài Nuôi dê (`nguoichannuoi.vn`), cân nhắc nâng độ phân giải ảnh `aquaculture-carp.jpg` (`259×194`), giữ nguyên cảnh báo thủy sản nước mặn trên bài Ốc hương và giữ ghi chú không tự dùng liều thuốc thú y/BVTV. |
| **Từ điển Tày – Nùng – Dao (`cms_dictionary`)** | **58 / 58** mục | Xác nhận 2 mục trùng `(language, term)` từ tài liệu gốc (`Nùng: mỏ`, `Dao: mài`), bổ sung phương ngữ & audio xác thực khi có. |
| **Hội thoại 3 ngôn ngữ (`cms_phrases`)** | **21 / 21** cặp | Kiểm tra bản dịch Việt – Anh – Trung giản thể (`谅山`) và Pinyin bởi giáo viên/biên tập viên trước khi đánh dấu `verified`. |
| **Bài học Công nghệ số (`cms_lessons` — 2 bài mới)** | **2** bài (`notebooklm`, `claude`) | Kiểm tra bản quyền 5 ảnh Claude AI (có dấu `SlimCRM` từ `blog.slimcrm.vn`) và 5 ảnh NotebookLM (`gcs.vn`); khuyến nghị thay bằng ảnh tự chụp nếu cần công bố rộng rãi. |
| **Trò chơi dân gian (`#/games`)** | **3** thẻ (`Lày cỏ`, `Đánh yến`, `Ném còn`) | Xác minh luật chơi dân gian chi tiết từ nguồn văn hóa địa phương trước khi xuất bản đầy đủ. |
