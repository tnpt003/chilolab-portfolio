# Tài liệu ChiloLab: muốn làm gì thì đọc file nào

## Bạn muốn...

| Việc                                                                      | Đọc                                                                                                                              |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Sửa chữ, ảnh trên web, chạy web trên máy                                  | [content/EDITING.md](content/EDITING.md)                                                                                         |
| Sửa nội dung ngay trên trang, dùng `/admin`, thêm khối nội dung           | [content/CMS.md](content/CMS.md)                                                                                                 |
| Đăng bài cho một phiên bản mới của Desktop Pet hoặc Auth Auditor          | [content/VERSIONS.md](content/VERSIONS.md)                                                                                       |
| Hiểu bình luận, góp ý, tài khoản, lượt tải được lưu ở đâu; trang quản trị | [data/DATABASE.md](data/DATABASE.md)                                                                                             |
| Bật tính năng báo lỗi từ app (đang tắt)                                   | [data/CRASH-REPORTS.md](data/CRASH-REPORTS.md)                                                                                   |
| Hiểu cách web được đưa lên chilolab.com sau mỗi lần push                  | [deploy/DEPLOYMENT.md](deploy/DEPLOYMENT.md)                                                                                     |
| Dựng lại Cloudflare, Google, email từ đầu hoặc sửa khi có sự cố           | [deploy/SETUP-CLOUDFLARE-EMAIL.md](deploy/SETUP-CLOUDFLARE-EMAIL.md)                                                             |
| Biết điều gì không được đưa lên repo (repo đang công khai)                | [deploy/PUBLIC-REPO.md](deploy/PUBLIC-REPO.md)                                                                                   |
| Xem kế hoạch sau này cho CMS và dữ liệu                                   | [roadmap/CMS-ROADMAP.md](roadmap/CMS-ROADMAP.md), [roadmap/DATA-ROADMAP.md](roadmap/DATA-ROADMAP.md)                             |
| Thực hành DevOps (Docker, rollback) với web này                           | [devops-lab/DEVOPS-LAB.md](devops-lab/DEVOPS-LAB.md), kết quả mẫu ở [devops-lab/DEVOPS-RESULTS.md](devops-lab/DEVOPS-RESULTS.md) |
| Xem các skill thiết kế cài sẵn trong repo                                 | [tools/SKILLS.md](tools/SKILLS.md)                                                                                               |

## Các thư mục

| Thư mục       | Chứa gì                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `content/`    | Sửa nội dung web: chữ, ảnh, bài phiên bản, CMS.                                                  |
| `data/`       | Dữ liệu khách tạo ra (tài khoản, bình luận, góp ý...) và phần máy chủ.                           |
| `deploy/`     | Đưa web lên mạng: Cloudflare, domain, email, quy tắc repo công khai.                             |
| `roadmap/`    | Kế hoạch chưa làm. Không phải hướng dẫn cho những gì đang chạy.                                  |
| `devops-lab/` | Bài thực hành, không ảnh hưởng tới web thật. File Docker nằm ở thư mục `devops-lab/` ngoài cùng. |
| `tools/`      | Công cụ hỗ trợ làm web.                                                                          |

## Tài liệu ở ngoài `docs/`

- `README.md` (thư mục gốc): tổng quan dự án, cách chạy, danh sách URL.
- `AGENTS.md`: quy tắc cho trợ lý AI khi sửa dự án.
- `PRODUCT.md`, `DESIGN.md`: web dành cho ai, giọng văn, màu sắc, bố cục.
- `src/README.md`: trang nào nằm ở file nào.
- `worker/README.md`: phần máy chủ, URL `/api` nào do file nào xử lý.
