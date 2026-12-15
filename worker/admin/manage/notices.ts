// The line shown at the top of a page after a change (?notice=...).

export const notices: Record<string, string> = {
  'signout-others': 'Đã đăng xuất mọi thiết bị khác của tài khoản này.',
  saved: 'Đã lưu cài đặt.',
  unchanged: 'Không có gì thay đổi.',
  approve: 'Đã cho hiện bình luận.',
  remove: 'Đã gỡ bình luận.',
  reply: 'Đã đăng trả lời.',
  'fb-new': 'Đã chuyển góp ý về "Chưa xử lý".',
  'fb-progress': 'Đã chuyển góp ý sang "Đang xử lý".',
  'fb-done': 'Đã đánh dấu góp ý là đã xử lý.',
  'fb-delete': 'Đã xóa góp ý.',
  note: 'Đã lưu ghi chú.',
  'user-signout': 'Đã đăng xuất tài khoản khỏi mọi thiết bị.',
  'user-block': 'Đã khóa tài khoản.',
  'user-unblock': 'Đã mở khóa tài khoản.',
  'user-delete': 'Đã xóa tài khoản và bình luận của người đó.',
  'nothing-selected': 'Chưa chọn mục nào hoặc chưa chọn thao tác.',
  'reply-empty': 'Nội dung trả lời trống hoặc quá dài.',
  'notice-send':
    'Đã bắt đầu gửi email báo bản mới. Tải lại trang sau ít phút để xem số đã gửi.',
  'notice-exists': 'Bản này đã được gửi hoặc đang gửi.',
  'notice-stop': 'Đã dừng gửi email cho bản này.',
  'crash-done': 'Đã đánh dấu báo lỗi là đã xem.',
  'crash-new': 'Đã đánh dấu báo lỗi là chưa xem.',
  'crash-delete': 'Đã xóa báo lỗi.',
  'content-published':
    'Đã xuất bản các chỗ sửa trên trang. Site đang build bản mới (1–3 phút); trong lúc đó khách vẫn thấy bản đã sửa.',
  'content-nothing': 'Không có chỗ sửa nào chờ xuất bản.',
  'content-discarded': 'Đã bỏ chỗ sửa; trang trở về bản đang có.',
  'content-conflict':
    'Chưa ghi được: repository vừa có commit khác (ví dụ một lần Save trong CMS). Đợi vài giây rồi thử lại.',
  'content-github':
    'Không ghi được lên GitHub. Xem Tình trạng dịch vụ và thử lại sau.',
  'content-token':
    'Chưa có CMS_GITHUB_TOKEN trên Worker (docs/content/CMS.md).',
  'content-field':
    'Một chỗ sửa không còn khớp với file nội dung (trường đã đổi tên hoặc bị xóa). Bỏ chỗ sửa đó rồi xuất bản lại.',
  'block-added':
    'Đã thêm khối. Khối hiện trên site sau lần build tới (1–3 phút).',
  'block-moved': 'Đã lưu vị trí khối. Site đổi sau lần build tới.',
  'block-deleted': 'Đã xóa khối. Site đổi sau lần build tới.',
  'block-missing': 'Không tìm thấy khối này nữa; có thể đã bị xóa.',
  'block-invalid': 'Dữ liệu gửi lên không hợp lệ.',
  'media-uploaded':
    'Đã tải ảnh lên thư viện (src/assets/live). Dùng được khi thêm khối Ảnh + chữ.',
  'media-empty': 'Chưa chọn ảnh.',
  'media-too-large': 'Ảnh lớn hơn 8 MB.',
  'media-type': 'Ảnh phải là PNG, JPEG hoặc WebP.',
};
export const warnings = new Set([
  'nothing-selected',
  'reply-empty',
  'unchanged',
  'notice-exists',
  'content-nothing',
  'content-conflict',
  'content-github',
  'content-token',
  'content-field',
  'block-missing',
  'block-invalid',
  'media-empty',
  'media-too-large',
  'media-type',
]);
