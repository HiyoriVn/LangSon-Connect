# Hướng dẫn Toàn vẹn & Khôi phục Cơ sở dữ liệu (DATABASE_RECOVERY_GUIDE)

Ngày xác minh: **13/12/2026** — Cơ sở dữ liệu Production: **`langson-connect-prod`** (`f86cd4c7-bd28-4073-b308-e7cb30941f79`).

## 1. Đối chiếu Số bản ghi Production D1 vs Bản sao lưu SQL

| Bảng dữ liệu | Bản sao lưu (`2026-12-13 01:21`, khôi phục thử vào SQLite độc lập) | Production D1 thực tế (`2026-12-13 08:29`) | Trạng thái |
| --- | --- | --- | --- |
| `users` | `5` | `6` | **PASS** (+1 tài khoản mới đăng ký thật, `0` mất mát) |
| `community_posts` | `1` | `2` | **PASS** (+1 bài đăng mới, `0` mất mát) |
| `community_comments` | `0` | `0` | **PASS** |
| `item_reviews` | `1` *(trong bảng 24 bảng)* | `1` | **PASS** |
| `friendships` | `0` | `0` | **PASS** |
| `direct_messages` | `0` | `0` | **PASS** |
| `media_objects` | `0` | `0` | **PASS** |
| `cms_explore_items` | `54` | `54` | **PASS** |
| `cms_lessons` | `9` | `9` | **PASS** |
| `cms_dictionary` | `58` | `58` | **PASS** |
| `cms_livelihood` | `16` | `16` | **PASS** |
| `cms_phrases` | `21` | `21` | **PASS** |

- **Kiểm tra tính toàn vẹn bản sao lưu (`langson-connect-prod-backup-20261213.sql`, `221.205` bytes)**:
  - Đã chạy khôi phục thử vào tệp SQLite cục bộ độc lập (`restore_verify.sqlite`, **không** đụng Production D1).
  - Khôi phục thành công đủ **`24` bảng**, `0` lỗi cú pháp SQL, **`PRAGMA integrity_check` = `ok`**.

## 2. Quy trình Sao lưu Định kỳ (An toàn, Ngoài Git)

```sh
npx wrangler d1 export langson-connect-prod --remote --output "backup-xlearn-prod-$(Get-Date -Format yyyyMMdd-HHmm).sql"
```

> [!CAUTION]
> Tuyệt đối không commit tệp `.sql` backup chứa dữ liệu người dùng vào Git. Lưu trữ tại thư mục riêng có bảo vệ truy cập của quản trị viên.

## 3. Quy trình Rollback Deployment Cloudflare Pages (Nhanh trong 30 giây)

1. Mở Cloudflare Dashboard → **Workers & Pages** → project **`x-learn`** → tab **Deployments**.
2. Chọn bản deployment ổn định gần nhất (ví dụ `d10a1173` hoặc `dd6d8df2`) → nhấn dấu `...` → **Rollback to this deployment**.
3. Hoặc triển khai lại từ commit ổn định:
   ```sh
   git checkout <stable-commit>
   npm run build
   npx wrangler pages deploy dist --project-name x-learn --branch main
   ```

## 4. Quy trình Khôi phục Dữ liệu D1 (Chỉ khi có sự cố nghiêm trọng)

1. **Tạo một database D1 mới để thử nghiệm trước** (tuyệt đối không chạy đè trực tiếp khi chưa kiểm tra):
   ```sh
   npx wrangler d1 create langson-connect-prod-recovery
   npx wrangler d1 execute langson-connect-prod-recovery --remote --file="path/to/backup.sql"
   ```
2. Kiểm tra số bản ghi và `SELECT COUNT(*)` trên DB mới.
3. Cập nhật `database_id` trong `wrangler.toml` (hoặc dùng Cloudflare D1 Time Travel để quay về mốc thời gian trước sự cố):
   ```sh
   npx wrangler d1 time-travel info langson-connect-prod
   npx wrangler d1 time-travel restore langson-connect-prod --timestamp="<ISO-8601>"
   ```
