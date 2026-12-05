# Trạng thái dự án

Mốc đánh giá là nhánh `feat/media-social` ngày 06/12/2026 (từ `main` `6fcfdc4`). “Dùng được” trong bảng chỉ áp dụng với phạm vi ghi ở cột cuối.

| Luồng | Trạng thái | Phạm vi quan sát |
| --- | --- | --- |
| Trang chủ, tìm kiếm, điều hướng, CMS D1 | Dùng được trực tuyến (Preview) | D1 `/api/content` là nguồn chính; chỉ fallback JSON tĩnh khi mất kết nối backend. |
| Tài khoản, phiên, hồ sơ, RBAC, Cộng đồng & Đánh giá 1–5 sao | Dùng được trực tuyến (Preview) | Kiểm chứng trên Cloudflare edge (PBKDF2-100k, cookie `HttpOnly + Secure + SameSite=Lax`, kiểm duyệt, báo cáo, chống IDOR, không lộ SĐT). |
| Trợ lý Xứ Lạng (`/api/assistant/chat`) | Dùng được trực tuyến (Chế độ tra cứu D1) | Truy xuất dữ liệu đã công bố trong D1 kèm liên kết nguồn; không dùng Gemini Developer API (<18 tuổi). |
| Dịch văn bản, OCR ảnh, PDF/DOCX/TXT & Bảo vệ chi phí | Kiến trúc hoàn thiện, chờ credential dịch | Đã bổ sung quota ký tự nguyên tử (`usage_quotas`) giới hạn 10k/IP/ngày, 20k/user/ngày, 15k/toàn hệ thống/ngày và **450.000 ký tự/tháng** kiểm tra trước khi gọi provider. OCR và trích xuất tài liệu chạy 100% tại trình duyệt. |
| Lưu trữ Media (Cloudflare R2) & Media Cộng đồng | Dùng được cục bộ (Wrangler R2 local), chờ kích hoạt R2 trên Cloudflare Dashboard | Đã triển khai `0004_media_social_quota.sql`, kiểm tra chữ ký binary (JPEG/PNG/WebP ≤5 MB, MP4 ≤20 MB), chặn HTML/SVG, nén ảnh & xóa EXIF phía client, cách ly media chờ duyệt (`404` khi chưa duyệt), đồng bộ kiểm duyệt với bài viết/đánh giá, hạn mức dung lượng user/hệ thống và API dọn media mồ côi. Trên Preview trả `503 MEDIA_NOT_CONFIGURED` trung thực vì tài khoản Cloudflare chưa bật R2 (`code: 10042`). |
| Bạn bè & Chặn người dùng (`#/friends`) | Dùng được trực tuyến (Preview) | Tìm kiếm theo username/tên hiển thị (chặn tìm bằng SĐT), gửi/chấp nhận/từ chối/hủy lời mời, chống gửi trùng/tự kết bạn, hủy kết bạn, chặn/bỏ chặn (tự hủy kết bạn và chặn liên hệ). |
| Nhắn tin riêng (`#/messages`) | Tắt mặc định (`MESSAGING_ENABLED=false`) vì an toàn trẻ em | Đã triển khai & kiểm thử đầy đủ bằng D1 + REST (polling 8s dừng khi tab ẩn, chỉ cho bạn bè hai chiều, chỉ văn bản, đánh dấu đã đọc, báo cáo tin nhắn và kiểm duyệt chỉ xem tin bị báo cáo có audit log). Giữ tắt mặc định cho đến khi nhóm chốt quy trình an toàn. |

## Kiểm tra thực tế

- **Cloudflare Preview URL (Phase 05)**: https://feat-media-social.langson-connect.pages.dev
- **Migrations áp dụng trên `langson-connect-preview` từ xa**: đủ 4 migrations (`0001`–`0004`).
- **Typecheck & Build**: `npm run typecheck` và `npm run build` đạt **0 lỗi**.
- **Kiểm thử tích hợp cục bộ (Pass 1 — `MESSAGING_ENABLED=false` + R2 local)**: **45/45 đạt** (12 Auth + 10 Community/Admin + 5 CMS sync + 8 Phase 04 + 10 Phase 05).
- **Kiểm thử tích hợp cục bộ (Pass 2 — `MESSAGING_ENABLED=true` + R2 local)**: **10/10 đạt** (nhắn tin bạn bè hai chiều, chặn người lạ/bên thứ 3, đếm tin chưa đọc, báo cáo tin nhắn & kiểm duyệt có audit log).
- **Blocker cần thao tác của người dùng**:
  1. **Kích hoạt Cloudflare R2**: tài khoản Cloudflare trả mã lỗi `10042` ("Please enable R2 through the Cloudflare Dashboard"). Không tự ý bật billing; sau khi người dùng bật R2 trên Dashboard và tạo bucket `langson-connect-media-preview`, chỉ cần bỏ chú thích `[[r2_buckets]]` trong `wrangler.toml`.
  2. **Mở tính năng Nhắn tin riêng**: chỉ đổi `MESSAGING_ENABLED = "true"` khi nhóm xác nhận quy trình an toàn cho học sinh/trẻ em.
