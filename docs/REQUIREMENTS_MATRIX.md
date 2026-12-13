# Ma trận đối chiếu yêu cầu (REQUIREMENTS_MATRIX)

**Kết quả hiện hành:** các mục bên dưới mô tả phạm vi triển khai theo lịch sử. Xem [ma trận kết quả kiểm thử ngày 13/12/2026](PRODUCTION_TEST_MATRIX.md) để đối chiếu thực tế.

Đối chiếu chính xác **27 mã yêu cầu** (`H01–H04`: 4, `K01–K06`: 6, `N01–N05`: 5, `C01–C06`: 6, `G01`: 1, `T01–T05`: 5) theo [docs/REQUIREMENTS.md](REQUIREMENTS.md) tại bản phát hành **X-LEARN V1.1 Final Production** (`https://x-learn-chz.pages.dev`, ngày 13/12/2026).

## Tổng hợp chính xác (27 / 27 mã yêu cầu)

| Trạng thái đáp ứng | Số lượng | Danh sách mã (không trùng, không sót) |
| --- | --- | --- |
| **Đầy đủ** | **18** | `H01`, `H02`, `H03`, `H04`, `K01`, `K02`, `K03`, `K05`, `K06`, `N01`, `N04`, `N05`, `C06`, `T01`, `T02`, `T03`, `T04`, `T05` |
| **Một phần** | **8** | `K04`, `N02`, `N03`, `C01`, `C02`, `C03`, `C04`, `G01` |
| **Chờ cấu hình** | **0** | *(không có)* |
| **Chờ xác nhận** | **1** | `C05` |
| **Chưa làm** | **0** | *(không có)* |
| **Tổng cộng** | **27** | `18 + 8 + 0 + 1 + 0 = 27` |

> [!NOTE]
> Cột **Nghiệm thu nhóm** hiện ghi `Chờ nghiệm thu` cho toàn bộ 27 mã vì bản Release Candidate chưa được nhóm (Như, Tú, Hà Anh) ký nghiệm thu chính thức trên URL Preview. Không đánh đồng “đã lập trình / kiểm thử kỹ thuật” với “đã nghiệm thu”.

## Bảng chi tiết 27 mã yêu cầu

| # | Mã | Yêu cầu gốc | Trang & API | Lập trình | Test local | Online Preview | Đáp ứng yêu cầu | Nghiệm thu nhóm | Ghi chú / Việc cần bổ sung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **H01** | Hướng dẫn Canva, CapCut, TikTok, Facebook, Gemini, ChatGPT, YouTube (+ mở rộng V1.1: NotebookLM, Claude AI) | `#/digital`, `/api/content`, `/api/admin/content/lessons` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Mở rộng từ 7 → **9 công cụ** (bổ sung **NotebookLM** & **Claude AI** trong nhóm Làm chủ AI, tổng 9 logo SVG + 57 ảnh hướng dẫn; đã che PII trên `youtube-4.jpg`, `notebooklm-step-3/4.jpg`, `claude-step-5/6.jpg` và ghi rõ yêu cầu 18+ cho Claude AI). |
| 2 | **H02** | Dạy viết bài địa danh, văn hóa, ẩm thực & chia sẻ đúng cách | `#/digital?item=viet-bai-gioi-thieu` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Đủ 3 bước viết, kiểm chứng nguồn ảnh và soát lại. |
| 3 | **H03** | Dạy bảo mật tài khoản, nhận diện link giả mạo, phòng lừa đảo | `#/digital?section=safety`, `/api/assistant/chat` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Đủ 4 chủ đề An toàn số + tích hợp Trợ lý Xứ Lạng. |
| 4 | **H04** | Bài học theo bước, mục tiêu, thực hành, câu hỏi ngắn, logo & ảnh bước | `#/digital`, `/api/admin/content/lessons` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Đủ mục tiêu bài học, 40 bước tuần tự (47 ảnh + 7 logo), bài tập thực hành, 21 câu hỏi kiểm tra kèm giải thích, trạng thái hoàn thành thực tế và quản lý quiz trong `#/admin`. |
| 5 | **K01** | Địa điểm du lịch có ảnh, mô tả, vị trí, trải nghiệm, đánh giá 1–5 sao | `#/explore?category=places`, `/api/reviews` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Mở rộng từ 8 → **15 địa điểm** từ ZIP gốc kèm album ảnh & Lightbox, bản đồ, đánh giá 1–5 sao D1. |
| 6 | **K02** | Món ăn truyền thống có ảnh thực tế, đánh giá 1–5 sao theo món | `#/explore?category=food`, `/api/reviews` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Mở rộng từ 6 → **18 món ăn/đặc sản** (**18/18 đủ ảnh**, gồm `vit-quay` dùng ảnh Vịt quay Thất Khê của tác giả Hoangvanjidan, Wikimedia Commons, CC BY-SA 4.0). |
| 7 | **K03** | Trang phục dân tộc có ảnh minh họa & thông tin đặc trưng | `#/explore?category=costume` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Mở rộng 3 → **4 dân tộc** (Tày 2 ảnh, Nùng 6 ảnh, Dao 3 ảnh, Mông 2 ảnh — đủ 13/13 ảnh ZIP theo album). |
| 8 | **K04** | Lễ hội có hình, tên, ý nghĩa, địa điểm, thời gian kiểm chứng | `#/explore?category=festival` | Có | Có | Có | **Một phần** | Chờ nghiệm thu | Mở rộng 4 → **14 lễ hội** (14/14 đã có ảnh, gồm `hat-then` dùng `/assets/explore/festivals/dan-tinh-lang-son.jpg` + nguồn UNESCO); chờ nhóm xác minh biên tập trong CMS. |
| 9 | **K05** | Lịch sử, văn hóa, phong tục, di sản có ảnh minh họa | `#/explore?category=history` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Mở rộng 2 → **3 chuyên đề** (thêm Khởi nghĩa Bắc Sơn & Kháng chiến chống Pháp). |
| 10 | **K06** | Tìm địa danh theo khu vực, chủ đề & liên kết chỉ đường | `#/explore` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Có lọc khu vực, tìm không dấu và liên kết Google Maps. |
| 11 | **N01** | Dịch văn bản đa ngôn ngữ, thêm ảnh & tệp tải lên | `#/library?mode=translation`, `/api/translation/*` | Có | Có | Có (Workers AI live) | **Đầy đủ** | Chờ nghiệm thu | **Đã chạy thật trên Preview** bằng **Cloudflare Workers AI (`@cf/meta/m2m100-1.2b`)** cho 9 ngôn ngữ (`vi, en, zh, fr, ja, ko, th, de, es`), có **Glossary bảo vệ tên riêng địa danh Lạng Sơn** (0 lỗi placeholder), chia đoạn văn bản dài, OCR/PDF/DOCX/TXT, lưu ý độ chính xác & riêng tư, quota `4.000 Neurons/ngày`. |
| 12 | **N02** | Nhập giọng nói & nghe văn bản gốc/bản dịch hai chiều | `#/library?mode=translation` | Có | Có | Có (tùy thiết bị) | **Một phần** | Chờ nghiệm thu | Web Speech API có thông báo rõ khi thiết bị không hỗ trợ. |
| 13 | **N03** | Từ điển Tày, Nùng, Dao (20 từ/tiếng, nghĩa, ví dụ, audio xác thực) | `#/library`, `/api/content`, `/api/admin/content/dictionary` | Có | Có | Có | **Một phần** | Chờ nghiệm thu | 60 dòng JSON nhưng 2 từ trùng (`Nùng: mỏ`, `Dao: mài`) -> 58 từ D1; chưa có audio xác thực. |
| 14 | **N04** | Hội thoại cho khách nước ngoài | `#/library?mode=phrases`, `/api/admin/content/phrases` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Nâng cấp V1.1: **5 chủ đề, 21 cặp hội thoại 3 ngôn ngữ (Việt – Anh – Trung giản thể + Pinyin)**, thống nhất địa danh Lạng Sơn là `谅山`, tích hợp Web Speech API phát âm và quản trị CMS. |
| 15 | **N05** | Thẻ lật và ôn tập theo dữ liệu từ vựng thật | `#/games` (Flashcard) | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Đọc trực tiếp từ D1 `/api/content`. |
| 16 | **C01** | Trợ lý AI hỏi đáp ưu tiên nguồn, trả lời rõ khi thiếu thông tin | `#/community`, `POST /api/assistant/chat` | Có | Có | Có | **Một phần** | Chờ nghiệm thu | **Trợ lý Xứ Lạng** tra cứu D1 kèm nguồn nội bộ, đã vượt qua bộ đánh giá 11 hạng mục (gồm prompt injection, câu hỏi ngoài dữ liệu, an toàn học sinh); giữ `ASSISTANT_AI_SYNTHESIS_ENABLED=false` mặc định. |
| 17 | **C02** | Diễn đàn đặt câu hỏi, đăng bài, bình luận, hỗ trợ ảnh/video | `#/community`, `/api/community/*`, `/api/media/*` | Có | Có (R2 + Cloudinary mock) | Một phần (chờ secret Cloudinary) | **Một phần** | Chờ nghiệm thu | Đã chuyển kiến trúc sang `MediaStorageProvider` hỗ trợ **Cloudinary Free** (không cần thẻ thanh toán) & giữ R2 fallback; chờ đặt 3 secret `CLOUDINARY_*`. |
| 18 | **C03** | Đánh giá 1–5 sao kèm bình luận, ảnh & video | `#/explore`, `/api/reviews`, `/api/media/*` | Có | Có (R2 + Cloudinary mock) | Một phần (chờ secret Cloudinary) | **Một phần** | Chờ nghiệm thu | 1–5 sao & nhận xét D1 chạy online; đính kèm media chờ đặt 3 secret `CLOUDINARY_*`. |
| 19 | **C04** | Cẩm nang an toàn (bị lạc, hỗ trợ, thời tiết, đi lại) kiểm chứng | `#/community`, `GET /api/weather` | Có | Có | Có | **Một phần** | Chờ nghiệm thu | Đã có thời tiết thực Open-Meteo + tổng đài 113/114/115 + an toàn số; chờ danh bạ địa phương cấp xã/huyện. |
| 20 | **C05** | Kết bạn, nhắn tin (tích hợp V1.1 vào Kết nối cộng đồng) | `#/community` (`#/friends`, `#/messages` tương thích ngược), `/api/friends/*`, `/api/messages/*` | Có | Có | Có (mở trực tiếp không cần admin cấp quyền) | **Đầy đủ** | Chờ nghiệm thu | Tích hợp vào hub **Kết nối cộng đồng** 3 cột desktop / tab mobile; giữ kết bạn hai chiều, nhắn tin riêng không cần allowlist, chặn, báo cáo, rate limit và tương thích ngược route cũ. |
| 21 | **C06** | Báo cáo nội dung, ẩn/xóa & quản trị tài khoản | `#/admin`, `/api/reports`, `/api/admin/*` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Đủ báo cáo, kiểm duyệt, ẩn nội dung + media, khóa tài khoản, báo cáo tin nhắn có audit log. |
| 22 | **G01** | Flashcard, đoán địa danh, đoán trang phục, quiz văn hóa, trò chơi dân gian | `#/games` | Có (4/5 + động cơ Ném còn) | Có | Có | **Một phần** | Chờ nghiệm thu | Đủ 4 trò chơi học tập + động cơ tương tác Ném còn tối ưu mobile & 3 thẻ Lày cỏ/Đánh yến/Ném còn; luật chơi dân gian chi tiết chờ nhóm học sinh xác minh nguồn trước khi xuất bản. |
| 23 | **T01** | Tài khoản SĐT, username duy nhất, mật khẩu riêng; đăng nhập để tương tác | `#/account`, `/api/auth/*` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | PBKDF2-100k, cookie `HttpOnly + Secure + SameSite=Lax`, CSRF, rate limit. (SMS OTP không bắt buộc trong yêu cầu gốc; không dùng SĐT chưa xác minh để khôi phục mật khẩu.) |
| 24 | **T02** | Hồ sơ, avatar, thông báo bài viết, lời mời kết bạn, tin nhắn | `#/account`, `#/community`, `/api/profile`, `/api/notifications` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Hồ sơ, chọn nhanh 6 avatar mẫu Việt Nam từ tài liệu gốc hoặc tải ảnh, thông báo kiểm duyệt/thích/bình luận/kết bạn & badge tin chưa đọc. |
| 25 | **T03** | Tìm kiếm bài học, địa điểm, công cụ; thời tiết có nguồn & thời điểm cập nhật | `#/search`, `#/explore`, `GET /api/weather` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Tìm kiếm không dấu từ D1 + thời tiết thực tế TP. Lạng Sơn từ Open-Meteo kèm nguồn và giờ cập nhật. |
| 26 | **T04** | Trang quản trị riêng sửa nội dung (từ điển, ảnh, địa danh, bài học) | `#/admin`, `/api/admin/content/*` | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Bảo vệ RBAC, thêm/sửa/xóa kèm xác nhận xóa, đồng bộ trực tiếp ra trang công khai. |
| 27 | **T05** | Giao diện đáp ứng điện thoại và máy tính | Toàn bộ ứng dụng | Có | Có | Có | **Đầy đủ** | Chờ nghiệm thu | Đã kiểm thử 1440px, 1280px, 768px, 390px, 360px (0 lỗi console, 0 tràn ngang, có skip-link). |

## Hạng mục mở rộng X-LEARN V1.1 (từ `Bản 2.docx` & gói ZIP 34 tài nguyên)

| Mã V1.1 | Hạng mục | Route & API | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- |
| **V1.1-BR** | Nhận diện thương hiệu **X-LEARN** (*Tri thức dẫn lối – Kết nối Xứ Lạng*), logo mới, favicon, thanh điều hướng 7+1 mục & 6 thẻ trang chủ | Toàn ứng dụng, `index.html`, `#/` | **Đầy đủ** | Giữ tên cuộc thi *Lạng Sơn Học tập suốt đời*. |
| **V1.1-SK** | Chuyên mục **Học tập sinh kế**: 4 lĩnh vực (Chăn nuôi & thú y, Trồng trọt & BVTV, Lâm nghiệp, Thủy sản), 4 bài tổng quan + 12 ví dụ, 16 ảnh & 5 video HTML5 | `#/livelihood`, `/api/content`, `/api/admin/content/livelihood`, `migrations/0015_xlearn_v1_1.sql` | **Đầy đủ** | Đã nén `grass-carp.mp4` từ 30,36 MB → 5,42 MB (<25 MiB); gắn cảnh báo nước mặn rõ cho Ốc hương; chuyển liều thuốc thú y/BVTV sang dạng tổng quan + lưu ghi chú kiểm chứng CMS. |
| **V1.1-AI** | Mở rộng Làm chủ AI (+NotebookLM, +Claude AI -> 9 ứng dụng) | `#/digital`, `src/data/guides.json`, `migrations/0015_xlearn_v1_1.sql` | **Đầy đủ** | Đã che toàn bộ PII (email/SĐT/tên) trong 4 ảnh; nêu rõ quy định 18+ của Anthropic cho Claude AI. |
| **V1.1-LX** | Thay toàn bộ Giao lưu bằng 21 cặp hội thoại Việt – Anh – Trung giản thể + Pinyin | `#/library?mode=phrases`, `/api/admin/content/phrases` | **Đầy đủ** | Thống nhất `谅山`, giữ nguyên từ điển Tày–Nùng–Dao & dịch thuật. |
| **V1.1-CM** | Gộp Cộng đồng, Kết bạn, Nhắn tin, Trợ lý AI, Đánh giá & An toàn số vào **Kết nối cộng đồng** | `#/community`, `#/friends`, `#/messages` | **Đầy đủ** | Bố cục 3 cột desktop / tab mobile; không dùng số liệu giả từ ảnh mẫu. |
