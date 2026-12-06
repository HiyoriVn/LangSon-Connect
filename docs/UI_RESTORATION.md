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
- **Sau khi khôi phục (V2 – `feat/frontend-restoration`)**:
  - `after-restored-home-1440.png`, `after-restored-digital-1440.png`, `after-restored-explore-1440.png`, `after-restored-library-1440.png`, `after-restored-games-1440.png`, `after-restored-account-1440.png`, `after-restored-home-390.png` (mobile).

---

## 5. Nâng cấp UI/UX Polish V3 (`feat/ui-polish-v3`)

Sau khi đánh giá bộ 16 ảnh Desktop + Mobile của V2 (`ui-review-v2/`), nhánh `feat/ui-polish-v3` tập trung giải quyết triệt để **Mobile-First Responsive (P0)** và độ hoàn thiện sản phẩm trên tất cả phân hệ mà vẫn giữ nguyên bản sắc bản mẫu học sinh, logo, tên cuộc thi `"Cuộc thi Lạng Sơn Học tập suốt đời"` và toàn bộ backend:

- **Mobile-First P0 (Digital, Explore, Library)**: Ẩn sidebar & card trang trí trên `< lg`; đưa banner + tiêu đề lên đầu, ngay dưới là **horizontal scrollable category tabs / segmented tabs** để nội dung thực tế xuất hiện ngay trong viewport đầu tiên (kiểm thử ở `360px`, `390px`, `768px`, `1280px`, `1440px`, 0 tràn ngang).
- **Design System & Accessibility**: Thêm hỗ trợ `@media (prefers-reduced-motion: reduce)`, chuẩn hóa spacing/hover/focus-visible, tinh chỉnh overlay Hero để ảnh phong cảnh Lạng Sơn rõ nét hơn.
- **Header & Footer**: Bổ sung nút mở nhanh **tìm kiếm toàn trang trên mobile** ngay trên thanh header; nâng cấp Footer 3 cột có điều hướng nhanh, mô tả nền tảng và liên kết chính sách (không bịa địa chỉ/email/SĐT).
- **Trang chủ**: Thu gọn Hero mobile, chuyển widget thời tiết Open-Meteo thành **thanh thông tin ngang gọn** trên mobile, bố trí 6 thẻ chuyên mục pastel theo lưới **2 cột trên mobile** (`2×3`) / **6 cột trên desktop** (bổ sung lối vào nhanh **Kết nối**).
- **Kỹ năng số**: Thống nhất tiêu đề `"Kỹ năng số"`, bỏ 4 thẻ tổng quan lặp lại, hiển thị lưới **2 cột trên mobile**, phân biệt rõ `7 ứng dụng • 8 bài hướng dẫn`, bổ sung **Lightbox phóng to ảnh** cho toàn bộ 21 ảnh chụp hướng dẫn từng bước.
- **Khám phá & Thư viện số**: Chuẩn hóa tỷ lệ ảnh `16:10` và chiều cao card; loại bỏ 3 thẻ trùng lặp ở Thư viện số; chuyển bảng từ điển thành **card dọc dễ đọc trên mobile** và ghi rõ nút đọc TTS chỉ đọc nghĩa tiếng Việt (`Đọc (VI)`).
- **Trò chơi**: Lưới pastel **2×2 trên mobile**, tự động cuộn mượt tới khu vực chơi khi chọn trò chơi, tối ưu kích thước thẻ lật 3D trên mobile.
- **Cộng đồng & Trợ lý Xứ Lạng**: Bố cục **2 cột 65/35 trên desktop** (bảng tin bên trái, Trợ lý Xứ Lạng + Cẩm nang an toàn bên phải); trên mobile dùng **3 tab (`Bảng tin`, `Trợ lý`, `An toàn`)** để mở Trợ lý trong 1 chạm; bổ sung empty state có minh họa & CTA; thay thuật ngữ kỹ thuật `D1` bằng `"Tra cứu thông tin đã được công bố trên nền tảng"`.
- **Kết nối & Bạn bè**: Thiết kế trang giới thiệu đầy đủ cho khách (banner + 3 thẻ lợi ích + 2 CTA đăng nhập/đăng ký, không dùng người dùng giả).
- **Tài khoản & Đăng nhập**: Trên mobile đưa **form đăng nhập lên ngay viewport đầu tiên** dưới thanh thương hiệu gọn, đẩy phần giới thiệu chi tiết xuống dưới form (không xóa nội dung cuộc thi); bổ sung nút **hiện/ẩn mật khẩu** và thay thuật ngữ `PBKDF2/HttpOnly` bằng ngôn ngữ thân thiện.
- **Ảnh đối chiếu V3 (`docs/visual-review/`)**:
  - `v3-home-1440.png`, `v3-digital-1440.png`, `v3-community-1440.png`, `v3-friends-1440.png`, `v3-home-390-viewport.png`, `v3-digital-390-viewport.png`, `v3-community-390-assistant.png`, `v3-account-390-viewport.png`.

---

## 6. Tinh chỉnh cuối V3.1 (`feat/ui-polish-v3`)

Giữ nguyên toàn bộ bố cục V3 đã duyệt, hoàn thiện 5 điểm cuối trước khi khóa giao diện để chuyển sang nghiệm thu:

1. **Weather Widget (`src/weather.tsx`)**: Tách trạng thái thời tiết & độ ẩm xuống dòng riêng trên mobile `360px`/`390px` (không cắt dấu `...`), giữ nguyên chiều cao gọn của Hero và API Open-Meteo.
2. **Digital Skills (`public/assets/logos/*.svg`, `src/pages.tsx`)**: Nâng cấp đủ 7 logo SVG tự lưu nội bộ (Canva, ChatGPT, Google Gemini, CapCut, TikTok, Facebook, YouTube — không hotlink), chuẩn hóa kích thước và rút gọn nhãn danh mục trên card (`Dựng video`, `Thiết kế ảnh`, `Trợ lý AI`, `Hội thoại AI`, `Video ngắn`, `Mạng xã hội`, `Video dài`, `Viết & chia sẻ`) để không bị cắt `...` trên mobile 2 cột.
3. **Assistant UI (`src/assistant.tsx`)**: Thu gọn đoạn giới thiệu, bố trí 4 gợi ý gọn gàng, bổ sung nút `Xóa chat` rõ ràng trên header, giữ ô nhập + nút `Gửi` dính gọn (`sticky bottom-0`) kèm tự cuộn vào khung nhìn khi mở bàn phím mobile.
4. **Friends Guest Page (`src/social.tsx`)**: Bổ sung minh họa vector SVG nhẹ chủ đề học tập & văn hóa Xứ Lạng ở bên phải banner desktop (ẩn trên mobile để tiết kiệm không gian).
5. **Authentication (`src/auth.tsx`)**: Rút gọn nút đăng nhập chính thành `"Đăng nhập"` và chỉnh câu mô tả bảo mật thành `"Thông tin đăng nhập được bảo vệ an toàn"`.
- **Ảnh đối chiếu V3.1 (`docs/visual-review/`)**:
  - `v31-home-360.png`, `v31-digital-390.png`, `v31-community-assistant-390.png`, `v31-friends-1440.png`, `v31-account-390.png`.
