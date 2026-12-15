# GitHub public

Repo `tnpt003/chilolab-portfolio` đang public. Mỗi push lên `main` được Cloudflare Workers Builds deploy (xem [DEPLOYMENT.md](DEPLOYMENT.md)). Vì ai cũng đọc được repo, các quy tắc dưới đây vẫn áp dụng cho mọi commit.

## Quy tắc khi commit

- Chạy `git status --short` và xem diff trước khi commit. Chỉ stage source và tài liệu dự định công khai; không dùng force-add cho file đang bị ignore.
- `.gitignore` loại node_modules, dist, .setup, .env, `.dev.vars`, file backup/restore và browser reports. Không commit secret, token, backup D1 hay file khôi phục (chứa email khách).
- Không copy source Auditor, báo cáo QA hoặc phiên đăng nhập vào portfolio.
- Tài liệu có tên chủ sở hữu, GitHub và đường dẫn workspace đã được chủ sở hữu cung cấp; đường dẫn local không được nhúng vào nội dung trang công khai.
- Skill giữ giấy phép và nguồn gốc gốc. Media Pet có ghi chú bản quyền riêng trong `public/media/CREDITS.md`.

## Giấy phép

Chưa đặt giấy phép cho toàn bộ source portfolio vì chủ sở hữu chưa chọn (repo chưa có file LICENSE, kiểm tra ngày 2026-12-15). Public repository cho phép đọc source, không tự động cấp giấy phép MIT cho toàn bộ repo. Không áp giấy phép của skill lên source riêng.

## Lịch sử

Repo được tạo trống ở github.com/new (Public, không thêm README/gitignore/license), rồi push nhánh `main` từ máy. Cloudflare được nối sau đó bằng Workers Builds (không phải Cloudflare Pages như kế hoạch ban đầu). Không gửi token hoặc mật khẩu vào chat.
