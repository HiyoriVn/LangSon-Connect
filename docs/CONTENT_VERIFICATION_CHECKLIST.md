# Checklist Xác Minh Nội Dung Dành Cho Nhóm Học Sinh (Như, Tú, Hà Anh)

Tài liệu này phân biệt rõ **4 trạng thái nội dung** trong hệ thống quản trị CMS (`#/admin`) và liệt kê các hạng mục cần nhóm học sinh kiểm tra, bổ sung nguồn tham khảo đáng tin cậy trước khi đánh dấu **Đã xác minh (`verified`)**.

## Quy ước 4 trạng thái trong CMS

1. **Đã xuất bản (`published`)**: Nội dung đang hiển thị trên giao diện công khai để phục vụ dùng thử/UAT.
2. **Bản nháp (`draft`)**: Nội dung ẩn khỏi giao diện công khai (`/api/content` không trả về).
3. **Chờ xác minh (`pending_verification`)**: Trạng thái mặc định của toàn bộ 54 mục Khám phá; nội dung cần kiểm chứng nguồn, địa chỉ, thời gian tổ chức hoặc ảnh minh họa.
4. **Đã xác minh (`verified`)**: Chỉ được đánh dấu bởi `editor`/`admin` trong `#/admin` **sau khi điền nguồn tham khảo xác minh (`verifiedSource`)**.

---

## 1. Khám phá Lạng Sơn (54 mục — hiện `0/54 verified`)

- [ ] **Địa điểm du lịch (`15` mục — phụ trách gợi ý: Tú)**: Rà soát địa chỉ hành chính, mô tả và bổ sung tư liệu chi tiết cho 7 địa điểm mới mở rộng (`chua-thanh`, `chua-tien-gieng-tien`, `den-mau-dong-dang`, `ga-dong-dang`, `nui-to-thi`, `pho-di-bo-ky-lua`, `thanh-co-lang-son`).
- [ ] **Ẩm thực đặc sản (`18` mục — phụ trách gợi ý: Như)**: Rà soát mô tả 12 món mở rộng (gồm `banh-coong-phu`, `hong-bao-lam`) và **bổ sung 1 ảnh thật đúng món (có nguồn & quyền sử dụng)** cho `vit-quay` (Vịt quay Lạng Sơn).
- [ ] **Trang phục dân tộc (`4` mục — Tày, Nùng, Dao, Mông)**: Kiểm tra tên phân nhóm dân tộc trên 13 ảnh album (đặc biệt album Nùng 6 ảnh và Mông 2 ảnh).
- [ ] **Lễ hội & Di sản (`14` mục)**: Bổ sung ngày âm lịch/địa điểm tổ chức chính xác cho 10 lễ hội mở rộng và **bổ sung 1 ảnh thật (có nguồn)** cho `hat-then` (Hát Then – Đàn Tính).
- [ ] **Lịch sử & Di sản (`3` mục)**: Kiểm tra niên đại và tư liệu cho `khoi-nghia-bac-son`.
- [ ] **4 ảnh mã UUID chưa rõ địa danh trong ZIP gốc** (`IMG_1eb1df4f`, `IMG_2e31fa8f`, `IMG_bddc8ae7`, `IMG_f2ff44be`): Xác nhận rõ địa danh nếu muốn đưa lên website; nếu không rõ giữ nguyên ngoài công khai.

## 2. Từ điển Tiếng Tày – Nùng – Dao (`58` từ D1 / `60` dòng JSON — phụ trách gợi ý: Hà Anh)

- [ ] Rà soát và xử lý 2 mục trùng `(language, term)` từ tài liệu nguồn: `Nùng: mỏ` và `Dao: mài`.
- [ ] Nhờ người bản địa kiểm chứng dấu thanh, phiên âm, nghĩa và ví dụ cho toàn bộ 58 từ trước khi chuyển `verified = true`.
- [ ] Thu âm hoặc cung cấp tệp audio phát âm xác thực (nếu có).

## 3. Trò chơi dân gian & Cẩm nang an toàn

- [ ] **Trò chơi dân gian (`G01`)**: Cung cấp và xác nhận nguồn luật chơi chính thống cho **Lày cỏ**, **Đánh yến**, **Ném còn** để xuất bản cùng động cơ trò chơi tương tác đã xây dựng tại `#/games`.
- [ ] **Cẩm nang an toàn (`C04`)**: Xác nhận danh bạ hỗ trợ du khách/cơ quan địa phương tại Lạng Sơn (hiện chỉ hiển thị tổng đài quốc gia 113/114/115).
- [ ] **Nhắn tin trực tiếp (`C05`)**: Nhóm thống nhất quy trình an toàn người dùng <18 tuổi trước khi quyết định có bật `MESSAGING_ENABLED=true` hay không.
