# Hạn mức và rủi ro chi phí X-LEARN

13/12/2026. Hạn mức sau là thông tin nhà cung cấp. Gói thực tế và billing cần đối chiếu Dashboard.

| Dịch vụ | Hạn mức Free | Đo thực tế | Bảo vệ / rủi ro |
| --- | --- | --- | --- |
| Pages | 500 build/tháng | Hai deployment Production trong CLI | Assets tĩnh, theo dõi build và kích thước file |
| Workers / Pages Functions | 100.000 request/ngày | Chưa xác nhận ở cấp tài khoản | Theo dõi Dashboard và tier. Functions tính theo Workers |
| D1 | 5 triệu dòng đọc và 100.000 dòng ghi/ngày, 5 GB tổng | 589.824 byte. Wrangler ghi 26.659 dòng đọc và 3.235 ghi trong 24h | Quota D1 và số liệu từng DB. Reservation hiện dùng SUM, cần theo dõi rows-read khi dữ liệu tăng |
| Workers AI | 10.000 neurons/ngày cấp tài khoản | Mẫu dịch báo 1 neuron ước tính. Tổng sử dụng chưa xác nhận | Ngân sách ứng dụng 4.000/ngày, flags AI/dịch |
| Cloudinary | 25 credits dùng chung transformation, storage và bandwidth | Không có secrets Production, D1 có 0 media | 20 MiB/tài khoản, 500 MiB toàn ứng dụng, upload dừng ở 90%, 15 request/15 phút/tài khoản. Delivery giới hạn 10 GiB theo tháng UTC. Cloudinary có rolling 30 ngày cho băng thông/biến đổi và tính cả tài nguyên khác của account |
| Open-Meteo | 10.000 gọi/ngày cho endpoint phi thương mại | Thời tiết mẫu Lạng Sơn có phản hồi và timestamp | Theo dõi điều kiện sử dụng, số gọi và cache |
| R2 và OCR | R2 chưa được kích hoạt cho công việc này. OCR chạy phía khách | R2 chỉ kiểm thử cục bộ. OCR chưa E2E | Giữ ảnh/video học tập trên Pages, giới hạn upload và giữ fallback avatar. Tesseract và PDF client có thể tải tài nguyên ngoài |

Tham khảo [Pages](https://developers.cloudflare.com/pages/platform/limits/), [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [D1](https://developers.cloudflare.com/d1/platform/pricing/), [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/), [Cloudinary](https://cloudinary.com/documentation/billing_and_plans) và [Open-Meteo](https://open-meteo.com/en/pricing).

Bản ứng viên kiểm tra kích thước body và loại MIME, giữ chỗ storage trước khi upload và chốt reservation cùng metadata trong D1 batch. Delivery giữ chỗ toàn bộ tệp trước truy cập upstream, giảm số dự trữ khi có Content-Range 206 khớp. HEAD không trừ quota và chịu cờ dừng delivery. Lỗi upstream không rõ kết quả được giữ lại để đối soát. Giá trị nội bộ dành cho vận hành. Tình trạng Free thực tế cần hóa đơn và số liệu tài khoản. [Runbook](OPERATIONS_RUNBOOK.md).

### Kiểm tra mở khóa phát hành

- Video sinh kế dùng MP4 có sẵn từ Pages. Endpoint GET/HEAD mới giới hạn 90 yêu cầu mỗi IP trong 60 giây qua D1 và có `LIVELIHOOD_VIDEO_PAUSED`. Việc đọc luồng dừng khi hoàn thành khoảng byte. Seek gần cuối vẫn đọc byte phía trước từ ASSETS. Theo dõi CPU, invocations và hàng ghi. [Hạn mức Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Pages Functions Pricing](https://developers.cloudflare.com/pages/functions/pricing/).
- Người dùng cộng đồng có kiểm tra MIME, magic bytes, body tối đa 10 MiB + 64 KiB, video tối đa 10 MiB và 60 giây, ảnh 1 MiB hoặc avatar 300 KiB. Có giữ chỗ D1 nguyên tử, kiểm tra thời lượng phía provider khi dùng Cloudinary, hai công tắc upload/delivery và dọn media có retry. Upload lỗi chưa biết kết quả trả 502 và giữ reservation để đối soát. Kiểm thử điều kiện hết quota thật tại Cloudinary còn chờ cấu hình.
- Supabase Free là phương án dự phòng có private bucket, công bố 1 GB lưu trữ, 5 GB egress và 5 GB cached egress. Nếu chuyển, Functions phải kiểm quyền D1 rồi truy cập object bằng thông tin bí mật phía máy chủ. Quota egress thấp hơn ngưỡng nội bộ 10 GiB hiện tại. Giữ Cloudinary là phương án đang kiểm định, chưa tạo project Supabase. [Supabase Pricing](https://supabase.com/pricing) · [Private buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals).
