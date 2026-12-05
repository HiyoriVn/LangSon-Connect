# Hướng dẫn triển khai Cloudflare Pages & D1

Tài liệu này ghi nhận cấu hình triển khai thực tế của **LANGSON CONNECT** trên Cloudflare Pages, Pages Functions và D1 Database.

## 1. Tài nguyên môi trường Preview hiện tại

- **Cloudflare Pages Project**: `langson-connect`
- **Production domain mặc định**: `https://langson-connect.pages.dev`
- **Preview URL đang hoạt động**: `https://feat-cloudflare-deployment.langson-connect.pages.dev`
- **D1 Database (Preview/Test)**: `langson-connect-preview` (Region: `APAC`, ID: `08307b18-5113-4f07-b422-b86a0107df46`)
- **D1 Binding**: `DB` (cấu hình trong `wrangler.toml`)
- **Migrations đã áp dụng**:
  - `0001_backend_foundation.sql`
  - `0002_community_admin.sql`
  - `0003_seed_initial_content.sql` (seed lặp lại an toàn bằng `INSERT OR IGNORE`)

> [!IMPORTANT]
> Không sử dụng `langson-connect-preview` cho dữ liệu người dùng Production thật. Khi phát hành Production, hãy tạo database riêng `langson-connect-prod` (`npx wrangler d1 create langson-connect-prod`), áp dụng migrations `0001–0003` và gắn binding `DB` cho môi trường Production trên Cloudflare Pages.

## 2. Cấu hình build & kết nối GitHub trên Cloudflare Pages

Để bật tự động build mỗi khi push nhánh hoặc merge `main`:

1. Mở Cloudflare Dashboard → **Workers & Pages** → chọn dự án `langson-connect` → **Settings** → **Git**.
2. Kết nối repository GitHub `HiyoriVn/LangSon-Connect`.
3. Thiết lập cấu hình build:
   - **Production branch**: `main`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Node.js version**: `22` (mặc định của Cloudflare Pages v2)
4. Tại mục **Bindings**, đảm bảo binding `DB` (D1 Database) được gắn đúng:
   - **Preview**: `langson-connect-preview`
   - **Production**: tạo và gắn `langson-connect-prod` khi sẵn sàng mở công khai.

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
