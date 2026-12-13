# Giới hạn đã biết

- Production đang dùng `2ba5927`. Media cộng đồng trả 503 vì thiếu Cloudinary secrets. Cài cấu hình và kiểm thử đồng bộ ảnh/video là mục chặn nghiệm thu.
- Parser MP4 kiểm tra cấu trúc và thời lượng khai báo. Cloudinary phải trả thêm thời lượng hợp lệ trước khi tệp được xuất bản. Cần xác nhận bằng thiết bị và nhà cung cấp thật rằng thời lượng và HTTP Range đủ tin cậy trong các định dạng được hỗ trợ.
- Reservation chưa rõ kết quả cần đối soát thủ công. Chưa có idempotency key cho retry upload hoặc đồng bộ tự động asset mồ côi. Luồng xóa và dọn giữ tham chiếu để thử lại khi kho không xác nhận. Kiểm thử Cloudinary thực tế còn thiếu. Bộ đếm delivery là ước tính theo UTC, cả khi upstream trả lỗi. Cloudinary có mô hình credit riêng.
- Tra cứu trợ lý trả được bài Canva, kèm nhiều nhóm chủ đề ít liên quan. Mẫu dịch “Xin chào” thành “Hi to” cho thấy chất lượng dịch cần đánh giá thêm. OCR/PDF, avatar và dọn asset cần smoke Production sau release. Phiên hết hạn, quy trình xóa tài khoản và một số vai trò CMS còn cần xác nhận theo [ma trận kiểm thử](PRODUCTION_TEST_MATRIX.md).
- Năm video sinh kế phát trên Chrome mobile, nhưng phép tua giữa video thất bại. Production trả toàn bộ tệp với mã 200 khi yêu cầu Range, đúng hành vi Pages ghi nhận. Cần quyết định cách phục vụ 206 trong phạm vi ngân sách. [Tài liệu Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/).
- Việc kiểm chứng từ địa phương, nguồn ảnh, bản quyền và nội dung sinh kế vẫn mở. Căn cứ MC chính thức còn thiếu. Dữ liệu chờ kiểm chứng giữ nguyên.
