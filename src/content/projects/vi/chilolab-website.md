---
title: chilolab.com
slug: chilolab-website
locale: vi
description: Chính website bạn đang xem, song ngữ, có đăng nhập, bình luận và gửi phản hồi. Mỗi lần đẩy code lên, 106 test cho phần máy chủ và 55 kịch bản trình duyệt tự chạy, kể cả kiểm tra khả năng truy cập theo WCAG 2.1 AA.
kind: site
order: 3
stack:
  [
    'Astro',
    'TypeScript',
    'Cloudflare Workers',
    'Cloudflare D1',
    'Playwright',
    'axe-core',
    'GitHub Actions',
  ]
preview:
  image: ../../../assets/chilolab-home.png
  alt: Trang chủ chilolab.com trên màn hình desktop, với lời chào, ảnh chân dung trong khung tai mèo và thanh dự án ở cuối.
---

Đây là nơi mình đăng các app tự làm. Phần nhìn thấy là một site tĩnh song ngữ. Phía sau là một Cloudflare Worker lo đăng nhập bằng Google hoặc mã 6 số qua email, bình luận theo từng phiên bản, góp ý kèm ảnh chụp màn hình, đếm lượt tải và trang quản trị riêng cho mình.

Vì nghề của mình là kiểm thử, trang này kể chuyện mình kiểm thử chính website ấy như thế nào.

Code và test của site được viết cùng Claude Code, một trợ lý lập trình AI. Mình là người đặt yêu cầu và quyết định cần kiểm tra những gì.

## Mình kiểm thử thế nào

Mỗi lần code được đẩy lên GitHub, GitHub Actions chạy lần lượt:

- **Định dạng và kiểu** (Prettier, TypeScript strict): code đúng định dạng và không sai kiểu, cả trang lẫn Worker.
- **Bản build** (script kiểm tra bản build): site build được, và bản build có đủ những gì cần có.
- **Máy chủ** (node:test): 106 test chạy trên một cơ sở dữ liệu SQLite thật dựng từ các migration: quyền quản trị, đăng nhập, quy tắc riêng tư cho phiên và IP, bình luận, góp ý, email báo bản mới, dọn dữ liệu hằng ngày.
- **Trình duyệt** (Playwright): 55 kịch bản, mỗi kịch bản chạy hai lần, trên desktop và trên khung màn hình iPhone 13.
- **Khả năng truy cập** (axe-core): 30 trang, cả hai ngôn ngữ, không được có lỗi WCAG 2.1 AA. Mỗi trang còn phải có đúng một tiêu đề chính, không tràn ngang, và link "bỏ qua tới nội dung" dùng được bằng bàn phím.
- **Đóng gói** (Docker): site được đóng gói vào Docker và chạy thử nhanh (smoke test).

Các dịch vụ bên ngoài (Google, gửi email, chống bot) được giả lập trong test, nên test không gửi thư thật và không cần tài khoản thật.

Số liệu tính đến 26/11/2026.

## Lỗi mà test đã bắt được

Test có giá trị khi nó tìm ra lỗi. Ba lỗi thật, đều đã sửa:

- **Nút không chịu ẩn.** Nút hủy nhận email vẫn hiện sau khi đã được ẩn, vì kiểu hiển thị của nút đè lên thuộc tính `hidden`. Test trình duyệt phát hiện; giờ `hidden` luôn ẩn.
- **Chữ quá mờ.** Số năm trong mục hành trình ở trang "Về mình" chỉ có độ tương phản 1.62:1 so với nền. axe phát hiện; giờ là 3.2:1, đạt chuẩn AA cho chữ lớn mà vẫn giữ vẻ nhạt.
- **Giới hạn bình luận theo giờ đọc sai thời gian.** Một biểu thức chính quy thiếu dấu thoát `\` nên đọc sai mốc thời gian. Test Worker phát hiện và đã sửa.

## Chưa kiểm thử những gì

Nói rõ giới hạn cũng là một phần của kiểm thử:

- Test trình duyệt chỉ chạy trên Chromium. Khung iPhone là giả lập kích thước, không phải Safari thật; Firefox chưa được test tự động.
- Chưa có test tải hay test hiệu năng tự động.
- Các dịch vụ bên ngoài được giả lập, nên lỗi phát sinh từ chính các dịch vụ đó chỉ lộ ra khi chạy thật.

Thấy lỗi trên site này? [Gửi góp ý cho mình](/chilolab-website/feedback) nhé, kèm ảnh chụp màn hình càng tốt.
