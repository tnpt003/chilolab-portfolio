// Preview of a privacy policy.
import { h, page, value } from '../common.js';

export function PrivacyPreview({ entry, widgetFor }) {
  return page(
    h(
      'article',
      { className: 'wrap prose privacy-page' },
      h('h1', null, value(entry, 'title')),
      value(entry, 'lead') &&
        h('p', { className: 'lead' }, value(entry, 'lead')),
      widgetFor('body'),
    ),
  );
}
