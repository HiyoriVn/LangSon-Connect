# Kiểm kê nội dung và tài nguyên (CONTENT_AUDIT)

**Cập nhật V1.1.2 (13/12/2026):** Đã đối chiếu trực tiếp hai thư mục tài nguyên gốc trên Google Drive (`Bản 2` và `Lạng sơn connect`) với `public/assets/` và `src/data/*.json`:
- Toàn bộ **147** đường dẫn tài nguyên cục bộ trong `src/data/*.json` đều tồn tại trên đĩa (`0` tệp thiếu).
- Thư mục `Bản 2/Video/` chỉ có đúng **5 video** (`carp`, `goat`, `grass-carp`, `pig`, `rabbit`), xác nhận không có video gốc chưa tích hợp cho 7 bài sinh kế còn lại (*Hồng Bảo Lâm, Quýt Bắc Sơn, Na Chi Lăng, Cây hồi, Cây thông, Cây quế, Ốc hương*).
- Trong 26 URL ảnh bị giữ của V1.1.1 (5 NotebookLM, 5 Claude AI, 16 sinh kế), giữ nguyên chặn 404 đối với toàn bộ 26 URL này; đồng thời liên kết lại an toàn **9/16 bài sinh kế** sang 5 poster video do nhóm tạo (`goat`, `pig`, `rabbit`, `carp`, `grass-carp`) và 4 ảnh đặc sản Lạng Sơn đã công bố (`hong-bao-lam`, `quyt-bac-son`, `na-chi-lang`, `hoa-hoi-lang-son`) qua `migrations/0018_v1_1_2_livelihood_safe_images.sql`, và sửa thẻ Trang chủ (`src/main.tsx`) dùng `canva-1.jpg` & poster `goat.jpg` để không còn ảnh lỗi 404.
- Còn lại **7 bài sinh kế** (`livestock-overview`, `crops-overview`, `forestry-overview`, `forestry-pine`, `forestry-cinnamon`, `aquaculture-overview`, `aquaculture-babylon-snail`) và **10 ảnh hướng dẫn NotebookLM/Claude AI** giữ trạng thái chờ xác nhận bản quyền hoặc ảnh thay thế chính chủ từ nhóm (giao diện hiển thị sạch, không khung ảnh lỗi).

**Kiểm định 13/12/2026:** API D1 trả 54 mục văn hóa, 9 bài kỹ năng số, 58 mục từ điển, 16 mục sinh kế và 21 hội thoại trong 5 nhóm. Quét 147 đường dẫn asset trong API, 147 tồn tại trong checkout. Trong 23 URL HTTPS hiện có, HTTP HEAD trả 18 phản hồi thành công, 2 lỗi 404 và 3 trường hợp bị chặn hoặc không kết luận. Hai URL 404 trỏ tới kế hoạch lễ hội và danh mục kiểm kê di sản phi vật thể. [Kết quả kiểm tra link](../artifacts/final-acceptance/test-results/content-external-links.json). Tú đối chiếu đường dẫn thay thế cho danh mục di sản năm 2026 và đối chiếu kế hoạch lễ hội với văn bản số 213/KH-UBND. [Danh mục kiểm kê di sản](https://langson.gov.vn/van-ban/phe-duyet-va-cong-bo-danh-muc-kiem-ke-di-san-van-hoa-phi-vat-the-tren-dia-ban-tinh-lang-son-nam-2026-html-f41065f3) · [Văn bản tỉnh dẫn Kế hoạch 213](https://langson.gov.vn/upload/2006486/20260221/101_4c7c2.pdf#page=2). Bố cục các trang công khai đã lấy mẫu. [Kiểm kê asset](../artifacts/final-acceptance/test-results/public-content-inventory.json). Bản quyền và chuyên môn vẫn **BLOCKED-02**. [Phân công xác nhận](OWNER_ACTION_REQUIRED.md).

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

### Ảnh bổ sung có giấy phép mở (`54/54` mục Khám phá đã đủ ảnh — `0` mục thiếu ảnh)

| Chuyên mục | Mã mục (`id`) | Tiêu đề | Tệp ảnh & Nguồn bản quyền |
| --- | --- | --- | --- |
| Ẩm thực (`food`) | `vit-quay` | Vịt quay Lạng Sơn | `/assets/explore/food/vit-quay.jpg` — Tác giả: **Hoangvanjidan**, Wikimedia Commons (`File:Vịt_quay_thất_khê.jpg`), giấy phép **CC BY-SA 4.0** (`https://creativecommons.org/licenses/by-sa/4.0`). |
| Lễ hội (`festival`) | `hat-then` | Hát Then – Đàn Tính | `/assets/explore/festivals/dan-tinh-lang-son.jpg` — Ảnh đàn tính chụp tại Lạng Sơn (đã bổ sung ở `cdd30bb`), nguồn nội dung UNESCO. |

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


---

## 6. Bổ sung Kiểm kê Gói Nâng cấp X-LEARN V1.1 (`Bản 2.docx` & ZIP 34 tài nguyên — ngày 10/12/2026)

- **Nguồn tài liệu**: `Bản 2.docx` (27 trang, 2 ảnh mẫu bố cục nhúng) và `Bản 2-20261210T095157Z-1-001.zip` (**34 tệp**: 29 hình ảnh + 5 video).
- **Nhận diện thương hiệu mới**: Đổi sang **X-LEARN** (*Tri thức dẫn lối – Kết nối Xứ Lạng*), tích hợp logo mới từ `logo mới.jpg` sang `public/assets/brand/xlearn-logo.png`, `xlearn-logo.jpg`, `xlearn-icon-192.png` và `public/favicon.png`. Giữ nguyên tên cuộc thi *Lạng Sơn Học tập suốt đời*.
- **Bài học Công nghệ số mở rộng (`7 → 9` ứng dụng)**:
  - **NotebookLM** (`notebooklm`, 6 bước, 5 ảnh minh họa): Đã che sạch email cá nhân/doanh nghiệp (`anhltq@hvn.vn`) trên `notebooklm-step-3.jpg` và `notebooklm-step-4.jpg`.
  - **Claude AI** (`claude`, 5 bước, 5 ảnh minh họa): Đã che số điện thoại (`0354 960`) trên `claude-step-5.jpg` và tên người dùng (`quy`) trên `claude-step-6.jpg`. Ghi rõ điều kiện **đủ 18 tuổi trở lên** theo Consumer Terms của Anthropic — không hướng dẫn học sinh chưa đủ tuổi tự đăng ký. Lưu ý nguồn ảnh có dấu `SlimCRM` (`https://blog.slimcrm.vn/ung-dung-ai/huong-dan-su-dung-claude-ai`) đã ghi nguồn và theo dõi kiểm chứng bản quyền trong CMS.
- **Chuyên mục Học tập sinh kế (`4` lĩnh vực, `16` bài học = `4` tổng quan + `12` ví dụ)**:
  - Đủ **16/16 ảnh** tại `public/assets/livelihood/` (đã xóa EXIF, chuẩn hóa tên tệp). Lưu ý ảnh `aquaculture-carp.jpg` có độ phân giải gốc nhỏ (`259×194`), đề xuất nhóm bổ sung ảnh sắc nét hơn về sau.
  - Tích hợp **5/5 video hiện có** tại `public/assets/videos/livelihood/` (`goat.mp4`, `pig.mp4`, `rabbit.mp4`, `carp.mp4`, `grass-carp.mp4`) kèm 5 poster thumbnail. Toàn bộ 5 video đều là video minh họa giáo dục do nhóm tạo bằng Gemini NotebookLM, nội dung tiếng Việt phù hợp học sinh. Video `grass-carp.mp4` đã được nén chuẩn H.264/AAC (`960×540`, `faststart`) từ `30,36 MB` xuống **`5,42 MB`** (< giới hạn `25 MiB` của Cloudflare Pages).
  - 7 ví dụ chưa có video chỉ hiển thị ảnh và nội dung chuẩn, **không** hiển thị khung lỗi hay thông báo thiếu video.
  - **Cảnh báo địa lý**: Bài `aquaculture-babylon-snail` (*Ốc hương*) gắn cảnh báo rõ là ví dụ nuôi trồng thủy sản nước mặn (25–35‰), không mặc định phù hợp điều kiện tự nhiên nước ngọt Lạng Sơn.
  - **An toàn chuyên môn nông – lâm – ngư**: Các tên thuốc thú y/liều lượng cụ thể (`Ivermectin`, `Dextomax`, `Anticoc`, `HanE3`, `Tetramysone`, `Dipterex`, `Levamysone`) và thông số kỹ thuật chưa kiểm chứng đã được biên tập thành nguyên tắc giáo dục tổng quan, khuyến nghị tham vấn cán bộ thú y/khuyến nông địa phương và lưu ghi chú kiểm chứng riêng (`verification_note`) trong `cms_livelihood`.
- **Giao lưu 3 ngôn ngữ (`src/data/phrases.json` & `cms_phrases`)**: Thay toàn bộ bằng **21 cặp hội thoại** chia đúng **5 chủ đề**, hỗ trợ **Tiếng Việt – Tiếng Anh – Tiếng Trung giản thể + Pinyin** và phát âm Web Speech API; đã soát lỗi chính tả và thống nhất Lạng Sơn thành `谅山` (sửa lỗi `凉山` ở chủ đề II câu 4).


### Rà soát Bản quyền & Trạng thái Xác minh (Final QA — 10/12/2026)

| Nhóm tài nguyên | Số lượng | Trạng thái xác minh chuyên môn / bản quyền | Ghi chú hành động cho nhóm tác giả |
| --- | --- | --- | --- |
| Logo X-LEARN (`logo mới.jpg`) | 1 ảnh | **Chờ nhóm xác nhận quyền sở hữu thiết kế** | Sử dụng chính thức trên X-LEARN Preview theo bàn giao của nhóm. |
| Ảnh bài học NotebookLM (`notebooklm-step-*.jpg`) | 5 ảnh | **Chờ xác nhận bản quyền ảnh chụp** | Nguồn tham khảo `gcs.vn`; đã che sạch email PII (`anhltq@hvn.vn`); khuyến nghị nhóm tự chụp lại trên giao diện NotebookLM để chủ động 100% bản quyền. |
| Ảnh bài học Claude AI (`claude-*.jpg`) | 5 ảnh | **Chờ xác nhận bản quyền (có dấu `SlimCRM`)** | Nguồn `blog.slimcrm.vn`; đã che SĐT (`0354 960`) và tên (`quy`); khuyến nghị thay bằng ảnh tự chụp hoặc giữ trạng thái nội bộ nếu không có giấy phép sao chép từ SlimCRM. |
| Ảnh Học tập sinh kế (`public/assets/livelihood/*.jpg`) | 16 ảnh | **Chờ xác nhận nguồn & quyền sử dụng (`pending_verification`)** | Đã xóa EXIF; riêng `aquaculture-carp.jpg` độ phân giải thấp (`259×194`). Không tự đánh dấu đã xác minh bản quyền hay chuyên môn. |
| Video Học tập sinh kế (`goat`, `pig`, `rabbit`, `carp`, `grass-carp`) | 5 video | **Chờ xác nhận chuyên môn (`pending_verification`)** | Video do nhóm tạo bằng Gemini NotebookLM (`Gemini Notebook`), đã chuẩn hóa H.264/AAC `faststart` (< 10 MB/tệp). |
| 21 cặp hội thoại 3 ngôn ngữ (`cms_phrases`) | 21 cặp | **Chờ xác nhận biên tập (`pending_verification`)** | Migration `0016_xlearn_v1_1_qa_fixes.sql` đưa toàn bộ bản ghi seed về `pending_verification` để không tự đánh dấu `verified` khi chưa qua biên tập viên duyệt trong CMS. |
| API công khai `/api/content` | — | **Đã kiểm tra bảo mật** | Đã loại bỏ hoàn toàn `verificationNote` / `verification_note` khỏi `/api/content` công khai; `ContentProvider` không fallback đè dữ liệu tĩnh khi CMS trả danh sách rỗng `[]`. |
