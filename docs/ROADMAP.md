# Lộ trình

| Mức | Công việc | Trạng thái | Tiêu chí xong |
| --- | --- | --- | --- |
| P0 | Nền tảng Backend, Auth, Cộng đồng, Đánh giá D1, Admin RBAC, CMS đồng bộ `/api/content`, Trợ lý Xứ Lạng D1, Kiến trúc Dịch + OCR/PDF/DOCX/TXT, Media R2, Bạn bè & Nhắn tin (flag an toàn). | Đã hoàn thành (`main` + `feat/product-polish`) | 45/45 test trong `tests/` đạt, 0 lỗ hổng `npm audit --omit=dev`, Preview hoạt động trực tuyến. |
| P0 | Phase 06: Đối chiếu 26 yêu cầu (`REQUIREMENTS_MATRIX.md`), kiểm kê nội dung (`CONTENT_AUDIT.md`), bổ sung Quiz văn hóa, Cẩm nang an toàn, xác nhận xóa Admin, kiểm thử 5 kích thước màn hình. | Đã hoàn thành (`feat/product-polish`) | 0 lỗi console, 0 tràn ngang từ 360px đến 1440px trên Preview. |
| P0 | Bổ sung tài nguyên nội dung từ nhóm: cung cấp ZIP tài nguyên gốc (`file chốt.html`, logo ứng dụng, ảnh từng bước bài học, ảnh `vit-quay` & `hat-then`), rà soát 2 từ trùng Tày/Nùng/Dao, xác nhận luật Trò chơi dân gian & danh bạ hỗ trợ địa phương. | Chờ nhóm cung cấp | Hoàn thiện 100% nội dung và bản quyền ảnh trước khi phát hành công khai. |
| P1 | Cấu hình dịch vụ Cloudflare & bên thứ 3 (khi nhóm duyệt): bật Cloudflare R2 (`langson-connect-media-preview`), thêm `TRANSLATION_API_KEY`, cấu hình GitHub Actions Secrets, tạo D1 Production `langson-connect-prod`, quyết định quy trình an toàn trước khi bật `MESSAGING_ENABLED`. | Chờ phê duyệt & cấu hình tài khoản | Không tự bật billing hoặc phát hành Production khi chưa được duyệt. |
