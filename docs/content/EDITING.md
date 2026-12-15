# Chỉnh nội dung ChiloLab

## Chạy trên máy

Mở terminal trong Portfolio và chạy `npm.cmd run dev`, rồi mở địa chỉ localhost được in ra. Chỉnh file, lưu và xem lại trình duyệt. Dừng bằng Ctrl+C.

## Sửa dự án

- Tiếng Việt: `src/content/projects/vi/`.
- Tiếng Anh: `src/content/projects/en/`.
- Giữ cùng slug cho hai bản dịch; tên thư mục đã phân biệt ngôn ngữ.
- Phần giữa hai dòng `---` là dữ liệu; bên dưới là nội dung bài viết.
- `draft: true` ẩn dự án. Luôn đặt cả hai bản dịch ở cùng trạng thái draft.
- `repoUrl`, `demoUrl`, `downloadUrl` là tùy chọn; bỏ hẳn dòng nếu chưa có link thật.

## Thêm ảnh/video

Ảnh đặt trong `src/assets/`. Trường preview có image (đường dẫn tương đối từ file Markdown), alt (mô tả ảnh theo ngôn ngữ), caption (chú thích). Xem Desktop Pet làm ví dụ. Astro tạo WebP nhiều kích thước khi build.

Video MP4 đặt trong `public/media/`, khai báo `video: /media/ten-video.mp4`. Giữ tên chỉ gồm chữ thường, số và dấu gạch ngang. Video hiển thị có điều khiển, không tự phát. Trường `videoPoster` (ảnh trước khi phát), `videoCaption` (video dài bao lâu, có tiếng không, build nào) và `gallery` (ảnh chụp thật dưới video) dùng được cho mọi dự án.

Không dùng screenshot chứa tài khoản khách hàng, kết quả audit riêng hoặc thông tin đăng nhập. Ghi nguồn và phiên bản sản phẩm trong chú thích.

## Thêm dự án

Copy một file đang có vào cả hai thư mục ngôn ngữ. Đổi slug, title, description, order và nội dung. `kind` hiện có `pet`, `auditor` và `site` (`site` là chính website, hiện ở `/about` và không nằm trong danh sách dự án); muốn có loại khác cần mở rộng schema và visual fallback trước. Có ảnh preview thật thì ảnh được ưu tiên.

## Sửa trang chủ

Chữ giao diện (tiêu đề, lời giới thiệu, menu, footer, thứ tự section) nằm trong `src/content/ui/{vi,en}.yml`; phần giới thiệu bản thân (facts, kỹ năng, kinh nghiệm) nằm trong `src/content/profile/{vi,en}.yml`. Sửa cả hai ngôn ngữ và giữ nguyên các `{placeholder}`. Cách nhanh nhất là chủ site sửa ngay trên trang hoặc ở CMS (xem [CMS.md](CMS.md)). Màu nằm trong `src/styles/tokens.css`. Không cần sửa layout để đổi mô tả dự án.

## Kiểm tra và xuất bản

1. `npm.cmd run format`.
2. `npm.cmd run verify`.
3. `npm.cmd run test:worker` nếu đã sửa `worker/` hoặc `migrations/` (docs/data/DATABASE.md).
4. `npm.cmd run test:browser` nếu đã cài Chromium bằng `npx.cmd playwright install chromium`.
5. Xem lại cả bản Việt/Anh và màn hình điện thoại.
6. Push lên `main` là **deploy thật**: Cloudflare Workers Builds build và đưa lên https://chilolab.com, còn GitHub Actions chạy kiểm tra song song (không chặn deploy). Xem [DEPLOYMENT.md](../deploy/DEPLOYMENT.md).

Có thể chỉnh Markdown ngay trên GitHub. Commit lên `main` cũng là deploy, giống mục 6. Website có thể chưa cập nhật ngay vì phải chờ build thành công.
