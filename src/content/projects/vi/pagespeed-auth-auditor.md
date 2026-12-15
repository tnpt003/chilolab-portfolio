---
title: Auth Auditor
slug: pagespeed-auth-auditor
locale: vi
description: Ứng dụng QA website trên Windows. Kiểm tra trạng thái từng URL, crawl cả site, đo PageSpeed hoặc Lighthouse kể cả trang cần đăng nhập, rồi xuất mọi kết quả ra Excel.
kind: auditor
order: 2
stack: ['Electron', 'Node.js', 'Lighthouse', 'Puppeteer', 'ExcelJS']
downloadNote: 'App chưa được ký số, nên trình duyệt và Windows có thể cảnh báo lúc tải và lúc chạy. Bấm Keep rồi Run anyway như các bước cài đặt. Không cần quyền admin. Cần có Google Chrome.'
install:
  - icon: download
    title: 'Tải bộ cài'
    text: 'Bấm nút **Tải Auth Auditor bản mới nhất cho Windows** để tải `PageSpeed-Auth-Auditor-Setup-win.exe`. Muốn chạy không cần cài thì chọn **Bản Portable**.'
  - icon: archive
    title: 'Giữ file lại'
    text: 'Nếu trình duyệt báo file ít người tải, bấm **Keep** (Chrome) hoặc **… → Keep → Show more → Keep anyway** (Edge).'
    shot: keep
  - icon: shield
    title: 'Chạy bộ cài'
    text: 'Mở file vừa tải. Nếu Windows báo "Windows protected your PC", bấm **More info → Run anyway**.'
    shot: smartscreen
  - icon: login
    title: 'Mở Login Browser'
    text: 'Trong app, bấm **Open Login Browser**; đăng nhập ở cửa sổ Chrome đó nếu website cần. Xong là kiểm tra URL, crawl hoặc đo tốc độ được. Bản cài tự kiểm tra cập nhật.'
preview:
  image: ../../../assets/pagespeed-auth-auditor/auditor-main-screen.png
  alt: Màn hình chính của Auth Auditor 1.6.0 với bước 1 mở Login Browser và bước 2 chọn URL, nhập tay hoặc crawl website.
gallery:
  - image: ../../../assets/pagespeed-auth-auditor/gallery/crawl-running.png
    alt: Đang crawl chilolab.com, app hiện trang đang kiểm tra, số trang đã kiểm tra và đang chờ, cùng bốn con số tóm tắt kết quả.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/batch-complete.png
    alt: Hết một đợt 12 trang, app hỏi crawl tiếp 12 trang nữa hay kết thúc crawl và giữ kết quả.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/export-report.png
    alt: Thông báo đã xuất báo cáo Site Health ra Excel, có nút mở file và mở thư mục, bên dưới là bảng kết quả có ô lọc cho từng cột.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/audit-completed.png
    alt: Đo bằng Lighthouse xong 3 trang, kết quả được lưu ra file Excel, có nút mở file.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/restore-prompt.png
    alt: Mở lại app sau khi tắt giữa lúc crawl, app báo tìm thấy phiên crawl đã lưu với 26 kết quả, có nút Open và Crawl History.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/restored-crawl.png
    alt: Phiên crawl đã mở lại, có nút Continue Stopped Crawl để crawl tiếp và nút xuất báo cáo.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/crawl-history.png
    alt: Hộp thoại Crawl History liệt kê phiên crawl đã lưu, với nút Open, Export, Rename và Delete.
  - image: ../../../assets/pagespeed-auth-auditor/gallery/never-open-list.png
    alt: Never-open list có ô thêm link hoặc đường dẫn, và các luật có sẵn để không bao giờ mở link đăng xuất, xóa hay link một lần trong email.
---

Auth Auditor (trước đây tên là PageSpeed-Auth-Auditor) là app desktop (Electron) mình làm cho việc QA website, với ba luồng làm việc:

- Kiểm tra sức khỏe các URL được nhập trực tiếp.
- Crawl từ một URL ban đầu để khám phá trang và tạo báo cáo Site Health.
- Đo các URL Desktop/Mobile đã chọn bằng PageSpeed Insights hoặc Lighthouse.

Ảnh bên dưới là app thật đang crawl chính trang chilolab.com này.

## Trang công khai và trang cần đăng nhập

PageSpeed Insights phục vụ các trang công khai. Lighthouse là phương thức riêng để đo các trang cần phiên đăng nhập từ Login Browser. Lỗi PageSpeed không tự động chuyển phương thức sang Lighthouse.

## Crawl an toàn khi đang đăng nhập

Crawl qua Login Browser là thao tác bằng chính tài khoản của bạn, nên crawler không bao giờ mở các link làm thay đổi dữ liệu: xóa, đăng xuất, thao tác giỏ hàng hay quản trị, link hỏi "Bạn có chắc không?" và link do script gửi. Danh sách Never-open giữ các mẫu link này giữa các lần crawl và tự học thêm mẫu mới. Nếu website ngừng trả lời hoặc Login Browser bị đăng xuất, crawl tạm dừng thay vì báo hàng loạt lỗi giả; nếu bị đăng xuất, crawl tự chạy tiếp khi bạn đăng nhập lại.

## Crawl site lớn

Bảng kết quả luôn mượt kể cả khi có hàng nghìn URL: bảng hiện 500 dòng mới nhất, còn file Excel luôn đủ mọi kết quả. Tiến trình crawl được lưu xuống máy liên tục, nên tắt app giữa chừng, app bị treo hay lỡ đóng Login Browser thì lần mở sau vẫn khôi phục được để xuất báo cáo hoặc crawl tiếp. Lịch sử crawl giữ tới 30 phiên, phiên nào cũng có thể crawl tiếp, mở lại hoặc xuất báo cáo.

## Báo cáo Excel

Ứng dụng xuất báo cáo Site Health và kết quả audit dưới dạng Excel, gồm các nhóm điểm Performance, Accessibility, Best Practices và SEO khi có dữ liệu.

## Công nghệ

Mình làm app bằng Electron và Node.js. Puppeteer điều khiển Google Chrome để kiểm tra URL, crawl và chạy Lighthouse; ExcelJS tạo file báo cáo Excel.

## Yêu cầu hệ thống

App cần Windows 10 trở lên và Google Chrome, không cần quyền admin. Bản phát hành nằm ở [repo GitHub công khai](https://github.com/tnpt003/pagespeed-auth-auditor-releases), kèm hướng dẫn từng bước bằng ảnh; repo này chỉ có bản phát hành, không có mã nguồn.
