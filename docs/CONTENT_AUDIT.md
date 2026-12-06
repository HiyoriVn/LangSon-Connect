# Kiểm kê nội dung và tài nguyên (CONTENT_AUDIT)

Báo cáo kiểm kê thực tế ngày 06/12/2026 trên repository `LangSon-Connect` (`public/assets/`, `reference/asset-manifest.json`, `src/data/*.json`). Không tạo dữ liệu giả để che phần còn thiếu.

## 1. Tệp tài liệu gốc ngoài Git (`reference/original/`)

Đã kiểm tra trực tiếp thư mục `reference/original/` (được loại trừ khỏi Git qua `.gitignore` để không commit tài liệu thô và giữ bản quyền):
- `Yêu cầu phần mềm.docx` (đã đối chiếu đủ 27 mã yêu cầu vào `docs/REQUIREMENTS.md` và `docs/REQUIREMENTS_MATRIX.md`).
- `file chốt.html` (`248.721` bytes) — bản mẫu HTML đơn tệp gốc với 7 view (`home`, `digital`, `explore`, `friends`, `community`, `library`, `games`), phông `Be Vietnam Pro` + `Nunito`, khẩu hiệu `"LANGSON CONNECT - Học để tự tin • Lan tỏa quê hương"` và tiêu đề `"LẠNG SƠN HỌC TẬP SUỐT ĐỜI"`. Giao diện React hiện tại giữ nguyên toàn bộ cấu trúc 7 mục và thương hiệu này, đồng thời bổ sung `#/account`, `#/admin`, xác thực D1, kiểm duyệt, đánh giá 1–5 sao, Trợ lý Xứ Lạng, dịch thuật/OCR và bảo mật CSP.
- `Tài liệu không có tiêu đề.docx` — tài liệu từ vựng Tày – Nùng – Dao gốc (khớp với `src/data/dictionary.json`, xác nhận 2 mục trùng `Nùng: mỏ` và `Dao: mài` xuất phát từ chính tài liệu nguồn).
- `Lạng sơn connect/` (`128` tệp) — bộ tài nguyên ảnh địa phương, ảnh hướng dẫn 7 ứng dụng kỹ năng số, logo chính thức và 6 ảnh đại diện mẫu Việt Nam.

## 2. Kiểm kê hình ảnh & Khôi phục tài nguyên gốc (RC.2)

- **Tổng số tệp trong `public/assets/` đang sử dụng**: `57` tệp (`0` tệp thừa, `0` liên kết lỗi):
  - `23` ảnh cốt lõi ban đầu (`21` ảnh Khám phá + `langson-connect-logo.jpg` + `langson-hero.jpg`).
  - `21` ảnh chụp màn hình hướng dẫn từng bước cho 7 ứng dụng (`public/assets/lessons/`: CapCut 4, Canva 4, Gemini 2, ChatGPT 3, TikTok 3, Facebook 3, YouTube 2) — khôi phục từ `reference/original/Lạng sơn connect/Nội dung bài học/` và đồng bộ D1 qua `migrations/0005_lesson_step_images.sql`.
  - `7` logo vector SVG cho 7 ứng dụng (`public/assets/logos/{capcut,canva,gemini,chatgpt,tiktok,facebook,youtube}.svg`) vì thư mục `Mã nguồn và bản mẫu/Ảnh_logo/` không chứa tệp logo ứng dụng bên thứ ba.
  - `6` ảnh đại diện mẫu Việt Nam (`public/assets/avatars/`: `non-la.jpg`, `ao-dai-xanh.jpg`, `ao-dai-do.jpg`, `ao-dai-hong.jpg`, `ao-dai-sen.jpg`, `co-viet-nam.jpg`) — khôi phục từ `Mã nguồn và bản mẫu/Ảnh_logo/IMG_20261204_*.jpg` và tích hợp bộ chọn nhanh 1 chạm tại `#/account`.

### Mục Khám phá đang thiếu ảnh (`image: null`)

| Chuyên mục | Mã mục (`id`) | Tiêu đề | Tình trạng |
| --- | --- | --- | --- |
| Ẩm thực (`food`) | `vit-quay` | Vịt quay Lạng Sơn | Đã kiểm tra trực quan toàn bộ thư mục `Ảnh và nội dung địa phương/Món ăn/` (kể cả `IMG_1796479258245_1796479350785.jpg` thực chất là ảnh **Hồng Bảo Lâm**, không phải vịt quay). Không có ảnh vịt quay nguyên con trong tài liệu gốc; giữ `image: null` và chờ nhóm cung cấp ảnh thật đúng món. |
| Lễ hội (`festival`) | `hat-then` | Hát Then – Đàn Tính | Không có ảnh Hát Then trong bộ tài nguyên gốc; giữ `image: null` và chờ nhóm bổ sung ảnh có nguồn và quyền sử dụng. |

## 3. Kiểm kê bài học Kỹ năng số (`src/data/guides.json`)

- Đủ 7 công cụ theo yêu cầu (`capcut`, `canva`, `gemini`, `chatgpt`, `tiktok`, `facebook`, `youtube`) + 1 bài `viet-bai-gioi-thieu` + 4 chủ đề An toàn số (`security.json`).
- **Đã hoàn thiện ở RC.2**: tích hợp đủ 7 logo ứng dụng và 21 ảnh chụp màn hình hướng dẫn từng bước thật (đồng bộ cả `src/data/guides.json` lẫn bảng `cms_lessons` trong D1).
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
