# Kiến trúc

## Hiện tại

| Khu vực | Trách nhiệm |
| --- | --- |
| `src/main.tsx` | Khởi tạo React, khung trang, điều hướng, trang chủ và tìm kiếm. |
| `src/content.ts` | Loại dữ liệu, truy xuất JSON, định tuyến theo hash, chuẩn hóa truy vấn không dấu và lập chỉ mục tìm kiếm. |
| `src/pages.tsx` | Bài học, khám phá, từ điển, hội thoại, chấm sao, flashcard và quiz ảnh. |
| `src/translation.tsx` | Dịch Việt–Anh qua API thiết bị, nhập giọng nói và đọc văn bản theo hỗ trợ của trình duyệt. |
| `src/style.css` | Giao diện, bố cục đáp ứng và trạng thái tương tác. |
| `src/data/` | Dữ liệu tĩnh trong bundle, lấy từ tài liệu và mẫu nhóm cung cấp. |
| `public/assets/` | Ảnh được giao diện sử dụng. Bộ ảnh tham chiếu gốc nằm ngoài Git. |

Điều hướng hash phục vụ được từ một `index.html`. Điểm sao lưu theo mã mục trong `localStorage`. Website hiện chưa có HTTP API riêng, cơ sở dữ liệu, xác thực hoặc quản trị.

## Hướng tích hợp Cloudflare

1. **Pages** Phục vụ nội dung tĩnh từ `dist/`. Dùng môi trường preview cho kiểm thử với dữ liệu riêng trước khi kết nối production.
2. **Pages Functions** Đặt API trong `functions/api/` tại gốc dự án. Xử lý xác thực, phân quyền, đọc/ghi nội dung, báo cáo và kiểm duyệt phía máy chủ. Đặt API key của dịch và chatbot trong secrets của môi trường tương ứng.
3. **D1** Lưu tài khoản và phiên, nội dung có nguồn, bài đăng, bình luận, sao, báo cáo và nhật ký kiểm duyệt. Dùng migration được version hóa, chỉ mục và ràng buộc duy nhất cho định danh, cùng truy vấn tham số hóa. Xác định chính sách phiên và kiểm tra quyền trên từng endpoint ghi.
4. **R2** Lưu ảnh/video. D1 giữ tham chiếu đối tượng, chủ sở hữu và trạng thái kiểm duyệt. Giới hạn loại và dung lượng tệp, cách ly nội dung mới tải lên và cấp quyền đọc theo trạng thái nội dung.
5. **Dịch và AI** Functions gọi nhà cung cấp qua cấu hình phía máy chủ. Thống nhất ngôn ngữ, định dạng, giới hạn sử dụng, nguồn trả lời và quy tắc xử lý dữ liệu trước khi cho người dùng gửi nội dung.

Tham khảo [Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/) và [bindings D1, R2 cho Pages](https://developers.cloudflare.com/pages/functions/bindings/). Các thành phần này là phương án tích hợp. Kho mã hiện chưa tạo tài nguyên Cloudflare.
