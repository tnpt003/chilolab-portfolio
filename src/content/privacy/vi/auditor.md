---
locale: vi
part: auditor
title: Ứng dụng Auth Auditor
---

Phần này nói về ứng dụng Auth Auditor cài trên máy Windows, không phải website. Ứng dụng không có tài khoản, quảng cáo hay analytics, và không gửi gì về cho ChiloLab.

### Ở lại trên máy

- Tiến trình crawl được lưu trong thư mục dữ liệu của app để khôi phục khi app bị tắt giữa chừng. Lịch sử crawl giữ tới 30 phiên ở đó (các trang tìm được và kết quả kiểm tra); bạn có thể xóa bất kỳ phiên nào trong app.
- Never-open list (các mẫu link crawler không được mở, kèm một địa chỉ ví dụ cho mỗi mẫu) cũng được lưu trong thư mục đó.
- Login Browser dùng một hồ sơ Chrome riêng của app. Phiên đăng nhập vào các website bạn kiểm tra nằm trong hồ sơ đó, trên máy của bạn.
- Báo cáo Excel được lưu vào thư mục bạn chọn.

### Gửi ra ngoài

- Khi kiểm tra URL, crawl hoặc chạy Lighthouse, app truy cập trực tiếp các website bạn nhập, như một trình duyệt.
- Khi bạn chọn đo bằng PageSpeed Insights, các URL đó được gửi cho Google để phân tích. Xem [chính sách quyền riêng tư của Google](https://policies.google.com/privacy).
- App hỏi GitHub Releases xem có bản mới không. GitHub nhận được địa chỉ IP của máy như mọi lượt tải trang web.

Câu hỏi về ứng dụng: gửi qua [trang góp ý](/pagespeed-auth-auditor/feedback).
