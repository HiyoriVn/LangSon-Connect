# Trạng thái dự án

Mốc đánh giá là nhánh `feat/product-polish` ngày 06/12/2026 (từ `main` `6da7542`). Toàn bộ đối chiếu 26 mã yêu cầu chi tiết nằm trong [docs/REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) và kiểm kê tài nguyên nằm trong [docs/CONTENT_AUDIT.md](CONTENT_AUDIT.md).

| Phân hệ | Trạng thái | Tóm tắt thực tế |
| --- | --- | --- |
| Trang chủ, Tìm kiếm, Điều hướng & CMS D1 | Hoàn thành trên Preview | D1 `/api/content` là nguồn chính, tìm kiếm không dấu, skip-link bàn phím, không số liệu giả. |
| Kỹ năng số (`H01–H04`) | Một phần | Đủ 7 công cụ + bài viết Xứ Lạng + 4 bài An toàn số; thiếu logo từng ứng dụng và ảnh từng bước (nằm trong ZIP gốc ngoài Git). |
| Khám phá Lạng Sơn (`K01–K06`) | Một phần | Đủ 5 chuyên mục, lọc khu vực, bản đồ, đánh giá 1–5 sao D1; thiếu ảnh `vit-quay` và `hat-then`. |
| Thư viện số (`N01–N05`) | Một phần / Chờ cấu hình | Hội thoại Việt–Anh & Flashcard hoàn chỉnh; Từ điển có 60 dòng (58 duy nhất, 2 từ trùng `Nùng: mỏ` & `Dao: mài`, chưa có audio); OCR/PDF/DOCX/TXT chạy tại trình duyệt; Dịch máy chủ chờ credential. |
| Trò chơi học tập (`G01`) | Một phần | Đã có Flashcard, Đoán địa danh, Đoán trang phục và **Quiz văn hóa Lạng Sơn** (có điểm, giải thích, chơi lại); chưa có Trò chơi dân gian (chờ nội dung nhóm). |
| Trợ lý Xứ Lạng, Cẩm nang an toàn & Cộng đồng (`C01–C06`) | Một phần / Chờ cấu hình | Trợ lý Xứ Lạng tra cứu D1 (hiển thị định dạng sạch, không dùng Gemini API <18), Cẩm nang an toàn (113/114/115), Diễn đàn, Báo cáo & Kiểm duyệt hoạt động; Media R2 chờ bật R2 trên Dashboard; Nhắn tin riêng tắt mặc định (`MESSAGING_ENABLED=false`) vì an toàn trẻ em. |
| Quản trị (`T04`) | Hoàn thành trên Preview | Bảo vệ RBAC (`admin`, `moderator`, `editor`), thêm/sửa/xóa CMS kèm xác nhận trước khi xóa, kiểm duyệt bài/bình luận/đánh giá/media và tab Báo cáo tin nhắn có audit log. |
| Responsive & Accessibility (`T05`) | Hoàn thành trên Preview | Kiểm thử trực tiếp trên 5 kích thước (1440px, 1280px, 768px, 390px, 360px), 0 lỗi console, 0 tràn ngang, có skip-link, focus state và alt text. |

## Kiểm tra thực tế

- **Cloudflare Preview URL (Phase 06)**: https://feat-product-polish.langson-connect.pages.dev
- **Typecheck & Build**: `npm run typecheck` và `npm run build` đạt **0 lỗi**.
- **Bảo mật phụ thuộc**: `npm audit --omit=dev` báo **0 lỗ hổng**.
- **Bộ test tự động trong repository (`npm run test:integration`)**: **45/45 đạt** (`tests/auth.test.mjs`, `tests/community-admin.test.mjs`, `tests/cms-sync.test.mjs`, `tests/phase04-ai-translation.test.mjs`, `tests/phase05-media-social.test.mjs`) + **10/10 đạt** khi bật cục bộ `MESSAGING_ENABLED=true`.
