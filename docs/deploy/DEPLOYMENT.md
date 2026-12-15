# Cloudflare và domain Porkbun

## Trạng thái

Website chạy trên https://chilolab.com (Worker `chilolab-portfolio`, repo GitHub `tnpt003/chilolab-portfolio`). Domain mua ở Porkbun, DNS do Cloudflare quản lý; địa chỉ `workers.dev` đã tắt. Hướng dẫn dựng lại từng bước: [SETUP-CLOUDFLARE-EMAIL.md](SETUP-CLOUDFLARE-EMAIL.md).

## Cloudflare Worker

Chọn Worker thay vì Pages: site là static nên chi phí và tính năng tương đương; Cloudflare ưu tiên Workers cho project mới, và sau này có thể thêm API nhỏ (ví dụ OAuth cho Sveltia CMS) trong cùng Worker. Không cần WordPress hoặc dịch vụ trả phí.

Cấu hình nằm trong `wrangler.jsonc`: phục vụ `./dist`, trả `404.html` cho đường dẫn không tồn tại, bỏ dấu `/` cuối (khớp `trailingSlash: 'never'` của Astro). Worker script (`worker/index.ts`) chạy trước mọi request trừ `/_astro/*` và `/favicon.svg` (`run_worker_first`): nó chọn ngôn ngữ, đọc phiên đăng nhập, phủ bản sửa trên trang, phục vụ `/api/*`, `/user/*`, `/admin` và `/admin/manage/*` (`/manage` cũ chuyển 301 sang đó) với D1, R2 và Workers AI, rồi trả static assets cho phần còn lại. Xem [DATABASE.md](../data/DATABASE.md). `public/_redirects` và `public/_headers` áp dụng cho static assets.

Workers Builds (dashboard → chilolab-portfolio → Settings → Build):

1. Git repository: `tnpt003/chilolab-portfolio`, production branch `main`. Root directory: để trống.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
3. Node theo `.nvmrc` (24). Bước build không cần secret. Secret của Worker (Google, Resend, Turnstile, token GitHub cho CMS) đặt bằng `npx wrangler secret put …` và không nằm trong repo; danh sách ở [SETUP-CLOUDFLARE-EMAIL.md](SETUP-CLOUDFLARE-EMAIL.md).
4. Mỗi lần push lên `main` sẽ build và deploy. GitHub Actions (`ci.yml`) chạy song song `format:check`, `verify`, `test:worker`, `test:browser` và smoke test container; nó không deploy và **không chặn deploy**, nên commit làm hỏng test vẫn lên production (chỉ biết khi CI báo đỏ). Publish từ trang web và Sveltia cũng commit thẳng lên `main`.
5. Sau deploy, kiểm tra: cả hai ngôn ngữ, trang dự án, 404, redirect viết hoa và header bảo mật.

Thử cấu hình Worker trên máy, không cần đăng nhập: `npm run dev:worker` (build rồi `wrangler dev`, D1 local; xem DATABASE.md "Chạy trên máy"). Deploy tay (`npx wrangler deploy`) cần `wrangler login` với tài khoản Cloudflare của chủ sở hữu.

Tiếng Anh trước (`worker/site/locale.ts`, chủ site chọn ngày 2026-12-02, thay cho cách đoán theo quốc gia): Worker chạy trước mọi trang (trừ `/_astro/*`). Khách vào từ ngoài site (gõ địa chỉ, Google, link chia sẻ) vào một trang tiếng Việt thì được chuyển 302 sang cùng trang tiếng Anh, ở bất kỳ nước nào. Khi khách đi lại trong site (kể cả bấm nút đổi sang Tiếng Việt), cookie `chilolab_lang` (1 năm) ghi nhớ ngôn ngữ đang xem và được ưu tiên ở lần sau. `hreflang="x-default"` trỏ về bản tiếng Anh. Bot tìm kiếm và trình xem trước link không bị chuyển, nên cả hai ngôn ngữ vẫn được Google lập chỉ mục (trang có hreflang). Trang chưa có bản dịch (ví dụ nháp) thì không chuyển. Mỗi lượt xem trang giờ tính một request Worker (gói miễn phí: 100.000/ngày).

Canonical và sitemap nhắm domain đích https://chilolab.com; URL workers.dev không phải production canonical.

## Lịch sử: kết nối domain (đã xong)

Các bước đã làm khi chuyển chilolab.com sang Cloudflare, giữ lại để dựng lại khi cần:

1. Thêm chilolab.com thành zone trong Cloudflare.
2. Tại Porkbun, đổi nameserver sang đúng nameserver Cloudflare cấp.
3. Chờ zone active.
4. Worker chilolab-portfolio → Settings → Domains & Routes → thêm Custom domain chilolab.com; Cloudflare tự tạo DNS record và certificate.
5. Nếu dùng www.chilolab.com, thêm hostname đó và cấu hình redirect về apex.
6. Xác minh HTTPS, trang Việt–Anh, /PageSpeed-Auth-Auditor → 301 về lowercase, headers, robots và sitemap.

Domain vẫn đăng ký/gia hạn ở Porkbun; đổi nameserver chuyển nơi quản lý DNS.

## WordPress sau này

cms.chilolab.com là hostname đề xuất, chưa tạo vì chưa có origin. Không trỏ vào Worker của portfolio. Chọn hosting PHP/database, TLS và REST endpoint trước khi nối loader và publish webhook.

## Tài liệu

- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/static-assets/routing/
- https://developers.cloudflare.com/workers/ci-cd/builds/
- https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
