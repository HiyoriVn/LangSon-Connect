# Báo cáo Khôi phục & Nâng cấp Giao diện (UI Restoration) – LANGSON CONNECT

Nhánh thực hiện: `feat/frontend-restoration` (tách từ commit `b068139a0b91ba9605051c6086dc0f305494a1bf`, giữ nguyên `feat/release-candidate` làm bản dự phòng).

Nguồn thiết kế đối chiếu trực tiếp: `reference/original/file chốt.html`, `Yêu cầu phần mềm.docx` và bộ tài nguyên gốc của nhóm học sinh.

---

## 1. Hệ thống Thiết kế (Design System) đã khôi phục

- **Bảng màu bản mẫu**: Primary `#157A4B`, Dark Green `#0F5C38`, Emerald Light `#E8F6EF`, Teal `#1B8A7A`, Mint `#F2FAF6`, Nền `#F3FAF6`, Gold `#F59E0B`, Peach `#FF8A80`, Brand Blue `#0F4C81`, Text `#1E293B`.
- **Typography**: Đóng gói nội bộ qua Vite (`@fontsource/nunito` cho tiêu đề, `@fontsource/be-vietnam-pro` cho nội dung — hỗ trợ đầy đủ dấu tiếng Việt, không phụ thuộc Google Fonts CDN).
- **Tailwind CSS v3 & Font Awesome 6**: Đóng gói trực tiếp bằng Vite + PostCSS (`tailwind.config.js`, `@fortawesome/fontawesome-free`), loại bỏ hoàn toàn Tailwind CDN và tuân thủ nghiêm ngặt CSP (`default-src 'self'`).
- **Hiệu ứng & Bố cục đặc trưng**: Thẻ bo tròn `rounded-3xl`, gradient pastel theo chuyên mục, `.card-hover` nâng nhẹ kèm bóng xanh ngọc lục bảo, thanh cuộn xanh ngọc, thẻ Flashcard lật 3D (`perspective-1000`, `transform-style-3d`, `rotate-y-180`).

---

## 2. Thành phần đã khôi phục từ bản mẫu (`file chốt.html`)

| Khu vực | Chi tiết khôi phục |
| --- | --- |
| **Header & Footer** | Logo chính thức LANGSON CONNECT kèm chữ xếp tầng `LANGSON` (`#0F4C81`) / `CONNECT` (`#16A34A`) và khẩu hiệu `"Học để tự tin • Lan tỏa quê hương"`. Thanh điều hướng Desktop gọn trên **1 hàng duy nhất** (`max-w-[1400px]`, `h-16`) với trạng thái active màu xanh `#157A4B`, ô tìm kiếm toàn trang, chuông thông báo và nút Tài khoản. Footer giữ đúng khẩu hiệu cuộc thi + liên kết Quy tắc cộng đồng & Quyền riêng tư. |
| **Trang chủ (`Home`)** | Banner Hero (`hero-ls-bg`) dùng ảnh thật Lạng Sơn (`/assets/langson-hero.jpg`), tiêu đề `LẠNG SƠN HỌC TẬP SUỐT ĐỜI`, dòng thông điệp vàng `"Khơi nguồn sáng kiến • Kiến tạo tương lai"`, 2 nút CTA (`Bắt đầu học ngay`, `Khám phá Lạng Sơn`), **Widget Thời tiết** kính mờ gắn trực tiếp trong Hero (kết nối dữ liệu thực Open-Meteo `/api/weather`), 5 thẻ chuyên mục pastel (`Học kỹ năng số`, `Khám phá Lạng Sơn`, `Cộng đồng`, `Thư viện số`, `Giải trí`), 3 thẻ điểm nhấn và lưới Gợi ý khám phá từ D1. |
| **Kỹ năng số (`#/digital`)** | Bố cục 2 cột `sidebar (3) + nội dung (9)` như bản mẫu, banner `banner-digital-bg` dùng ảnh thật Bắc Sơn (`/assets/bac-son.jpg`), 4 thẻ tổng quan pastel, 7 thẻ công cụ có logo ứng dụng, điều hướng từng bước và **21 ảnh chụp màn hình hướng dẫn thật** từ ZIP gốc. |
| **Khám phá (`#/explore`)** | Bố cục sidebar 5 danh mục + banner `banner-explore-bg` dùng ảnh thật Mẫu Sơn (`/assets/mau-son.jpg`) + thẻ thời tiết thực tế + lọc tìm kiếm không dấu & khu vực + thẻ ảnh lớn kèm đánh giá 1–5 sao D1 và chỉ đường Google Maps. |
| **Thư viện số (`#/library`)** | Bố cục sidebar + banner `banner-library-bg` (`/assets/tam-thanh.jpg`) + 3 thẻ pastel (Dịch thuật, Từ điển dân tộc, Giao lưu Tiếng Anh Du lịch) + bảng từ điển tiêu đề xanh `#157A4B` có nút nghe phát âm + công cụ Dịch thuật / OCR / PDF-DOCX-TXT / TTS / STT. |
| **Tiện ích & Trò chơi (`#/games`)** | Banner gradient xanh ngọc–xanh dương, 4 thẻ chọn trò chơi, **Flashcard lật 3D** đọc dữ liệu thật từ D1, Nhìn ảnh đoán địa danh, Đoán trang phục dân tộc và Đố vui văn hóa – ẩm thực. |
| **Cộng đồng (`#/community`)** | Banner `banner-community-bg` (`/assets/ky-cung-ky-lua.jpg`) kèm nhãn `"CỘNG ĐỒNG & TRỢ LÝ XỨ LẠNG"`, giữ toàn bộ đăng bài, bình luận, thích, báo cáo, kiểm duyệt, Trợ lý Xứ Lạng và Cẩm nang an toàn. |
| **Đăng nhập & Hồ sơ (`#/account`)** | Khôi phục thẻ Đăng nhập / Đăng ký **2 cột** (cột trái nền gradient xanh thương hiệu + logo chính thức trong khung trắng `rounded-3xl`, cột phải tab chuyển đổi & form) và bổ sung bộ chọn nhanh **6 ảnh đại diện truyền thống Việt Nam** từ tài liệu gốc. |
| **Admin & Kết nối** | Đồng bộ hoàn toàn màu sắc, bo góc, typography và nút bấm với Design System bản mẫu, giữ nguyên RBAC, CMS, kiểm duyệt, kết bạn và khóa an toàn tin nhắn (`MESSAGING_ENABLED=false`). |

---

## 3. Những khác biệt có chủ đích (Bảo mật & Dữ liệu thật)

Để đáp ứng yêu cầu bảo mật, quyền riêng tư học sinh và trung thực dữ liệu, các yếu tố giả lập trong `file chốt.html` **không** được khôi phục:
1. **Không khóa khách bằng modal bắt buộc (`#auth-gate`)**: Người dùng chưa đăng nhập vẫn tự do học tập, khám phá và tra từ điển; chỉ yêu cầu đăng nhập khi tương tác (đăng bài, bình luận, đánh giá, kết bạn).
2. **Không khôi phục đăng nhập Google / Facebook giả và mật khẩu plaintext**: Dùng xác thực máy chủ PBKDF2-SHA256 + cookie phiên `HttpOnly` + D1.
3. **Không khôi phục số liệu giả (`10K+`, `5K+`, `4.9/5`, `500+ từ`, `21°C` tĩnh)**: Thay bằng dữ liệu thật từ Cloudflare D1 và thời tiết thực tế từ Open-Meteo `/api/weather`.
4. **Không dùng ảnh Unsplash chung chung**: Toàn bộ 5 banner lớn sử dụng ảnh thật Lạng Sơn trong `public/assets/`.

---

## 4. Ảnh so sánh trực quan (`docs/visual-review/`)

- **Trước khi khôi phục (Before)**:
  - `before-rc-home-1440.png` — Trang chủ React RC cũ (thanh header bị rớt 2 dòng ở 1440px, thiếu widget thời tiết trên Hero).
  - `before-rc-digital-1440.png` — Trang Kỹ năng số React RC cũ (không có sidebar & banner bản mẫu).
  - `before-rc-explore-1440.png` — Trang Khám phá React RC cũ.
  - `original-html-prototype-1440.png` — Bản mẫu HTML gốc (`file chốt.html`).
- **Sau khi khôi phục (After)**:
  - `after-restored-home-1440.png`, `after-restored-digital-1440.png`, `after-restored-explore-1440.png`, `after-restored-library-1440.png`, `after-restored-games-1440.png`, `after-restored-account-1440.png`, `after-restored-home-390.png` (mobile).
