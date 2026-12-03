---
locale: vi
part: app
title: Ứng dụng Desktop Pet
---

Phần này nói về ứng dụng Desktop Pet cài trên máy Windows, không phải website. Điều khoản đầy đủ nằm trong tệp EULA.txt cạnh DesktopPet.exe.

### Ở lại trên máy

- Cài đặt, tên mèo, nông trại, nhật ký và tiến trình trận lưu ở `%LOCALAPPDATA%\DesktopPet`. Không có tài khoản, quảng cáo hay analytics.
- Phần AI là chương trình Python chạy ngay trên máy, không gửi gì ra ngoài.
- Mèo đi trên cửa sổ chỉ đọc vị trí và kích thước cửa sổ, không đọc nội dung. Thời tiết chỉ đọc màu của ảnh nền thu nhỏ, không lưu và không gửi đi.

### Kiểm tra cập nhật

Bản cài hỏi GitHub Releases xem có bản mới không. GitHub nhận được địa chỉ IP của máy như mọi lượt tải trang web. Bạn có thể tắt tự cập nhật trong Cài đặt → Chung.

### Chơi qua mạng (Epic Online Services)

Áp dụng cho các bản có tính năng Chơi qua mạng.

- Chỉ kết nối khi bạn bấm “Mời bạn” hoặc “Vào phòng”.
- Chỉ gửi: mã phòng, phiên bản game, tên bạn đặt ở “Chilo gọi bạn là” (để trống thì là tên mèo), màu lông mèo, dữ liệu Trận chung (vũ khí, kỹ năng, thao tác, vị trí mèo trong trận).
- Không bao giờ gửi: tên người dùng Windows, nội dung hay danh sách cửa sổ, ảnh nền, tệp, nông trại, cài đặt.
- Đăng nhập bằng mã thiết bị ẩn danh của EOS (Device ID), không cần tài khoản Epic. Mặc định đi qua máy chủ chuyển tiếp của Epic nên hai máy không thấy IP của nhau.
- Thư viện EOS gửi cho Epic số liệu chất lượng dịch vụ (mã phiên ngẫu nhiên, số lần gọi, độ trễ, mã lỗi); dữ liệu có thể được xử lý ở Hoa Kỳ. Xem [chính sách quyền riêng tư của Epic](https://www.epicgames.com/site/privacypolicy).

### Góp ý và lý do gỡ cài đặt

- Nút “Góp ý / Báo lỗi…” và câu hỏi “Vì sao bạn gỡ mèo?” (không bắt buộc) chỉ mở một Google Form trong trình duyệt. Ứng dụng không tự gửi gì.
- Form được điền sẵn: loại (góp ý hoặc gỡ cài đặt), lý do bạn chọn, ghi chú bạn viết (tối đa 300 ký tự), phiên bản app và ngôn ngữ. Bạn xem và sửa được; form chỉ được gửi khi bạn tự bấm Gửi.
- Câu trả lời đã gửi được lưu trong Google Sheet của chủ website và chỉ dùng để sửa lỗi, cải thiện app. Google xử lý form theo [chính sách quyền riêng tư của Google](https://policies.google.com/privacy). Muốn xóa câu trả lời đã gửi, hãy báo qua trang góp ý.

Câu hỏi về ứng dụng: gửi qua [trang góp ý](/pet-desktop/feedback).
