---
slug: bao-ve-dang-nhap
locale: vi
title: Bảo vệ trang đăng nhập khi site không có mật khẩu
summary: Site này đăng nhập bằng Google hoặc mã 6 số qua email, không có mật khẩu. Sau khi thấy một trang đăng nhập bị tấn công, mình thêm vài lớp bảo vệ mà vẫn không lưu email hay IP của ai.
draft: true
---

Bạn chỉ cần đăng nhập trên site này để bình luận hoặc gửi góp ý. Cách đăng nhập là Google hoặc một mã 6 số gửi qua email. Site không có mật khẩu, nên không có mật khẩu nào để lộ.

**[Cần bạn viết: bối cảnh vụ tấn công đã khiến bạn làm việc này, chỉ kể ở mức bạn được phép (đừng nêu tên khách hàng hay nơi làm).]**

Không có mật khẩu không có nghĩa là không có gì để bảo vệ. Mình thêm bốn lớp như sau.

## 1. Tài khoản chủ site chỉ vào bằng Google

Tài khoản của mình mở được trang quản trị, nên nó chỉ đăng nhập được bằng Google, nơi đã có xác minh hai bước. Ai đó xin mã email cho địa chỉ của mình sẽ không nhận được mã nào. Quan trọng hơn, form trả lời giống hệt mọi địa chỉ khác, nên không ai dò ra được đâu là email của chủ site.

## 2. Mỗi lần mình đăng nhập là có email báo

Mỗi phiên đăng nhập mới của tài khoản chủ site gửi một email về chính tài khoản đó, kèm giờ, khu vực ước đoán và trình duyệt. Nếu không phải mình đăng nhập, mình biết ngay và có nút đăng xuất mọi thiết bị khác.

## 3. Đếm số lần thử, không đếm người

Site đếm theo từng giờ: bao nhiêu mã được gửi, bao nhiêu lần nhập sai, bao nhiêu lần không qua bước chống bot. Bảng đếm chỉ có giờ, loại và con số; không có email, tài khoản hay IP. Khi một con số vượt ngưỡng trong một giờ, mình nhận email cảnh báo. Số liệu tự xóa sau 90 ngày.

## 4. Chặn bot trước khi tới site

**[Cần bạn xác nhận: đã bật Bot Fight Mode và rule giới hạn request cho `/api/auth/` trên Cloudflare chưa? Nếu đã bật, giữ đoạn dưới; nếu chưa, bỏ mục 4 và đổi "bốn lớp" thành "ba lớp".]**

Phía Cloudflare có bộ chặn bot và giới hạn số request vào các đường dẫn đăng nhập, nên phần lớn lượt dò không bao giờ chạm tới code của site.

## Điều mình rút ra

Bảo mật và quyền riêng tư hay bị coi là phải đánh đổi nhau: muốn phát hiện tấn công thì phải lưu nhiều. Ở đây mình thấy phát hiện tấn công vẫn làm được bằng con số tổng theo giờ, không cần biết ai là ai. Với một QA, câu hỏi hữu ích là: "mình cần dữ liệu này để quyết định gì?" Không trả lời được thì không lưu.
