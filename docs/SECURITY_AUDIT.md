# Báo cáo rà soát bảo mật độc lập (SECURITY_AUDIT)

## Bản ứng viên ngày 13/12/2026

| Phát hiện | Mức độ | Nguyên nhân | Thay đổi và kiểm thử |
| --- | --- | --- | --- |
| Avatar tải lên không thể lưu | P0 | Giá trị target avatar nằm ngoài CHECK hiện có của D1 | Dùng quy ước self-target trên unattached và kiểm tra chủ sở hữu khi chọn ảnh. Local R2 xác nhận ảnh chờ chọn chỉ người dùng liên quan thấy |
| Video thiếu thời lượng đáng tin vẫn nhận | P1 | Giá trị frontend thay thế parser | Bỏ fallback, kiểm tra cấu trúc và xác thực kết quả Cloudinary. Local kiểm tra nhận dạng video và từ chối khi chưa xác minh. Cloudinary thật BLOCKED |
| Sau khi kiểm quota, nhiều yêu cầu đồng thời vẫn có thể cùng ghi | P1 | SUM tách khỏi ghi và upload upstream | Giữ chỗ bằng INSERT có điều kiện và chốt với metadata bằng D1 batch. Chưa nghiệm thu tải đồng thời với provider thật |
| Delivery không chặn nguyên tử | P1 | Đọc trước, tăng best-effort sau | Dùng `consumeAtomicQuota` trước fetch, HEAD chịu kill switch, phản hồi no-store. Range upstream chưa nghiệm thu |
| Xóa metadata khi upstream chưa xác nhận | P1 | Lỗi xóa bị bỏ qua | Chờ provider xác nhận và giữ metadata nếu lỗi. Local R2 kiểm tra quyền và xóa |
| Xóa bài và dọn media lúc provider lỗi | P1 | Hai luồng dọn gián tiếp xóa metadata trước provider | Giữ tham chiếu và chặn đọc khi bài đã xóa. Admin cleanup giữ bản ghi để retry. Kiểm tra provider thật vẫn BLOCKED |
| Xóa đánh giá để lại media mồ côi & giữ chỗ 502 treo quota (V1.1.2) | P1 | `DELETE /api/reviews/[id]` chưa xóa `media_objects`, `GET /api/media/[id]` và `cleanup.ts` chưa kiểm tra `target_type = 'review'`, reservation quá hạn chưa có bước giải phóng | Đã bổ sung dọn media khi xóa đánh giá, chặn đọc media đánh giá mồ côi (`404`), mở rộng `POST /api/admin/media/cleanup` cho `review` và giải phóng `media_upload_reservations` > 1 giờ. Đã kiểm thử cục bộ trong `phase12-v1-1-2-media-completion.test.mjs` |
| Admin ẩn danh | Quan sát | Kiểm tra request đọc | Production trả 401, phân quyền từng vai trò kiểm thử local |

Các phát hiện đối với bản ứng viên và hành vi Production thuộc hai commit khác nhau. Npm audit runtime báo 0 cảnh báo tại thời điểm kiểm tra.


Ngày rà soát: 06/12/2026 · Nhánh: `feat/release-candidate`

## 1. Tổng hợp phát hiện và trạng thái xử lý

| Mã | Mức độ | Khu vực & Tệp | Nguyên nhân | Cách khắc phục | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| **SEC-01** | **Medium** | `functions/api/media/upload.ts`, `functions/api/media/[id].ts` | Khi `MEDIA.put` thành công nhưng `INSERT INTO media_objects` thất bại, tệp R2 có thể bị mồ côi; khi xóa media, xóa R2 trước D1 có thể để lại bản ghi D1 trỏ tới object không tồn tại. | Bọc `INSERT` trong `try/catch` để rollback `MEDIA.delete(r2Key)` khi D1 lỗi; khi xóa media, xóa D1 trước rồi xóa R2. | **Đã sửa** |
| **SEC-02** | **Medium** | `functions/api/auth/login.ts` | Đăng nhập lại khi trình duyệt vẫn gửi cookie `ls_session` cũ tạo phiên mới nhưng chưa thu hồi ngay phiên cũ trên D1. | Gọi `deleteSessionByRequest(db, context.request)` trước khi tạo phiên mới để thu hồi sạch phiên cũ. | **Đã sửa** |
| **SEC-03** | **Medium** | `public/_headers` (Cloudflare Pages static assets) | Các phản hồi HTML/JS/CSS tĩnh không đi qua `functions/api/_middleware.ts`, nên thiếu `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`. | Thêm `public/_headers` cấu hình đầy đủ CSP (chặn `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, hỗ trợ WASM/blob worker cho OCR), `nosniff`, `DENY` và `Permissions-Policy`. | **Đã sửa** |
| **SEC-04** | **Medium** | `functions/api/community/posts/[id].ts` | `GET /api/community/posts/[id]` chưa trả danh sách `media` đã lọc quyền, và `DELETE` bài viết chưa dọn tệp R2 đính kèm. | Bổ sung `getMediaByTargets` có kiểm tra quyền vào `GET` và dọn sạch `media_objects` + R2 object khi xóa bài viết. | **Đã sửa** |
| **SEC-05** | **Low** | `functions/api/admin/users.ts` | Danh sách tài khoản quản trị trả số điện thoại đầy đủ vào phiên trình duyệt của Admin. | Ẩn bớt số điện thoại (`091****678`) trong danh sách `/api/admin/users` để giảm thiểu lộ PII. | **Đã sửa** |
| **SEC-06** | **Low** | `src/main.tsx`, `src/community.tsx` | Thiếu liên kết rõ ràng từ footer tới quy tắc cộng đồng, an toàn cho học sinh và quyền riêng tư. | Thêm liên kết footer tới Cẩm nang an toàn / Quy tắc cộng đồng & Quyền riêng tư trên `#/community`. | **Đã sửa** |

**Số phát hiện Critical / High chưa xử lý**: `0`.

## 2. Các hạng mục đã xác minh an toàn

- **Password hashing & Brute-force**: PBKDF2-SHA256 100.000 vòng + 16-byte salt ngẫu nhiên + so sánh hằng thời gian (`functions/_lib/crypto.ts`), đã kiểm chứng chạy thực tế trên Cloudflare Workers edge. Giới hạn đăng nhập sai theo IP (15/15p) và theo định danh (5/15p) bằng truy vấn D1 nguyên tử (`functions/_lib/rateLimit.ts`).
- **Session & Cookie**: Token 32 byte ngẫu nhiên, chỉ lưu SHA-256 hash trong D1 (`sessions`), cookie `ls_session` có `HttpOnly; SameSite=Lax; Path=/` và tự bật `Secure` trên HTTPS.
- **CSRF & Origin**: `functions/api/_middleware.ts` kiểm tra `Sec-Fetch-Site`, `Origin`/`Referer` và `Content-Type: application/json` trên mọi endpoint ghi.
- **SQL Injection & XSS**: 100% truy vấn dùng prepared statements (`.bind(...)`); React tự escape JSX, không sử dụng `dangerouslySetInnerHTML`.
- **RBAC & IDOR**: Mọi endpoint `/api/admin/*` kiểm tra vai trò bằng `requireRole(...)`; người dùng thường không thể tự nâng quyền qua `/api/profile`; bảo vệ quản trị viên cuối cùng không bị hạ quyền hoặc khóa; chặn sửa/xóa bài viết/bình luận/đánh giá/media của người khác (`403`); media chưa duyệt trả `404` kể cả khi biết URL trực tiếp.
- **Bảo vệ người dùng nhỏ tuổi & Quyền riêng tư**:
  - Không kích hoạt Gemini Developer API (<18 tuổi).
  - Nhắn tin riêng khóa mặc định bằng `MESSAGING_ENABLED = "false"`; khi bật chỉ cho bạn bè hai chiều, chỉ văn bản, moderator chỉ xem được đúng tin nhắn bị báo cáo kèm `audit_logs`.
  - Không cho tìm kiếm bạn bè bằng SĐT; không công khai SĐT ở bài viết/bình luận/đánh giá; không dùng SĐT chưa xác minh để khôi phục mật khẩu.
- **Bảo vệ chi phí**: Quota ký tự dịch thuật kiểm tra và trừ nguyên tử trong `usage_quotas` (`450.000` ký tự/tháng) trước khi gọi provider.
- **Phụ thuộc (`npm audit`)**: `found 0 vulnerabilities` cho toàn bộ cả runtime lẫn dev/build dependencies.


---

## Rà soát Bảo mật & Chi phí 0 đồng X-LEARN V1.1 (13/12/2026)

- **Origin / CSRF / Cookies trên tên miền mới (`x-learn-chz.pages.dev`)**: `validateCsrf` đối chiếu động `new URL(request.url).origin` kết hợp `Sec-Fetch-Site`; cookie phiên `ls_session` đặt `HttpOnly; SameSite=Lax; Secure`, không hardcode tên miền cũ.
- **Bảo vệ dữ liệu nội bộ CMS**: Đã loại bỏ hoàn toàn `verificationNote` / `verification_note` khỏi `/api/content` công khai; chỉ trả về cho vai trò `admin`/`editor`.
- **Kiểm soát Media & Zero-cost**: Kiểm tra magic bytes thực tế phía máy chủ (chặn HTML/SVG/script giả mạo), phân tích atom MP4 `moov/mvhd` để xác thực thời lượng ≤ 60 giây phía máy chủ, ép giới hạn avatar ≤ 300 KB qua Media Storage (≤ 150 KB fallback Data URL D1), ảnh ≤ 1 MB, video ≤ 10 MB, rate limit 15 lượt/15 phút/tài khoản, tự dừng upload ở ngưỡng 90% hạn mức lưu trữ/băng thông, chặn cứng `GET /api/media/[id]` khi chạm 100% hạn mức băng thông tháng hoặc bật `MEDIA_DELIVERY_PAUSED = "true"`; Cloudinary dùng `type = "authenticated"` và proxy qua `/api/media/[id]`. Xem chi tiết tại [ZERO_COST_AUDIT.md](ZERO_COST_AUDIT.md).
- **Bảo vệ học sinh < 18 tuổi**: Bài Claude AI hiển thị rõ quy định 18+ của Anthropic; không lưu bí mật dịch vụ hay mật khẩu plaintext trong mã nguồn/Git.
