# Quản lý nội dung bằng CMS

ChiloLab dùng [Sveltia CMS](https://sveltiacms.app/), một CMS miễn phí chạy trên Git. CMS chỉ là giao diện soạn thảo: nó đọc và ghi đúng các file Markdown trong `src/content/`, nên không cần database, hosting CMS hay tài khoản trả phí. Markdown vẫn là nguồn nội dung chính thức.

- Trang quản trị: `public/admin/index.html` → `/admin/index.html`.
- Cấu hình: thư mục `public/admin/config/`, mỗi file một nhóm: `settings.yml` (GitHub, thư mục ảnh, ngôn ngữ), `versions.yml`, `projects.yml`, `notes.yml`, `profile.yml`, `legal.yml` (quyền riêng tư, điều khoản), `ui.yml` (chữ giao diện). `public/admin/index.html` liệt kê các file theo thứ tự bằng `<link rel="cms-config-url">`; Sveltia ghép chúng lại (danh sách collection nối tiếp nhau theo thứ tự đó). Thêm file mới thì phải thêm dòng `<link>`. Worker chỉ cho chủ web đọc các file này.
- Script CMS được ghim phiên bản `0.264.0` kèm mã SRI. Trang admin có `noindex` và bị chặn trong `robots.txt`.

## Cách dùng trên máy (không cần đăng nhập)

Cần trình duyệt Chromium (Chrome, Edge). Firefox/Safari không hỗ trợ chế độ này.

1. Trong thư mục Portfolio chạy `npm.cmd run dev`.
2. Mở `http://localhost:4321/admin/index.html`.
3. Bấm **Work with Local Repository**, chọn thư mục `Portfolio` và cho phép sửa file.
4. Soạn hoặc sửa nội dung rồi bấm Save. CMS ghi thẳng vào file Markdown; xem kết quả ở tab website đang chạy dev.
5. Kiểm tra (`npm.cmd run format`, `npm.cmd run verify`), xem diff rồi tự commit/push bằng Git.

Sau khi đổi cấu hình trong `public/admin/config/` hoặc pull thay đổi mới, tải lại trang CMS.

## Hai ngôn ngữ trong một mục

Từ 2026-12-01, mỗi mục (một phiên bản, một dự án, một ghi chép, trang Về mình, chữ giao diện, quyền riêng tư) chứa cả tiếng Việt và tiếng Anh, thay vì hai collection (VI) và (EN) riêng. File vẫn nằm đúng chỗ cũ (`src/content/<loại>/vi/...` và `.../en/...`); CMS dùng chế độ i18n của Sveltia (`i18n` trong `public/admin/config/settings.yml`).

- Mở một mục là thấy tiếng Việt; chọn **English** ở đầu trình soạn (hoặc bật hiện hai ngôn ngữ cạnh nhau) để sửa bản tiếng Anh. Save lưu cả hai file trong một commit.
- Trường dùng chung (`i18n: duplicate`): trạng thái, thứ tự, nháp, ngày phát hành, link nguồn và link tải, slug, ảnh minh họa dự án, ngày đăng ghi chép, điểm và năm TOEIC, ngày cập nhật quyền riêng tư. Chỉ nhập ở tiếng Việt; bản tiếng Anh tự nhận cùng giá trị và không sửa được ở đó, nên hai bên không còn lệch nhau.
- Trường cần dịch (`i18n: true`): mọi chữ hiển thị, các danh sách (kỹ năng, hành trình, menu, bước cài đặt…) và link menu (bản tiếng Anh dùng `/en/...`). Sửa chữ tiếng Việt thì nhớ sửa bản tiếng Anh tương ứng.
- Trường `locale` ẩn, tự điền `vi` hoặc `en` theo ngôn ngữ.
- Thêm trường mới vào file cấu hình của collection đó trong `public/admin/config/`: chữ thì đặt `i18n: true`; giá trị phải giống nhau ở hai ngôn ngữ thì đặt `i18n: duplicate`. Trong một danh sách (`list`), mọi trường con dùng `i18n: true`.

### Dịch máy (tùy chọn)

Bên cạnh ô chữ ở bản tiếng Anh có nút dịch từ tiếng Việt. Sveltia hỗ trợ Google Cloud Translation (miễn phí 500.000 ký tự/tháng) và một số mô hình AI (Anthropic, OpenAI, Google Gemini, Mistral…); không còn hỗ trợ DeepL. API key nhập trong CMS (menu tài khoản → Settings, hoặc khi bấm dịch lần đầu) và chỉ lưu trong trình duyệt đó, không vào mã nguồn hay repo. Bản dịch máy luôn cần đọc lại trước khi Save. Chọn dịch vụ có thể phát sinh phí là quyết định của chủ site.

## Đăng phiên bản mới cho Desktop Pet

1. Mở **Desktop Pet — Phiên bản** → New. Điền phiên bản (ví dụ `1.5.1`), tiêu đề, tóm tắt, trạng thái, thứ tự (`151`) và nội dung bằng tiếng Việt.
2. Chuyển sang **English** trong cùng mục và dịch tiêu đề, tóm tắt, nội dung. Phiên bản, trạng thái, thứ tự, ngày phát hành và link tự chép từ bản tiếng Việt. Build vẫn báo lỗi nếu thiếu bản dịch.
3. Khi bản đã thật sự lên GitHub Releases: chọn **Đã phát hành**, nhập ngày phát hành thật, link Setup.exe và Portable theo đúng tag, ví dụ:
   - `https://github.com/tnpt003/Pet-Computer/releases/download/v1.5.2/PetComputer-win-Setup.exe`
   - `https://github.com/tnpt003/Pet-Computer/releases/download/v1.5.2/PetComputer-win-Portable.zip`
4. Khối **Tải xuống** trên `/pet-desktop` tự lấy bản đã phát hành mới nhất có link tải; không cần sửa trang dự án.

Chưa muốn công khai thì bật **Nháp**. Muốn viết trước về bản đang làm thì chọn **Đang phát triển** hoặc **Xem trước** và để trống ngày/link tải. Chi tiết quy tắc ở [VERSIONS.md](VERSIONS.md).

## Sửa trang dự án

Collection **Dự án** (hai ngôn ngữ trong một mục) sửa mô tả, ảnh, video và nội dung `/pet-desktop`. Ảnh tải lên được lưu vào `src/assets/`. Tạo dự án mới vẫn làm bằng file (xem [EDITING.md](EDITING.md)) vì cần thêm loại minh họa trong code.

## Sửa trang Về mình

Collection **Về mình / About** có một form chứa cả hai ngôn ngữ. Mọi chữ trên trang `/about` (lời chào, kinh nghiệm, cách làm việc, kỹ năng, hành trình, khóa học, ngoại ngữ, liên hệ) và đoạn giới thiệu ngắn ở trang chủ đều nằm ở đây; file thật là `src/content/profile/vi.yml` và `en.yml`.

- Sửa cả hai ngôn ngữ để chúng nói cùng một điều.
- Điểm và năm TOEIC chỉ nhập ở tiếng Việt và tự chép sang tiếng Anh; build vẫn báo lỗi nếu hai file khác nhau. Ảnh chứng chỉ (đã che thông tin cá nhân) vẫn đặt bằng file, xem `src/assets/certificates/README.md`.
- Mốc phát hành Desktop Pet trong hành trình tự lấy từ ghi chú phiên bản, không thêm tay.
- Không ghi tên khách hàng (NDA) và không ghi ngày học khóa Athena.

## Sửa chữ giao diện (trang chủ, menu, footer, bình luận, góp ý)

Collection **Chữ giao diện** có một form chứa cả hai ngôn ngữ, chia nhóm: Trang chủ, menu, footer · Bình luận · Form góp ý · Đăng nhập & tài khoản · Email báo bản mới, hủy nhận · Số lượt tải. File thật là `src/content/ui/vi.yml` và `en.yml`.

- Mỗi ô có gợi ý "VD (VI): …" là câu tiếng Việt lúc chuyển sang CMS, để biết ô đó hiện ở đâu.
- Giữ nguyên các chỗ trong ngoặc nhọn như `{n}`, `{email}`, `{page}`: web thay chúng bằng số hoặc email thật. Build báo lỗi nếu bản VI và EN khác nhau ở các chỗ này, hoặc nếu một ô bị để trống.

## Sửa trang Quyền riêng tư (/privacy)

Collection **Quyền riêng tư / Privacy** có hai form (Website, Ứng dụng Desktop Pet), mỗi form chứa cả hai ngôn ngữ. File thật nằm ở `src/content/privacy/<vi|en>/`.

- **Website** (`site.md`): tiêu đề, mô tả cho Google, đoạn mở đầu, ngày cập nhật và phần nói về dữ liệu website lưu.
- **Ứng dụng Desktop Pet** (`app.md`): hiện thành một mục có neo `#desktop-pet`, nơi EULA.txt của app trỏ tới. Phần này phải nói đúng như EULA của bản app đang phát hành; sửa một bên thì sửa cả bên kia.
- Có thay đổi thì đổi **Ngày cập nhật** ở tiếng Việt; bản tiếng Anh tự nhận cùng ngày.
- Website sắp thu thập loại dữ liệu mới thì cập nhật trang này **trước** khi bật tính năng (docs/roadmap/DATA-ROADMAP.md). Bản nháp cho phần báo lỗi app nằm ở docs/data/CRASH-REPORTS.md, chỉ dán vào khi app thật sự có tính năng đó.

## Sửa trực tiếp trên trang

Từ 2026-12-02, chủ site sửa chữ và thay ảnh ngay trên website, giống WordPress: lưu là khách thấy luôn, không cần chờ build. Sveltia vẫn dùng cho thân bài Markdown, thêm mục mới và các trường không phải chữ (trạng thái, ngày, link).

1. Đăng nhập owner, mở trang cần sửa và bấm **Sửa trên trang** ở dải vàng.
2. Chữ sửa được có viền chấm vàng. Bấm vào, gõ, rồi **Enter** để lưu (**Esc** để hủy). Khách thấy chữ mới trong vòng 10 giây.
3. Ảnh sửa được (ảnh dự án, bộ sưu tập ảnh, ảnh chân dung) có nút **Thay ảnh**. Chọn PNG, JPEG hoặc WebP (tối đa 8 MB). Ảnh đổi cho cả hai ngôn ngữ.
4. Xong thì bấm **Xuất bản (n)**: mọi thay đổi được ghi vào file YAML/Markdown trong **một** commit, ảnh vào `src/assets/live/`. Site build lại ở nền (1–3 phút), trong lúc đó trang vẫn hiện bản đã sửa. Dải vàng báo khi bản build lên.
5. **Bỏ thay đổi** xóa mọi chỗ sửa chưa xuất bản; trang trở về bản đang có.

Lưu ý:

- Mỗi ngôn ngữ sửa riêng: sửa `/en/...` là sửa bản tiếng Anh. Nhớ sửa cả bản kia.
- Chỉ sửa được chữ một dòng (tiêu đề, đoạn giới thiệu, menu, footer, mô tả dự án, tóm tắt phiên bản, mục trang Về mình). Thân bài Markdown, thẻ `<title>` và mô tả cho Google đổi theo khi bản build xuất bản lên.
- Chưa xuất bản mà sửa cùng trường đó trong Sveltia thì chữ trên trang vẫn là chữ sửa trực tiếp cho tới khi xuất bản hoặc bỏ thay đổi.
- Xuất bản báo `commit_failed` khi `main` vừa có commit khác (ví dụ một lần Save trong Sveltia): đợi vài giây rồi bấm lại.
- Thêm phần mới vào trang thì gắn `field()` / `imageField()` từ `src/lib/edit.ts` cho chữ và ảnh của nó. `npm run verify` kiểm tra mọi chỗ gắn đều trỏ đúng trường và đúng chữ.

## Trang Nội dung: khối và thư viện ảnh

`/admin/manage/content` (menu **Nội dung → Sửa trang, khối, ảnh**) gom việc quản lý nội dung kiểu WordPress/Drupal, không cần Sveltia:

- **Sửa trên trang**: danh sách chỗ đã sửa trực tiếp (chữ, ảnh), nút **Xuất bản** và **Bỏ** từng chỗ hoặc tất cả.
- **Khối nội dung**: khối tự thêm vào trang chủ hoặc trang Về mình, đặt **sau một phần có sẵn** hoặc ở cuối trang (giống region/block của Drupal). Bốn loại: **Chữ** (tiêu đề + đoạn văn), **Ảnh + chữ** (kèm tối đa 2 nút), **Kêu gọi hành động** (dải màu đậm, 1–2 nút), **Danh sách thẻ** (2–4 thẻ, link tùy chọn). Form nhận cả tiếng Việt và tiếng Anh một lần; thiếu hay sai thì form hiện lại kèm lỗi, không commit gì. Mỗi khối có **Đổi vị trí** (vị trí, thứ tự, nháp) và **Xóa**.
- **Thư viện ảnh**: ảnh trong `src/assets` (trừ `certificates/`, có thông tin cá nhân), tải ảnh mới vào `src/assets/live/`.

Thêm, đổi vị trí, xóa khối và tải ảnh lên đều là **một commit** lên `main` (qua `CMS_GITHUB_TOKEN`, `worker/editing/repo.ts`), nên cần một lần build (1–3 phút) mới thấy trên site. Khi khối đã lên, chữ trong khối (tiêu đề, đoạn văn, nút, thẻ) và ảnh của nó sửa trực tiếp trên trang như mọi chỗ khác; nút ✎ Sửa của khối mở đúng dòng của nó ở trang Nội dung. Link trong nút và thẻ phải bắt đầu bằng `/`, `https://` hoặc `mailto:`; bản tiếng Anh nên trỏ tới `/en/...`.

File khối nằm ở `src/content/blocks/<vi|en>/<id>.yml` (schema `blocks` trong `src/collections/blocks.ts`, hiển thị bằng `src/components/shared/Block.astro`). Build báo lỗi nếu một khối thiếu một ngôn ngữ, hoặc hai bản khác nhau ở vị trí, loại, ảnh hay số nút/thẻ.

## Dùng CMS online bằng tài khoản owner (Gmail)

Trên chilolab.com, `/admin` chỉ mở cho phiên đăng nhập owner (`users.role = 'owner'`), giống `/admin/manage`. Không cần tài khoản GitHub riêng trong trình duyệt: Worker (`worker/editing/cms.ts`) giữ một GitHub token dạng secret và chỉ trao nó cho phiên owner.

Thiết lập một lần:

1. Tạo GitHub fine-grained token: Settings → Developer settings → Fine-grained tokens. Repository access: **Only select repositories** → `tnpt003/chilolab-portfolio`. Permissions: **Contents: Read and write** (Metadata: Read tự bật). Đặt hạn dùng (ví dụ 90 ngày) và ghi nhớ ngày gia hạn.
2. Lưu vào Worker: `npx wrangler secret put CMS_GITHUB_TOKEN` rồi dán token (hoặc Cloudflare dashboard → Worker → Settings → Variables and Secrets). Không đưa token vào mã nguồn hay `.dev.vars` được commit.
3. Deploy như thường lệ.

Dùng hằng ngày:

1. Đăng nhập tại `/user/login` bằng Gmail owner (hoặc mã email).
2. Mở `https://chilolab.com/admin`: CMS tự đăng nhập. `public/admin/boot.js` lấy token từ `/api/cms/token` (chỉ trả cho phiên owner), lưu vào `localStorage["sveltia-cms.user"]` rồi mới nạp Sveltia. Nếu bước này lỗi, trang vẫn hiện nút **Sign In with GitHub** như cũ: cửa sổ nhỏ mở `/api/cms/auth`, kiểm tra phiên owner và trả token; không có trang đăng nhập GitHub nào.
3. Soạn và Save: mỗi lần Save là một commit lên `main`, Workers Builds build lại website (thường 1–3 phút). Trong lúc đó, dải vàng của owner trên website hiện **Đang build bản mới (n phút)…**, rồi **Bản mới đã lên site** kèm nút **Tải lại trang**. Quá 15 phút mà chưa xong thì dải vàng báo có thể bị lỗi: xem Workers Builds trong Cloudflare dashboard. Cách hoạt động: lúc build, site ghi commit của mình vào `/build.json`; `/api/cms/deploy` (chỉ owner) so commit đó với commit mới nhất trên `main` bằng `CMS_GITHUB_TOKEN`.

Trình soạn: mỗi mục mở ra dạng một trang form (không chia đôi). Nút **Xem trước** cạnh **Save** thay form bằng bản xem trước dùng CSS thật của site, gồm cả thay đổi chưa lưu; bấm **Quay lại sửa** để về form. Dự án, ghi chú phiên bản và quyền riêng tư có template giống trang public (`public/admin/editor.js`, nạp dạng module; bố cục và nút Xem trước ở `editor/layout.js`, mỗi template một file trong `editor/previews/`); các mục khác dùng preview mặc định của Sveltia. Nếu tắt **Show Preview** trong menu ⋮, nút Xem trước ẩn đi và trình soạn trở về bố cục gốc của Sveltia.

Menu: **Chữ giao diện → Menu đầu trang và footer** chứa link menu đầu trang, tiêu đề cột dự án và các cột footer (thêm, xóa, kéo đổi thứ tự). Link trong site bắt đầu bằng `/`; bản tiếng Anh dùng `/en/...`. Nút đổi ngôn ngữ và cột dự án luôn tự thêm. Link không bắt đầu bằng `/`, `https://` hay `mailto:` làm build lỗi (site cũ giữ nguyên); link trong site trỏ tới trang không có thì vẫn deploy, nhưng GitHub Actions (`npm run verify`) báo lỗi, nên xem tab Actions sau khi đổi menu.

Bố cục: **Chữ giao diện → Bố cục** chọn phần nào hiện và theo thứ tự nào trên trang chủ và trang Về mình (kéo để đổi thứ tự, xóa để ẩn). Phần đầu trang (hero) chứa tiêu đề trang nên bắt buộc giữ; mỗi phần chỉ một lần, sai thì build lỗi và site cũ giữ nguyên. Ẩn phần Dự án hoặc Về ChiloLab thì sửa luôn các link `#projects`, `#about` trong menu, nếu không GitHub Actions báo link hỏng.

Ảnh: ảnh chân dung nằm ở **Về mình → Ảnh chân dung**; ảnh chia sẻ link mặc định ở **Chữ giao diện → Chữ phụ**. Cả hai lưu trong `src/assets`, Astro tự nén. Chữ thương hiệu cạnh logo và dòng bản quyền (`{year}` là năm hiện tại) ở **Chữ giao diện → Trang chủ, menu, footer**.

Không đưa vào CMS (cố ý): màu, font và bố cục chi tiết theo DESIGN.md, để giữ độ tương phản WCAG AA và hệ thiết kế đã chốt.

Sửa ngay từ trang web: khi đăng nhập owner, dải vàng trên cùng có **Sửa trang này**, **Mở CMS** và **Mở trang quản trị**; mỗi phần của trang (hero, từng dự án, khung tải xuống, các mục trang Về mình, quyền riêng tư, footer…) có nút **✎ Sửa** ở góc phải, mở thẳng mục đó trong CMS. Phần nào sửa ở mục nào được khai báo bằng thuộc tính `data-edit` (link dựng bằng `src/lib/edit.ts`); thêm phần mới thì gắn `data-edit` cho nó. Khách không thấy và không tải gì thêm: script chỉ chạy khi có cookie gợi ý owner và `/api/me` xác nhận.

Người không phải owner mở `/admin` bị chuyển sang trang đăng nhập (hoặc nhận 403 nếu đã đăng nhập bằng tài khoản thường); `/api/cms/auth` và `/api/cms/token` trả lỗi và không lộ token (`/api/cms/token` còn từ chối yêu cầu từ trang khác qua `Sec-Fetch-Site`). Token nằm trong `localStorage` của trình duyệt owner; trên máy dùng chung, bấm Sign Out trong CMS và đăng xuất khỏi trang khi xong. Token hết hạn hoặc bị thu hồi thì tạo token mới và chạy lại bước 2. Phiên owner hết hạn sau 7 ngày.

## Nâng cấp phiên bản CMS

Đổi số phiên bản trong `CMS_SRC` của `public/admin/boot.js`, tính lại SRI rồi thay giá trị `CMS_INTEGRITY`:

```sh
curl -sL https://unpkg.com/@sveltia/cms@<phiên-bản>/dist/sveltia-cms.js | openssl dgst -sha384 -binary | openssl base64 -A
```

Các file trong `public/admin/config/` không ghi URL schema ở đầu (mỗi file chỉ là một phần nên trình soạn sẽ báo thiếu trường); không cần sửa gì ở đó khi nâng cấp. Phiên bản Sveltia phải còn hỗ trợ nhiều thẻ `<link rel="cms-config-url">` (có từ trước 0.264.0).
