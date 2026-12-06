# Hướng dẫn triển khai Cloudflare Pages & D1

Tài liệu này ghi nhận cấu hình triển khai thực tế của **LANGSON CONNECT** trên Cloudflare Pages, Pages Functions và D1 Database.

## 1. Tài nguyên môi trường Preview hiện tại

- **Cloudflare Pages Project**: `langson-connect`
- **Production domain mặc định**: `https://langson-connect.pages.dev`
- **Preview URL mới nhất (`feat/final-integration`)**: `https://feat-final-integration.langson-connect.pages.dev`
- **D1 Database (Preview/Test)**: `langson-connect-preview` (Region: `APAC`, ID: `08307b18-5113-4f07-b422-b86a0107df46`)
- **D1 Binding**: `DB` (cấu hình trong `wrangler.toml`)
- **Migrations đã áp dụng (`0001`–`0010`)**:
  - `0001_backend_foundation.sql` .. `0005_lesson_step_images.sql`
  - `0006`–`0008`: mở rộng 54 mục Khám phá & album ảnh từ ZIP gốc
  - `0009_fix_explore_classification_and_lessons.sql`: tách `banh-coong-phu` & `hong-bao-lam`, giữ 5 album cùng chủ thể, đồng bộ 47 ảnh bài học (40 bước)
  - `0010_sync_cleaned_explore_descriptions.sql`: đồng bộ mô tả sạch của `banh-cuon-trung` và `na-chi-lang`
- **Workers AI Binding (Preview)**: `[env.preview.ai] binding = "AI"` (gói Workers Free 10.000 Neurons/ngày, không bật billing, không áp dụng lên Production).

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
    - `MESSAGING_ENABLED = "false"` (tắt mặc định vì an toàn người dùng nhỏ tuổi; chỉ bật khi nhóm xác nhận quy trình an toàn)
- **Lưu ý dọn deployment Preview cũ**: Các URL Preview cũ theo mã hash (như `c6bbc3d4.langson-connect.pages.dev`) vẫn lưu ảnh tĩnh bất biến trước khi che PII trên `youtube-4.jpg`. Sau khi kết thúc UAT, chủ tài khoản nên xóa các deployment Preview cũ trong Cloudflare Dashboard (`Workers & Pages → langson-connect → Deployments`).
- **Kích hoạt lưu trữ media bằng Cloudinary Free (Ưu tiên — không yêu cầu thẻ thanh toán)**:
  - Gói Cloudinary Free cung cấp **25 credits/tháng** (tương đương ~25 GB lưu trữ hoặc 25 GB băng thông), không yêu cầu thẻ khi đăng ký và không tự động nâng cấp trả phí.
  - Cách bật trên Cloudflare Pages Preview (tuyệt đối không gửi API secret qua chat và không commit lên Git):
    1. Tạo tài khoản Cloudinary Free → lấy `Cloud Name`, `API Key`, `API Secret` trong Dashboard.
    2. Cài đặt 3 secret trên Cloudflare Pages (hoặc `.dev.vars` khi chạy local):
       ```powershell
       npx wrangler pages secret put CLOUDINARY_CLOUD_NAME --project-name langson-connect
       npx wrangler pages secret put CLOUDINARY_API_KEY --project-name langson-connect
       npx wrangler pages secret put CLOUDINARY_API_SECRET --project-name langson-connect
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
