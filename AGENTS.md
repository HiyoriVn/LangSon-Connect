# Hướng dẫn cho coding agent

## Trước khi sửa

1. Đọc [yêu cầu](docs/REQUIREMENTS.md), [hiện trạng](docs/PROJECT_STATUS.md), [kiến trúc](docs/ARCHITECTURE.md) và [lộ trình](docs/ROADMAP.md).
2. Kiểm tra `git status --short --branch` và đọc phần mã liên quan. Giữ các chỉnh sửa của người dùng đang có trong workspace.
3. Với yêu cầu có nhãn **Mâu thuẫn** hoặc **Cần chốt**, ghi rõ quyết định còn thiếu và hỏi nhóm khi quyết định đó ảnh hưởng đến chức năng đang làm.

## Khi triển khai

- Phát triển trên React, TypeScript, Vite và CSS hiện có. Dùng lại điều hướng, dữ liệu, component, ảnh và bố cục đã có. Chỉ thay đổi giao diện, nội dung và phụ thuộc trong phạm vi công việc được giao.
- Bảo toàn tiếng Việt, dấu của tiếng dân tộc và trạng thái kiểm chứng. Dùng nguồn do nhóm xác nhận trước khi sửa dữ liệu. Ghi nguồn ảnh và kiểm tra quyền sử dụng trước khi thêm ảnh vào `public/`.
- Giữ bí mật dịch vụ phía máy chủ. Các biến `VITE_*` có thể xuất hiện trong mã tải xuống trình duyệt. Chỉ commit tệp cấu hình mẫu có giá trị thay thế.
- Đối với tính năng cộng đồng, kiểm tra phân quyền phía máy chủ, trạng thái kiểm duyệt và quyền truy cập nội dung trước khi mở sử dụng.

## Kiểm tra và bàn giao

- Chạy `npm run build` và thử luồng bị tác động, gồm trường hợp lỗi hoặc dữ liệu rỗng. Kiểm tra giao diện rộng và hẹp khi thay đổi bố cục.
- Cập nhật tài liệu trạng thái và changelog nếu thay đổi ảnh hưởng đến việc dùng thử hoặc bàn giao. Ghi rõ môi trường kiểm thử, phần đã xác minh và phần còn phụ thuộc dịch vụ.
- Trước khi commit, rà soát `git diff --cached` và danh sách tệp đã stage. Giữ node_modules, dist, ZIP và thông tin xác thực ngoài Git. Không dùng force push.
