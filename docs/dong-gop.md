# Quy tắc đóng góp

1. Mỗi bệnh là một file Markdown trong thư mục chuyên khoa.
2. Đầu mỗi trang bắt buộc có hộp **Nguồn**: tên tài liệu, **số quyết định**, **ngày ban hành**, ngày đối chiếu.
3. Chỉ ghi nội dung đã đối chiếu với văn bản gốc. Phần chưa đối chiếu ghi **"Chưa nhập"**, không tự điền.
4. Nếu có văn bản thay thế, cập nhật [Danh mục văn bản BYT](nguon-tham-khao.md) và hộp cảnh báo trên trang.
5. Không sao chép nguyên văn nội dung từ các trang khác (ví dụ emed); chỉ trích từ văn bản BYT.

## Mẫu trang bệnh

```markdown
# Tên bệnh

**Nguồn:** Tên tài liệu, **QĐ XXXX/QĐ-BYT ngày dd/mm/yyyy**. Đối chiếu ngày dd/mm/yyyy.

[Mở văn bản gốc](link){ .md-button .md-button--primary target=_blank }

!!! tomtat "Tóm tắt 30 giây"
    - Chẩn đoán: ...
    - Dấu hiệu nặng: ...
    - Thuốc + liều: ...
    - Khi nào chuyển viện: ...

## 1. Chẩn đoán
| Nội dung | Hướng dẫn <small>(tr. N)</small> |
## 2. Điều trị
| Nội dung | Hướng dẫn <small>(tr. N)</small> |
```

Số trang trích dẫn ghi nhỏ trong ngoặc, dạng <small>(tr. 12)</small>, là số trang trong file PDF gốc. Lưu đồ dùng nguyên hình của văn bản BYT.

## Thêm hoặc cập nhật văn bản

Danh mục nằm ở `data/van-ban.yml`. Mỗi lần build, trang văn bản, trang chuyên khoa, danh mục và chỉ mục tra cứu được sinh lại tự động.

- `xm: true` chỉ khi đã đối chiếu số QĐ, ngày và văn bản thay thế với nguồn ghi ở `nguon`.
- Khi BYT ban hành bản mới: thêm văn bản mới, ghi `thay`, rồi xóa hoặc chuyển bản cũ.
- `benh`: mỗi dòng `Tên bệnh | từ khóa, viết tắt` để tìm kiếm không dấu, theo viết tắt.
