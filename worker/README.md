# Bản đồ Worker: phần chạy trên máy chủ

Các trang của chilolab.com là file tĩnh do Astro tạo ra (xem `src/README.md`). Worker là phần chạy trên Cloudflare trước mọi trang, và lo những việc mà trang tĩnh không làm được: đăng nhập, bình luận, góp ý, đếm lượt tải, sửa nội dung, trang quản trị. Dữ liệu nằm trong Cloudflare D1 (`migrations/`) và R2. Xem thêm `docs/data/DATABASE.md`.

## Hai file ở ngoài cùng

| File       | Làm gì                                                                                                                            |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `index.ts` | Cửa vào: nhận mọi yêu cầu, xem URL rồi chuyển cho file phụ trách. API góp ý (`/api/feedback`) và đếm lượt bấm tải cũng nằm ở đây. |
| `env.ts`   | Danh sách biến môi trường, secret, các kết nối (D1, R2, AI) và các hàm nhỏ dùng chung (trả JSON, chuyển hướng...).                |

## Tra theo URL

| URL                                                    | File                                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------------------- |
| Mọi trang (chuyển khách mới sang tiếng Anh)            | `site/locale.ts`                                                       |
| `/media/...` (video, tua được)                         | `site/media.ts`                                                        |
| `/api/auth/google...`, `/api/auth/logout`, `/api/me`   | `account/auth.ts`                                                      |
| `/api/auth/email/...` (đăng nhập bằng mã 6 số)         | `account/email-login.ts`                                               |
| `/api/comments`                                        | `community/comments.ts` (lọc bình luận xấu: `community/moderation.ts`) |
| `/api/feedback`                                        | `index.ts` (ảnh đính kèm: `community/files.ts`)                        |
| `/api/subscriptions...` (email báo phiên bản mới)      | `community/releases.ts`                                                |
| `/api/crash-reports` (báo lỗi từ app, đang tắt)        | `community/crashes.ts`                                                 |
| `/api/downloads/stats` (lượt tải từ GitHub)            | `services/github.ts`                                                   |
| `/api/live...` (chủ web sửa chữ, ảnh ngay trên trang)  | `editing/live.ts`                                                      |
| `/admin`, `/api/cms/...` (trình soạn thảo Sveltia CMS) | `editing/cms.ts`                                                       |
| `/admin/manage/...` (trang quản trị)                   | `admin/manage.ts`                                                      |

## Các thư mục

| Thư mục      | Chứa gì                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `account/`   | Đăng nhập và tài khoản. `auth.ts`: Google, đăng xuất, thông tin tài khoản. `email-login.ts`: mã 6 số qua email. `session.ts`: cookie phiên đăng nhập. `security.ts`: đếm lượt đăng nhập, báo chủ web khi có dấu hiệu tấn công.                                                                                                                                                                                                                   |
| `community/` | Những gì khách gửi lên. `comments.ts`: bình luận. `moderation.ts`: lọc bình luận xấu (danh sách từ + AI). `files.ts`: ảnh đính kèm góp ý. `releases.ts`: đăng ký và gửi email báo phiên bản mới. `crashes.ts`: báo lỗi từ app.                                                                                                                                                                                                                   |
| `admin/`     | Trang quản trị `/admin/manage`, chỉ chủ web mở được. `manage.ts`: tổng quan, bình luận, góp ý, lượt tải, người dùng, cài đặt, nhật ký. `manage-content.ts`: trang Nội dung (khối nội dung, thư viện ảnh). `manage-phase2.ts`: Email bản mới, Báo lỗi app. `manage-ui.ts`: giao diện chung của trang quản trị. `settings.ts`: đọc và lưu các cài đặt web (bảng `settings` trong D1). `access.ts`: mở trang quản trị trên máy mình khi phát triển. |
| `editing/`   | Sửa nội dung web. `live.ts`: sửa ngay trên trang rồi bấm Publish. `cms.ts`: cho trình soạn thảo `/admin` đăng nhập. `repo.ts`: đọc và ghi file lên GitHub (mỗi lần lưu là một commit).                                                                                                                                                                                                                                                           |
| `site/`      | Việc chung của web. `locale.ts`: chọn ngôn ngữ. `media.ts`: phát video. `maintenance.ts`: dọn dữ liệu hằng ngày và sao lưu hằng tuần lên R2.                                                                                                                                                                                                                                                                                                     |
| `services/`  | Dịch vụ bên ngoài. `mail.ts`: gửi email (Resend). `github.ts`: lấy lượt tải từ GitHub Releases. `turnstile.ts`: kiểm tra chống spam (Cloudflare Turnstile).                                                                                                                                                                                                                                                                                      |

Kiểm thử của Worker nằm ở `tests/worker/`, chia nhóm giống hệt thư mục này (xem `tests/README.md`).
