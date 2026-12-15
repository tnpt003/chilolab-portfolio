// Shared by the editor layout and the previews: the CMS, its createElement,
// the CMS language's labels, and the page frame every preview uses.

export const CMS = window.CMS;
export const h = CMS.React.createElement;
export const ui = document.documentElement.lang === 'en' ? 'en' : 'vi';
export const text = {
  vi: {
    preview: 'Xem trước',
    back: 'Quay lại sửa',
    note: 'Bản xem trước, chưa lưu',
    status: {
      released: 'Đã phát hành',
      preview: 'Bản xem trước',
      development: 'Đang phát triển',
    },
  },
  en: {
    preview: 'Preview',
    back: 'Back to editing',
    note: 'Preview, not saved yet',
    status: {
      released: 'Released',
      preview: 'Preview',
      development: 'In development',
    },
  },
}[ui];

export const value = (entry, ...path) => {
  const found = entry.getIn(['data', ...path]);
  return found && typeof found.toJS === 'function' ? found.toJS() : found;
};

export const header = () =>
  h(
    'header',
    { className: 'header wrap' },
    h('span', { className: 'brand' }, 'ChiloLab'),
    h('span', { className: 'version-status' }, text.note),
  );

export const page = (...children) =>
  h(
    'div',
    { className: 'chilolab-preview' },
    header(),
    h('main', null, ...children),
  );
