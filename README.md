# X-LEARN — Tri thức dẫn lối – Kết nối Xứ Lạng

**Kiểm định 13/12/2026:** Production ở `2ba5927`. Bản gia cố trên worktree riêng đang chờ nghiệm thu Cloudinary và nội dung. [Báo cáo](docs/FINAL_ACCEPTANCE_REPORT.md) · [Vận hành](docs/OPERATIONS_RUNBOOK.md).

Nền tảng học tập cộng đồng thuộc cuộc thi **Lạng Sơn Học tập suốt đời** (nâng cấp từ *LANGSON CONNECT V1.0.1* lên **X-LEARN V1.1**), cung cấp nền tảng kỹ năng số, học tập và sinh kế, dịch thuật đa ngôn ngữ, tri thức văn hóa địa phương, kết nối cộng đồng và an toàn số với mục tiêu vận hành **0 đồng**.

- **Website chính thức (Production)**: https://x-learn-chz.pages.dev *(tên miền cũ `langson-connect.pages.dev` tự động chuyển hướng sang tên miền mới, bảo toàn đường dẫn và `#hash`)*
- **Preview nhánh phát triển**: https://feat-xlearn-v1-1.langson-connect.pages.dev

## Công nghệ & Kiến trúc

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, phông `Be Vietnam Pro` & `Nunito` tự lưu trữ.
- **Backend**: Cloudflare Pages Functions (`functions/api/*`), Cloudflare D1 (`langson-connect-prod`), Cloudflare Workers AI (`@cf/meta/m2m100-1.2b`), Open-Meteo API, và `MediaStorageProvider` hỗ trợ **Cloudinary Free** (`authenticated` signed delivery qua `/api/media/[id]`).
- **Giới hạn chi phí**: Nén ảnh phía trình duyệt (Avatar ≤ 300 KB qua Media Storage hoặc ≤ 150 KB fallback D1; ảnh bài viết ≤ 1 MB), video cộng đồng ≤ 10 MB & ≤ 60 giây (bản ứng viên kiểm tra cấu trúc MP4 và thời lượng do Cloudinary trả về), kiểm tra magic bytes, rate limit theo tài khoản, tự động tạm dừng upload ở 90% hạn mức và chặn băng thông `GET /api/media/[id]` ở 100% hạn mức tháng, Workers AI giới hạn 4.000 Neurons/ngày.

## Cài đặt & Chạy cục bộ

Dùng Node.js 22 LTS và npm:

```sh
npm install
npm run build
npm run db:migrate:local
npm run pages:dev
```

Chạy bộ kiểm thử tích hợp (`10` suite, `70/70` kịch bản):

```sh
npm run test:integration
```

## Tài liệu Dự án

- [Yêu cầu phần mềm](docs/REQUIREMENTS.md) & [Ma trận đối chiếu](docs/REQUIREMENTS_MATRIX.md)
- [Hiện trạng dự án](docs/PROJECT_STATUS.md) & [Lịch sử thay đổi](CHANGELOG.md)
- [Kiến trúc hệ thống](docs/ARCHITECTURE.md) & [Hướng dẫn triển khai](docs/DEPLOYMENT.md)
- [Hướng dẫn quản trị CMS](docs/ADMIN_GUIDE.md) & [Hướng dẫn người dùng](docs/USER_GUIDE.md)
- [Kiểm kê nội dung & bản quyền](docs/CONTENT_AUDIT.md) & [Danh mục tài nguyên](docs/FULL_ASSET_INVENTORY.md)
- [Đánh giá bảo mật](docs/SECURITY_AUDIT.md) & [Thông báo bên thứ ba](docs/THIRD_PARTY_NOTICES.md)
