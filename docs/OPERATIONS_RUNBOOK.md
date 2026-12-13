# Vận hành X-LEARN

## Tạm dừng và theo dõi

1. Trong Workers & Pages, chọn `x-learn` và môi trường cần xử lý. Đặt `MEDIA_UPLOADS_PAUSED=true` để chặn upload. Đặt thêm `MEDIA_DELIVERY_PAUSED=true` nếu cần dừng GET/HEAD trên bản ứng viên. Tạo deployment áp dụng cấu hình rồi kiểm tra 503 từ URL media đã biết qua một yêu cầu riêng.
2. Tắt `WORKERS_AI_ENABLED` và `TRANSLATION_ENABLED` khi cần bảo vệ ngân sách AI. Dùng `MESSAGING_ENABLED` cho sự cố nhắn tin. Kiểm tra các đường công khai sau khi thay đổi.
3. Đối chiếu Cloudflare Workers request, D1 Rows Read/Written, Workers AI Neurons và Cloudinary Billing > Usage. Khi Cloudinary tiến gần giới hạn account, tạm ngừng upload, sau đó quyết định có cần dừng delivery. Số D1 phục vụ vận hành theo tháng UTC. Cloudinary tính cả credit lưu trữ, biến đổi và băng thông theo cửa sổ của nhà cung cấp.
4. Với upload không rõ kết quả, giữ `media_upload_reservations` và tra asset theo ID, thời gian và thư mục của owner trong console riêng. Chờ kết thúc request đang chạy. Xác minh đã xóa asset thừa hoặc asset chưa từng tồn tại trước khi giải phóng reservation. Nếu đã có metadata thành công, đối chiếu điều kiện để tránh xóa asset đang dùng. Với xóa lỗi 502, giữ metadata và thử lại sau khi dịch vụ ổn định. Admin xem số `pendingCount` sau khi dọn mồ côi. Media gắn bài đã xóa bị chặn đọc khi chờ dọn.

## Sao lưu và rollback

Xem [khôi phục](DATABASE_RECOVERY_GUIDE.md) và [điều kiện release](RELEASE_CHECKLIST.md). Tách rollback Pages khỏi recovery D1. Migration 0017 bổ sung bảng và chỉ mục. Khi rollback code, giữ migration và dữ liệu để phục vụ điều tra.
