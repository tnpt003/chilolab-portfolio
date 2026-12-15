# Bản đồ code: trang nào nằm ở đâu

Mỗi trang trên chilolab.com gồm ba phần, nằm ở ba thư mục khác nhau:

1. **Đường dẫn (route)**, trong `pages/`: tên file và thư mục trùng với URL. Các file này chỉ có vài dòng, nạp dữ liệu rồi gọi phần giao diện.
2. **Giao diện (HTML/CSS của trang)**, trong `components/<tên trang>/`. Muốn sửa bố cục một trang thì mở thư mục này.
3. **Nội dung (chữ, ảnh)**, trong `content/` và `assets/`. Muốn sửa câu chữ thì sửa ở đây, không sửa trong giao diện.

Bản tiếng Anh dùng chung giao diện với bản tiếng Việt: `pages/en/...` chỉ là bản sao của route, còn chữ lấy từ file `en` trong `content/`.

## Tra theo URL

| URL (tiếng Việt / tiếng Anh)                                               | Route trong `pages/`                                             | Giao diện trong `components/`                                                                                                                      | Nội dung                                                                                                 |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `/` , `/en/` (trang chủ)                                                   | `index.astro`                                                    | `home/Home.astro`                                                                                                                                  | `content/ui/` (mục home), `content/projects/`, `content/profile/`, `content/blocks/`                     |
| `/introduce` (Giới thiệu bản thân)                                         | `introduce.astro`                                                | `introduce/AboutPage.astro` (mỗi phần một file: `Hero`, `Experience`, `HowIWork`, `Skills`, `Journey`, `Courses`, `Built`, `Languages`, `Contact`) | `content/profile/<vi\|en>.yml`, `content/blocks/`                                                        |
| `/about` (Về website này)                                                  | `about.astro`                                                    | `project/ProjectPage.astro`                                                                                                                        | `content/projects/<vi\|en>/chilolab-website.md`                                                          |
| `/pet-desktop`, `/pagespeed-auth-auditor` (trang sản phẩm)                 | `[slug].astro`                                                   | `project/ProjectPage.astro`                                                                                                                        | `content/projects/<vi\|en>/<slug>.md`, ảnh trong `assets/pet-desktop/`, `assets/pagespeed-auth-auditor/` |
| `/<sản phẩm>/versions` và `/<sản phẩm>/versions/<phiên bản>`               | `[slug]/versions/index.astro`, `[slug]/versions/[version].astro` | `versions/`                                                                                                                                        | `content/versions/<vi\|en>/<sản phẩm>/<phiên bản>.md`                                                    |
| `/<sản phẩm>/feedback` (góp ý)                                             | `[slug]/feedback.astro`                                          | `feedback/FeedbackPage.astro`                                                                                                                      | `content/ui/`                                                                                            |
| `/notes`, `/notes/<bài>` (ghi chú)                                         | `notes/index.astro`, `notes/[note].astro`                        | `notes/`                                                                                                                                           | `content/notes/<vi\|en>/<bài>.md`                                                                        |
| `/privacy`, `/terms`                                                       | `privacy.astro`, `terms.astro`                                   | `legal/`                                                                                                                                           | `content/privacy/<vi\|en>/`, `content/terms/<vi\|en>/`                                                   |
| `/user/login`, `/user/account`, `/user/unsubscribe` (đăng nhập, tài khoản) | `user/`                                                          | `user/UserPage.astro`                                                                                                                              | `content/ui/`                                                                                            |
| `/admin`, `/admin/manage/...` (trang quản trị của chủ web)                 | không có trong `src/`                                            | không có trong `src/`                                                                                                                              | `/admin` là `public/admin/`; `/admin/manage` do Worker tạo: `worker/admin/`                              |

`[slug]` và `[version]` trong tên file nghĩa là "một phần của URL thay đổi theo từng sản phẩm hay phiên bản".

## Các thư mục khác trong `src/`

| Thư mục                             | Chứa gì                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/shared/`                | Phần giao diện dùng ở nhiều trang: logo, icon, khung cửa sổ (`WindowBar`), bình luận (`Comments`), số lượt tải, nhân vật slime (`SlimeHost`), khối nội dung (`Block`), hình minh họa sản phẩm.                                                                                                                                                                        |
| `layouts/Base.astro`                | Khung chung của mọi trang: thẻ `<head>`, menu trên cùng, chân trang. Script chạy trên trình duyệt nằm ở `Base.client.ts`; thanh công cụ của chủ web ở `layouts/owner/` (`deploy`, `live-editor`).                                                                                                                                                                     |
| `styles/`                           | CSS, chia giống `components/`. Xem mục "Tìm CSS của một phần trang" bên dưới.                                                                                                                                                                                                                                                                                         |
| `lib/`                              | Code TypeScript đọc nội dung và tạo đường dẫn (`content.ts`, `versions.ts`, `notes.ts`...). Không có HTML.                                                                                                                                                                                                                                                            |
| `content/`                          | Toàn bộ chữ của web, mỗi ngôn ngữ một file. Chữ giao diện (menu, nút, chân trang) nằm trong `content/ui/<vi\|en>.yml`.                                                                                                                                                                                                                                                |
| `assets/`                           | Ảnh, chia theo trang: `pet-desktop/`, `pagespeed-auth-auditor/` (mỗi thư mục có `gallery/`), `chilolab-website/`, `introduce/` (chân dung, huy hiệu). `versions/`: ảnh trong bài phiên bản (CMS tải ảnh mới vào đây). `certificates/`: chứng chỉ, không hiện trong thư viện ảnh của trang quản trị. `live/`: ảnh chủ web tải lên khi sửa trên trang (tự tạo khi cần). |
| `content.config.ts`, `collections/` | Quy định mỗi loại nội dung có những trường nào: mỗi loại một file trong `collections/` (`projects`, `versions`, `notes`, `blocks`, `profile`, `ui`, `legal`; phần dùng chung trong `shared`; chữ giao diện `ui` chia nhóm trong `collections/ui/`: `site`, `community`, `account`, `owner`, `pages`).                                                                 |

## Script chạy trên trình duyệt

Script dài của một component nằm cạnh nó, cùng tên với đuôi `.client.ts`. Component chỉ nạp file đó bằng `<script>import './X.client.ts';</script>`.

- `layouts/Base.client.ts`: thanh công cụ của chủ web; phần trong `layouts/owner/` (`deploy` báo web đã cập nhật chưa, `live-editor` sửa chữ và ảnh ngay trên trang).
- `components/shared/Comments.client.ts`: bình luận; phần trong `components/shared/comments/` (`list` tải và chia trang, `item` một bình luận và các nút, `composer` ô viết bình luận mới, `editor` ô soạn chữ, `dom` hàm nhỏ, `types`).
- `components/user/UserPage.client.ts`: trang đăng nhập, tài khoản, hủy nhận email; phần trong `components/user/scripts/` (`login`, `email-code` đăng nhập bằng mã email, `account`, `unsubscribe`, `types`).

## Tìm CSS của một phần trang

Mỗi trang có một file `styles/pages/<tên trang>.css`. Trang dài thì file đó chỉ liệt kê các file nhỏ trong thư mục cùng tên, mỗi file là một phần của trang:

- Trang chủ, `pages/home/`: `hero` (mặt bàn và khung ảnh), `cat` (con mèo đi dạo), `projects` (các dòng sản phẩm, kỹ năng tóm tắt), `about` (đoạn giới thiệu), `taskbar` (thanh tác vụ cuối phần đầu trang).
- Giới thiệu, `pages/introduce/`: `hero` (tên, ảnh khung tai mèo), `work` (công việc, học vấn, TOEIC), `how-i-work` (4 bước làm việc), `skills` (kỹ năng), `journey` (hành trình), `learning` (chứng chỉ, khóa học), `built` (sản phẩm đã làm), `contact` (liên hệ), `motion` (tắt chuyển động khi người xem yêu cầu).
- Trang sản phẩm, `pages/project/`: `hero`, `media` (video, ảnh), `gallery-viewer` (xem ảnh lớn), `whats-new` (có gì mới), `download` (khung tải về), `install`. Phần cài đặt chia tiếp trong `pages/project/install/`: `steps` (các bước), `shots` (khung hình), `browser-warning` (cảnh báo trình duyệt), `smartscreen` (cảnh báo Windows), `ring` (vòng nhấp nháy quanh nút cần bấm).

Phần dùng ở nhiều trang nằm trong `styles/shared/`: `window` (khung cửa sổ), `blocks` (khối nội dung), `owner` (công cụ của chủ web), `slime/` (`character` là hình con slime, `motion` là chuyển động, `placement` là chỗ nó đứng trên từng trang) và `comments/` (`forms` là ô nhập dùng chung, `layout` là bố cục phần bình luận, `list` là danh sách bình luận).

Còn lại: `base.css` (chữ, link, nút), `layout.css` (menu, chân trang), `print.css` (khi in), `tokens.css` (màu, cỡ chữ, khoảng cách).

`global.css` và mọi file chỉ có dòng `@import` đều nạp theo thứ tự: file sau thắng file trước khi hai quy tắc mạnh ngang nhau, nên đừng đổi thứ tự.

## Ngoài `src/`

- `worker/`: phần chạy trên máy chủ Cloudflare (đăng nhập, bình luận, góp ý, đếm lượt tải, trang quản trị). Bản đồ riêng: `worker/README.md`.
- `public/`: file đưa lên nguyên trạng (favicon, video, trình soạn thảo `/admin`).
- `docs/`: hướng dẫn. Muốn sửa chữ trên web thì đọc `docs/content/EDITING.md` trước.
