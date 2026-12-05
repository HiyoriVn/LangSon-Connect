# LANGSON CONNECT

Bản React dùng thử của Lạng Sơn Học tập suốt đời. Dự án giúp người dùng học kỹ năng số, khám phá địa phương và làm quen với từ vựng Tày, Nùng, Dao.

## Công nghệ

React 19, TypeScript, Vite và CSS thuần. Dữ liệu dùng thử nằm trong `src/data/`, ảnh ứng dụng nằm trong `public/assets/`. Bản hiện tại chạy phía trình duyệt và không cần cấu hình biến môi trường.

## Cài đặt và chạy

Dùng Node.js 22 LTS và npm.

```sh
npm install
npm run dev
```

Kiểm tra kiểu dữ liệu và tạo bản build:

```sh
npm run build
```

Sau khi build, dùng `npm run preview` để kiểm tra website từ thư mục `dist/`. Có thể chạy riêng bước kiểm tra kiểu với `npx --no-install tsc --noEmit`.

## Triển khai Cloudflare Pages

Khi đến giai đoạn triển khai, kết nối repository với Cloudflare Pages, chọn branch `main`, build command `npm run build` và output directory `dist`. Kiểm tra bản preview trước khi phát hành. [Cấu hình build của Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## Phát triển tiếp

- [Yêu cầu phần mềm](docs/REQUIREMENTS.md)
- [Hiện trạng và kết quả kiểm thử](docs/PROJECT_STATUS.md)
- [Kiến trúc](docs/ARCHITECTURE.md)
- [Lộ trình](docs/ROADMAP.md)
- [Lịch sử thay đổi](CHANGELOG.md)

Website dùng dữ liệu nội bộ đang được nhóm rà soát. Quyền sử dụng ảnh và nội dung địa phương cần được xác nhận trước khi phát hành công khai. `reference/asset-manifest.json` ghi lại ánh xạ ảnh tham chiếu. Bộ ảnh gốc giữ ở nguồn của nhóm, ngoài Git.
