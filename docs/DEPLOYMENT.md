# Hướng dẫn triển khai Cloudflare Pages & D1

Tài liệu này ghi nhận cấu hình triển khai thực tế của **LANGSON CONNECT** trên Cloudflare Pages, Pages Functions và D1 Database.

## 1. Tài nguyên môi trường Preview hiện tại

- **Cloudflare Pages Project**: `langson-connect`
- **Production domain mặc định**: `https://langson-connect.pages.dev`
- **Preview URL mới nhất (Release Candidate)**: `https://feat-release-candidate.langson-connect.pages.dev`
- **D1 Database (Preview/Test)**: `langson-connect-preview` (Region: `APAC`, ID: `08307b18-5113-4f07-b422-b86a0107df46`)
- **D1 Binding**: `DB` (cấu hình trong `wrangler.toml`)
- **Migrations đã áp dụng**:
  - `0001_backend_foundation.sql`
  - `0002_community_admin.sql`
  - `0003_seed_initial_content.sql` (seed lặp lại an toàn bằng `INSERT OR IGNORE`)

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
  - `ASSISTANT_ENABLED = "true"`, `AI_PROVIDER = "d1-retrieval"`, `ASSISTANT_DAILY_QUOTA = "2000"`
  - `TRANSLATION_ENABLED = "false"`, `TRANSLATION_PROVIDER = "unconfigured"`, `TRANSLATION_DAILY_QUOTA = "1000"`, `TRANSLATION_DAILY_CHAR_LIMIT = "15000"`, `TRANSLATION_MONTHLY_CHAR_LIMIT = "450000"`
  - `MESSAGING_ENABLED = "false"` (tắt mặc định vì an toàn người dùng nhỏ tuổi; chỉ bật khi nhóm xác nhận quy trình an toàn)
- **Kích hoạt Cloudflare R2 (khi người dùng đồng ý bật trên Cloudflare Dashboard)**:
  1. Mở Cloudflare Dashboard → **R2 Object Storage** → bật R2 cho tài khoản (gói Free có 10 GB/tháng, cần xác nhận phương thức thanh toán trên Dashboard).
  2. Tạo bucket riêng cho preview: `npx wrangler r2 bucket create langson-connect-media-preview` (không bật Public Access cho bucket).
  3. Bỏ chú thích khối `[[r2_buckets]]` (`binding = "MEDIA"`) trong `wrangler.toml` và deploy lại.
  4. Khi kiểm thử cục bộ không cần bật R2 từ xa: chạy `npx wrangler pages dev dist --r2=MEDIA=langson-connect-media-preview`.
- Khi nhóm có tài khoản dịch vụ dịch thuật hợp lệ (ví dụ Google Cloud Translation v2 hoặc LibreTranslate tự vận hành):
  1. Đặt secret `TRANSLATION_API_KEY` (và `TRANSLATION_API_URL` nếu dùng LibreTranslate) trong Cloudflare Pages Settings → Environment variables (Secret).
  2. Đổi `TRANSLATION_ENABLED = "true"` và `TRANSLATION_PROVIDER = "google-cloud-v2"` (hoặc `"libretranslate"`).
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
npx wrangler pages deploy dist --project-name langson-connect --branch feat/cloudflare-deployment
```

## 4. Cấp quyền Quản trị viên đầu tiên (Admin Bootstrap)

Mã nguồn **không chứa** tài khoản quản trị hoặc mật khẩu mặc định. Để cấp quyền `admin`:

1. Đăng ký một tài khoản bình thường tại `#/account` trên giao diện web.
2. Chạy lệnh Wrangler CLI phía máy chủ để nâng quyền:

```sh
npx wrangler d1 execute langson-connect-preview --remote --command "UPDATE users SET role = 'admin' WHERE username = '<username>';"
```

3. Sau khi có tài khoản `admin`, có thể phân quyền `editor`, `moderator` hoặc khóa tài khoản trực tiếp trong trang `#/admin`.

## 5. Lưu ý bảo mật & giới hạn Cloudflare

- **PBKDF2-SHA256**: sử dụng 100.000 vòng (đúng giới hạn tối đa được Cloudflare Workers SubtleCrypto hỗ trợ) và đã kiểm chứng thành công trên edge thực tế.
- **Cookie phiên**: `ls_session` tự động gắn `HttpOnly; SameSite=Lax; Secure` trên HTTPS.
- **Không lưu bí mật trong Git**: mọi API key (Gemini, dịch thuật ở Phase 04) phải cấu hình qua Cloudflare Pages Secrets / `.dev.vars` (đã nằm trong `.gitignore`), không dùng tiền tố `VITE_`.
