// Preview of a project page.
import { h, page, value } from '../common.js';

export function ProjectPreview({ entry, widgetFor, getAsset }) {
  const preview = value(entry, 'preview');
  const gallery = value(entry, 'gallery') ?? [];
  const install = value(entry, 'install') ?? [];
  const image = preview?.image
    ? getAsset(preview.image)?.toString()
    : undefined;
  return page(
    h(
      'div',
      { className: 'project-detail wrap' },
      h(
        'header',
        { className: 'detail-heading' },
        h('h1', null, value(entry, 'title')),
        h('p', { className: 'lead' }, value(entry, 'description')),
      ),
      value(entry, 'downloadNote') &&
        h(
          'section',
          { className: 'download-panel' },
          h(
            'p',
            { className: 'download-note' },
            h('span', null, value(entry, 'downloadNote')),
          ),
        ),
      image &&
        h(
          'figure',
          { className: 'project-video' },
          h(
            'div',
            { className: 'window' },
            h('img', {
              src: image,
              alt: preview.alt ?? '',
              style: { width: '100%', display: 'block' },
            }),
          ),
          preview.caption && h('figcaption', null, preview.caption),
        ),
      gallery.length > 0 &&
        h(
          'section',
          { className: 'project-gallery' },
          h(
            'ul',
            null,
            ...gallery.map((shot) =>
              h(
                'li',
                null,
                h('img', {
                  src: getAsset(shot.image)?.toString(),
                  alt: shot.alt ?? '',
                }),
              ),
            ),
          ),
        ),
      install.length > 0 &&
        h(
          'section',
          { className: 'install' },
          h(
            'ol',
            { className: 'steps install-steps' },
            ...install.map((step, index) =>
              h(
                'li',
                null,
                h('h3', null, `${index + 1}. ${step.title ?? ''}`),
                h('p', null, step.text ?? ''),
              ),
            ),
          ),
        ),
      h(
        'div',
        { className: 'detail-body' },
        h('article', { className: 'prose' }, widgetFor('body')),
      ),
    ),
  );
}
