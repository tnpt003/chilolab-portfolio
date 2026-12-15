// Preview of a version note.
import { h, page, text, value } from '../common.js';

export function VersionPreview({ entry, widgetFor }) {
  return page(
    h(
      'div',
      { className: 'wrap version-page' },
      h(
        'header',
        { className: 'detail-heading' },
        h(
          'div',
          { className: 'version-meta' },
          h(
            'span',
            { className: 'version-status' },
            text.status[value(entry, 'status')] ?? value(entry, 'status'),
          ),
          value(entry, 'releasedAt') &&
            h('span', null, String(value(entry, 'releasedAt'))),
        ),
        h('h1', null, `v${value(entry, 'version') ?? ''}`),
        h('p', { className: 'version-title' }, value(entry, 'title')),
        h('p', { className: 'lead' }, value(entry, 'summary')),
      ),
      h('article', { className: 'prose version-article' }, widgetFor('body')),
    ),
  );
}
