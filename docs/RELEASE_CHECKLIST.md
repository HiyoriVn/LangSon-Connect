# Điều kiện phát hành X-LEARN

- [x] Xác định SHA Production và bản rollback khả dụng qua Wrangler.
- [x] Xuất D1 ra ngoài Git và thử mở bản SQL trong SQLite độc lập.
- [x] Xác minh binding Preview riêng, áp dụng migration 0017 vào DB Preview và kiểm tra ghi qua API.
- [ ] Xác minh tài khoản và gói Free của Cloudinary, cờ dừng và usage trên Dashboard.
- [ ] Kiểm thử Preview thật với D1 tách riêng. Xác nhận upload ảnh/video có đăng nhập, Range/HEAD, phân quyền, lỗi provider và đối soát sau lỗi.
- [x] Preview đạt Range theo byte và tua/fullscreen cho năm video trên Chrome. Firefox và Safari chưa có runtime.
- [ ] Xác định phạm vi công bố nội dung đủ quyền. Theo dõi xác minh chuyên môn và hồ sơ MC ngoài cổng phát hành kỹ thuật.
- [ ] Rà soát diff và các tệp stage. Chỉ stage mã, migration, tài liệu và minh chứng được duyệt. Giữ SQL, credentials, dữ liệu người dùng và các ảnh lớn ngoài Git.
- [ ] Khi đủ điều kiện, sao lưu trước migration, triển khai Pages, đối chiếu SHA và smoke test. Nếu lỗi, tạm dừng tính năng hoặc rollback Pages theo [runbook](OPERATIONS_RUNBOOK.md).
