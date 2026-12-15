# Kiểm thử tự động

Có hai loại test. Cả hai chạy trên GitHub Actions sau mỗi lần push (`.github/workflows/ci.yml`).

| Thư mục          | Kiểm tra gì                                                                                               | Lệnh                   |
| ---------------- | --------------------------------------------------------------------------------------------------------- | ---------------------- |
| `tests/worker/`  | Phần máy chủ (`worker/`), chạy với database SQLite thật dựng từ `migrations/`. Không cần trình duyệt.     | `npm run test:worker`  |
| `tests/browser/` | Các trang mở trong trình duyệt thật (Playwright), cả máy tính và điện thoại, kèm kiểm tra trợ năng (axe). | `npm run test:browser` |

## `tests/worker/`: chia nhóm giống `worker/`

Code ở `worker/<nhóm>/` thì test nằm ở `tests/worker/<nhóm>/`. Bản đồ các nhóm: `worker/README.md`.

| Thư mục      | File test                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `account/`   | `google` (đăng nhập Google), `email-login` (mã 6 số), `security` (bảo vệ đăng nhập), `privacy` (không lưu IP, không lưu token thô, đúng như trang /privacy)    |
| `community/` | `comments` (bình luận), `feedback` (góp ý, ảnh đính kèm), `releases` (gửi email bản mới), `subscriptions` (đăng ký và hủy nhận email), `crashes` (báo lỗi app) |
| `admin/`     | `admin-gate` (chỉ chủ web vào được `/admin/manage`), `admin-actions` (các nút trong trang quản trị), `manage-content` (trang Nội dung)                         |
| `editing/`   | `live` (sửa ngay trên trang), `cms` (đăng nhập trình soạn thảo `/admin`)                                                                                       |
| `site/`      | `locale` (chuyển khách mới sang tiếng Anh), `maintenance` (dọn dữ liệu, sao lưu)                                                                               |

Hai file ở ngoài cùng không phải là test mà là phần dựng môi trường cho test:

- `harness.ts`: dựng database giả lập D1 từ `migrations/`, các kết nối giả, và chặn mọi yêu cầu ra ngoài (Resend, Turnstile, GitHub).
- `hooks.mjs`: giúp Node chạy thẳng code TypeScript của Worker.

## `tests/browser/`

| File                | Kiểm tra gì                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `pages.spec.ts`     | Từng trang: bố cục, trợ năng, ảnh và video, đổi ngôn ngữ, lịch sử phiên bản, nút tải Auditor bản mới nhất.                |
| `community.spec.ts` | Phần khách tương tác: bình luận, góp ý, đăng nhập, trang tài khoản, hủy nhận email, thanh công cụ của chủ web, trang 404. |

`pages.spec.ts` ghi cứng phiên bản Auth Auditor mới nhất: khi phát hành bản Auditor mới, sửa cả file này.
