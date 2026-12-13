# Thông báo Phần mềm & Tài nguyên Bên thứ ba (THIRD_PARTY_NOTICES)

**Đối chiếu 13/12/2026:** điều kiện Free của Cloudinary và Open-Meteo được cập nhật trong [bảng hạn mức](ZERO_COST_AUDIT.md). Quyền sử dụng ảnh SlimCRM, gcs.vn và nguồn sinh kế vẫn chờ nhóm xác nhận.

Tài liệu này liệt kê các thư viện mã nguồn mở, dịch vụ hạ tầng, nguồn dữ liệu và tài nguyên bên thứ ba được sử dụng trong nền tảng **X-LEARN** (`https://x-learn-chz.pages.dev`).

## 1. Thư viện Mã nguồn mở (NPM)

| Thư viện | Giấy phép | Mục đích sử dụng |
| --- | --- | --- |
| `react`, `react-dom` | MIT | Xây dựng giao diện người dùng |
| `typescript` | Apache-2.0 | Kiểm tra kiểu tĩnh (client & Pages Functions) |
| `vite` | MIT | Đóng gói ứng dụng web |
| `tailwindcss`, `autoprefixer`, `postcss` | MIT | Hệ thống CSS đáp ứng |
| `@fontsource/be-vietnam-pro`, `@fontsource/nunito` | OFL-1.1 | Phông chữ tiếng Việt tự lưu trữ nội bộ |
| `@fortawesome/fontawesome-free` | CC BY 4.0 / SIL OFL / MIT | Bộ biểu tượng giao diện |
| `pdfjs-dist` | Apache-2.0 | Trích xuất văn bản PDF phía trình duyệt |
| `mammoth` | BSD-2-Clause | Trích xuất văn bản DOCX phía trình duyệt |
| `tesseract.js` | Apache-2.0 | Nhận diện chữ trên ảnh (OCR) phía trình duyệt |

## 2. Dịch vụ Hạ tầng & API (Gói Miễn phí — 0 đồng)

- **Cloudflare Pages & Pages Functions**: Lưu trữ tài nguyên tĩnh và thực thi API phía máy chủ (hạn mức miễn phí, không bật trả phí tự động).
- **Cloudflare D1**: Cơ sở dữ liệu SQLite (`langson-connect-prod`).
- **Cloudflare Workers AI (`@cf/meta/m2m100-1.2b`)**: Dịch đa ngôn ngữ (9 ngôn ngữ, giới hạn bảo vệ `4.000 Neurons/ngày` trên gói Free 10.000 Neurons/ngày, Zero Data Retention & No Training).
- **Open-Meteo API**: Dữ liệu thời tiết thực tế TP. Lạng Sơn (`https://open-meteo.com/`, phi thương mại miễn phí, hiển thị rõ nguồn & thời điểm cập nhật).
- **Cloudinary Free (tùy chọn kích hoạt qua Secrets)**: Lưu trữ ảnh/video cộng đồng có xác thực chữ ký SHA-1 (`type = "authenticated"`), giao qua proxy `/api/media/[id]`, không công khai trực tiếp URL riêng tư. Lưu ý rà soát điều khoản quyền riêng tư cho người dùng dưới 18 tuổi trước khi bật rộng rãi.

## 3. Tài nguyên Hình ảnh, Video & Nội dung Tham khảo

- **Ảnh Vịt quay Thất Khê** (`public/assets/explore/food/vit-quay.jpg`): Tác giả **Hoangvanjidan**, Wikimedia Commons, giấy phép **CC BY-SA 4.0**.
- **Ảnh Đàn Tính Lạng Sơn** (`public/assets/explore/festivals/dan-tinh-lang-son.jpg`): Tệp CC BY-SA 4.0 lưu nguyên bản.
- **Nội dung & Hình ảnh Học tập và sinh kế (`16` bài)**, **Bài học Công nghệ số (`9` ứng dụng)**, **Tri thức văn hóa Xứ Lạng (`54` mục)** và **21 cặp hội thoại**: Ghi nguồn tham khảo trực tiếp tại từng bài và chi tiết kiểm kê bản quyền tại [docs/CONTENT_AUDIT.md](CONTENT_AUDIT.md) và [docs/FULL_ASSET_INVENTORY.md](FULL_ASSET_INVENTORY.md). Các tài nguyên chưa có giấy phép mở đầy đủ (như ảnh minh họa từ `SlimCRM` / `gcs.vn`) được giữ trạng thái `pending_verification` để nhóm tác giả rà soát/thay thế.
