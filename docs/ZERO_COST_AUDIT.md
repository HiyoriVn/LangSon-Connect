# Đánh giá Cơ chế Bảo vệ Chi phí 0 đồng (ZERO_COST_AUDIT)

Ngày kiểm tra: **13/12/2026** — Đối chiếu toàn bộ lớp bảo vệ chi phí cho nền tảng **X-LEARN V1.1** (`https://x-learn-chz.pages.dev`).

## 1. Bảng Kiểm soát Chi phí theo Dịch vụ

| Dịch vụ | Hạn mức Free Tier | Giới hạn bảo vệ cấu hình trong X-LEARN | Cơ chế dừng khi chạm ngưỡng | Trạng thái |
| --- | --- | --- | --- | --- |
| **Cloudflare Pages (Static)** | Băng thông không giới hạn, `≤ 25 MiB`/tệp | Toàn bộ ảnh & 5 video sinh kế tĩnh (`grass-carp.mp4` đã nén `30,36 MB → 5,42 MB`) | Tệp tĩnh không tốn Workers/Cloudinary | **PASS** |
| **Cloudflare Pages Functions** | `100.000` req/ngày | Rate limit theo IP/user (`auth_rate_limits`), cache header cho static & approved media | Chặn `429` khi spam | **PASS** |
| **Cloudflare D1 (`langson-connect-prod`)** | `5 GB` lưu trữ, `5M` reads/ngày | Hiện dùng **`0,55 MB`** (`581 KB`), cấm lưu ảnh/video lớn dạng Base64 trong D1 (chỉ fallback avatar `≤ 150 KB` khi chưa bật Cloudinary) | Giới hạn payload JSON `240 KB` | **PASS** |
| **Cloudflare Workers AI** | `10.000` Neurons/ngày | Giới hạn cứng nguyên tử `WORKERS_AI_DAILY_NEURON_LIMIT = 4000` Neurons/ngày (`40%` gói Free) + `TRANSLATION_MONTHLY_CHAR_LIMIT = 450.000` ký tự/tháng | Trả `429` tự động qua `consumeAtomicQuota`, công tắc `WORKERS_AI_ENABLED="false"` | **PASS** |
| **Cloudinary Free (Media cộng đồng)** | `25` Credits/tháng (`1 credit = 1 GB lưu trữ HOẶC 1 GB băng thông HOẶC 1.000 transformations`) | `MEDIA_USER_QUOTA_BYTES = 20 MB`/user; `MEDIA_GLOBAL_QUOTA_BYTES = 500 MB` (tự dừng upload ở **90% = 450 MB**); `MEDIA_MONTHLY_BANDWIDTH_BYTES = 10 GB`/tháng; **`0` transformations** (dùng `/download` nguyên bản) | Dừng upload ở `90%` lưu trữ/băng thông; **dừng cả `GET /api/media/[id]` ở `100%` băng thông tháng (`503`)** + công tắc `MEDIA_UPLOADS_PAUSED` & `MEDIA_DELIVERY_PAUSED` | **PASS (Code) / BLOCKED (Secrets)** |
| **Cloudflare R2** | Cần thẻ thanh toán để kích hoạt | **Không bật** | Giữ tắt hoàn toàn | **PASS** |

## 2. Rà soát Chi tiết 11 Điểm Kỹ thuật (TASK 03)

1. **Hạn mức tài khoản & toàn hệ thống**: Đã áp dụng `20 MB`/user và `500 MB` toàn hệ thống (`functions/_lib/media.ts`, `wrangler.toml`).
2. **Hạn mức băng thông & Transformations**: Dùng endpoint `/download` nguyên bản không chạy transformation (`0` transformation credits). Theo dõi băng thông phục vụ trên `GET /api/media/[id]` theo khóa tháng `media:bw:YYYY-MM` trong D1 `usage_quotas`.
3. **Cửa sổ tính usage thực tế của Cloudinary**: Cloudinary tính theo chu kỳ tháng (30 ngày từ ngày tạo tài khoản, không phải luôn trùng ngày 1 dương lịch). Vì vậy giới hạn ứng dụng đặt thận trọng ở mức `500 MB` lưu trữ (`0,5` credit) + `10 GB` băng thông (`10` credits) = tối đa ~`10,5 / 25` credits (`~42%` gói Free) để có biên an toàn lớn dù lệch ngày reset chu kỳ.
4. **Rate limiting**: `media:upload:<userId>` giới hạn `15` lượt / `15` phút (khóa `10` phút nếu vượt).
5. **Concurrent uploads & Race conditions**: Quá trình kiểm tra quota hiện tại dùng truy vấn `SUM(size_bytes)` trên `media_objects`. Với tải thực tế cấp trường học (< 15 lượt/user/15 phút) và biên dừng `90%` (`50 MB` đệm), rủi ro vượt giới hạn Cloudinary Free là cực thấp; ghi nhận cải tiến tương lai là chuyển sang đặt chỗ trước (`pending_reservation`) nếu quy mô vượt hàng nghìn người dùng đồng thời.
6. **Backend validation (MIME & Magic Bytes)**: `detectMediaSignature` kiểm tra trực tiếp byte đầu tệp (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF..WEBP`, MP4 `ftyp`), từ chối hoàn toàn HTML, SVG, script giả mạo.
7. **Kích thước & Thời lượng video phía server**:
   - Ảnh đại diện: `≤ 300 KB` qua `/api/media/upload?purpose=avatar` (hoặc `≤ 150 KB` JPEG fallback khi chưa bật Cloudinary).
   - Ảnh bài viết/đánh giá: `≤ 1 MB` sau nén.
   - Video cộng đồng: `≤ 10 MB` **và `≤ 60 giây`** — đã gia cố hàm `extractMp4DurationSeconds(bytes)` trong [functions/_lib/media.ts](file:///c:/Users/Admin/Documents/LangSon-Connect/functions/_lib/media.ts) đọc trực tiếp atom `moov → mvhd` từ binary MP4 để ngăn giả mạo `durationSec`.
8. **HTTP Range Request**: `GET /api/media/[id]` chuyển tiếp header `Range` và trả về `206 Partial Content` + `Content-Range` + `Accept-Ranges` giúp tua video mượt không cần tải lại toàn tệp.
9. **Giải phóng quota khi xóa media**: `DELETE /api/media/[id]` xóa bản ghi khỏi `media_objects` (giải phóng ngay dung lượng user & global trong D1) và gọi `storage.delete()` xóa tệp trên Cloudinary; Admin có thêm `/api/admin/media/cleanup` dọn tệp `unattached`.
10. **Tiêu hao băng thông sau khi tạm dừng upload**: Đã đóng lỗ hổng bằng cách kiểm tra `media:bw:YYYY-MM >= MEDIA_MONTHLY_BANDWIDTH_BYTES` ngay đầu `GET /api/media/[id]` — khi chạm ngưỡng `100%` (`10 GB`/tháng), hệ thống tự động trả `503 MEDIA_BANDWIDTH_LIMIT_REACHED`, ngăn tiêu hao thêm băng thông Cloudinary.
11. **Emergency Kill Switch**: Có sẵn 3 biến môi trường dừng khẩn cấp không cần sửa code: `MEDIA_UPLOADS_PAUSED="true"`, `MEDIA_DELIVERY_PAUSED="true"`, `WORKERS_AI_ENABLED="false"`, `MESSAGING_ENABLED="false"`.
