# Ma trận kiểm thử X-LEARN V1.1

Ngày 13/12/2026. Production `2ba5927`. [Preview riêng](https://codex-xlearn-acceptance.x-learn-chz.pages.dev) dùng D1 `langson-connect-preview`. Integration dùng Wrangler Pages Dev, local D1 migration 0001–0017, R2 mô phỏng cục bộ.

| Chức năng | Unit | Integration | Preview E2E | Production | Kết luận |
| --- | --- | --- | --- | --- | --- |
| Đăng ký, đăng nhập, lỗi validation, hồ sơ và đăng xuất | NOT TESTED | PASS, 12 ca auth cục bộ gồm phân quyền, cookie và revoke | PASS ở API Preview, có revoke qua đăng xuất | NOT TESTED | PARTIAL PASS. Session expiration và xóa tài khoản chưa nghiệm thu |
| Kỹ năng số, tìm kiếm, khám phá, thư viện và trò chơi | NOT TESTED | Có kiểm tra dữ liệu và route trong suite | NOT TESTED | 72 lượt tải tổng cộng, 9 route × 8 độ rộng | PARTIAL PASS. Thao tác lọc, bản đồ, flashcard, quiz và TTS cần test riêng |
| Sinh kế | NOT TESTED | NOT TESTED | NOT TESTED | Dữ liệu 16 bài, 5/5 video phát tại 390px. Dê phát ở 1440px. Tua giữa video thất bại cả 5 | PARTIAL PASS. Fullscreen và trạng thái lỗi tải chưa nghiệm thu. [Kết quả phát và tua](../artifacts/final-acceptance/test-results/video-mobile.json) |
| Dịch, trợ lý | NOT TESTED | PASS, 8 ca trợ lý/dịch cục bộ | NOT TESTED | Inference Workers AI và truy xuất D1 có phản hồi. Chất lượng câu mẫu còn hạn chế | PARTIAL PASS |
| OCR và tài liệu | NOT TESTED | PASS, trích mẫu TXT/PDF/DOCX, nhận diện PNG, từ chối ZIP | PASS trên ca6bb3d6 với các tệp mẫu | TXT và từ chối ZIP PASS, OCR FAIL ở bản Production hiện tại | PARTIAL PASS |
| Cộng đồng, review, báo cáo và kiểm duyệt | NOT TESTED | PASS, 10 ca cộng đồng/CMS | PASS cho post, khách, moderation, xóa post | Widget thời tiết/API có dữ liệu. Luồng ghi chưa thử | PARTIAL PASS |
| Kết bạn và nhắn tin | NOT TESTED | PASS, kết bạn và cờ nhắn tin OFF cục bộ | PASS, gửi yêu cầu, chấp nhận, gửi và đọc tin giữa hai tài khoản QA | NOT TESTED | PARTIAL PASS |
| Cloudinary ảnh/video/avatar, Range và xóa | PASS, 5 ca parser/provider giả lập | Local R2 chỉ thay thế kiểm tra logic | BLOCKED | 503 MEDIA_NOT_CONFIGURED | BLOCKED |
| CMS/RBAC | NOT TESTED | PASS theo suite cộng đồng/CMS | PASS cho admin dashboard, 403 thành viên và CRUD draft từ điển | API quản trị trả 401 khi chưa đăng nhập | PARTIAL PASS |

[Preview 9b9f3980](../artifacts/final-acceptance/test-results/preview-api-9b9f3980.json) · [Preview ca6bb3d6 và 429](../artifacts/final-acceptance/test-results/preview-current.json) · [OCR/PDF](../artifacts/final-acceptance/test-results/translation-fixed.json) · [Đầu ra API](../artifacts/final-acceptance/test-results/production-api.json) · [Browser](../artifacts/final-acceptance/test-results/browser-public.json) · [Integration](../artifacts/final-acceptance/test-results/integration-current.log).
