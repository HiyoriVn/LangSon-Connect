# Hướng dẫn triển khai Cloudflare Pages & D1

**Mốc đang chạy:** project `x-learn`, deployment `dd6d8df2` ở `2ba5927`. Ứng viên cần migration 0017 trên Preview tách riêng. Workflow ứng viên trỏ sang `x-learn`; `langson-connect` đang phục vụ chuyển hướng. [Cổng release](RELEASE_CHECKLIST.md).

Tài liệu này ghi nhận cấu hình triển khai thực tế của **LANGSON CONNECT** trên Cloudflare Pages, Pages Functions và D1 Database.

## 1. Tài nguyên môi trường Production & Preview hiện tại

- **Cloudflare Pages Project**: `langson-connect`
- **Production URL (V1.0 Public Beta)**: https://langson-connect.pages.dev (`APP_ENV = "production"`)
  - **D1 Database Production (độc lập)**: `langson-connect-prod` (`f86cd4c7-bd28-4073-b308-e7cb30941f79`, đã áp dụng đủ migrations `0001`–`0014`, `54/54` mục Khám phá đủ ảnh, `0` tài khoản test từ Preview)
  - **Workers AI Binding**: `[env.production.ai] binding = "AI"` (`@cf/meta/m2m100-1.2b`, gói Workers Free 10.000 Neurons/ngày, giới hạn `4.000 Neurons/ngày`, `ASSISTANT_AI_SYNTHESIS_ENABLED = "false"`)
  - **Nhắn tin riêng**: `MESSAGING_ENABLED = "true"`, cấp quyền theo từng tài khoản trong `preview_messaging_access` qua Admin Dashboard (`#/admin`)
- **Preview URL (`feat/final-integration`)**: https://feat-final-integration.langson-connect.pages.dev (`APP_ENV = "preview"`)
  - **D1 Database Preview**: `langson-connect-preview` (`08307b18-5113-4f07-b422-b86a0107df46`, migrations `0001`–`0014`)
- **Deployment cũ chứa ảnh chưa che (`c6bbc3d4-3a69-4a88-a8fd-8a4f4627dfc5`)**: Đã xóa vĩnh viễn khỏi Cloudflare Pages.

## 1b. Phương án Rollback & Tạm dừng khẩn cấp (Production)

1. **Rollback tức thời về bản triển khai trước (< 30 giây)**:
   - Vào **Cloudflare Dashboard → Workers & Pages → `langson-connect` → Deployments** → chọn bản Production ổn định trước đó → bấm **Rollback to this deployment**.
2. **Tắt nhanh từng phân hệ mà không cần xóa website** (chỉnh trong `wrangler.toml` `[env.production.vars]` và deploy lại, hoặc chỉnh trực tiếp trên Dashboard):
   - Tắt dịch thuật Workers AI: đặt `WORKERS_AI_ENABLED = "false"` hoặc `TRANSLATION_ENABLED = "false"`.
   - Tắt nhắn tin toàn cục: đặt `MESSAGING_ENABLED = "false"`.
   - Tắt Trợ lý Xứ Lạng: đặt `ASSISTANT_ENABLED = "false"`.
3. **Sao lưu D1 Production trước mọi migration mới**:
   ```powershell
   npx wrangler d1 export langson-connect-prod --remote --output=backup-prod.sql
   ```

> [!IMPORTANT]
> Không sử dụng `langson-connect-preview` cho dữ liệu người dùng Production thật. Khi phát hành Production, hãy tạo database riêng `langson-connect-prod` (`npx wrangler d1 create langson-connect-prod`), áp dụng migrations `0001–0003` và gắn binding `DB` cho môi trường Production trên Cloudflare Pages.

## 2. Tự động hóa CI/CD qua GitHub Actions

Vì dự án Cloudflare Pages `langson-connect` được tạo qua Direct Upload (Wrangler CLI), việc tự động hóa CI/CD được thực hiện bằng workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml):

- **CI (mọi PR và push)**: chạy `npm ci`, `npm run typecheck`, `npm run build`.
- **Preview Deploy (push lên nhánh `feat/**`)**: tự động chạy migrations trên `langson-connect-preview` và deploy Preview nếu đã cấu hình GitHub Secrets:
  - `CLOUDFLARE_API_TOKEN` (quyền Pages Write + D1 Write)
  - `CLOUDFLARE_ACCOUNT_ID`
- **Production Deploy (chỉ chạy thủ công qua `workflow_dispatch` trên `main`)**:
  - Bắt buộc qua GitHub Environment `production` (có bước duyệt thủ công).
  - Yêu cầu biến `vars.D1_PROD_DATABASE_NAME` khác `langson-connect-preview` (chặn tuyệt đối việc dùng chung DB preview cho production).

## 2b. Feature Flags & Secrets cho Trợ lý / Dịch thuật

- Các cờ bật/tắt nằm trong `wrangler.toml`:
  - **Local / Mặc định**: `WORKERS_AI_ENABLED = "false"`, `TRANSLATION_ENABLED = "false"`, `ASSISTANT_AI_SYNTHESIS_ENABLED = "false"` (đảm bảo kiểm thử local không tiêu tốn Neurons thật và chưa bật trên Production).
  - **Cloudflare Pages Preview (`[env.preview.vars]`)**:
    - `WORKERS_AI_ENABLED = "true"`, `WORKERS_AI_DAILY_NEURON_LIMIT = "4000"` (giới hạn 40% gói miễn phí 10.000 Neurons/ngày, không tự nâng cấp trả phí)
    - `TRANSLATION_ENABLED = "true"`, `TRANSLATION_PROVIDER = "workers-ai"`, `TRANSLATION_MODEL = "@cf/meta/m2m100-1.2b"`
    - `ASSISTANT_ENABLED = "true"`, `AI_PROVIDER = "d1-retrieval"`, `ASSISTANT_AI_SYNTHESIS_ENABLED = "false"`
    - `TRANSLATION_DAILY_QUOTA = "1000"`, `TRANSLATION_DAILY_CHAR_LIMIT = "15000"`, `TRANSLATION_MONTHLY_CHAR_LIMIT = "450000"`
    - `MESSAGING_ENABLED = "true"` chỉ trong cấu hình Preview. Máy chủ kiểm tra hai tài khoản được mời, đang hoạt động và đã kết bạn. Migration 0012 tạo danh sách rỗng.
- **Lưu ý dọn deployment Preview cũ**: Các URL Preview cũ theo mã hash (như `c6bbc3d4.langson-connect.pages.dev`) vẫn lưu ảnh tĩnh bất biến trước khi che PII trên `youtube-4.jpg`. Sau khi kết thúc UAT, chủ tài khoản nên xóa các deployment Preview cũ trong Cloudflare Dashboard (`Workers & Pages → langson-connect → Deployments`).
- **Kích hoạt lưu trữ media bằng Cloudinary Free (Ưu tiên — không yêu cầu thẻ thanh toán)**:
  - Gói Cloudinary Free cung cấp **25 credits/tháng** (tương đương ~25 GB lưu trữ hoặc 25 GB băng thông), không yêu cầu thẻ khi đăng ký và không tự động nâng cấp trả phí.
  - Cách bật trên Cloudflare Pages Preview (tuyệt đối không gửi API secret qua chat và không commit lên Git):
    1. Tạo tài khoản Cloudinary Free → lấy `Cloud Name`, `API Key`, `API Secret` trong Dashboard.
    2. Cài đặt 3 secret trên Cloudflare Pages (hoặc `.dev.vars` khi chạy local):
       ```powershell
       npx wrangler pages secret put CLOUDINARY_CLOUD_NAME --project-name x-learn
       npx wrangler pages secret put CLOUDINARY_API_KEY --project-name x-learn
       npx wrangler pages secret put CLOUDINARY_API_SECRET --project-name x-learn
       ```
    3. Biến `MEDIA_PROVIDER = "cloudinary"` đã được cấu hình sẵn trong `wrangler.toml` (`[env.preview.vars]`).
  - **Phương án dự phòng Cloudflare R2**: vẫn giữ nguyên `R2MediaProvider` trong mã nguồn nếu sau này kích hoạt được R2 (khi chạy local không cần thẻ: `npx wrangler pages dev dist --r2=MEDIA=langson-connect-media-preview`).
- **Dịch thuật không yêu cầu checkout**:
  - Nếu không muốn gắn thẻ Google Cloud Translation v2, có thể triển khai một instance **LibreTranslate** miễn phí (mã nguồn mở) và cấu hình `TRANSLATION_PROVIDER = "libretranslate"` + `TRANSLATION_API_URL` (cùng quota 450.000 ký tự/tháng sẵn có). Khi chưa cấu hình, giao diện vẫn báo trạng thái chưa cấu hình trung thực (OCR ảnh & đọc PDF/DOCX/TXT hoạt động bình thường trên trình duyệt).
- **Không kích hoạt Gemini Developer API** cho website có người dùng dưới 18 tuổi.

## 3. Triển khai thủ công qua Wrangler CLI

### Chạy kiểm thử cục bộ (Local)

```sh
npm install
npm run db:migrate:local
npm run build
npm run pages:dev
```

### Áp dụng migration và deploy Preview từ xa

```sh
npx wrangler d1 migrations apply langson-connect-preview --remote
npm run build
npx wrangler pages deploy dist --project-name x-learn --branch feat/final-integration
```

## 4. Cấp quyền Quản trị viên đầu tiên (Admin Bootstrap)

Thực hiện đối chiếu ID tài khoản và cấp quyền trên đúng D1 Preview theo [Hướng dẫn quản trị](ADMIN_GUIDE.md).

## 5. Lưu ý bảo mật & giới hạn Cloudflare

- **PBKDF2-SHA256**: sử dụng 100.000 vòng (đúng giới hạn tối đa được Cloudflare Workers SubtleCrypto hỗ trợ) và đã kiểm chứng thành công trên edge thực tế.
- **Cookie phiên**: `ls_session` tự động gắn `HttpOnly; SameSite=Lax; Secure` trên HTTPS.
- **Không lưu bí mật trong Git**: mọi API key (Gemini, dịch thuật ở Phase 04) phải cấu hình qua Cloudflare Pages Secrets / `.dev.vars` (đã nằm trong `.gitignore`), không dùng tiền tố `VITE_`.


---

## Triển khai Tên miền mới X-LEARN (`x-learn-chz.pages.dev`) & Kích hoạt Cloudinary Free (13/12/2026)

- **Project Production mới**: `x-learn` → https://x-learn-chz.pages.dev (`wrangler.toml` `name = "x-learn"`, nối trực tiếp vào D1 Production hiện có `langson-connect-prod`, tái sử dụng database hiện có).
- **Chuyển hướng từ tên miền cũ**: `https://langson-connect.pages.dev` vẫn giữ nguyên project (không xóa) và chuyển hướng tự động sang `https://x-learn-chz.pages.dev` kèm đường dẫn, query và `#hash`.
- **Sao lưu D1 Production trước khi phát hành**: Đã sao lưu bằng `npx wrangler d1 export langson-connect-prod --remote` ngoài Git.
- **Kích hoạt Cloudinary Free (không gửi Secret vào chat/Git)**: Chủ dự án chạy trực tiếp 3 lệnh sau trên máy cá nhân để bật upload ảnh đại diện, ảnh/video bài viết & đánh giá trên Production mới:
  ```sh
  npx wrangler pages secret put CLOUDINARY_CLOUD_NAME --project-name x-learn
  npx wrangler pages secret put CLOUDINARY_API_KEY --project-name x-learn
  npx wrangler pages secret put CLOUDINARY_API_SECRET --project-name x-learn
  ```
- **Giới hạn nội bộ của ứng dụng (`wrangler.toml`)**: `MEDIA_USER_QUOTA_BYTES = 20 MB`, `MEDIA_GLOBAL_QUOTA_BYTES = 500 MB` (tự dừng upload mới ở ngưỡng 90% = 450 MB), `MEDIA_MONTHLY_BANDWIDTH_BYTES = 10 GB/tháng` (chặn cứng phát media tại `GET /api/media/[id]` khi chạm ngưỡng), kiểm tra thời lượng MP4 `moov/mvhd` ≤ 60 giây phía máy chủ, có 2 công tắc dừng khẩn cấp `MEDIA_UPLOADS_PAUSED = "true"` và `MEDIA_DELIVERY_PAUSED = "true"`. Xem chi tiết tại [ZERO_COST_AUDIT.md](ZERO_COST_AUDIT.md) và [DATABASE_RECOVERY_GUIDE.md](DATABASE_RECOVERY_GUIDE.md).
