# Kiểm kê nội dung và tài nguyên (CONTENT_AUDIT)

Báo cáo kiểm kê thực tế ngày 06/12/2026 trên repository `LangSon-Connect` (`public/assets/`, `reference/asset-manifest.json`, `src/data/*.json`). Không tạo dữ liệu giả để che phần còn thiếu.

## 1. Tệp tài liệu gốc ngoài Git (`reference/original/`)

Đã kiểm tra trực tiếp thư mục `reference/original/` (được loại trừ khỏi Git qua `.gitignore` để không commit tài liệu thô và giữ bản quyền):
- `Yêu cầu phần mềm.docx` (đã đối chiếu đủ 27 mã yêu cầu vào `docs/REQUIREMENTS.md` và `docs/REQUIREMENTS_MATRIX.md`).
- `file chốt.html` (`248.721` bytes) — bản mẫu HTML đơn tệp gốc với 7 view (`home`, `digital`, `explore`, `friends`, `community`, `library`, `games`), phông `Be Vietnam Pro` + `Nunito`, khẩu hiệu `"LANGSON CONNECT - Học để tự tin • Lan tỏa quê hương"` và tiêu đề `"LẠNG SƠN HỌC TẬP SUỐT ĐỜI"`. Giao diện React hiện tại giữ nguyên toàn bộ cấu trúc 7 mục và thương hiệu này, đồng thời bổ sung `#/account`, `#/admin`, xác thực D1, kiểm duyệt, đánh giá 1–5 sao, Trợ lý Xứ Lạng, dịch thuật/OCR và bảo mật CSP.
- `Tài liệu không có tiêu đề.docx` — tài liệu từ vựng Tày – Nùng – Dao gốc (khớp với `src/data/dictionary.json`, xác nhận 2 mục trùng `Nùng: mỏ` và `Dao: mài` xuất phát từ chính tài liệu nguồn).
- `Lạng sơn connect/` (`128` tệp) — bộ tài nguyên ảnh địa phương, ảnh hướng dẫn 7 ứng dụng kỹ năng số, logo chính thức và 6 ảnh đại diện mẫu Việt Nam.

## 2. Kiểm kê hình ảnh & Khôi phục Toàn bộ Tài nguyên Gốc (`feat/final-integration`)

Xem bảng kiểm kê đầy đủ từng tệp trong **131 tệp** gốc tại [docs/FULL_ASSET_INVENTORY.md](FULL_ASSET_INVENTORY.md).

- **Tổng số tệp ảnh tĩnh trong `public/assets/` đang sử dụng**: `124` tệp (`0` tệp thừa, `0` liên kết lỗi):
  - `23` ảnh cốt lõi ban đầu (`21` ảnh Khám phá + `langson-connect-logo.jpg` + `langson-hero.jpg`).
  - `41` ảnh Khám phá mở rộng mới tích hợp từ ZIP gốc vào `public/assets/explore/{tourism,food,costumes,festivals,heritage}/` (đạt **100% — 61/61 ảnh địa phương có tên rõ ràng** trong ZIP).
  - `47` ảnh chụp màn hình hướng dẫn từng bước duy nhất cho 7 ứng dụng (`public/assets/lessons/`, đạt **100% ảnh duy nhất — 49/49 tệp gốc đã đối chiếu** trong [docs/LESSON_ASSET_MAPPING.md](LESSON_ASSET_MAPPING.md), gồm 2 tệp trùng lặp nhị phân MD5 là `Capcut/II/B1.jpg` và `Capcut/II/B2.jpg`).
  - `7` logo vector SVG chuẩn nhận diện tự lưu nội bộ (`public/assets/logos/`).
  - `6` ảnh đại diện mẫu Việt Nam (`public/assets/avatars/`).
- **Mở rộng và chuẩn hóa phân loại Khám phá Lạng Sơn**: tăng từ **23 → 54 mục** (`15` Địa điểm, `18` Ẩm thực, `4` Trang phục dân tộc, `14` Lễ hội, `3` Lịch sử & Di sản) với **5 album cùng chủ thể** (`tam-thanh`, `ao-cham-tay`, `trang-phuc-nung`, `trang-phuc-dao`, `trang-phuc-mong`) đồng bộ vào D1 qua các migration bổ sung `0006`–`0009`:
  - Đã tách riêng `banh-coong-phu` (*Bánh coóng phù Lạng Sơn*) khỏi `banh-cuon-trung` (*Bánh cuốn trứng Lạng Sơn*) và tách riêng `hong-bao-lam` (*Hồng không hạt Bảo Lâm*) khỏi `na-chi-lang` (*Na Chi Lăng*).
  - Đã gỡ ảnh khác chủ thể khỏi `ky-cung-ky-lua` (*Đền Kỳ Cùng* — bỏ ảnh Chùa Thành và Phố đi bộ Kỳ Lừa, vốn đã là 2 mục riêng `chua-thanh` và `pho-di-bo-ky-lua`) và `tam-thanh` (giữ riêng ảnh Động & Chùa Tam Thanh, bỏ ảnh Núi Tô Thị vốn đã có mục riêng `nui-to-thi`; xác nhận không có mục trùng `nang-to-thi`).
  - Đã rà soát toàn bộ 47 ảnh chụp màn hình bài học về thông tin cá nhân (PII): phát hiện tên tài khoản/email mẫu trong `public/assets/lessons/youtube-4.jpg` và đã che hoàn toàn bằng nhãn mẫu trung lập (`Kenh YouTube cua ban / email@example.com`). Các ảnh Facebook, TikTok, ChatGPT, Gemini, Canva, CapCut còn lại không lộ thông tin cá nhân học sinh.
- **Tài nguyên chưa đưa lên công khai (`11` tệp có lý do cụ thể)**: 2 tệp ảnh bài học trùng nhị phân MD5 (`Capcut/II/B1.jpg`, `Capcut/II/B2.jpg`), 5 ảnh UI mockup thiết kế nội bộ và 4 ảnh mã UUID không có chú thích địa danh (`IMG_1eb1df4f`, `IMG_2e31fa8f`, `IMG_bddc8ae7`, `IMG_f2ff44be`).

### Mục Khám phá đang thiếu ảnh (`image: null`)

| Chuyên mục | Mã mục (`id`) | Tiêu đề | Tình trạng |
| --- | --- | --- | --- |
| Ẩm thực (`food`) | `vit-quay` | Vịt quay Lạng Sơn | Đã kiểm tra trực quan toàn bộ thư mục `Ảnh và nội dung địa phương/Món ăn/` (kể cả `IMG_1796479258245_1796479350785.jpg` thực chất là ảnh **Hồng Bảo Lâm**, không phải vịt quay). Không có ảnh vịt quay nguyên con trong tài liệu gốc; giữ `image: null` và chờ nhóm cung cấp ảnh thật đúng món. |
| Lễ hội (`festival`) | `hat-then` | Hát Then – Đàn Tính | Không có ảnh Hát Then trong bộ tài nguyên gốc; giữ `image: null` và chờ nhóm bổ sung ảnh có nguồn và quyền sử dụng. |

## 3. Kiểm kê bài học Kỹ năng số (`src/data/guides.json`)

- Đủ 7 công cụ theo yêu cầu (`capcut`, `canva`, `gemini`, `chatgpt`, `tiktok`, `facebook`, `youtube`) + 1 bài `viet-bai-gioi-thieu` + 4 chủ đề An toàn số (`security.json`).
- **Đã hoàn thiện đầy đủ H04 (`feat/final-integration`)**: tích hợp đủ 7 logo ứng dụng, toàn bộ **47 ảnh hướng dẫn duy nhất** (`49/49` tệp gốc đã đối chiếu, 40 bước tuần tự: `CapCut 13`, `Canva 5`, `Gemini 4`, `ChatGPT 3`, `TikTok 8`, `Facebook 3`, `YouTube 4`), **mục tiêu bài học, bài tập thực hành, 21 câu hỏi kiểm tra cuối bài kèm giải thích đáp án và trạng thái hoàn thành thực tế**, quản lý trực tiếp trong CMS (`#/admin`) và đồng bộ D1 qua `migrations/0011_lesson_quiz_and_verification.sql`. Xem chi tiết tại [docs/LESSON_ASSET_MAPPING.md](LESSON_ASSET_MAPPING.md).
- **Quy trình xác minh nội dung (4 trạng thái)**: `cms_explore_items` tách biệt rõ `status` (`published` / `draft`) và `verification_status` (`pending_verification` / `verified`, bắt buộc `verified_source`). Toàn bộ 54 mục Khám phá giữ mặc định `pending_verification` (không tự đánh dấu đã xác minh); xem checklist dành cho Như, Tú, Hà Anh tại [docs/CONTENT_VERIFICATION_CHECKLIST.md](CONTENT_VERIFICATION_CHECKLIST.md).
- **Còn thiếu (tùy chọn bổ sung sau UAT)**: phần mục tiêu bài học và câu hỏi ôn tập ngắn cuối mỗi bài.

## 4. Kiểm kê Từ điển Tày – Nùng – Dao (`src/data/dictionary.json`)

- **Tổng số dòng trong JSON**: `60` dòng (`Tày: 20`, `Nùng: 20`, `Dao: 20`).
- **Số mục duy nhất khi seed vào D1 (`UNIQUE(language, term)`)**: `58` từ.
- **2 mục bị trùng `(language, term)` cần Hà Anh / Như rà soát**:
  1. `id: 35` — Tiếng **Nùng**: `mỏ` (`nồi`) — trùng từ `mỏ` đã xuất hiện trước đó trong danh sách tiếng Nùng.
  2. `id: 53` — Tiếng **Dao**: `mài` (`có`) — trùng từ `mài` đã xuất hiện trước đó trong danh sách tiếng Dao.
- **Trạng thái kiểm chứng & audio**: Toàn bộ 58/60 mục đang ở trạng thái `verified = 0` (chờ người bản địa kiểm chứng) và chưa có tệp audio phát âm xác thực. Không dùng AI tự sinh thêm từ.

## 5. Kiểm kê Hội thoại & Tiện ích dùng chung

- **Hội thoại Việt–Anh (`src/data/phrases.json`)**: 4 nhóm, 11 cặp hỏi–đáp, hoạt động đầy đủ.
- **Tìm kiếm toàn trang**: Đọc trực tiếp từ dữ liệu D1 thống nhất, hỗ trợ không dấu.
- **Thời tiết**: Đã tích hợp API thực tế **Open-Meteo** (`/api/weather`) cho TP. Lạng Sơn, hiển thị rõ nguồn (`Open-Meteo`) và thời điểm cập nhật, không hiển thị số liệu giả khi nguồn lỗi.
- **Cẩm nang an toàn**: Đã có hướng dẫn an toàn số, lưu ý đi lại đồi núi và tổng đài quốc gia 113/114/115; chờ nhóm xác nhận danh bạ hỗ trợ địa phương cụ thể.
- **Trò chơi dân gian**: Chưa có bộ nội dung trò chơi dân gian được nhóm duyệt (đã bổ sung Quiz văn hóa Lạng Sơn dựa trên dữ liệu Khám phá hiện có).
