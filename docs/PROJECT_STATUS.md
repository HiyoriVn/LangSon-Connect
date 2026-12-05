# Trạng thái dự án

Mốc đánh giá là nhánh `feat/ai-translation` ngày 06/12/2026 (từ `main` `517a2fc`). “Dùng được” trong bảng chỉ áp dụng với phạm vi ghi ở cột cuối.

| Luồng | Trạng thái | Phạm vi quan sát |
| --- | --- | --- |
| Trang chủ, tìm kiếm, điều hướng, CMS D1 | Dùng được trực tuyến (Preview) | Đọc dữ liệu thống nhất từ D1 `/api/content`; chỉ fallback JSON tĩnh khi mất kết nối backend. |
| Tài khoản, phiên, hồ sơ, RBAC, Cộng đồng & Đánh giá 1–5 sao | Dùng được trực tuyến (Preview) | Đã kiểm chứng toàn bộ trên Cloudflare edge (PBKDF2 100.000 vòng, cookie `HttpOnly + Secure + SameSite=Lax`, kiểm duyệt, báo cáo, chống IDOR, không lộ SĐT). |
| Trợ lý Xứ Lạng (`/api/assistant/chat`) | Dùng được trực tuyến (Chế độ tra cứu D1) | Truy xuất trực tiếp dữ liệu đã công bố trong D1 (địa danh, ẩm thực, lễ hội, bài học số, từ điển Tày/Nùng/Dao, cẩm nang an toàn và gợi ý lịch trình) kèm nguồn nội bộ. Ghi rõ chế độ tra cứu, không dùng Gemini Developer API do hạn chế độ tuổi <18 và không bịa thông tin. Lưu lịch sử hội thoại cục bộ, có xóa hội thoại, retry, giới hạn 500 ký tự và rate limit/quota toàn hệ thống. |
| Dịch văn bản đa ngôn ngữ (`/api/translation/text`) | Sẵn sàng kiến trúc, chờ credential | Đã triển khai provider độc lập (Google Cloud Translation v2 & LibreTranslate), giới hạn tần suất/quota, timeout và xử lý lỗi 429/503. Chưa cấu hình credential trả phí nên hiển thị trung thực trạng thái chưa cấu hình (trả 503, không giả lập bản dịch). Trình duyệt Chrome có gói ngôn ngữ vẫn hỗ trợ dịch tại chỗ Việt–Anh. |
| OCR ảnh, Tài liệu (PDF/DOCX/TXT) & Giọng nói | Dùng được phía trình duyệt | OCR ảnh JPG/PNG/WebP (≤5 MB) bằng `tesseract.js`, trích xuất `.txt`/`.docx`/`.pdf` (≤5 MB) 100% tại trình duyệt (không tải tệp riêng tư lên server), cho phép sửa văn bản trước khi dịch. TTS (Web Speech Synthesis) và STT (Web Speech Recognition) kèm thông báo khi trình duyệt không hỗ trợ. Tiếng Tày/Nùng/Dao trỏ về Từ điển kiểm chứng. |
| Tự động hóa CI/CD (GitHub Actions) | Đã tạo workflow | `.github/workflows/deploy.yml` chạy typecheck + build trên PR/push, deploy Preview khi có Cloudflare Secrets và khóa Production bằng manual approval + D1 riêng. |
| Media R2, Kết bạn & Nhắn tin | Chuẩn bị Phase 05 | Chuyển sang Phase 05 theo lộ trình. |

## Kiểm tra thực tế

- **Cloudflare Preview URL (Phase 04)**: https://feat-ai-translation.langson-connect.pages.dev
- **Typecheck & Build**: `npm run typecheck` và `npm run build` đạt **0 lỗi** (code-split tự động cho `tesseract.js`, `mammoth`, `pdfjs-dist`).
- **Kiểm thử tích hợp cục bộ**: **35/35 đạt** (12 Auth regression + 10 Community/Admin/RBAC + 5 CMS sync + 8 Phase 04 Assistant/Translation/Provider Mock).
- **Kiểm thử trực tuyến trên Preview HTTPS**: **8/8 kịch bản Phase 04 đạt** (tra cứu D1, lịch trình, từ điển Tày/Nùng/Dao không bịa bản dịch, cẩm nang an toàn, validation độ dài, `/api/translation/config` & `/api/translation/text` trả 503 trung thực, isolated provider mock tests).
- **Đánh giá nhà cung cấp AI cho người dùng nhỏ tuổi (<18)**:
  - **Không dùng Gemini Developer API** (điều khoản hạn chế ứng dụng hướng tới người dưới 18 tuổi).
  - Phương án phù hợp khi nhóm muốn bật AI tạo sinh sau này: **Google Cloud Vertex AI** (theo điều khoản doanh nghiệp GCP/Google Workspace for Education, tắt lưu dữ liệu huấn luyện, bật safety filters nghiêm ngặt) hoặc **Cloudflare Workers AI** (chạy model mở như Llama/Gemma trên hạ tầng Cloudflare với lớp kiểm soát nội dung phía server, không chia sẻ dữ liệu học sinh cho bên thứ ba).
