# Hướng dẫn Toàn vẹn & Khôi phục Cơ sở dữ liệu (DATABASE_RECOVERY_GUIDE)

## Lần kiểm định Codex

Bản mới nhất `xlearn-prod-unblock-20261213-105856.sql` lưu ở `%LOCALAPPDATA%/XLearn-Backups` ngoài Git. Đã khôi phục thử trong SQLite bộ nhớ, integrity OK, khóa ngoại 0 lỗi. Backup có 14 người dùng, 22 phiên và 16 migration. D1 Production vẫn healthy sau xuất. [Checksum và số đếm](../artifacts/final-acceptance/test-results/backup-unblock.json).

Export mới `xlearn-prod-codex-20261213-100231.sql` (235.561 byte) nằm trong thư mục riêng `%LOCALAPPDATA%/XLearn-Backups`. Bản cũ (221.205 byte) và bản mới đều khôi phục vào SQLite bộ nhớ, 24 bảng, integrity OK và 0 vi phạm khóa ngoại. Users 5 → 8, posts 1 → 2, reviews 1 → 1. Khôi phục lên một D1 độc lập chưa được thử. D1 Production chỉ có 16 migration. Migration 0017 đã áp dụng ở local và D1 Preview riêng.

[Bản cũ](../artifacts/final-acceptance/test-results/sqlite-recovery.json) · [Bản mới](../artifacts/final-acceptance/test-results/sqlite-new-export.json) · [Đếm Production](../artifacts/final-acceptance/test-results/d1-production-counts.json).

Wrangler đã in URL có chữ ký trong phiên export. URL có hạn một giờ và không xuất hiện trong tệp bàn giao. Khi export lần sau, dùng phiên quản trị riêng và chỉ ghi checksum, trạng thái và số đếm vào minh chứng.

Các mốc dưới đây thuộc báo cáo trước. Khi diễn tập, đích ghi phải là SQLite hoặc D1 kiểm thử riêng; giữ Production ở chế độ đọc trong quá trình đối chiếu.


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
3. Đối chiếu đích phục hồi với cấu hình và xem bookmark Time Travel để chuẩn bị phương án xử lý sự cố:
   ```sh
   npx wrangler d1 time-travel info langson-connect-prod
    # Lập kế hoạch khôi phục và xin phê duyệt trước khi thao tác lên Production.
   ```
