// Site settings page and reading a settings form (/admin/manage/settings).

import { type Env } from '../../env';
import { mailEnabled } from '../../services/mail';
import { button, escape, tabs } from '../manage-ui';
import {
  clampInt,
  COMMENT_MAX,
  getSettings,
  parseWords,
  type Settings,
} from '../settings';

export type Tab = 'comments' | 'feedback' | 'accounts' | 'email';
const settingTabs: [Tab, string][] = [
  ['comments', 'Bình luận'],
  ['feedback', 'Góp ý'],
  ['accounts', 'Tài khoản'],
  ['email', 'Email thông báo'],
];

export async function settingsPage(env: Env, url: URL) {
  const tab =
    settingTabs.find(([key]) => key === url.searchParams.get('tab'))?.[0] ??
    'comments';
  const s = await getSettings(env);
  const check = (name: keyof Settings, label: string, hint: string) =>
    `<div class="field check"><input type="checkbox" id="${name}" name="${name}" value="1"${s[name] ? ' checked' : ''}><label for="${name}">${label}</label><p class="hint">${hint}</p></div>`;
  const radio = (value: Settings['moderation'], label: string, hint: string) =>
    `<div class="field check"><input type="radio" id="moderation-${value}" name="moderation" value="${value}"${s.moderation === value ? ' checked' : ''}><label for="moderation-${value}">${label}</label><p class="hint">${hint}</p></div>`;
  const number = (
    name: keyof Settings,
    label: string,
    min: number,
    max: number,
    hint: string,
  ) =>
    `<div class="field"><label for="${name}">${label}</label><input type="number" id="${name}" name="${name}" min="${min}" max="${max}" value="${escape(s[name])}" aria-describedby="${name}-hint"><p class="hint" id="${name}-hint">${hint}</p></div>`;
  const mail = mailEnabled(env)
    ? ''
    : '<div class="notice warn"><p>Chưa có <code>RESEND_API_KEY</code>, nên chưa gửi được email nào. Xem <a href="/admin/manage/status">Tình trạng dịch vụ</a>.</p></div>';
  const forms: Record<Tab, string> = {
    comments: `<fieldset><legend>Bình luận</legend>
${check('commentsOpen', 'Cho phép bình luận mới', 'Tắt thì khách không viết hay sửa bình luận được; bình luận cũ vẫn hiện. Bạn (chủ site) vẫn viết được.')}
<p class="label">Kiểm duyệt</p>
${radio('ai', 'Danh sách từ + AI (mặc định)', 'Lọc từ cấm, rồi Workers AI đọc ngữ cảnh. Tốn quota AI miễn phí mỗi ngày.')}
${radio('words', 'Chỉ danh sách từ', 'Không gọi AI. Nhanh hơn, nhưng bỏ sót xúc phạm không dùng từ cấm.')}
${radio('manual', 'Giữ tất cả chờ duyệt', 'Mọi bình luận của khách chỉ hiện sau khi bạn duyệt ở mục Bình luận.')}
<div class="field"><label for="blockedWords">Từ bị chặn thêm</label><textarea id="blockedWords" name="blockedWords" rows="5" maxlength="8000" aria-describedby="blockedWords-hint">${escape(s.blockedWords.join('\n'))}</textarea><p class="hint" id="blockedWords-hint">Mỗi dòng một từ hoặc cụm từ (2–40 ký tự, tối đa 200). Khớp nguyên từ, có hoặc không dấu. Cộng thêm vào danh sách có sẵn trong <code>worker/community/moderation.ts</code>.</p></div>
${number('commentMaxLength', 'Độ dài tối đa của một bình luận (ký tự)', 100, COMMENT_MAX, `Từ 100 đến ${COMMENT_MAX}. Không áp dụng cho bạn.`)}
${number('commentsPerHour', 'Số bình luận tối đa mỗi người trong một giờ', 0, 500, '0 là không giới hạn theo giờ (vẫn còn giới hạn chống spam 10 lần ghi mỗi phút). Không áp dụng cho bạn.')}
</fieldset>`,
    feedback: `<fieldset><legend>Góp ý và báo lỗi</legend>
${check('feedbackOpen', 'Nhận góp ý qua form', 'Tắt thì form <code>/&lt;dự-án&gt;/feedback</code> báo đang tạm đóng.')}
${check('crashReports', 'Nhận báo lỗi tự động từ app', 'Chỉ bật khi bản app có hỏi ý người dùng đã phát hành, và /privacy cùng EULA đã mô tả việc này (docs/data/CRASH-REPORTS.md). Tắt thì server từ chối mọi báo lỗi.')}
</fieldset>`,
    accounts: `<fieldset><legend>Đăng nhập và tài khoản</legend>
${check('emailLogin', 'Cho đăng nhập bằng mã email', 'Cần secret RESEND_API_KEY. Tắt thì chỉ còn Google. Nếu bạn đăng nhập bằng mã email, hãy chắc chắn còn đăng nhập được bằng Google trước khi tắt.')}
${check('signups', 'Cho tạo tài khoản mới', 'Tắt thì chỉ tài khoản đã có đăng nhập được, giống "Anyone can register" của WordPress.')}
</fieldset>`,
    email: `${mail}<fieldset><legend>Email gửi cho bạn</legend>
<p class="hint">Gửi qua Resend tới email của tài khoản chủ site. Gói miễn phí: 100 email/ngày.</p>
${check('notifyHeld', 'Khi có bình luận bị giữ', 'Kèm nội dung, lý do và đường dẫn tới trang.')}
${check('notifyFeedback', 'Khi có góp ý hoặc báo lỗi mới', 'Kèm tiêu đề, nội dung và đường dẫn tới mục Góp ý.')}
</fieldset>`,
  };
  return `<h1>Cài đặt</h1>
<p class="intro">Mỗi tab lưu riêng. Mọi thay đổi được ghi vào <a href="/admin/manage/log">Nhật ký</a>.</p>
<div class="settings-tabs">${tabs(
    url,
    'tab',
    tab,
    settingTabs.map(([key, label]) => [key, label, null]),
  )}</div>
<form method="post" action="/admin/manage" class="settings">
<input type="hidden" name="back" value="/admin/manage/settings?tab=${tab}">
${forms[tab]}
<p>${button(`settings:${tab}`, 'Lưu thay đổi')}</p>
</form>`;
}

export const settingKeys: Record<Tab, (keyof Settings)[]> = {
  comments: [
    'commentsOpen',
    'moderation',
    'blockedWords',
    'commentMaxLength',
    'commentsPerHour',
  ],
  feedback: ['feedbackOpen', 'crashReports'],
  accounts: ['emailLogin', 'signups'],
  email: ['notifyHeld', 'notifyFeedback'],
};

export function readSetting(
  form: FormData,
  key: keyof Settings,
): Settings[keyof Settings] {
  const value = form.get(key);
  switch (key) {
    case 'moderation':
      return (
        (['ai', 'words', 'manual'] as const).find((mode) => mode === value) ??
        'ai'
      );
    case 'blockedWords':
      return parseWords(String(value ?? '').slice(0, 8000));
    case 'commentMaxLength':
      return clampInt(value, 100, COMMENT_MAX, COMMENT_MAX);
    case 'commentsPerHour':
      return clampInt(value, 0, 500, 0);
    default:
      return value === '1';
  }
}
