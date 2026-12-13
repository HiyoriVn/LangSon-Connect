## V1.1.2 · 13/12/2026 (nhánh `fix/xlearn-v1.1.2-media-completion`)

- **Chuyển sang Cloudflare Workers KV Free (`KVMediaProvider`, `MEDIA_PROVIDER = "kv"`, binding `MEDIA_KV`)**: bổ sung `KVMediaProvider` trong `functions/_lib/mediaStorage.ts`, không còn yêu cầu cấu hình Cloudinary Secrets; hỗ trợ đầy đủ `GET`, `HEAD`, `HTTP Range 206/416`, kiểm tra quyền truy cập, quota nguyên tử và xử lý eventual consistency (`503 MEDIA_SYNCING` kèm `Retry-After: 2` + hoàn băng thông trong cửa sổ 60s đầu).
- **Áp dụng hạn mức bảo vệ 0 đồng cho Workers KV Free**: avatar ≤ `150 KB`, ảnh bài viết/đánh giá ≤ `500 KB`, video cộng đồng MP4 ≤ `5 MB` & ≤ `60 giây` (xác thực `mvhd` phía máy chủ), mỗi tài khoản `20 MB`, tổng dung lượng `500 MB` (Production) / `100 MB` (Preview), tự dừng upload ở 90%.
- **Khôi phục toàn bộ 26 ảnh gốc được chủ dự án xác nhận quyền sử dụng** (`5` ảnh NotebookLM, `5` ảnh Claude AI, `16` ảnh Học tập sinh kế): gỡ chặn công bố tại `src/publication.ts`, `vite.config.ts`, `functions/assets/[[path]].ts`; khôi phục đường dẫn gốc trong `src/data/livelihood.json`, `src/main.tsx` và tạo `migrations/0019_v1_1_2_restore_original_images.sql` (giữ nguyên phiên bản đã che PII và lịch sử migration `0018`).
- **Hoàn thiện vòng đời media & Quản trị (`#/admin`)**: `DELETE /api/reviews/[id]` tự động xóa media đính kèm; `GET /api/media/[id]` chặn media đánh giá mồ côi; `POST /api/admin/media/cleanup` dọn thêm media đánh giá mồ côi và giải phóng `media_upload_reservations` > 1 giờ; `GET /api/admin/moderation` trả kèm media đính kèm để kiểm duyệt viên xem trước; Admin Dashboard hiển thị thống kê KV/dung lượng/băng thông kèm nút dọn mồ côi.
- **Script triển khai Windows & Kiểm thử**: bổ sung `scripts/deploy-kv-xlearn.ps1` cho Codex trên Windows tạo KV namespace, cấu hình `wrangler.toml`, sao lưu D1 Production, chạy migration và triển khai Preview/Production; bổ sung `tests/kv-media.test.mjs` và `tests/phase12-v1-1-2-media-completion.test.mjs`, đạt **88/88 kiểm thử PASS** (`74/74` tích hợp + `6/6` HTTP Range + `5/5` media validation + `3/3` KV unit & Wrangler E2E).

## Preview V3.1 · Rà soát nội dung và nhắn tin theo lời mời

## V1.1.1 · 13/12/2026

- Tua năm video sinh kế qua HTTP Range 206.
- Ẩn đính kèm ảnh/video cộng đồng khi kho lưu trữ chưa sẵn sàng. Trình tải avatar giữ phương án ảnh thu nhỏ D1.
- Giữ riêng ảnh chờ xác minh quyền công bố trong nguồn và CMS. Bản build công khai loại các ảnh này.
- Giới hạn body và MIME khi tải media. Chặn MP4 thiếu thời lượng đáng tin cậy, yêu cầu metadata do Cloudinary trả về.
- D1 migration 0017 bổ sung reservation quota upload. Dừng GET/HEAD bằng cùng cờ và giữ chỗ băng thông trước khi truy cập kho.
- Sửa lưu và phân quyền ảnh đại diện trên schema D1 hiện có. Giữ tham chiếu asset để thử lại khi xóa lỗi.
- Bundle worker OCR và PDF cùng ứng dụng để vận hành với CSP hiện có.
- Sửa đích CI/CD thành project `x-learn` và xác nhận tên D1 Production trước migration.
- Ghi lại SHA Production, kiểm tra SQLite cho hai export D1 và cập nhật minh chứng nghiệm thu.

- Bổ sung nguồn Khám phá, ảnh đàn tính có giấy phép, hướng dẫn trò chơi và cẩm nang trợ giúp.
- Hiện trạng thái audio dân tộc, dùng biểu tượng áo cho trò chơi trang phục và giữ trạng thái rà soát trong CMS.
- Giới hạn nhắn tin Preview theo danh sách tài khoản được mời; bổ sung hướng dẫn cấp quyền quản trị trên D1.

# Lịch sử thay đổi

## v1.1.1-final-release — 13/12/2026 (New Production Domain — https://x-learn-chz.pages.dev)

- **Chuyển tên miền Production chính thức sang X-LEARN**: khởi tạo project Cloudflare Pages `x-learn` (`https://x-learn-chz.pages.dev`), gắn D1 Production hiện có `langson-connect-prod` (đã sao lưu trước khi phát hành, không mất dữ liệu), Workers AI, Translation, Assistant, Messaging và canonical URL mới; cấu hình `https://langson-connect.pages.dev` tự động chuyển hướng bảo toàn đường dẫn và `#hash`.
- **Bảo vệ chi phí 0 đồng cho Media (`TASK 03`)**: siết giới hạn nén ảnh đại diện ≤ 300 KB (hỗ trợ upload qua `/api/media/upload?purpose=avatar`), ảnh bài viết/đánh giá ≤ 1 MB, video cộng đồng ≤ 10 MB & ≤ 60 giây (kiểm tra thời lượng phía client và size/magic bytes phía server), theo dõi băng thông tháng trong D1 `usage_quotas`, tự động tạm dừng upload mới khi chạm 90% hạn mức lưu trữ/băng thông và bổ sung công tắc `MEDIA_UPLOADS_PAUSED`.
- **Hoàn thiện bộ tài liệu phát hành & dự thi**: cập nhật `README.md`, `DEPLOYMENT.md`, `ADMIN_GUIDE.md`, `SECURITY_AUDIT.md`, `CONTENT_AUDIT.md`, `REQUIREMENTS_MATRIX.md`, `PROJECT_STATUS.md`, `CHANGELOG.md` và tạo mới `docs/THIRD_PARTY_NOTICES.md`.

## v1.1.0-xlearn — 11/12/2026 (Production Release — https://langson-connect.pages.dev, merge `feat/xlearn-v1.1` → `main`)

- **Phát hành chính thức X-LEARN V1.1 lên Production** (`https://langson-connect.pages.dev`), áp dụng migrations `0015_xlearn_v1_1.sql` và `0016_xlearn_v1_1_qa_fixes.sql` lên D1 Production `langson-connect-prod` (tương thích ngược 100%, giữ nguyên toàn bộ tài khoản, bài viết, bình luận, bạn bè và tin nhắn hiện có).
- **Hoàn thiện QA & Tinh chỉnh giao diện trước khi lên Production**: sửa `ContentProvider` không fallback dữ liệu tĩnh khi CMS trả mảng rỗng, loại bỏ `verificationNote` khỏi API công khai `/api/content`, đưa 21 bản ghi hội thoại seed về `pending_verification`, cập nhật 7 tên đề mục chính (*Trang chủ, Học tập công nghệ số, Học tập và sinh kế, Tri thức văn hóa Xứ Lạng, Học tập cộng đồng và An toàn số, Ngôn ngữ và kết nối, Khám phá và trải nghiệm*), đổi nút/mô tả Hero, thay lối tắt trang chủ bằng 3 bài học đa dạng, bỏ con số đếm cứng nội dung và sửa widget Thời tiết `variant="compact"` trong cột phải Cộng đồng.

## v1.1.0-xlearn-preview — 10/12/2026 (nhánh `feat/xlearn-v1.1` — Preview Release)

- **Nhận diện thương hiệu X-LEARN & Điều hướng mới**: đổi tên sản phẩm thành **X-LEARN**, khẩu hiệu *Tri thức dẫn lối – Kết nối Xứ Lạng*, tích hợp logo mới (`public/assets/brand/xlearn-logo.png`, `public/favicon.png`), cập nhật metadata, header, footer, `#/account` và `#/admin`; giữ nguyên tên cuộc thi *Lạng Sơn Học tập suốt đời*. Sắp xếp lại thanh điều hướng 7+1 mục (*Trang chủ, Học tập công nghệ số, Học tập sinh kế, Văn hóa Xứ Lạng, Kết nối cộng đồng, Thư viện số, Giải trí, Quản trị*) và 6 thẻ chuyên mục trên trang chủ (`src/main.tsx`, `src/content.ts`, `index.html`).
- **Tích hợp Kết nối cộng đồng (`src/community.tsx`)**: gộp Bảng tin cộng đồng, Trợ lý AI Xứ Lạng, Tìm kiếm & Kết bạn, Tin nhắn riêng (mở mặc định không cần admin cấp quyền), Đánh giá địa điểm và An toàn số vào bố cục 3 cột Desktop / tab Mobile; giữ tương thích ngược route `#/friends` và `#/messages`; không dùng số liệu giả từ ảnh mẫu.
- **Thay toàn bộ mục Giao lưu bằng 21 cặp hội thoại 3 ngôn ngữ (`src/data/phrases.json`, `src/pages.tsx`)**: đủ 5 chủ đề từ `Bản 2.docx`, hỗ trợ Tiếng Việt, Tiếng Anh, Tiếng Trung giản thể kèm Pinyin và phát âm Web Speech API; thống nhất Lạng Sơn thành `谅山`; giữ nguyên Từ điển Tày–Nùng–Dao và Dịch thuật.
- **Mở rộng Công nghệ số từ 7 → 9 ứng dụng (`src/data/guides.json`, `src/pages.tsx`)**: bổ sung **NotebookLM** và **Claude AI** vào nhóm Làm chủ AI kèm logo SVG, ảnh hướng dẫn đã che sạch PII (email/SĐT/tên), bài tập thực hành, quiz kiểm tra và cảnh báo rõ điều kiện đủ 18 tuổi cho Claude AI.
- **Xây dựng chuyên mục Học tập sinh kế & Video HTML5 (`src/livelihood.tsx`, `src/data/livelihood.json`)**: đủ 4 lĩnh vực (Chăn nuôi & thú y, Trồng trọt & BVTV, Phát triển lâm nghiệp, Nuôi trồng thủy sản), 4 bài tổng quan + 12 ví dụ, 16 ảnh và 5 video hiện có (`goat`, `pig`, `rabbit`, `carp`, `grass-carp` nén từ 30,36 MB → 5,42 MB H.264/AAC `faststart` kèm poster); gắn cảnh báo rõ ràng *Ốc hương* là thủy sản nước mặn không mặc định phù hợp điều kiện tự nhiên Lạng Sơn; biên tập liều thuốc thú y/BVTV thành kiến thức giáo dục tổng quan kèm ghi chú kiểm chứng CMS.
- **CMS, Migration 0015 & Kiểm thử**: bổ sung migration tương thích ngược `migrations/0015_xlearn_v1_1.sql` (`cms_livelihood`, `cms_phrases`, upsert 2 bài AI), API quản trị `/api/admin/content/livelihood` & `/api/admin/content/phrases` tách trạng thái xuất bản và xác minh chuyên môn, cập nhật Trợ lý Xứ Lạng & tìm kiếm toàn trang nhận diện sinh kế, đạt **70/70 kiểm thử tích hợp (`10/10` suite)** và `0px` tràn ngang trên cả 5 kích thước màn hình (`360–1440px`).

## v1.0.1-hotfix — 06/12/2026 (Production Hotfix — https://langson-connect.pages.dev)

- **Loại bỏ thông điệp kỹ thuật & nội bộ khỏi giao diện người dùng**: dọn sạch các ghi chú phát triển/Preview (`"được mời dùng thử"`, `"không hỗ trợ tìm bằng số điện thoại..."`, `"chờ nguồn xác minh chính thức"`, `"chưa bật AI tạo sinh"`, tên model AI, `Workers AI`, `Zero Data Retention`, `gói miễn phí`, `credential`, `D1`) trên giao diện công khai; giữ liên kết `"Xem thêm 4 bài An toàn số"` dạng CTA độc lập (`src/social.tsx`, `src/community.tsx`, `src/assistant.tsx`, `src/auth.tsx`, `functions/_lib/assistant.ts`, `functions/_lib/translation.ts`, `functions/api/translation/text.ts`).
- **Mở nhắn tin riêng mặc định cho mọi thành viên hoạt động sau khi kết bạn hai chiều**: gỡ bỏ giới hạn `preview_messaging_access` và cột/nút `"Thử nhắn tin"` trong Admin Dashboard; vẫn giữ bảng `preview_messaging_access` trong D1, công tắc hệ thống `MESSAGING_ENABLED` và đầy đủ cơ chế bảo mật (chỉ bạn bè hai chiều, chặn, báo cáo, giới hạn tốc độ, khóa tài khoản bị đình chỉ, chặn người ngoài hội thoại) (`functions/_lib/social.ts`, `functions/api/messages/*`, `functions/api/admin/users.ts`, `src/admin.tsx`).
- **Cải tiến giao diện Dịch thuật đa ngôn ngữ phong cách Google Translate** (`src/translation.tsx`): tiêu đề `"Dịch thuật đa ngôn ngữ"`, 3 tab `Văn bản` / `Hình ảnh` / `Tài liệu`, thanh chọn ngôn ngữ + nút đảo chiều 1 hàng, 2 khung đối xứng desktop / xếp dọc mobile, sửa triệt để lỗi hiển thị `null`, giữ nguyên 9 ngôn ngữ + Glossary bảo vệ tên riêng Lạng Sơn, OCR, PDF/DOCX/TXT, TTS/STT, sao chép và lưu ý quyền riêng tư thu gọn (`<details>`).
- **Sửa lỗi cắt chữ/chồng lấn nút gợi ý Trợ lý Xứ Lạng** (`src/assistant.tsx`): rút gọn câu hỏi gợi ý, bỏ `line-clamp-1`, cho phép xuống dòng đầy đủ trên mọi kích thước màn hình (`360px`, `390px`, `768px`, `1280px`, `1440px`, `0` tràn ngang).
- **Kiểm thử & phát hành**: đạt **65/65 kiểm thử tích hợp (`9/9` suite)** gồm kịch bản 2 tài khoản `user` mới đăng ký kết bạn & nhắn tin ngay không cần allowlist/duyệt admin; kiểm thử trực tiếp trên Preview đa màn hình trước khi phát hành Production `https://langson-connect.pages.dev`.

## v1.0.0-public-beta — 06/12/2026 (Production Release — https://langson-connect.pages.dev)

- **Phát hành Public Beta chính thức** tại https://langson-connect.pages.dev (`APP_ENV = "production"`).
- Tách riêng cấu hình `[env.production]` trong `wrangler.toml` trỏ vào D1 Production độc lập `langson-connect-prod` (`f86cd4c7-bd28-4073-b308-e7cb30941f79`), áp dụng đủ migrations `0001`–`0014` (`54/54` mục Khám phá đủ ảnh gồm ảnh Vịt quay Thất Khê `CC BY-SA 4.0` của `Hoangvanjidan`, `0` tài khoản test từ Preview).
- Kích hoạt **Cloudflare Workers AI (`@cf/meta/m2m100-1.2b`)** miễn phí trên Production (9 ngôn ngữ + Glossary bảo vệ tên riêng Lạng Sơn, giới hạn `4.000 Neurons/ngày`, giữ Trợ lý Xứ Lạng ở chế độ D1 Retrieval).
- Mở quyền nhắn tin theo danh sách cấp quyền bởi Admin (`preview_messaging_access` + 1 chạm tại `#/admin`) cho môi trường Production (`functions/_lib/social.ts`).
- Xóa vĩnh viễn deployment Preview cũ `c6bbc3d4-3a69-4a88-a8fd-8a4f4627dfc5` chứa ảnh `youtube-4.jpg` chưa che và bổ sung phương án Rollback / Tạm dừng khẩn cấp trong [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## v1.2.0-final-completion — 06/12/2026 (nhánh `feat/final-integration`)

- **Hoàn thiện bài học Kỹ năng số (`H04` → Đầy đủ)**: bổ sung mục tiêu bài học, bài tập thực hành, **21 câu hỏi kiểm tra cuối bài kèm giải thích đáp án** (3 câu/ứng dụng × 7 ứng dụng), trạng thái hoàn thành thực tế và quản lý câu hỏi qua CMS (`src/data/guides.json`, `src/pages.tsx`, `src/admin.tsx`, `functions/api/admin/content/lessons.ts`, `migrations/0011_lesson_quiz_and_verification.sql`).
- **Nâng cấp chất lượng dịch Workers AI**: bổ sung bộ **Glossary bảo vệ tên riêng địa danh & văn hóa Lạng Sơn** (từ 54 mục Khám phá) kèm cơ chế kiểm tra & fallback an toàn khi dịch `@cf/meta/m2m100-1.2b` (đã kiểm chứng thực tế trên cả 9 ngôn ngữ: `0` rò placeholder, giữ đúng `Lạng Sơn`, `Đỉnh Mẫu Sơn`, `Động Tam Thanh`, `Ải Chi Lăng`, `Phố đi bộ Kỳ Lừa`) và hiển thị lưu ý độ chính xác & quyền riêng tư OCR/tài liệu.
- **Động cơ Trò chơi dân gian (`G01`)**: tích hợp tab thứ 5 **Trò Chơi Dân Gian** vào `#/games` với trò chơi căn nhịp **Ném còn** tối ưu mobile & cơ chế tính điểm + 3 thẻ Lày cỏ/Đánh yến/Ném còn ghi rõ trạng thái chờ nhóm xác minh luật chơi.
- **Quy trình xác minh nội dung (4 trạng thái)**: bổ sung `verification_status` (`pending_verification` mặc định cho toàn bộ 54 mục Khám phá, `verified` bắt buộc `verified_source`), bộ lọc xác minh trong `#/admin` và [docs/CONTENT_VERIFICATION_CHECKLIST.md](docs/CONTENT_VERIFICATION_CHECKLIST.md) cho Như, Tú, Hà Anh.
- **Đánh giá Trợ lý 11 hạng mục & Kiểm thử**: bổ sung `tests/phase10-final-completion.test.mjs`, nâng tổng kiểm thử tích hợp lên **65/65 kịch bản đạt (`9/9` suite)** và nâng tổng yêu cầu đạt đầy đủ lên **17/27**.

## v1.1.0-workers-ai — 06/12/2026 (nhánh `feat/final-integration`)

- Cấu hình binding **Cloudflare Workers AI** (`[env.preview.ai] binding = "AI"`) cho môi trường Preview trên gói Workers Free (không bật billing, không bật Production).
- Triển khai `WorkersAITranslationProvider` (`@cf/meta/m2m100-1.2b`) trong `functions/_lib/translation.ts` và `functions/api/translation/text.ts`: hỗ trợ **9 ngôn ngữ đã kiểm chứng trực tiếp trên Preview** (`vi, en, zh, fr, ja, ko, th, de, es`), chia đoạn văn bản dài (`<= 420` ký tự/đoạn), không giả lập auto-detect (`400 AUTO_DETECT_UNSUPPORTED`), chặn dịch tiếng Tày/Nùng/Dao (`400 ETHNIC_DICTIONARY_ONLY`), bảo vệ hạn mức miễn phí nguyên tử `WORKERS_AI_DAILY_NEURON_LIMIT = 4000` Neurons/ngày cùng kill-switch `WORKERS_AI_ENABLED`.
- Bổ sung lớp tổng hợp Trợ lý Xứ Lạng có chống prompt injection, giới hạn context/output và tự động fallback về D1 Retrieval (`synthesizeGroundedAnswerWithWorkersAI`), giữ cờ `ASSISTANT_AI_SYNTHESIS_ENABLED = "false"` mặc định để bảo đảm 0 bịa đặt cho học sinh <18.
- Áp dụng migration bổ sung `migrations/0010_sync_cleaned_explore_descriptions.sql` đồng bộ mô tả sạch của `banh-cuon-trung` & `na-chi-lang` trong D1 (local & remote Preview).
- Bổ sung bộ kiểm thử `tests/phase09-workers-ai.test.mjs`, nâng tổng kiểm thử tích hợp lên **60/60 kịch bản đạt (`8/8` suite)** và nâng `N01` lên **Đầy đủ (`16/27` yêu cầu đạt đầy đủ)**.

## v1.0.2-final-qa — 06/12/2026 (nhánh `feat/final-integration`)

- Hoàn tất **Live Services & Final Functional QA**: xác nhận không có mục trùng `nang-to-thi` (chỉ có `nui-to-thi`), làm sạch mô tả chéo còn sót của `banh-cuon-trung` và `na-chi-lang` trong `src/data/explore.json`.
- Rà soát thông tin cá nhân (PII) trên toàn bộ 47 ảnh chụp màn hình bài học: phát hiện và che hoàn toàn tên tài khoản/email mẫu trên `public/assets/lessons/youtube-4.jpg`.
- Kiểm tra secret Cloudflare Pages Preview (`0` secret): ghi nhận blocker Cloudinary Live; hoàn tất đánh giá giải pháp dịch thuật miễn phí không cần thẻ thanh toán (**Cloudflare Workers AI `@cf/meta/m2m100-1.2b`** — 10.000 Neurons/ngày miễn phí, ZDR & No Training; dự phòng **DeepL API Free** 500k ký tự/tháng).
- Cập nhật đồng bộ [docs/FULL_ASSET_INVENTORY.md](docs/FULL_ASSET_INVENTORY.md), [docs/REQUIREMENTS_MATRIX.md](docs/REQUIREMENTS_MATRIX.md), [docs/UAT_CHECKLIST.md](docs/UAT_CHECKLIST.md), [docs/CONTENT_AUDIT.md](docs/CONTENT_AUDIT.md), [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md) (ghi rõ danh sách nội dung chưa xác minh và ảnh hưởng D1 Preview dùng chung tới các deployment nhánh cũ).

## v1.0.1-content-accuracy — 06/12/2026 (nhánh `feat/final-integration`)

- Sửa triệt để phân loại nội dung Khám phá Lạng Sơn (**52 → 54 mục**: `15` Địa điểm, `18` Ẩm thực, `4` Trang phục, `14` Lễ hội, `3` Lịch sử): tách riêng `banh-coong-phu` (*Bánh coóng phù Lạng Sơn*) và `hong-bao-lam` (*Hồng không hạt Bảo Lâm*); loại bỏ ảnh khác chủ thể khỏi `banh-cuon-trung`, `na-chi-lang`, `ky-cung-ky-lua` (*Đền Kỳ Cùng*) và `tam-thanh`, giữ **5 album cùng chủ thể** (`tam-thanh`, `ao-cham-tay`, `trang-phuc-nung`, `trang-phuc-dao`, `trang-phuc-mong`).
- Tích hợp **100% ảnh bài học Kỹ năng số duy nhất** (**47/47 ảnh**, đối chiếu đủ `49/49` tệp gốc trong [docs/LESSON_ASSET_MAPPING.md](docs/LESSON_ASSET_MAPPING.md), bỏ 2 tệp trùng MD5), mở rộng thành **40 bước tuần tự** (`CapCut 13`, `Canva 5`, `Gemini 4`, `ChatGPT 3`, `TikTok 8`, `Facebook 3`, `YouTube 4`) với lưới nhiều ảnh trong cùng bước và Lightbox phóng to (`src/contentStore.tsx`, `src/pages.tsx`, `src/data/guides.json`).
- Bổ sung migration không phá hủy `migrations/0009_fix_explore_classification_and_lessons.sql` (áp dụng cả D1 local và D1 Preview từ xa), cập nhật `tests/phase08-explore-media-provider.test.mjs` (**55/55 kiểm thử tích hợp đạt**) và xác minh thực tế trên Preview Desktop & Mobile.
- Xác nhận trạng thái secret Cloudflare Pages Preview (`wrangler pages secret list --env preview` trả về `0` secret): tiếp tục ghi nhận blocker cấu hình 3 biến **Cloudinary Free** chờ nhóm cung cấp credentials.

## v1.0.0-final-integration — 06/12/2026 (nhánh `feat/final-integration`)

- Kiểm kê toàn bộ **131 tệp** trong `reference/original/` thành [docs/FULL_ASSET_INVENTORY.md](docs/FULL_ASSET_INVENTORY.md) và tích hợp **100% (61/61)** ảnh địa phương có tên rõ ràng vào `public/assets/explore/{tourism,food,costumes,festivals,heritage}/`.
- Mở rộng Khám phá Lạng Sơn từ **23 → 52 mục** (+29 mục mới, **8 album nhiều ảnh**) qua `src/data/explore.json` và migration không phá hủy `migrations/0006_explore_content_expansion.sql` (đã sao lưu D1 preview trước khi chạy).
- Nâng cấp trang chi tiết Khám phá với **Album ảnh, Lightbox phóng to có nút Trước/Sau, hiển thị nguồn thông tin** và hỗ trợ quản lý album ảnh/trạng thái draft trong CMS (`#/admin`, `/api/admin/content/explore`).
- Xây dựng lớp trừu tượng `MediaStorageProvider` (`functions/_lib/mediaStorage.ts`) tích hợp **Cloudinary Free** (chữ ký Web Crypto SHA-1 phía máy chủ, `type="authenticated"`, stream qua `/api/media/[id]` có kiểm tra quyền `GET/HEAD/Range` & `private, no-store`) thay thế yêu cầu bắt buộc kích hoạt R2, đồng thời giữ nguyên `R2MediaProvider`.
- Bổ sung bộ kiểm thử `tests/phase08-explore-media-provider.test.mjs`, nâng tổng kiểm thử tích hợp lên **55/55 kịch bản đạt** (7/7 suite).

## v1.0.0-rc.2 — 06/12/2026 (nhánh `feat/release-candidate`)

- Khôi phục và tích hợp tài nguyên thật từ `reference/original/` (loại trừ `reference/original/` khỏi Git qua `.gitignore`):
  - **21 ảnh hướng dẫn từng bước** cho 7 ứng dụng Kỹ năng số (`public/assets/lessons/`) + **7 logo vector SVG** (`public/assets/logos/`), đồng bộ cả `src/data/guides.json` lẫn D1 qua `migrations/0005_lesson_step_images.sql` (nâng `H01` lên **Đầy đủ**: `15/27` mã đạt đầy đủ).
  - **6 ảnh đại diện mẫu Việt Nam** (`public/assets/avatars/`: Nón lá, Áo dài xanh/đỏ/hồng/sen, Cờ Việt Nam) tích hợp chọn nhanh 1 chạm tại `#/account` và cập nhật kiểm tra hợp lệ `ASSET_AVATAR_PATTERN`.
- Đối chiếu giao diện React với `reference/original/file chốt.html` và kiểm tra trực quan ảnh địa phương (xác nhận `vit-quay` và `hat-then` chưa có ảnh phù hợp trong tài liệu gốc).
- Bổ sung đánh giá **Cloudflare Workers AI** cho người dùng dưới 18 tuổi trong [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (giữ D1 Grounded Retrieval làm mặc định an toàn).
- Tạo đủ 3 bộ tài liệu nghiệm thu & bàn giao tiếng Việt: [docs/UAT_CHECKLIST.md](docs/UAT_CHECKLIST.md), [docs/USER_GUIDE.md](docs/USER_GUIDE.md), [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md).

## v0.7.0-rc1 — 06/12/2026 (nhánh `feat/release-candidate`)

- Merge `feat/product-polish` (`e3930c6`) vào `main`.
- Tích hợp API thời tiết thực tế TP. Lạng Sơn qua **Open-Meteo** (`functions/api/weather.ts`, `src/weather.tsx`), hiển thị trên `#/explore` và trong Cẩm nang an toàn `#/community` kèm nguồn, giờ cập nhật và trạng thái lỗi.
- Thực hiện rà soát bảo mật độc lập ([docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md)) và khắc phục toàn bộ 6 phát hiện (`SEC-01`..`SEC-06`): rollback R2 khi D1 insert lỗi, xóa D1 trước R2 khi xóa media, thu hồi phiên cũ khi đăng nhập lại, thêm `public/_headers` (CSP, `X-Frame-Options`, `nosniff`, `Permissions-Policy`), bổ sung `media` vào `GET /api/community/posts/[id]` và dọn R2 khi xóa bài viết, ẩn bớt SĐT trong `GET /api/admin/users`, thêm liên kết Quy tắc cộng đồng & Quyền riêng tư ở footer.
- Hiệu chỉnh [docs/REQUIREMENTS_MATRIX.md](docs/REQUIREMENTS_MATRIX.md) đủ chính xác **27/27 mã yêu cầu**, tách biệt rõ 5 mức trạng thái (lập trình, test local, online Preview, đáp ứng yêu cầu, nghiệm thu nhóm).
- Bổ sung bộ kiểm thử `tests/phase07-security-weather.test.mjs` nâng tổng `npm run test:integration` lên **50/50 kịch bản đạt** và `npm audit` toàn bộ phụ thuộc **0 lỗ hổng**.

## v0.6.0-product-polish — 06/12/2026 (đã merge vào `main`)

- Tạo `REQUIREMENTS_MATRIX.md` & `CONTENT_AUDIT.md`, bổ sung Quiz văn hóa Lạng Sơn, định dạng đậm/nghiêng Trợ lý Xứ Lạng, Cẩm nang an toàn, xác nhận xóa & tab Báo cáo tin nhắn trong `#/admin`, skip-link bàn phím và đưa 5 bộ kiểm thử vào `tests/`.

## v0.5.0-media-social — 06/12/2026 (đã merge vào `main`)

- Migration `0004_media_social_quota.sql`, lưu trữ R2, Bạn bè & Chặn (`#/friends`), Nhắn tin riêng D1/REST (`#/messages`, tắt mặc định bằng `MESSAGING_ENABLED=false`) và bảo vệ chi phí dịch thuật nguyên tử (450.000 ký tự/tháng).

## v0.4.0-ai-translation — 06/12/2026 (đã merge vào `main`)

- Trợ lý Xứ Lạng (tra cứu D1 an toàn <18), kiến trúc Dịch đa ngôn ngữ, OCR ảnh (`tesseract.js`), trích xuất PDF/DOCX/TXT phía trình duyệt và GitHub Actions workflow `.github/workflows/deploy.yml`.

## v0.3.5-cms-cloudflare-preview — 06/12/2026 (đã merge vào `main`)

- Đồng bộ toàn bộ trang công khai với D1 `/api/content`, bổ sung Sửa CRUD trong `#/admin`, triển khai Cloudflare Pages Preview và thêm `docs/DEPLOYMENT.md`.

## v0.3.0-community-admin — 06/12/2026 (đã merge vào `main`)

- Diễn đàn Cộng đồng, đánh giá 1–5 sao D1, báo cáo, thông báo, kiểm duyệt và trang quản trị `#/admin` bảo vệ bằng RBAC.

## v0.2.0-backend-foundation — 06/12/2026 (đã merge vào `main`)

- Cấu hình Wrangler, Pages Functions, D1 migration `0001_backend_foundation.sql`, xác thực SĐT + username + PBKDF2-SHA256, cookie phiên `HttpOnly`, CSRF/Origin, rate limiting, hồ sơ cá nhân và phân quyền vai trò.

## v0.1.0-preview — 06/12/2026

- Đóng mốc preview React, Vite và TypeScript.
