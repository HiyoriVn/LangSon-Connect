# Trạng thái dự án

**13/12/2026 — X-LEARN V1.1.2 Ready (`fix/xlearn-v1.1.2-media-completion`, từ `6afbf39`):**
- **Cloudflare Workers KV Free (`MEDIA_PROVIDER = "kv"`, `MEDIA_KV`, `KVMediaProvider`)**: Đã tích hợp hoàn chỉnh vào toàn bộ luồng upload/download/avatar/bài viết/đánh giá/kiểm duyệt/cleanup với đầy đủ `GET`, `HEAD`, `HTTP Range 206/416`, xử lý eventual consistency (`503 MEDIA_SYNCING` + `Retry-After: 2`) và giới hạn 0 đồng (avatar ≤ `150 KB`, ảnh ≤ `500 KB`, video MP4 ≤ `5 MB` / `60s`, mỗi tài khoản `20 MB`, Production `500 MB`, Preview `100 MB`). Không cần Cloudinary Secrets.
- **Khôi phục toàn bộ 26 ảnh gốc** (`5` NotebookLM, `5` Claude AI, `16` sinh kế) theo xác nhận quyền sử dụng từ chủ dự án (giữ nguyên ảnh đã che PII); đồng bộ D1 qua `migrations/0019_v1_1_2_restore_original_images.sql` mà không sửa lịch sử migration `0018`.
- **Kiểm thử**: Đạt **88/88 kiểm thử PASS** (`74/74` tích hợp qua 11 suite, `6/6` HTTP Range, `5/5` media validation, `3/3` KV unit & Wrangler local `MEDIA_KV` E2E).
- **Triển khai Windows (`scripts/deploy-kv-xlearn.ps1`)**: Đã chuẩn bị sẵn script PowerShell để Codex/chủ dự án tạo 2 KV namespace (`xlearn-media-kv-preview`, `xlearn-media-kv-prod`), điền ID vào `wrangler.toml`, sao lưu D1 Production, áp dụng migration và triển khai Preview & Production.

**13/12/2026 — BLOCKED:** Production `2ba5927`, Git bàn giao `8325e08`. Ứng viên có thay đổi kiểm soát media và migration 0017 cục bộ. Xem [nghiệm thu](FINAL_ACCEPTANCE_REPORT.md) và [cổng release](RELEASE_CHECKLIST.md).

Mốc đánh giá mới nhất: **X-LEARN V1.1 (Final Production Release)** — ngày 13/12/2026.

- **Production URL chính thức mới**: https://x-learn-chz.pages.dev (project Cloudflare Pages `x-learn`, `APP_ENV = "production"`, nối trực tiếp D1 Production `langson-connect-prod` với đầy đủ migrations `0001`–`0016`, bảo toàn 100% dữ liệu người dùng; tên miền cũ https://langson-connect.pages.dev tự động chuyển hướng sang tên miền mới bảo toàn đường dẫn & `#hash`).
- **Trạng thái Media Storage (`Cloudinary Free`)**: Bộ kết nối `CloudinaryMediaProvider` (`authenticated` delivery qua `/api/media/[id]`) và bảo vệ chi phí 0 đồng (avatar ≤ 300 KB qua Media Storage / ≤ 150 KB fallback D1; ảnh bài viết ≤ 1 MB; video cộng đồng ≤ 10 MB & ≤ 60s xác thực `mvhd` phía server; auto-pause upload ở 90% và chặn `GET` ở 100% băng thông tháng) đã sẵn sàng; **BLOCKED** kích hoạt live trên `x-learn` chờ chủ dự án chạy 3 lệnh `wrangler pages secret put CLOUDINARY_* --project-name x-learn`. Học tập và sinh kế có **16 bài** (`4` tổng quan + `12` ví dụ: `5` ví dụ có video MP4 tĩnh trên Pages, `7` ví dụ chưa có video). Xem đầy đủ tại [FINAL_ACCEPTANCE_REPORT.md](FINAL_ACCEPTANCE_REPORT.md).
- **Preview URL (`feat/xlearn-v1.1`)**: https://feat-xlearn-v1-1.langson-connect.pages.dev (`APP_ENV = "preview"`, D1 Preview `langson-connect-preview`).
- **Đạt 70/70 kiểm thử tích hợp (`10/10` suite)**: gồm `phase11-xlearn-v1-1.test.mjs` kiểm chứng 9 ứng dụng công nghệ số, 16 bài học sinh kế (4 lĩnh vực, 12 ví dụ, 5 video, cảnh báo nước mặn Ốc hương), 21 hội thoại 3 ngôn ngữ (`谅山`), Trợ lý Xứ Lạng nhận diện kiến thức sinh kế và CMS RBAC tách trạng thái xuất bản/xác minh.
- **Kiểm tra giao diện đa màn hình (`360px`, `390px`, `768px`, `1280px`, `1440px`)**: `0px` tràn ngang, `0` lỗi console, video HTML5 phát mượt (`goat.mp4` 6.73 MB, `pig.mp4` 4.56 MB, `rabbit.mp4` 9.29 MB, `carp.mp4` 4.38 MB, `grass-carp.mp4` nén từ 30.36 MB → 5.42 MB).
- **Gói tài nguyên `Bản 2` (`34` tệp = `29` ảnh + `5` video)**: đã kiểm kê đầy đủ tại [docs/FULL_ASSET_INVENTORY.md](FULL_ASSET_INVENTORY.md) và [docs/CONTENT_AUDIT.md](CONTENT_AUDIT.md); đã che toàn bộ PII trên ảnh NotebookLM & Claude AI và gắn cảnh báo 18+ cho Claude AI.

Mốc Production trước đó: **PRODUCTION RELEASE V1.0.1 (Public Beta)** — ngày 06/12/2026.

- **Production URL (Public Beta)**: https://langson-connect.pages.dev (`APP_ENV = "production"`, D1 độc lập `langson-connect-prod`)
- Đối chiếu đủ **27/27 mã yêu cầu**: [docs/REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) (`18 Đầy đủ`, `8 Một phần`, `0 Chờ cấu hình`, `1 Chờ xác nhận`, `0 Chưa làm`).
- Kiểm kê toàn bộ **131 tệp gốc**, **54 mục Khám phá + 5 album cùng chủ thể**, **47 ảnh bài học (40 bước + 21 câu quiz H04)** và **quy trình xác minh 4 trạng thái**: [docs/FULL_ASSET_INVENTORY.md](FULL_ASSET_INVENTORY.md), [docs/LESSON_ASSET_MAPPING.md](LESSON_ASSET_MAPPING.md), [docs/CONTENT_VERIFICATION_CHECKLIST.md](CONTENT_VERIFICATION_CHECKLIST.md), [docs/CONTENT_AUDIT.md](CONTENT_AUDIT.md).
- Kiến trúc `MediaStorageProvider` hỗ trợ **Cloudinary Free** (không cần thẻ thanh toán) + giữ nguyên **R2**: [docs/ARCHITECTURE.md](ARCHITECTURE.md).
- Tài liệu bàn giao & nghiệm thu: [docs/UAT_CHECKLIST.md](UAT_CHECKLIST.md), [docs/USER_GUIDE.md](USER_GUIDE.md), [docs/ADMIN_GUIDE.md](ADMIN_GUIDE.md), [docs/DEPLOYMENT.md](DEPLOYMENT.md).

## Rà soát Preview V3.1 sau af8dc37

- Bổ sung nguồn và lịch âm cho các lễ hội có thông tin đủ rõ. Metadata kiểm chứng vẫn trong CMS. Ảnh đàn tính của DTH-BD-NVT lưu nguyên tệp CC BY-SA 4.0. Bản Preview liên kết tới ảnh Vịt quay trên nguồn vì chưa có giấy phép sao chép.
- Từ điển có 20 bản ghi mỗi tiếng, với 20/19/19 mục từ khác nhau theo thứ tự Tày/Nùng/Dao. Nùng `mỏ` và Dao `mài` có hai ví dụ mỗi mục. Chờ nhóm xác nhận cách gộp và phương ngữ. Audio dân tộc hiện **Đang cập nhật**.
- Đã rà thứ tự 40 bước của 7 ứng dụng theo [bảng tài nguyên gốc](LESSON_ASSET_MAPPING.md). Thêm đăng nhập vào lời dẫn Canva và làm rõ CapCut Phần II. TODO đối chiếu nhãn nút trên phiên bản ứng dụng dùng khi nghiệm thu.
- Ảnh UUID đã được mở trực tiếp. Bốn ảnh đều thiếu GPS EXIF và được giữ ngoài giao diện. `1eb1df4f` chụp đường đèo uốn khúc, `2e31fa8f` chụp khối đá dáng người bồng trẻ, `bddc8ae7` chụp suối đá và thác thấp, `f2ff44be` chụp cột cờ trên đồi nhìn ra đô thị và có dấu chìm. Chờ xác minh địa danh và quyền sử dụng trước khi gắn nhãn.
- Nhắn tin Preview giới hạn theo lời mời D1. Xem [hướng dẫn cấp quyền](ADMIN_GUIDE.md).

## Kết quả kiểm thử (`feat/final-integration`)

- **Cloudflare Preview URL**: https://feat-final-integration.langson-connect.pages.dev
- **Typecheck & Production Build**: `npm run typecheck` và `npm run build` đạt **0 lỗi**.
- **Bảo mật phụ thuộc (`npm audit`)**: **0 lỗ hổng**.
- **Bộ kiểm thử tích hợp (`npm run test:integration`)**: **65/65 kịch bản đạt** (`9` suite, gồm `phase10-final-completion.test.mjs` kiểm thử 21 câu quiz bài học, Glossary bảo vệ tên riêng dịch thuật, đánh giá Trợ lý 11 hạng mục và quy trình xác minh CMS).
- **Dịch đa ngôn ngữ thật (Cloudflare Workers AI + Glossary tên riêng Lạng Sơn)**: Đã kiểm chứng trực tiếp trên Preview (`@cf/meta/m2m100-1.2b`, **9 cặp ngôn ngữ** `vi, en, zh, ja, ko, fr, th, de, es` trả về `200 OK`, giữ chính xác tên riêng `Lạng Sơn`, `Đỉnh Mẫu Sơn`, `Động Tam Thanh`, `Ải Chi Lăng`, `Phố đi bộ Kỳ Lừa`, `0` lỗi rò placeholder, giới hạn bảo vệ `4.000 Neurons/ngày`, gói Workers Free \$0). Trợ lý Xứ Lạng giữ mặc định D1 Retrieval (`ASSISTANT_AI_SYNTHESIS_ENABLED=false`).
- **Kiểm chứng trực tiếp trên trình duyệt Preview (Desktop 1440×900 & Mobile 390×844)**: `54` mục Khám phá (`15 + 18 + 4 + 14 + 3`), CapCut `13` bước & TikTok `8` bước với lưới nhiều ảnh + Lightbox phóng to, **0 ảnh lỗi**, **0 lỗi console/CSP**, **0 tràn ngang mobile**.
- **Ảnh hưởng D1 Preview dùng chung (Lưu ý quan trọng)**: Tất cả bản Cloudflare Pages Preview nhánh (`feat/release-candidate`, `feat/frontend-restoration`, `feat/ui-polish-v3`, `feat/final-integration`) dùng chung một D1 `langson-connect-preview`. Các migration `0005`–`0009` đều chỉ bổ sung nên các bản Preview cũ **không bị lỗi SQL** (`200 OK`); **tuy nhiên**, vì D1 mới có các bản ghi tham chiếu tệp ảnh tĩnh `/assets/explore/*` và `/assets/lessons/*` vốn **không tồn tại trong gói build tĩnh cũ**, các bản Preview nhánh cũ (như `feat-ui-polish-v3`) sẽ bị lỗi hiển thị ảnh trên các mục mới thêm. Do đó UAT cần thực hiện trên `https://feat-final-integration.langson-connect.pages.dev`, và môi trường Production bắt buộc phải dùng D1 riêng (`langson-connect-prod`).
- **Đánh giá Dịch thuật miễn phí & Workers AI**: Đã kiểm chứng tài liệu chính thức — khuyến nghị ưu tiên **Cloudflare Workers AI** (`@cf/meta/m2m100-1.2b` cho dịch đa ngôn ngữ và tùy chọn `@cf/meta/llama-3.1-8b-instruct` cho trợ lý dựa trên D1): miễn phí **10.000 Neurons/ngày**, **không cần thẻ thanh toán/checkout**, **Zero Data Retention & No Training** (an toàn cho học sinh <18). Phương án dự phòng cho dịch thuật chất lượng cao: **DeepL API Free** (500.000 ký tự/tháng miễn phí, hỗ trợ tiếng Việt `VI`). Không khuyến nghị **MyMemory Free** (lưu công khai văn bản người dùng) hay **Google Cloud Translation** (bắt buộc gắn thẻ thanh toán).
- **Thời tiết thực tế**: `GET /api/weather` (Open-Meteo) hoạt động thực tế cho TP. Lạng Sơn kèm nguồn, giờ cập nhật và xử lý lỗi (không dùng dữ liệu giả).
- **CSP & Security Headers**: `public/_headers` đã đóng gói thành `dist/_headers` và kiểm chứng trực tiếp trên Cloudflare Pages Preview.

## Trạng thái Phát hành Production V1.0 (Public Beta)

- **Trạng thái hiện tại**: **ĐÃ PHÁT HÀNH PUBLIC BETA** tại https://langson-connect.pages.dev (D1 riêng `langson-connect-prod`, Workers AI `@cf/meta/m2m100-1.2b` miễn phí hoạt động thật, **54/54** mục Khám phá đủ ảnh, `65/65` kiểm thử tích hợp đạt, đã xóa deployment cũ `c6bbc3d4` chứa ảnh chưa che).
- **Giới hạn đã biết trong giai đoạn Public Beta**:
  1. Upload ảnh/video cộng đồng & đánh giá đang ở trạng thái chưa khả dụng (`503`) do chưa cấu hình 3 secret **Cloudinary Free** trên Production (không chặn các chức năng khác).
  2. Chủ dự án đăng ký tài khoản `lscadmin` (`LANGSON CONNECT Admin`) trên Production rồi kích hoạt quyền `admin` bằng 1 lệnh D1 bootstrap an toàn (không lưu mật khẩu plaintext trong code/SQL/log).
  3. Các mục Khám phá giữ trạng thái `pending_verification` và Từ điển giữ `verified = 0` chờ nhóm học sinh (Như, Tú, Hà Anh) tiếp tục rà soát trong CMS; audio tiếng dân tộc và luật chơi dân gian chi tiết ở trạng thái đang cập nhật.
