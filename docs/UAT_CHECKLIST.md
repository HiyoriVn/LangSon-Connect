# Kịch bản Kiểm thử Nghiệm thu (UAT Checklist) – LANGSON CONNECT (`v1.0.0-rc.2`)

Tài liệu này dùng cho nhóm phát triển (Như, Tú, Hà Anh) và người nghiệm thu kiểm tra toàn bộ **27 yêu cầu** (`H01–H04`, `K01–K06`, `N01–N05`, `C01–C06`, `G01`, `T01–T05`) trên môi trường **Preview trực tuyến** trước khi phê duyệt đưa lên Production.

- **URL Preview**: `https://feat-release-candidate.langson-connect.pages.dev`
- **Thiết bị khuyến nghị**: 1 máy tính (màn hình rộng `>= 1280px`) và 1 điện thoại (hoặc chế độ Responsive `390px`).
- **Quy ước đánh dấu**: `[x]` Đạt | `[ ]` Chưa đạt / Chờ bổ sung tài nguyên | Ghi chú lỗi cụ thể (ảnh chụp màn hình + bước tái hiện) ở cột Ghi chú.

---

## Phần 1 – Học tập & Kỹ năng số (`H01–H04`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **H01** | Hướng dẫn 7 ứng dụng (CapCut, Canva, Gemini, ChatGPT, TikTok, Facebook, YouTube) | Vào `#/digital`, kiểm tra 7 thẻ ứng dụng có logo rõ nét; mở từng ứng dụng (VD: `#/digital?item=capcut`) và xem từng bước | Đủ 7 công cụ, hiển thị logo + 21 ảnh minh họa thật theo từng bước từ tài liệu gốc, không vỡ ảnh | `[ ]` | |
| **H02** | Nâng cao năng lực số & an toàn mạng | Vào `#/digital`, mở phần **Cẩm nang An toàn số** (tránh lừa đảo, bảo mật 2 lớp, ứng xử văn minh) | Hiển thị đầy đủ nội dung an toàn số, dễ đọc trên cả desktop và mobile | `[ ]` | |
| **H03** | Trò chơi ôn luyện tương tác (Trắc nghiệm, Ghép cặp, Lật thẻ) | Vào `#/games`, chơi thử Quiz văn hóa/ngôn ngữ, ghép cặp từ vựng Tày–Nùng–Dao, lật thẻ ghi nhớ | Chấm điểm chính xác, có phản hồi đúng/sai ngay, chạy mượt không cần đăng nhập | `[ ]` | |
| **H04** | Trợ lý Xứ Lạng (hỏi đáp & gợi ý lịch trình) | Mở nút **Trợ lý Xứ Lạng**, hỏi `"Gợi ý lịch trình 1 ngày ở Lạng Sơn"` và `"Phở chua là gì?"` | Trả lời dựa trên dữ liệu đã công bố trong D1 kèm trích dẫn nguồn, không bịa đặt | `[ ]` | |

---

## Phần 2 – Khám phá Lạng Sơn (`K01–K06`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **K01** | Danh mục Du lịch, Ẩm thực, Văn hóa – Lễ hội | Vào `#/explore`, lọc theo từng tab Địa danh / Ẩm thực / Lễ hội | Hiển thị đủ 14 mục nội dung từ D1, lọc nhanh và chính xác | `[ ]` | |
| **K02** | Chi tiết nội dung & ảnh minh họa | Mở từng thẻ trong `#/explore` | Nội dung tiếng Việt chuẩn dấu; lưu ý 2 mục `vit-quay` và `hat-then` đang chờ nhóm bổ sung ảnh gốc | `[ ]` | Xác nhận ảnh còn thiếu |
| **K03** | Đánh giá 1–5 sao và bình luận địa điểm/món ăn | Đăng nhập, mở 1 địa điểm (VD: Đỉnh Mẫu Sơn), gửi đánh giá 5 sao kèm nhận xét | Lưu vào D1, cập nhật điểm trung bình và số lượt đánh giá; không đăng nhập chỉ xem được | `[ ]` | |
| **K04** | Chức năng tìm kiếm tổng hợp | Nhập từ khóa (VD: `"Mẫu Sơn"`, `"CapCut"`, `"Slíp"`) tại thanh tìm kiếm toàn trang | Trả về kết quả gộp từ Khám phá, Kỹ năng số và Từ điển; bấm vào mở đúng trang chi tiết | `[ ]` | |
| **K05** | Gợi ý khám phá & liên kết nhanh | Kiểm tra trang chủ `#/` và các nút điều hướng nhanh sang Khám phá / Thư viện / Trò chơi | Điều hướng mượt, không có đường dẫn hỏng (404) | `[ ]` | |
| **K06** | Bản đồ / chỉ đường địa điểm | Mở chi tiết địa điểm trong `#/explore`, kiểm tra thông tin vị trí và liên kết chỉ đường | Hiển thị địa chỉ/khu vực rõ ràng, mở được liên kết bản đồ | `[ ]` | |

---

## Phần 3 – Ngôn ngữ & Dịch thuật (`N01–N05`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **N01** | Từ điển Tày – Nùng – Dao | Vào `#/library`, lọc theo tiếng Tày / Nùng / Dao, tìm từ và xem phiên âm/nghĩa | Hiển thị 44 mục từ với đúng dấu thanh/dấu tiếng dân tộc (nhóm cần rà 2 mục trùng `mỏ`, `mài`) | `[ ]` | Xác nhận 2 từ trùng |
| **N02** | Thẻ ghi nhớ (Flashcard) & phát âm TTS | Trong `#/library`, lật thẻ Flashcard và bấm nút Nghe phát âm | Thẻ lật mượt; nút phát âm gọi Web Speech API (hoặc báo rõ nếu trình duyệt không hỗ trợ giọng) | `[ ]` | |
| **N03** | Dịch văn bản đa ngôn ngữ (Việt/Anh/Trung...) | Vào khu vực **Dịch thuật** tại `#/library`, nhập câu và bấm Dịch | Khi chưa gắn `TRANSLATION_API_KEY`: báo trạng thái **chưa cấu hình** rõ ràng (không giả lập kết quả). Khi đã gắn key: trả bản dịch thực | `[ ]` | Chờ API key nếu bật |
| **N04** | Nhập liệu bằng giọng nói (STT) | Bấm nút micro trong khung Dịch thuật trên trình duyệt hỗ trợ (Chrome/Edge) | Ghi nhận giọng nói đưa vào ô nhập liệu, hoặc báo rõ nếu trình duyệt chưa hỗ trợ | `[ ]` | |
| **N05** | Dịch tệp tài liệu (PDF, DOCX, TXT) & Quét chữ từ ảnh (OCR) | Tải thử 1 tệp `.txt` / `.docx` / `.pdf` hoặc 1 ảnh chứa chữ vào khung Dịch thuật | Trích xuất văn bản thành công trên trình duyệt trước khi gửi dịch; báo lỗi rõ nếu tệp vượt giới hạn | `[ ]` | |

---

## Phần 4 – Cộng đồng & Kết nối (`C01–C06`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **C01** | Xem và đăng bài cộng đồng | Chưa đăng nhập: xem được bài đã duyệt tại `#/community`. Đã đăng nhập: tạo bài mới | Bài mới lưu vào D1 (theo quy trình duyệt), không cho người chưa đăng nhập đăng bài | `[ ]` | |
| **C02** | Tương tác Thích & Bình luận | Bấm Thích và gửi bình luận trên 1 bài viết đã duyệt | Tăng/giảm lượt thích và hiển thị bình luận ngay, lưu bền vững sau khi F5 | `[ ]` | |
| **C03** | Đính kèm ảnh/video vào bài viết | Thử chọn tệp ảnh/video khi đăng bài cộng đồng | Khi R2 chưa bật trên Preview: báo rõ trạng thái dịch vụ lưu trữ media chưa kích hoạt (không treo trang) | `[ ]` | Chờ bật Cloudflare R2 |
| **C04** | Báo cáo nội dung vi phạm | Bấm nút **Báo cáo** trên 1 bài viết hoặc bình luận, nhập lý do và gửi | Gửi thành công, hiện trong hàng đợi kiểm duyệt của Admin | `[ ]` | |
| **C05** | Kết bạn & Quản lý danh sách bạn bè | Vào `#/friends`, tìm thành viên, gửi lời mời kết bạn, chấp nhận / hủy / chặn | Trạng thái lời mời cập nhật đúng; tài khoản bị chặn không thể tương tác | `[ ]` | |
| **C06** | Nhắn tin trực tiếp (An toàn cho người dùng <18 tuổi) | Kiểm tra tab Nhắn tin trong `#/friends` | Đang tắt có chủ đích (`MESSAGING_ENABLED=false`) kèm thông báo lý do an toàn; chỉ mở khi nhóm chốt quy trình giám sát | `[ ]` | Chốt chính sách an toàn |

---

## Phần 5 – Trò chơi dân gian & Tương tác (`G01`)

| Mã | Hạng mục kiểm thử | Bước thực hiện trên Preview | Kết quả mong đợi | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **G01** | Kho trò chơi văn hóa & dân gian | Vào `#/games`, kiểm tra danh sách trò chơi tương tác hiện có | Chơi được 3 trò chơi tương tác (Quiz, Ghép cặp, Lật thẻ); phần luật chơi dân gian (Lày cỏ, Đánh yến, Ném còn) cần nhóm duyệt nội dung bổ sung | `[ ]` | Bổ sung luật chơi dân gian |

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

## Xác nhận Nghiệm thu của Nhóm

- **Người kiểm thử**: __________________________  |  **Ngày kiểm thử**: ____ / ____ / 2026
- **Quyết định**: `[ ]` Đạt yêu cầu mở Production  |  `[ ]` Cần chỉnh sửa theo danh sách ghi chú kèm theo
