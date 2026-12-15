// Shared types, escaping, labels and dates for the admin pages.

export type Admin = {
  /** Shown in the top bar and written to the admin log. */
  name: string;
  /** users.id when signed in with an owner account; null for the dev bypass. */
  userId: number | null;
};

export type Row = Record<string, string | number | null>;

export const PER_PAGE = 50;

export const escape = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ]!,
  );

export const kinds: Record<string, string> = {
  idea: 'Góp ý',
  bug: 'Báo lỗi',
  other: 'Khác',
};

export const feedbackStates: Record<string, string> = {
  new: 'Chưa xử lý',
  progress: 'Đang xử lý',
  done: 'Đã xử lý',
};

export const reasons: Record<string, string> = {
  profanity: 'Chửi thề',
  insult: 'Xúc phạm',
  hate: 'Thù ghét',
  sexual: 'Tình dục',
  threat: 'Đe dọa',
  spam: 'Spam/quảng cáo',
  link: 'Có đường link',
  blocked: 'Từ bị chặn (cài đặt)',
  manual: 'Duyệt thủ công',
  unchecked: 'AI chưa kiểm tra được',
};

/** "2026-11-25T08:03:11Z" → "2026-11-25 08:03 UTC". */
export const when = (value: unknown) =>
  value
    ? escape(
        String(value)
          .replace('T', ' ')
          .replace(/:\d\d(\.\d+)?Z$/, ' UTC'),
      )
    : '—';
