---
slug: app-chua-ky-so
locale: vi
title: Vì sao Windows cảnh báo khi bạn tải app của mình
summary: Bộ cài Pet Desktop và PageSpeed-Auth-Auditor chưa được ký số, nên trình duyệt và Windows sẽ hỏi lại trước khi cho chạy. Cảnh báo đó nghĩa là gì, và mình làm gì để bạn yên tâm hơn.
draft: true
---

Lần đầu tải Pet Desktop hay PageSpeed-Auth-Auditor, bạn sẽ gặp ít nhất một cảnh báo. Trình duyệt báo file ít người tải. Windows hiện màn hình xanh "Windows protected your PC". Nhìn thì đáng sợ, nên mình giải thích luôn ở đây.

## Cảnh báo đó nói gì

Windows SmartScreen cảnh báo những file nó chưa đủ "quen": file chưa được ký số, hoặc chưa có nhiều người tải. Cảnh báo này không có nghĩa là đã tìm thấy virus. Nó chỉ nói rằng Windows chưa biết ai làm ra file này.

Ký số (code signing) là cách nhà phát hành gắn danh tính đã được xác minh vào file. Bộ cài của mình hiện chưa được ký số.

**[Cần bạn viết: vì sao chưa ký số, ví dụ chi phí chứng chỉ, và bạn có dự định ký số sau này không.]**

## Mình làm gì để bạn bớt phải đoán

- **Một nguồn tải duy nhất.** Nút tải trên site luôn trỏ tới trang phát hành trên GitHub của chính mình, không qua trang tải trung gian nào.
- **Nói trước khi bạn gặp.** Ngay dưới nút tải có dòng giải thích cảnh báo, và trang sản phẩm có hướng dẫn từng bước: bấm **Keep** trên Chrome, hoặc **… → Keep → Show more → Keep anyway** trên Edge, rồi **More info → Run anyway** khi Windows hỏi.
- **Không cần quyền admin.** Bộ cài chạy trong tài khoản của bạn, không đòi quyền quản trị máy.
- **Chỉ phải qua cảnh báo một lần.** Bản đã cài tự cập nhật, nên bạn không phải tải lại mỗi lần có bản mới.

## Bài học khi làm QA cho chính mình

Ở chỗ làm, mình kiểm thử phần mềm của người khác. Khi tự phát hành, mình nhận ra trải nghiệm của người dùng không bắt đầu từ lúc mở app mà từ lúc bấm nút tải. Cảnh báo SmartScreen là một "lỗi" mình chưa sửa được ngay, nên việc tốt nhất là nói rõ về nó, đúng chỗ người dùng sẽ gặp.

Nếu bạn vẫn kẹt ở bước nào, cứ gửi góp ý cho mình qua trang sản phẩm.
