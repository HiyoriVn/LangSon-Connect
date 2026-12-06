# Hướng dẫn Quản trị Hệ thống (Admin & Moderator Guide) – LANGSON CONNECT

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
   - Thêm mới hoặc chỉnh sửa địa danh, món ăn, lễ hội.
   - Giữ **ID ổn định** (ví dụ `mau-son`, `pho-chua`) để không làm mất liên kết đánh giá 1–5 sao của người dùng.
   - Đảm bảo ảnh sử dụng đã có quyền hợp lệ và lưu trong `public/assets/`.
2. **Bài học Kỹ năng số (`cms_lessons`)**:
   - Chỉnh sửa mô tả và danh sách từng bước (`steps_json`), bao gồm đường dẫn ảnh minh họa `/assets/lessons/...`.
3. **Từ điển Tày – Nùng – Dao (`cms_dictionary_entries`)**:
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

## 5. Quản lý Người dùng & Nhật ký Kiểm toán

- **Quản lý tài khoản**: Tại tab **Người dùng**, Admin có thể thay đổi vai trò (`user` / `editor` / `moderator` / `admin`) hoặc tạm khóa (`suspended`) tài khoản vi phạm nhiều lần.
- **Nhật ký kiểm toán (`admin_audit_logs`)**: Mọi thao tác quan trọng (duyệt bài, ẩn nội dung, khóa tài khoản, sửa CMS) đều được ghi lại tự động kèm mã người thực hiện, hành động, đối tượng và thời gian. Thường xuyên kiểm tra mục này để bảo đảm tính minh bạch.

---

## 6. Kích hoạt Dịch vụ Mở rộng (Cloudflare Dashboard / Wrangler)

Các dịch vụ sau không tự động bật trong mã nguồn để tránh phát sinh chi phí ngoài ý muốn:

1. **Bật lưu trữ ảnh/video cộng đồng (Cloudflare R2)**:
   - Đăng nhập Cloudflare Dashboard → mục **R2 Object Storage** → kích hoạt R2 (miễn phí 10 GB/tháng đầu tiên).
   - Tạo bucket: `npx wrangler r2 bucket create langson-connect-media-preview`.
   - Bỏ comment khối `[[r2_buckets]]` trong `wrangler.toml` (`binding = "MEDIA"`, `bucket_name = "langson-connect-media-preview"`).
   - Không bật Public Access cho toàn bộ bucket; toàn bộ media đi qua `/api/media/*` để kiểm tra quyền và trạng thái kiểm duyệt.
2. **Bật dịch thuật đa ngôn ngữ (`TRANSLATION_API_KEY`)**:
   - Cài đặt biến môi trường `TRANSLATION_PROVIDER=google` (hoặc `deepl` / `libretranslate`) và secret:
     ```powershell
     npx wrangler pages secret put TRANSLATION_API_KEY --project-name langson-connect
     ```
   - Không bao giờ đặt API key vào biến `VITE_*` hoặc commit lên Git.
3. **Mời tài khoản vào đợt thử nhắn tin Preview**. Sau khi xác thực chủ tài khoản thử như mục 2, dùng D1 Console Preview để ghi từng ID. Quyền thử tin nhắn độc lập với vai trò quản trị và cần có ở cả hai bên đã kết bạn.

```sql
INSERT INTO preview_messaging_access (user_id)
SELECT id FROM users WHERE id = '<UUID>' AND username = '<username>' AND status = 'active'
ON CONFLICT(user_id) DO NOTHING;
```

Gỡ quyền thử bằng `DELETE FROM preview_messaging_access WHERE user_id = '<UUID>';`. Kiểm thử gửi, nhận, chặn và báo cáo với nội dung giả lập. Danh sách để trống mặc định và chỉ thêm người đã được nhóm cho phép dùng thử.
