# Hướng dẫn Quản trị Hệ thống (Admin & Moderator Guide) – LANGSON CONNECT

**Mốc kiểm định 13/12/2026:** API admin Production trả 401 với khách. Kiểm thử role/CMS trên D1 cục bộ. Giữ trạng thái kiểm chứng hiện tại và tra [cờ tạm dừng và vận hành media](OPERATIONS_RUNBOOK.md).

Tài liệu này dành cho Quản trị viên (`admin`), Kiểm duyệt viên (`moderator`) và Biên tập viên (`editor`) vận hành nền tảng **LANGSON CONNECT** trên Cloudflare Pages + D1.

---

## 1. Phân quyền vai trò (RBAC)

Mọi quyền đều được kiểm tra nghiêm ngặt ở phía máy chủ (`functions/_lib/auth.ts` và `functions/api/admin/*`):

| Vai trò | Quyền hạn chính |
|---|---|
| **`user`** | Đọc nội dung công khai, gửi đánh giá 1–5 sao, đăng bài cộng đồng (theo quy trình duyệt), bình luận, báo cáo vi phạm, quản lý bạn bè và hồ sơ cá nhân. |
| **`editor`** | Toàn bộ quyền `user` + thêm/sửa/ẩn/xóa nội dung CMS (Khám phá, Bài học Kỹ năng số, Từ điển Tày – Nùng – Dao). |
| **`moderator`** | Toàn bộ quyền `user` + duyệt/từ chối/ẩn bài viết cộng đồng, bình luận và xử lý báo cáo vi phạm. |
| **`admin`** | Toàn quyền quản trị hệ thống: CMS, kiểm duyệt, quản lý tài khoản người dùng (đổi vai trò, khóa/mở khóa tài khoản) và xem nhật ký kiểm toán (`Audit Logs`). |

> [!IMPORTANT]
> Hệ thống **không** có tài khoản admin mật khẩu mặc định trong mã nguồn. Việc nâng quyền admin đầu tiên luôn thực hiện bằng lệnh quản trị D1 (CLI).

---

## 2. Khởi tạo tài khoản Admin đầu tiên

1. Chủ tài khoản thử đăng ký và đăng nhập trực tiếp trên Preview bằng mật khẩu riêng. Lấy ID của chính mình từ phản hồi `/api/auth/me` trong phiên đăng nhập. Chỉ chuyển ID và tên đăng nhập cho người vận hành qua kênh riêng. Phiên đăng nhập, cookie, mật khẩu và số điện thoại không cần chia sẻ.
2. Người vận hành xác nhận quyền sở hữu qua buổi đăng nhập trực tiếp với chủ tài khoản, đối chiếu ID, tên và trạng thái trên D1 Preview. Trường `phone_verified` không chứng minh quyền sở hữu vì đăng ký hiện chưa có OTP.
3. Sau khi đối chiếu, chạy SQL dưới đây trong D1 Console của **langson-connect-preview**. Thay cả hai giá trị mẫu. Kiểm tra kết quả UPDATE đúng một hàng. Khi đã có admin, cấp vai trò moderator qua trang Quản trị để có nhật ký kiểm toán.

```sql
SELECT id, username, role, status FROM users WHERE id = '<UUID>' AND username = '<username>';
UPDATE users SET role = 'admin', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id = '<UUID>' AND username = '<username>' AND status = 'active' AND role = 'user'
RETURNING id, username, role;
```

4. Ghi người phê duyệt, thời gian, ID và lý do bootstrap trong nhật ký vận hành riêng. Đăng nhập lại và mở **Quản trị** trên thanh điều hướng, menu di động hoặc trong hồ sơ (`#/admin`). Kiểm tra moderator vào được Kiểm duyệt và Báo cáo, admin vào được Người dùng. Tài khoản thường phải nhận 403 từ API quản trị.

---

## 3. Quản lý nội dung (CMS) tại `#/admin`

Mọi thay đổi trong CMS được lưu trực tiếp vào Cloudflare D1 và phản ánh ngay lập tức ra giao diện công khai (`#/explore`, `#/digital`, `#/library`, `#/games` và Trợ lý Xứ Lạng):

1. **Khám phá Lạng Sơn (`cms_explore_items`)**:
   - Thêm mới hoặc chỉnh sửa địa danh, món ăn, trang phục, lễ hội, lịch sử và album ảnh (`gallery`).
   - Giữ **ID ổn định** (ví dụ `mau-son`, `pho-chua`) để không làm mất liên kết đánh giá 1–5 sao của người dùng.
   - Phân biệt 4 trạng thái: `published` / `draft` và `pending_verification` / `verified` (bắt buộc nhập nguồn tham khảo `verifiedSource` khi đánh dấu Đã xác minh).
2. **Bài học Kỹ năng số (`cms_lessons`)**:
   - Chỉnh sửa mô tả, mục tiêu bài học, bài tập thực hành, danh sách từng bước (`steps_json`) và câu hỏi kiểm tra cuối bài (`quiz_json`).
3. **Từ điển Tày – Nùng – Dao (`cms_dictionary`)**:
   - Bảo toàn chính xác dấu tiếng Việt và dấu thanh/ký âm tiếng dân tộc.
   - Chỉ cập nhật hoặc gộp từ trùng sau khi có xác nhận từ nhóm chuyên môn ngôn ngữ.

---

## 4. Quy trình Kiểm duyệt & Xử lý Báo cáo

1. Mở tab **Kiểm duyệt** trong `#/admin`:
   - **Bài viết chờ duyệt (`pending`)**: Kiểm tra nội dung có phù hợp văn hóa, không chứa thông tin cá nhân nhạy cảm (SĐT, địa chỉ học sinh) và không vi phạm bản quyền → bấm **Duyệt (`approved`)** hoặc **Từ chối (`rejected`)**.
   - **Báo cáo vi phạm (`content_reports`)**: Xem lý do báo cáo, kiểm tra nội dung gốc → chọn **Ẩn nội dung** (nếu vi phạm) hoặc **Bỏ qua báo cáo** (nếu không vi phạm), sau đó đánh dấu báo cáo đã xử lý (`resolved` / `dismissed`).
2. **Quy tắc quyền riêng tư cho tin nhắn (khi kích hoạt)**:
   - Admin/Moderator **không** được đọc tự do tin nhắn cá nhân của người dùng. Hệ thống chỉ cho phép xem đúng tin nhắn đã bị người tham gia **báo cáo vi phạm** (`message_reports`), kèm ghi nhận bắt buộc vào nhật ký kiểm toán.

---

## 5. Quản lý Người dùng, Phân quyền Nhóm & Quyền Thử Nhắn Tin

- **Cấp quyền vai trò sau khi có Admin đầu tiên**: Tại `#/admin` → tab **Tài khoản & Vai trò**, Admin có thể đổi vai trò trực tiếp (có ghi nhận Audit log):
  - **Chủ dự án**: `admin` (bootstrap lần đầu qua D1 Console sau khi xác nhận tài khoản chính chủ).
  - **Như**: `moderator` (duyệt/từ chối/ẩn bài viết, bình luận, đánh giá và xử lý báo cáo).
  - **Tú, Hà Anh**: `editor` (quản lý nội dung Khám phá, Bài học Kỹ năng số, Từ điển và xác minh nguồn).
- **Quản lý quyền thử nhắn tin Preview (`preview_messaging_access`)**:
  - **Cách 1 (Khuyến nghị — 1 chạm trong `#/admin`)**: Mở tab **Tài khoản & Vai trò** → cột **Thử nhắn tin** → bấm **Cấp quyền** hoặc **Thu hồi** cho từng tài khoản đang hoạt động (`PATCH /api/admin/users/:id/messaging`, tự động ghi Audit log `admin.messaging_access_grant` / `admin.messaging_access_revoke`).
  - **Cách 2 (Dự phòng qua D1 Console Preview)**:
    ```sql
    INSERT INTO preview_messaging_access (user_id)
    SELECT id FROM users WHERE id = '<UUID>' AND username = '<username>' AND status = 'active'
    ON CONFLICT(user_id) DO NOTHING;
    ```
    Gỡ quyền: `DELETE FROM preview_messaging_access WHERE user_id = '<UUID>';`.
  - Quyền thử nhắn tin độc lập với vai trò quản trị và cần có ở **cả hai tài khoản đã kết bạn**; vẫn giữ nguyên chức năng chặn, báo cáo tin nhắn và rate limit.
- **Nhật ký kiểm toán (`admin_audit_logs`)**: Mọi thao tác quan trọng (duyệt bài, ẩn nội dung, đổi vai trò, cấp/thu hồi quyền nhắn tin, khóa tài khoản, sửa CMS) đều được ghi lại tự động.

---

## 6. Kiến trúc Dịch vụ Thực tế & Các Blocker Còn Tồn Tại

1. **Dịch thuật đa ngôn ngữ — Cloudflare Workers AI (Đang hoạt động thật trên Preview)**:
   - Sử dụng binding `[env.preview.ai] binding = "AI"` với mô hình mở **`@cf/meta/m2m100-1.2b`** (gói Workers Free 10.000 Neurons/ngày, Zero Data Retention, không cần API key rời và không bật billing).
   - Hỗ trợ 9 ngôn ngữ (`vi, en, zh, fr, ja, ko, th, de, es`), có Glossary bảo vệ tên riêng địa danh Lạng Sơn, giới hạn bảo vệ `WORKERS_AI_DAILY_NEURON_LIMIT = 4000` Neurons/ngày và kill-switch `WORKERS_AI_ENABLED`.
   - Trợ lý Xứ Lạng giữ mặc định D1 Retrieval (`ASSISTANT_AI_SYNTHESIS_ENABLED = "false"`).
2. **Lưu trữ ảnh/video cộng đồng — Cloudinary Free (Thay thế Cloudflare R2)**:
   - Kiến trúc `MediaStorageProvider` ưu tiên **Cloudinary Free** (`MEDIA_PROVIDER = "cloudinary"`, 25 credits/tháng miễn phí, không yêu cầu thẻ thanh toán). Toàn bộ tệp tải lên dùng chữ ký Web Crypto SHA-1 phía máy chủ (`type="authenticated"`) và phát qua `/api/media/[id]` có kiểm tra quyền & kiểm duyệt (vẫn giữ `R2MediaProvider` làm dự phòng nếu sau này bật được R2).
   - **Blocker thực tế**: Hiện Cloudflare Pages Preview đang có `0` secret Cloudinary. Chủ tài khoản cần thêm 3 secret để kích hoạt upload ảnh/video:
     ```powershell
     npx wrangler pages secret put CLOUDINARY_CLOUD_NAME --project-name langson-connect
     npx wrangler pages secret put CLOUDINARY_API_KEY --project-name langson-connect
     npx wrangler pages secret put CLOUDINARY_API_SECRET --project-name langson-connect
     ```
   - Không bao giờ đặt API secret vào biến `VITE_*` hoặc commit lên Git.
3. **Các blocker khác trước khi mở Production**:
   - Xác nhận tài khoản chính chủ của chủ dự án (để bootstrap `admin`), sau đó đăng ký tài khoản cho Tú và Hà Anh để cấp quyền `editor` / `moderator` và thử nhắn tin.
   - Nhóm học sinh hoàn thành xác minh nội dung theo [CONTENT_VERIFICATION_CHECKLIST.md](CONTENT_VERIFICATION_CHECKLIST.md) (ảnh `vit-quay`, 2 từ trùng từ điển, luật chơi dân gian).
   - Tạo D1 Production riêng (`langson-connect-prod`) và cấu hình GitHub Environment `production`.


---

## Cập nhật Quản trị X-LEARN V1.1 (`https://x-learn-chz.pages.dev/#/admin`)

- **CMS mở rộng**: Quản trị thêm 2 phân hệ **Học tập và sinh kế** (`16` bài) và **Hội thoại 3 ngôn ngữ** (`21` cặp), tách riêng trạng thái **Xuất bản** (`published`/`draft`) và **Xác minh chuyên môn** (`pending_verification`/`verified`) cùng ghi chú nội bộ (`verification_note`, không lộ qua API công khai).
- **Quản lý Media 0 đồng**: Giới hạn avatar ≤ 300 KB qua Media Storage (≤ 150 KB đối với fallback Data URL D1 khi chưa bật Cloudinary), ảnh bài viết ≤ 1 MB, video cộng đồng ≤ 10 MB & ≤ 60 giây (xác thực `moov/mvhd` phía máy chủ), tự động dừng upload khi chạm 90% hạn mức lưu trữ/băng thông và chặn cứng phát media khi chạm 100% hạn mức băng thông tháng (`MEDIA_DELIVERY_PAUSED` dừng khẩn cấp); sử dụng API `/api/admin/media/cleanup` định kỳ để dọn tệp `unattached` không còn sử dụng.
