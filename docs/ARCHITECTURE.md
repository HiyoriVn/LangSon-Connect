# Kiến trúc

## Hiện tại

| Khu vực | Trách nhiệm |
| --- | --- |
| `src/main.tsx` | Khởi tạo React, khung trang, điều hướng, trang chủ và tìm kiếm (kết nối `ContentProvider`). |
| `src/contentStore.tsx` | `ContentProvider` tải dữ liệu thống nhất từ `/api/content` (D1 là nguồn chính, không fallback khi danh sách rỗng hợp lệ; chỉ fallback JSON tĩnh kèm thông báo khi mất kết nối backend). |
| `src/auth.tsx` | Ngữ cảnh xác thực (`AuthProvider`), giao diện đăng nhập, đăng ký, hồ sơ cá nhân và ảnh đại diện. |
| `src/community.tsx` | Diễn đàn cộng đồng (`#/community`): đăng/sửa/xóa bài viết, bình luận, lượt thích, báo cáo vi phạm, thông báo, trạng thái kiểm duyệt và tích hợp Trợ lý Xứ Lạng. |
| `src/assistant.tsx` | Giao diện **Trợ lý Xứ Lạng** kết nối `/api/assistant/chat`, gợi ý câu hỏi, lưu lịch sử cục bộ, retry và xóa hội thoại. |
| `src/media.tsx` | `MediaUploader` (nén ảnh/xóa EXIF phía client, hiển thị tiến trình, hủy/xóa) và `MediaGallery` (không autoplay video có tiếng). |
| `src/social.tsx` | Trang Bạn bè (`#/friends`: tìm theo username/tên, lời mời, chặn) và Tin nhắn riêng (`#/messages`: D1 + REST, polling 8s dừng khi ẩn tab, khóa bằng `MESSAGING_ENABLED`). |
| `src/reviews.tsx` | Đánh giá công khai 1–5 sao kèm đính kèm media đọc và ghi trực tiếp qua D1 (`/api/reviews`). |
| `src/admin.tsx` | Bảng điều khiển quản trị (`#/admin`) phân quyền theo `admin`, `moderator`, `editor`: thống kê, kiểm duyệt, báo cáo, tài khoản, CMS và audit log. |
| `src/content.ts` | Loại dữ liệu, truy xuất JSON, định tuyến theo hash, chuẩn hóa truy vấn không dấu và lập chỉ mục tìm kiếm. |
| `src/pages.tsx` | Bài học, khám phá (kết nối đánh giá D1), từ điển, hội thoại, flashcard và quiz ảnh. |
| `src/translation.tsx` | Giao diện dịch đa ngôn ngữ (kết nối `/api/translation/config` & `/api/translation/text`), OCR ảnh (`tesseract.js`), trích xuất PDF/DOCX/TXT phía trình duyệt, TTS & STT. |
| `src/weather.tsx` | Thẻ thời tiết thực tế TP. Lạng Sơn gọi `/api/weather` (Open-Meteo) kèm nguồn, giờ cập nhật và trạng thái lỗi. |
| `public/_headers` | Tiêu đề bảo mật Cloudflare Pages (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`) cho tài nguyên tĩnh. |
| `src/style.css` | Giao diện, bố cục đáp ứng và trạng thái tương tác. |
| `src/data/` | Dữ liệu tĩnh ban đầu (cũng là nguồn tạo migration seed lặp lại an toàn `0003_seed_initial_content.sql`). |
| `public/assets/` | Ảnh được giao diện sử dụng. Bộ ảnh tham chiếu gốc nằm ngoài Git. |
| `functions/api/` | Cloudflare Pages Functions: `/api/health`, `/api/auth/*`, `/api/profile/*`, `/api/community/*`, `/api/reviews/*`, `/api/media/*`, `/api/friends/*`, `/api/messages/*`, `/api/reports`, `/api/notifications`, `/api/content`, `/api/assistant/chat`, `/api/translation/*`, `/api/admin/*`. |
| `functions/_lib/` | Tiện ích máy chủ: `crypto.ts`, `http.ts`, `validation.ts`, `rateLimit.ts`, `quota.ts` (quota ký tự nguyên tử), `media.ts` (kiểm tra magic bytes R2), `social.ts`, `assistant.ts`, `translation.ts`. |
| `migrations/` | Migration SQL có đánh phiên bản cho Cloudflare D1 (`0001`–`0006`, bổ sung `gallery_json`, `source` và 29 mục Khám phá mới). |

Điều hướng hash phục vụ được từ một `index.html`. Đánh giá 1–5 sao đã chuyển hoàn toàn từ `localStorage` sang D1 (`/api/reviews`), mỗi tài khoản chỉ giữ 1 đánh giá/mục (có thể cập nhật). Nội dung cộng đồng của thành viên mới mặc định ở trạng thái `pending` để kiểm duyệt viên phê duyệt trước khi hiển thị công khai nhằm bảo vệ người dùng nhỏ tuổi. Xác thực sử dụng cookie `ls_session` (`HttpOnly`, `SameSite=Lax`, tự bật `Secure` trên HTTPS) kết hợp bảng `sessions` lưu hash SHA-256 của token.

### Cấp quyền quản trị viên đầu tiên (không lưu mật khẩu mặc định trong mã nguồn)

Sau khi người quản trị tự đăng ký tài khoản bình thường trên giao diện, cấp quyền `admin` trực tiếp qua Wrangler D1 CLI:

```sh
npx wrangler d1 execute langson-connect-db --remote --command "UPDATE users SET role = 'admin' WHERE username = '<username>';"
```

(Thay `--remote` bằng `--local` khi kiểm thử cục bộ.)

## Hướng tích hợp Cloudflare

1. **Pages** Phục vụ nội dung tĩnh từ `dist/`. Dùng môi trường preview cho kiểm thử với dữ liệu riêng trước khi kết nối production.
2. **Pages Functions** Đặt API trong `functions/api/` tại gốc dự án. Xử lý xác thực, phân quyền, đọc/ghi nội dung, báo cáo và kiểm duyệt phía máy chủ. Đặt API key của dịch và chatbot trong secrets của môi trường tương ứng.
3. **D1** Lưu tài khoản và phiên, nội dung có nguồn, bài đăng, bình luận, sao, báo cáo và nhật ký kiểm duyệt. Dùng migration được version hóa, chỉ mục và ràng buộc duy nhất cho định danh, cùng truy vấn tham số hóa. Xác định chính sách phiên và kiểm tra quyền trên từng endpoint ghi.
4. **Media Storage (`MediaStorageProvider`)**: Lớp trừu tượng `functions/_lib/mediaStorage.ts` hỗ trợ **Cloudinary Free** (`CloudinaryMediaProvider`, ưu tiên khi không bật được R2 vì không cần thẻ thanh toán), **Cloudflare R2** (`R2MediaProvider`, giữ nguyên để chuyển đổi về sau) và `DisabledMediaProvider`. Với Cloudinary, mọi tệp tải lên dùng chữ ký Web Crypto SHA-1 phía máy chủ (`type = "authenticated"`), **không** dùng unsigned upload preset và **không** trả URL Cloudinary trực tiếp về trình duyệt; mọi truy cập `GET/HEAD/Range` đều đi qua `/api/media/[id]` sau khi kiểm tra quyền & trạng thái kiểm duyệt trong D1 (`Cache-Control: private, no-store` cho tệp chưa duyệt). Tài nguyên tĩnh công khai (ảnh du lịch, ẩm thực, lễ hội, bài học) phục vụ 100% dưới dạng static assets trên Cloudflare Pages (`public/assets/`).
5. **Dịch và AI** Functions gọi nhà cung cấp qua cấu hình phía máy chủ. Thống nhất ngôn ngữ, định dạng, giới hạn sử dụng, nguồn trả lời và quy tắc xử lý dữ liệu trước khi cho người dùng gửi nội dung.

Tham khảo [Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/) và [bindings D1, R2 cho Pages](https://developers.cloudflare.com/pages/functions/bindings/).

## Đánh giá Nhà cung cấp AI cho Người dùng Dưới 18 tuổi (Cloudflare Workers AI)

Trong RC.2, nhóm đã đánh giá phương án nâng cấp **Trợ lý Xứ Lạng** từ chế độ truy xuất D1 thuần (`d1-retrieval`) sang kết hợp mô hình ngôn ngữ lớn (LLM) phù hợp cho học sinh:

| Tiêu chí | D1 Retrieval (Mặc định hiện tại) | Cloudflare Workers AI (Phương án đề xuất tương lai) | Gemini Developer API |
| --- | --- | --- | --- |
| **Điều khoản < 18 tuổi** | An toàn 100%, không phụ thuộc bên thứ ba | Chạy mô hình mở (Llama 3.1 / Gemma) trong mạng Cloudflare, không có điều khoản cấm riêng cho ứng dụng giáo dục hướng tới học sinh khi nhà phát triển kiểm soát đầu vào/đầu ra | Điều khoản cấm trực tiếp người dùng dưới 18 tuổi ở một số khu vực/gói tiêu chuẩn |
| **Quyền riêng tư dữ liệu** | Dữ liệu ở nguyên D1 nội bộ | Xử lý nội bộ hạ tầng Cloudflare, không dùng prompt của người dùng để huấn luyện mô hình bên thứ ba | Cần gói doanh nghiệp/Vertex AI để bảo đảm không lưu dữ liệu |
| **Chi phí** | \$0 (miễn phí theo hạn mức D1) | Miễn phí **10.000 Neurons/ngày**; vượt hạn mức tính `~$0,011 / 1.000 Neurons` (cần giới hạn rate limit & quota ngày) | Tính phí theo token hoặc cần gắn billing |
| **Rủi ro bịa đặt (Hallucination)** | **0%** (chỉ trả dữ liệu đã công bố trong D1 kèm trích dẫn nguồn) | Có rủi ro nếu không ép RAG nghiêm ngặt và lọc kiểm duyệt nội dung | Có rủi ro tương tự |

**Quyết định kiến trúc đã triển khai (`feat/final-integration`)**:
- **Dịch đa ngôn ngữ (`WorkersAITranslationProvider`)**: Đã kích hoạt thật trên Preview qua binding `[env.preview.ai]` (`env.AI`) với mô hình mở **`@cf/meta/m2m100-1.2b`** (Meta M2M100, Zero Data Retention, No Training, gói Free 10.000 Neurons/ngày không cần thẻ thanh toán). Áp dụng hạn mức bảo vệ riêng **`WORKERS_AI_DAILY_NEURON_LIMIT = 4000` Neurons/ngày** (40% gói miễn phí), chia đoạn văn bản dài (`<= 420` ký tự/đoạn), không giả lập auto-detect (`autoDetectSupported = false`) và chặn tuyệt đối dịch tiếng Tày/Nùng/Dao.
- **Trợ lý Xứ Lạng**: Giữ **D1 Grounded Retrieval** (`AI_PROVIDER = "d1-retrieval"`) làm mặc định và fallback bắt buộc. Đã xây dựng sẵn lớp tổng hợp Workers AI (`synthesizeGroundedAnswerWithWorkersAI`, chống prompt injection, giới hạn context/output, không gửi PII/draft/admin) nhưng giữ cờ **`ASSISTANT_AI_SYNTHESIS_ENABLED = "false"`** nhằm đảm bảo **0 bịa đặt thông tin lịch sử/địa danh** cho học sinh dưới 18 tuổi cho đến khi nhóm duyệt thử nghiệm có kiểm soát.
