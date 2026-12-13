# Nghiệm thu Production X-LEARN V1.1

## Phạm vi phát hành V1.1.1

Chủ dự án chấp thuận phát hành độc lập các chức năng lõi, video sinh kế và công cụ ngôn ngữ đã kiểm thử. Upload ảnh/video qua Cloudinary thuộc V1.1.2. Khi kho lưu trữ chưa sẵn sàng, giao diện ẩn thao tác đính kèm cộng đồng và dùng ảnh đại diện thu nhỏ lưu D1. Kho và các kiểm soát quyền/quota vẫn ở nguyên chế độ bảo vệ.

Project Pages `x-learn` được Wrangler đối chiếu với hostname `x-learn-chz.pages.dev` và nhánh Production `main`. Binding D1 Production và Preview khác nhau. Gói billing chưa được xác nhận và không thay đổi trong lần triển khai.

Các ảnh chụp Claude/NotebookLM và ảnh minh họa sinh kế đang chờ xác minh quyền công bố được giữ trong nguồn/CMS và loại khỏi bản build công khai. Năm video sinh kế thuộc phạm vi phát hành đã yêu cầu. Xác minh chuyên môn chi tiết và hồ sơ dự thi được theo dõi riêng.

## Cập nhật mở khóa phát hành · 13/12/2026

**BLOCKED — Cloudinary chưa được cấu hình.** Production `https://x-learn-chz.pages.dev` vẫn ở `2ba5927` (deployment `dd6d8df2`). ID project Wrangler dùng là `x-learn`. Mã thử nghiệm nằm trên nhánh `fix/xlearn-final-acceptance`, dựa trên `8325e08`, triển khai Preview từ worktree đang sửa. Các kết luận ở phần lịch sử bên dưới thuộc lần trước.

| Hạng mục | Kết quả | Minh chứng |
| --- | --- | --- |
| HTTP Range cho cá chép, dê, cá trắm cỏ, lợn, thỏ | PASS trên Preview `64f862d2`. HEAD có đúng độ dài và không body. Mỗi video khớp byte gốc với range có đủ hai đầu, range mở và suffix. Range không hợp lệ trả 416. Tệp ngoài danh sách trả 404. | [Đối chiếu byte](../artifacts/final-acceptance/test-results/range-preview.log) |
| Phát, dừng, tua hai chiều, toàn màn hình | PASS cho cả năm video trên Chrome ở viewport 390 px. Firefox chưa kiểm thử do tải runtime thất bại. Safari chưa có môi trường trên Windows. | [Kết quả trình duyệt](../artifacts/final-acceptance/test-results/range-browser.json) · [Ảnh dê](../artifacts/final-acceptance/screenshots/media/range-preview-goat-chrome.png) |
| Đăng ký, đăng nhập, cộng đồng, kết bạn, nhắn tin, CMS | PASS trên Preview `ac280dd2`. Hai tài khoản được đăng ký với 201 sau lần 429 trước đó, đăng nhập 200, đăng bài, kiểm duyệt, gửi/đọc tin và tạo/sửa/xóa bản nháp CMS đều đạt. Đối chiếu đúng D1 Preview và còn 0 tài khoản QA sau dọn. | [API Preview](../artifacts/final-acceptance/test-results/preview-unblock.json) |
| Giới hạn đăng ký | Mã `RATE_LIMITED` ở route đăng ký do D1 áp dụng 10 yêu cầu/IP trong 900 giây, chặn thêm 900 giây khi vượt. `Retry-After` và trường JSON dùng số giây còn lại. Lần 429 cũ không ghi header. Chạy cục bộ thấy 429 với `Retry-After: 900` khớp JSON. Preview đã đăng ký thành công sau khi cửa sổ cũ qua. | [Kiểm tra header](../artifacts/final-acceptance/test-results/registration-retry-after.json) · [Route đăng ký](../functions/api/auth/register.ts) |
| Cloudinary, upload và quyền media thật | BLOCKED. Cả Preview và Production thiếu Cloudinary secrets tại lúc kiểm tra. Upload Preview trả 503. Kiểm thử cục bộ và provider giả lập xác nhận được các ràng buộc logic, quyền và dọn tham chiếu. Upload Cloudinary thật, đăng bài và đánh giá kèm media, hành vi hết quota thật vẫn chưa đạt nghiệm thu. | [Việc cần chủ dự án](OWNER_ACTION_REQUIRED.md) · [Giới hạn](ZERO_COST_AUDIT.md) |
| D1 Production | Backup mới ghi 14 tài khoản, 22 phiên, 2 bài, 0 bình luận, 1 đánh giá, 0 kết bạn/tin nhắn, 16 migration. SQLite `integrity_check=ok`, 0 lỗi khóa ngoại. Production health đạt sau export. Chưa có số liệu sau phát hành. | [Kiểm tra backup](../artifacts/final-acceptance/test-results/backup-unblock.json) · [Recovery](DATABASE_RECOVERY_GUIDE.md) |
| Build và hồi quy | PASS cho build, 10 suite tích hợp cục bộ, 5 kiểm tra media và 6 kiểm tra Range. Bản JS build lại trùng tên có hash với bản đang chạy ở Preview. Chưa tạo commit phát hành. | [Build](../artifacts/final-acceptance/test-results/build-unblock.log) · [Integration](../artifacts/final-acceptance/test-results/regression-unblock.log) |

Endpoint tải theo luồng từ binding ASSETS và chỉ ghi byte thuộc khoảng được yêu cầu. Endpoint chặn đường dẫn ngoài danh sách cố định, giới hạn 90 yêu cầu/IP/phút và có cờ `LIVELIHOOD_VIDEO_PAUSED`. Range gần cuối tệp có thể phải đọc và bỏ các byte phía trước ở upstream. Theo dõi chi phí request, CPU và số dòng ghi D1 trước khi mở lưu lượng Production. [Hạn mức Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Tính phí Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/).

Triển khai Production sau khi cấu hình hai Product Environment riêng, xác minh Free/Billing và qua các luồng media thật. Các hồ sơ MC và số lượng video ngoài năm tài nguyên hiện có không nằm trên đường chặn kỹ thuật. Quyền công bố nội dung do chủ dự án xác nhận riêng.

## A. Tổng quan (lịch sử)

**BLOCKED** · 13/12/2026, giờ Việt Nam. [Production](https://x-learn-chz.pages.dev) chạy `2ba5927` qua [deployment dd6d8df2](https://dd6d8df2.x-learn-chz.pages.dev). Git bàn giao ở `8325e08`. Bản sửa ở worktree `fix/xlearn-final-acceptance` đã được thử trên [Preview ca6bb3d6](https://ca6bb3d6.x-learn-chz.pages.dev). Cloudinary chưa cấu hình, thao tác tua video tĩnh thất bại và nội dung đang chờ duyệt. Kiểm định đã sửa lưu và phân quyền avatar, kiểm tra upload, reservation quota nguyên tử, delivery có giới hạn và xử lý xóa cần retry. Worker OCR/PDF được phục vụ cùng website để giữ CSP hiện có.

## B. Kết quả theo phase

| Phase | Trạng thái | Bằng chứng | Còn lại |
| --- | --- | --- | --- |
| 01 Tiếp quản | PASS | [Git và lịch sử triển khai](CODEX_TAKEOVER_AUDIT.md) | Nguyên nhân của từng lần lỗi CLI lịch sử thiếu log đủ chi tiết |
| 02 Hạ tầng | PARTIAL PASS | [API](../artifacts/final-acceptance/test-results/production-api.json), [redirect](../artifacts/final-acceptance/test-results/legacy-redirect.json) | Billing và đánh giá header toàn diện |
| 03 Cloudinary | BLOCKED | Secret list trống, upload 503 | BLOCKED-01 |
| 04 Media | PARTIAL PASS | [Bảo vệ chi phí](ZERO_COST_AUDIT.md) | Provider thật, Range, đối soát, idempotency |
| 05 D1 | PARTIAL PASS | [Bản xuất mới](../artifacts/final-acceptance/test-results/sqlite-new-export.json), [D1 trực tiếp](../artifacts/final-acceptance/test-results/d1-production-counts.json) | Recovery trên D1 riêng |
| 06 Chức năng | PARTIAL PASS | [Ma trận E2E](PRODUCTION_TEST_MATRIX.md) | Phần E2E Cloudinary, OCR, thao tác UI và phiên hết hạn |
| 07 Bảo mật & riêng tư | PARTIAL PASS | [Bảo mật](SECURITY_AUDIT.md) và [riêng tư](PRIVACY_AND_CONTENT_REVIEW.md) | Rà soát đầy đủ các luồng và chính sách học sinh |
| 08 Nội dung | BLOCKED | [Kiểm kê](CONTENT_AUDIT.md) | BLOCKED-02 |
| 09 UI | PARTIAL PASS | [72 lượt tải trang](../artifacts/final-acceptance/test-results/browser-public.json) | Accessibility đầy đủ và giao diện tài khoản thật |
| 10 Regression | PARTIAL PASS | [Build](../artifacts/final-acceptance/test-results/build.log), [10 suite cục bộ](../artifacts/final-acceptance/test-results/integration-current.log), [5 unit test](../artifacts/final-acceptance/test-results/media-unit.log) | Hồi quy media với Cloudinary và Preview |
| 11 MC01–MC08 | PARTIAL PASS | [Chỉ mục và ảnh](MC01_MC08_EVIDENCE_INDEX.md) | Căn cứ chính thức và minh chứng luồng ghi |
| 12 Bàn giao | PARTIAL PASS | [Runbook](OPERATIONS_RUNBOOK.md), [giới hạn](KNOWN_LIMITATIONS.md) | Phê duyệt của chủ dự án |
| 13 Release | BLOCKED | [Cổng release](RELEASE_CHECKLIST.md) | Cloudinary, P0/P1 và nghiệm thu nội dung |
| 14 Báo cáo | PASS | Tệp này và các liên kết bên dưới | Quyết định giữ ở BLOCKED |

## C. Kiểm thử chức năng

[Ma trận theo Unit, Integration, Preview E2E và Production](PRODUCTION_TEST_MATRIX.md). 27 kiểm tra API ở Preview `9b9f3980` bao gồm tài khoản, hồ sơ, quyền quản trị, kiểm duyệt, kết bạn, nhắn tin và CRUD dự thảo bằng hai tài khoản QA. Đối chiếu D1 xác nhận chạy đúng DB Preview và còn 0 tài khoản thử sau dọn dữ liệu. [Kết quả Preview 9b9f3980](../artifacts/final-acceptance/test-results/preview-api-9b9f3980.json). Ở Preview `ca6bb3d6`, kiểm tra health, lỗi khách và validation đúng kỳ vọng. Lượt tạo tài khoản bị giới hạn 429 sau các lượt kiểm thử trước đó. OCR PNG và trích TXT, PDF, DOCX đạt trên đúng deployment này. [Lượt API mới nhất](../artifacts/final-acceptance/test-results/preview-current.json) · [Hồ sơ file](../artifacts/final-acceptance/test-results/translation-fixed.json).

## D. Bảo mật

[Phát hiện, mức độ, bản sửa và kiểm thử](SECURITY_AUDIT.md). Npm audit cho phụ thuộc runtime trả 0 cảnh báo tại thời điểm kiểm tra. API quản trị ẩn danh trả 401. Dịch và trợ lý public được gọi một lần bằng câu hỏi mẫu để xác nhận phản hồi và hành vi chất lượng. Các yêu cầu hợp lệ đó tiêu thụ quota ứng dụng.

## E. Chi phí

[Hạn mức, mức dùng quan sát và cơ chế bảo vệ](ZERO_COST_AUDIT.md). Gói tài khoản Cloudflare và Cloudinary vẫn cần xác nhận tại trang Billing.

## F. D1 và recovery

Export mới 235.561 byte, 24 bảng, 16 migration Production. Bản cũ và mới đều import vào SQLite bộ nhớ với `integrity_check=ok`, 0 vi phạm khóa ngoại. So với bản SQL cũ, users 5 → 8, posts 1 → 2, reviews 1 → 1. Các bảng công khai giữ 54/9/58/16/21. Sau bản xuất mới, truy vấn trực tiếp vẫn đếm cùng số ở 13 bảng đã kiểm tra. Sau triển khai Preview, 10 chỉ số đếm Production đã đối chiếu vẫn trùng trước triển khai. [Đối chiếu sau Preview](../artifacts/final-acceptance/test-results/d1-production-after-preview.json). [Hướng dẫn và bằng chứng](DATABASE_RECOVERY_GUIDE.md).

## G. Minh chứng

[Chỉ mục MC](MC01_MC08_EVIDENCE_INDEX.md) và [thư mục minh chứng](../artifacts/final-acceptance/reports/README.md). Có ảnh desktop/mobile và số liệu video sinh kế. Có ảnh quản trị đăng nhập bằng tài khoản QA trên Preview. Video chụp màn hình và minh chứng luồng ghi có Cloudinary còn thiếu.

## H. Việc cần chủ dự án

[Chủ Cloudinary, Cloudflare và nhóm tác giả](OWNER_ACTION_REQUIRED.md).

## I. Quyết định

**BLOCKED**. Production thiếu Cloudinary, tua video tĩnh, các luồng Preview còn thiếu và bản quyền/chuyên môn nội dung còn mở. Giữ nhánh riêng, chưa merge, push, tạo tag hoặc triển khai.
