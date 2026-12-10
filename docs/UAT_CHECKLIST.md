# Kịch bản Kiểm thử Nghiệm thu (UAT Checklist) – LANGSON CONNECT (`feat/final-integration`)

Tài liệu này dùng cho nhóm phát triển (Như, Tú, Hà Anh) và người nghiệm thu kiểm tra toàn bộ **27 yêu cầu** (`H01–H04`, `K01–K06`, `N01–N05`, `C01–C06`, `G01`, `T01–T05`) trên môi trường **Preview trực tuyến** trước khi phê duyệt đưa lên Production.

- **URL Preview chính thức cho UAT**: `https://feat-final-integration.langson-connect.pages.dev` *(lưu ý: không dùng URL nhánh cũ như `feat-ui-polish-v3` để nghiệm thu vì cùng trỏ về D1 Preview mới nhưng thiếu các tệp ảnh tĩnh `/assets/explore/*` mới)*
- **Thiết bị khuyến nghị**: 1 máy tính (màn hình rộng `>= 1280px`) và 1 điện thoại (hoặc chế độ Responsive `390px`).
- **Quy ước đánh dấu**: `[x]` Đạt | `[ ]` Chưa đạt / Chờ bổ sung tài nguyên | Ghi chú lỗi cụ thể (ảnh chụp màn hình + bước tái hiện) ở cột Ghi chú.

---

## Phần 1 – Học tập & Kỹ năng số (`H01–H04`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **H01** | Hướng dẫn 7 ứng dụng (CapCut, Canva, Gemini, ChatGPT, TikTok, Facebook, YouTube) | Vào `#/digital`, mở từng ứng dụng (VD: `#/digital?item=capcut`) và hoàn thành 3 câu hỏi kiểm tra cuối bài | Đủ 7 công cụ, 7 logo, **47 ảnh minh họa (40 bước)**, mục tiêu bài học, bài tập thực hành, 3 câu hỏi kiểm tra kèm giải thích và badge **Đã hoàn thành** | `[ ]` | Đã hoàn thiện H04 |
| **H02** | Nâng cao năng lực số & an toàn mạng | Vào `#/digital`, mở phần **Cẩm nang An toàn số** (tránh lừa đảo, bảo mật 2 lớp, ứng xử văn minh) | Hiển thị đầy đủ nội dung an toàn số, dễ đọc trên cả desktop và mobile | `[ ]` | |
| **H03** | Trò chơi ôn luyện tương tác (Trắc nghiệm, Ghép cặp, Lật thẻ) | Vào `#/games`, chơi thử Quiz văn hóa/ngôn ngữ, ghép cặp từ vựng Tày–Nùng–Dao, lật thẻ ghi nhớ | Chấm điểm chính xác, có phản hồi đúng/sai ngay, chạy mượt không cần đăng nhập | `[ ]` | |
| **H04** | Trợ lý Xứ Lạng (hỏi đáp & gợi ý lịch trình) | Mở nút **Trợ lý Xứ Lạng**, hỏi `"Gợi ý lịch trình 1 ngày ở Lạng Sơn"` và `"Phở chua là gì?"` | Trả lời dựa trên dữ liệu đã công bố trong D1 kèm trích dẫn nguồn, không bịa đặt | `[ ]` | |

---

## Phần 2 – Khám phá Lạng Sơn (`K01–K06`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **K01** | Danh mục Du lịch, Ẩm thực, Trang phục, Lễ hội, Lịch sử | Vào `#/explore`, lọc theo từng tab Địa điểm / Ẩm thực / Trang phục / Lễ hội / Lịch sử | Hiển thị đủ **54 mục** nội dung từ D1 (`15 + 18 + 4 + 14 + 3`) kèm **5 album cùng chủ thể**, lọc nhanh và chính xác | `[ ]` | |
| **K02** | Chi tiết nội dung & ảnh minh họa | Mở từng thẻ trong `#/explore` | Nội dung tiếng Việt chuẩn dấu; **54/54 mục đã đủ ảnh thật** (gồm `vit-quay` với ghi công tác giả Hoangvanjidan, CC BY-SA 4.0) | `[ ]` | Đã bổ sung đủ 54/54 ảnh |
| **K03** | Đánh giá 1–5 sao và bình luận địa điểm/món ăn | Đăng nhập, mở 1 địa điểm (VD: Đỉnh Mẫu Sơn), gửi đánh giá 5 sao kèm nhận xét | Lưu vào D1, cập nhật điểm trung bình và số lượt đánh giá; không đăng nhập chỉ xem được | `[ ]` | |
| **K04** | Chức năng tìm kiếm tổng hợp | Nhập từ khóa (VD: `"Mẫu Sơn"`, `"CapCut"`, `"Slíp"`) tại thanh tìm kiếm toàn trang | Trả về kết quả gộp từ Khám phá, Kỹ năng số và Từ điển; bấm vào mở đúng trang chi tiết | `[ ]` | |
| **K05** | Gợi ý khám phá & liên kết nhanh | Kiểm tra trang chủ `#/` và các nút điều hướng nhanh sang Khám phá / Thư viện / Trò chơi | Điều hướng mượt, không có đường dẫn hỏng (404) | `[ ]` | |
| **K06** | Bản đồ / chỉ đường địa điểm | Mở chi tiết địa điểm trong `#/explore`, kiểm tra thông tin vị trí và liên kết chỉ đường | Hiển thị địa chỉ/khu vực rõ ràng, mở được liên kết bản đồ | `[ ]` | |

---

## Phần 3 – Ngôn ngữ & Dịch thuật (`N01–N05`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **N01** | Từ điển Tày – Nùng – Dao | Vào `#/library`, lọc theo tiếng Tày / Nùng / Dao, tìm từ và xem phiên âm/nghĩa | Hiển thị 58 từ duy nhất trong D1 (60 dòng JSON gốc) với đúng dấu thanh/dấu tiếng dân tộc (nhóm cần rà 2 mục trùng `Nùng: mỏ`, `Dao: mài` và trạng thái `verified=0`) | `[ ]` | Xác nhận 2 từ trùng |
| **N02** | Thẻ ghi nhớ (Flashcard) & phát âm TTS | Trong `#/library`, lật thẻ Flashcard và bấm nút Nghe phát âm | Thẻ lật mượt; nút phát âm gọi Web Speech API (hoặc báo rõ nếu trình duyệt không hỗ trợ giọng) | `[ ]` | |
| **N03** | Dịch văn bản đa ngôn ngữ (Việt/Anh/Trung/Nhật/Hàn/Pháp/Thái/Đức/Tây Ban Nha) | Vào khu vực **Dịch thuật** tại `#/library?mode=translation`, chọn rõ ngôn ngữ nguồn & đích, nhập câu và bấm Dịch, sau đó thử nút **⇄ Đảo chiều** | Trả bản dịch thực qua **Cloudflare Workers AI (`@cf/meta/m2m100-1.2b`)**, đảo chiều mượt, không có tùy chọn Tự động nhận diện và chặn dịch tiếng Tày/Nùng/Dao | `[ ]` | Đã chạy thật trên Preview |
| **N04** | Nhập liệu bằng giọng nói (STT) | Bấm nút micro trong khung Dịch thuật trên trình duyệt hỗ trợ (Chrome/Edge) | Ghi nhận giọng nói đưa vào ô nhập liệu, hoặc báo rõ nếu trình duyệt chưa hỗ trợ | `[ ]` | |
| **N05** | Dịch tệp tài liệu (PDF, DOCX, TXT) & Quét chữ từ ảnh (OCR) | Tải thử 1 tệp `.txt` / `.docx` / `.pdf` hoặc 1 ảnh chứa chữ vào khung Dịch thuật | Trích xuất văn bản thành công trên trình duyệt trước khi gửi dịch; báo lỗi rõ nếu tệp vượt giới hạn | `[ ]` | |

---

## Phần 4 – Cộng đồng & Kết nối (`C01–C06`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **C01** | Xem và đăng bài cộng đồng | Chưa đăng nhập: xem được bài đã duyệt tại `#/community`. Đã đăng nhập: tạo bài mới | Bài mới lưu vào D1 (theo quy trình duyệt), không cho người chưa đăng nhập đăng bài | `[ ]` | |
| **C02** | Tương tác Thích & Bình luận | Bấm Thích và gửi bình luận trên 1 bài viết đã duyệt | Tăng/giảm lượt thích và hiển thị bình luận ngay, lưu bền vững sau khi F5 | `[ ]` | |
| **C03** | Đính kèm ảnh/video vào bài viết | Thử chọn tệp ảnh/video khi đăng bài cộng đồng | Khi chưa gắn 3 secret **Cloudinary Free** (hoặc bật R2) trên Preview: báo rõ trạng thái dịch vụ lưu trữ media chưa kích hoạt (`503`, không treo trang) | `[ ]` | Chờ gắn 3 secret Cloudinary Free |
| **C04** | Báo cáo nội dung vi phạm | Bấm nút **Báo cáo** trên 1 bài viết hoặc bình luận, nhập lý do và gửi | Gửi thành công, hiện trong hàng đợi kiểm duyệt của Admin | `[ ]` | |
| **C05** | Kết bạn & Quản lý danh sách bạn bè | Vào `#/friends`, tìm thành viên, gửi lời mời kết bạn, chấp nhận / hủy / chặn | Trạng thái lời mời cập nhật đúng; tài khoản bị chặn không thể tương tác | `[ ]` | |
| **C06** | Nhắn tin trực tiếp (Danh sách mời dùng thử Preview) | Admin cấp quyền thử nhắn tin cho 2 tài khoản đã kết bạn tại `#/admin` → **Tài khoản & Vai trò** → **Thử nhắn tin**, sau đó kiểm thử gửi/nhận/chặn/báo cáo tại `#/messages` | Tài khoản chưa được mời thấy thông báo ngắn gọn; 2 tài khoản đã được mời và kết bạn nhắn tin mượt trên desktop/mobile, có số tin chưa đọc, chặn và báo cáo | `[ ]` | Xác nhận danh sách tài khoản nhóm |

---

## Phần 5 – Trò chơi dân gian & Tương tác (`G01`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **G01** | Kho trò chơi văn hóa & dân gian | Vào `#/games`, chơi thử Flashcard, Đoán địa danh, Đố vui văn hóa, Đoán trang phục và tab **Trò Chơi Dân Gian** (thử tài Ném còn) | Cả 5 phân hệ chạy mượt trên mobile & desktop; 3 thẻ Lày cỏ/Đánh yến/Ném còn hiển thị rõ trạng thái chờ nhóm xác minh luật chơi (xem [CONTENT_VERIFICATION_CHECKLIST.md](CONTENT_VERIFICATION_CHECKLIST.md)) | `[ ]` | Chờ xác minh luật chơi dân gian |

---

## Phần 6 – Tài khoản, Bảo mật & Quản trị (`T01–T05`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **T01** | Đăng ký, Đăng nhập, Đăng xuất & Đổi mật khẩu | Vào `#/account`, đăng ký tài khoản mới, đăng xuất, đăng nhập lại và đổi mật khẩu | Session cookie `HttpOnly` hoạt động ổn định, mật khẩu cũ không đăng nhập được sau khi đổi | `[ ]` | |
| **T02** | Hồ sơ cá nhân & Ảnh đại diện Việt Nam | Trong `#/account`, cập nhật tên hiển thị, tiểu sử và chọn 1 trong 6 ảnh đại diện mẫu (Nón lá, Áo dài, Cờ Việt Nam) | Lưu vào D1, ảnh đại diện hiển thị đúng trên hồ sơ và bài đăng | `[ ]` | |
| **T03** | Phân quyền Quản trị (Admin / Moderator / Editor) | Đăng nhập bằng tài khoản thường truy cập `#/admin` → bị chặn. Đăng nhập bằng tài khoản Admin → vào được | Kiểm tra quyền ở cả frontend và API server (`403 Forbidden` với tài khoản thường) | `[ ]` | |
| **T04** | Quản trị nội dung CMS & Kiểm duyệt | Vào `#/admin`, thêm/sửa 1 mục Khám phá hoặc Từ điển, duyệt 1 bài viết cộng đồng và xử lý 1 báo cáo | Thay đổi trong Admin phản ánh ngay lên trang công khai sau khi tải lại | `[ ]` | |
| **T05** | Giao diện đáp ứng (Responsive), Khả năng truy cập & Nhật ký kiểm toán | Kiểm tra trên màn hình `390px` (không tràn ngang), kiểm tra `Audit Logs` trong `#/admin` | Không tràn bố cục ngang, chữ dễ đọc, mọi hành động quản trị đều ghi lại trong `admin_audit_logs` | `[ ]` | |

---

## Nội dung chờ nhóm học sinh xác minh trước khi mở Production

1. **54 mục Khám phá (`status: pending_review`)**: Đặc biệt 31 mục mở rộng từ ZIP gốc hiện có mô tả tóm tắt và ghi chú chờ nhóm bổ sung địa chỉ cụ thể, lịch lễ hội, tư liệu chi tiết; 2 mục `vit-quay` và `hat-then` đang thiếu ảnh thật đúng chủ thể (`image: null`); 4 ảnh mã UUID trong ZIP gốc chưa rõ địa danh nên chưa đưa lên công khai.
2. **Từ điển Tày – Nùng – Dao (`verified = 0`)**: 58 từ duy nhất (60 dòng gốc) cần người bản địa xác nhận dấu/nghĩa, bổ sung audio phát âm và xử lý 2 mục trùng (`Nùng: mỏ`, `Dao: mài`).
3. **Trò chơi dân gian & Cẩm nang an toàn**: Cần nhóm duyệt luật chơi dân gian (Lày cỏ, Đánh yến, Ném còn) và danh bạ hỗ trợ địa phương cấp xã/huyện.

## Xác nhận Nghiệm thu của Nhóm

- **Người kiểm thử**: __________________________  |  **Ngày kiểm thử**: ____ / ____ / 2026
- **Quyết định**: `[ ]` Đạt yêu cầu mở Production  |  `[ ]` Cần chỉnh sửa theo danh sách ghi chú kèm theo


---

## Phần 7 – Kiểm thử Nghiệm thu Nâng cấp X-LEARN V1.1 (`feat/xlearn-v1.1`)

- **URL Preview X-LEARN V1.1**: `https://feat-xlearn-v1-1.langson-connect.pages.dev`

| Mã | Hạng mục kiểm thử V1.1 | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **XL-01** | Nhận diện **X-LEARN** & Điều hướng 7+1 mục | Mở `#/`, kiểm tra logo, favicon, title, header, footer, `#/account`, `#/admin` | Hiển thị đúng tên **X-LEARN**, khẩu hiệu *Tri thức dẫn lối – Kết nối Xứ Lạng*, giữ *Lạng Sơn Học tập suốt đời*, 7 mục menu + Quản trị (staff), 6 thẻ chuyên mục trang chủ | `[ ]` | |
| **XL-02** | Chuyên mục **Học tập sinh kế** (4 lĩnh vực, 16 bài, 16 ảnh) | Mở `#/livelihood`, chuyển qua 4 lĩnh vực (Chăn nuôi, Trồng trọt, Lâm nghiệp, Thủy sản) và mở chi tiết từng bài | Đủ 4 bài tổng quan + 12 ví dụ; 16 ảnh hiển thị sạch; Ốc hương có cảnh báo thủy sản nước mặn rõ ràng; bài chưa có video không báo thiếu video | `[ ]` | |
| **XL-03** | Phát 5 video HTML5 Sinh kế | Mở Nuôi dê, Nuôi lợn, Nuôi thỏ, Cá chép, Cá trắm → nhấn phát, tua, chỉnh âm lượng, toàn màn hình trên desktop & mobile | Cả 5 video phát mượt, có poster thumbnail, không autoplay, tua nhanh được (`faststart`) | `[ ]` | |
| **XL-04** | Giao lưu 21 hội thoại 3 ngôn ngữ (Việt – Anh – Trung + Pinyin) | Mở `#/library?mode=phrases`, kiểm tra đủ 5 chủ đề và 21 cặp câu, bấm nút nghe phát âm VI/EN/ZH | Đủ 21 cặp, Lạng Sơn thống nhất `谅山`, có Pinyin, từ điển Tày–Nùng–Dao & Dịch thuật không bị ảnh hưởng | `[ ]` | |
| **XL-05** | Mở rộng Công nghệ số lên 9 ứng dụng (+NotebookLM & Claude AI) | Mở `#/digital?section=ai`, mở NotebookLM và Claude AI | Đủ 9 ứng dụng; không lộ email/SĐT/tên cá nhân trong ảnh; Claude AI hiển thị rõ cảnh báo quy định 18+ của Anthropic | `[ ]` | |
| **XL-06** | Hub **Kết nối cộng đồng** tích hợp | Mở `#/community`, kiểm tra bố cục 3 cột desktop / tab mobile; kiểm tra tương thích ngược `#/friends` và `#/messages` | Gộp Bảng tin, Trợ lý AI, Kết bạn, Nhắn tin riêng (không cần admin cấp quyền), Đánh giá & An toàn số; không có số liệu giả; không tràn ngang trên 360/390px | `[ ]` | |
| **XL-07** | CMS Sinh kế & Hội thoại + Trợ lý Xứ Lạng | Đăng nhập Admin/Editor vào `#/admin` → tab *Học tập sinh kế* & *Hội thoại 3 ngôn ngữ*; hỏi Trợ lý Xứ Lạng về nuôi dê / cây hồi | Sửa tách biệt `xuất bản` và `xác minh chuyên môn`; Trợ lý trả lời đúng kèm link `#/livelihood?...` | `[ ]` | |
