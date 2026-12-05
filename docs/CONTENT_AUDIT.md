# Kiểm kê nội dung và tài nguyên (CONTENT_AUDIT)

Báo cáo kiểm kê thực tế ngày 06/12/2026 trên repository `LangSon-Connect` (`public/assets/`, `reference/asset-manifest.json`, `src/data/*.json`). Không tạo dữ liệu giả để che phần còn thiếu.

## 1. Tệp tài liệu gốc ngoài Git

Đã kiểm tra thư mục `reference/original/` (kết quả: chưa tồn tại trong workspace; thư mục `reference/` hiện chỉ chứa `asset-manifest.json`). Các tệp sau chưa có trong workspace Git (loại trừ theo `.gitignore`):
- `Yêu cầu phần mềm.docx` (đã được tóm tắt vào `docs/REQUIREMENTS.md`).
- `file chốt.html` (bản mẫu HTML gốc — cần đặt vào `reference/original/` nếu muốn đối chiếu trực tiếp).
- ZIP tài nguyên gốc & thư mục `reference/images/` (127 tệp tham chiếu được lập chỉ mục trong `reference/asset-manifest.json`).

## 2. Kiểm kê hình ảnh

- **Tổng số tệp trong `reference/asset-manifest.json`**: `127` tệp.
- **Số ảnh đã đưa vào `public/assets/` và đang sử dụng**: `23` tệp (`21` ảnh nội dung Khám phá + `langson-connect-logo.jpg` + `langson-hero.jpg`).
- **Ảnh không dùng trong `public/assets/`**: `0` tệp.
- **Liên kết ảnh lỗi (404 / sai đường dẫn)**: `0` tệp.
- **Số tệp tham chiếu trong ZIP gốc chưa được đưa vào `public/assets/`**: `106` tệp, gồm:
  - Ảnh logo các ứng dụng (Canva, CapCut, TikTok, Facebook, Gemini, ChatGPT, YouTube) trong `Mã nguồn và bản mẫu/Ảnh_logo/`.
  - Ảnh chụp màn hình từng bước bài học trong `Nội dung bài học/{Canva,Capcut,Chat gpt,Facebook,Gemini,Tiktok,Youtube}/`.
  - Một số ảnh địa phương bổ sung trong `Ảnh và nội dung địa phương/` (ví dụ `phở vịt quay.png`, `lợn quay.png`, `Núi Tô Thị.jpg`, `Phố đi bộ kì lừa.jpg`, `chùa Thành.jpg`, `lễ hội đầu pháo.jpg`, v.v.).

### Mục Khám phá đang thiếu ảnh (`image: null`)

| Chuyên mục | Mã mục (`id`) | Tiêu đề | Tình trạng |
| --- | --- | --- | --- |
| Ẩm thực (`food`) | `vit-quay` | Vịt quay Lạng Sơn | Chưa có ảnh phù hợp (`reference/images/` có `phở vịt quay.png`, cần nhóm xác nhận ảnh vịt quay nguyên con đúng món). |
| Lễ hội (`festival`) | `hat-then` | Hát Then – Đàn Tính | Chưa có ảnh trong bộ tài nguyên bàn giao; cần nhóm bổ sung ảnh có nguồn và quyền sử dụng. |

## 3. Kiểm kê bài học Kỹ năng số (`src/data/guides.json`)

- Đủ 7 công cụ theo yêu cầu (`capcut`, `canva`, `gemini`, `chatgpt`, `tiktok`, `facebook`, `youtube`) + 1 bài `viet-bai-gioi-thieu` + 4 chủ đề An toàn số (`security.json`).
- **Còn thiếu**: logo chính thức từng ứng dụng, ảnh minh họa từng bước (từ bộ 106 tệp chưa copy do chưa có ZIP trong workspace), phần mục tiêu bài học và câu hỏi ôn tập ngắn cuối mỗi bài.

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
