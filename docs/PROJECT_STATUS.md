# Trạng thái dự án

Mốc đánh giá là source React của bản preview ngày 06/12/2026. “Dùng được” trong bảng chỉ áp dụng với phạm vi ghi ở cột cuối.

| Luồng | Trạng thái | Phạm vi quan sát |
| --- | --- | --- |
| Trang chủ, tìm kiếm, điều hướng | Dùng được trong preview | Tìm không dấu và mở đúng đường dẫn chi tiết. Kết quả kiểm tra DOM có logo và liên kết. |
| Kỹ năng số | Dùng được một phần | Có bảy hướng dẫn, YouTube, bài viết giới thiệu và bốn chủ đề an toàn. Chưa đủ logo và ảnh từng bước, bài thực hành và câu hỏi. |
| Khám phá | Dùng được một phần | Có năm nhóm nội dung, lọc địa danh, trang chi tiết và liên kết tìm trên bản đồ. Vịt quay và hát Then chưa có ảnh phù hợp. Nội dung và quyền ảnh đang chờ xác nhận. |
| Chấm sao | Dùng được trên thiết bị | Kiểm tra lưu và đọc lại sao trong trình duyệt. Còn thiếu đánh giá công khai, bình luận, ảnh và video. |
| Từ điển và hội thoại | Dùng được trong preview | Có 20 dòng mỗi tiếng, một số mục còn trùng hoặc cần kiểm chứng, và 11 cụm hội thoại Việt–Anh. Chưa có audio từ điển xác thực. |
| Flashcard và quiz ảnh | Dùng được trong preview | Có flashcard ba tiếng và quiz địa danh, trang phục. Đã kiểm tra lật thẻ Dao và tính điểm quiz trang phục. Chưa có quiz văn hóa và trò chơi dân gian. |
| Dịch và giọng nói | Thử nghiệm | Có nhánh dịch Việt–Anh phụ thuộc API trình duyệt, nhập giọng nói và nghe tùy thiết bị. Đã thử đổi chiều và thông báo thiếu hỗ trợ. Chưa xác nhận kết quả dịch thật, đầu vào/đầu ra giọng nói thực tế, hỗ trợ mobile, đa ngôn ngữ, ảnh hoặc tệp. |
| Trợ lý và cộng đồng | Chưa tích hợp | Trang hiện thông báo trạng thái. Chưa có chatbot thật, tài khoản, hồ sơ, bài viết, bình luận, báo cáo, kiểm duyệt, trang quản trị hoặc nhắn tin. |
| Cẩm nang, thời tiết | Chưa triển khai | Chưa có nội dung cẩm nang được xác minh hoặc nguồn thời tiết thực. |
| Bố cục mobile, desktop | Có CSS đáp ứng, còn bước xác minh | Chưa có kết quả kiểm thử browser trực tiếp trên các kích thước màn hình. |

## Kiểm tra thực tế

- Vite 7.3.7 có sẵn trên máy tạo được bundle `dist/` với Node 26.12.1. Đây là kiểm tra đóng gói bằng phiên bản cục bộ. Phiên bản Vite khai báo trong `package.json` là dòng 6.
- Kiểm tra DOM trên bundle qua jsdom đạt 17 kiểm tra, gồm tìm kiếm, bài YouTube, an toàn số, đường dẫn bản đồ, sao lưu trên thiết bị, hội thoại, từ điển, thẻ lật và tính điểm. Kiểm tra dịch bao gồm trạng thái rỗng, đổi chiều và thông báo trình duyệt thiếu hỗ trợ.
- `npm install` báo lỗi `ENOTFOUND` với registry npm. `npm run build` dừng ở bước gọi `tsc`. Kiểm tra riêng bằng TypeScript có sẵn cũng dừng vì thiếu khai báo `@types/react` và `@types/react-dom`. Chưa xác minh build sạch với bộ phụ thuộc khai báo của dự án.
- Chưa triển khai Cloudflare Pages.
