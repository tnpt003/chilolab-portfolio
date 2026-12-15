// Preview of the interface text: header menu, homepage copy and footer.
import { h, text, value } from '../common.js';

// Interface text: the header menu, the homepage copy and the footer.
export function UiPreview({ entry }) {
  const site = value(entry, 'site') ?? {};
  const menu = value(entry, 'menu') ?? {};
  const year = String(new Date().getFullYear());
  return h(
    'div',
    { className: 'chilolab-preview' },
    h(
      'header',
      { className: 'header wrap' },
      h('span', { className: 'brand' }, site.brand),
      h(
        'nav',
        null,
        ...(menu.header ?? []).map((link) =>
          h('a', { href: '#', key: link.href }, link.label),
        ),
        h('a', { className: 'language', href: '#' }, site.switch),
      ),
    ),
    h(
      'main',
      null,
      h(
        'section',
        { className: 'desk' },
        h(
          'div',
          { className: 'hero home-hero wrap' },
          h(
            'div',
            { className: 'hero-copy' },
            h('span', { className: 'version-status' }, text.note),
            h('h1', null, site.title),
            h('p', { className: 'lead' }, site.intro),
          ),
        ),
      ),
      h(
        'section',
        { className: 'projects wrap' },
        h(
          'div',
          { className: 'section-heading' },
          h('h2', null, site.projects),
          h('p', null, site.selected),
        ),
      ),
      h(
        'section',
        { className: 'about wrap' },
        h('h2', null, site.about),
        h('p', null, site.aboutText),
      ),
    ),
    h(
      'footer',
      { className: 'footer' },
      h(
        'div',
        { className: 'wrap footer-grid' },
        h(
          'div',
          { className: 'footer-brand' },
          h('span', { className: 'brand' }, site.brand),
          h('p', null, site.footer),
        ),
        h(
          'nav',
          null,
          h('p', { className: 'footer-title' }, menu.projectsTitle),
        ),
        ...(menu.footer ?? []).map((column) =>
          h(
            'nav',
            null,
            h('p', { className: 'footer-title' }, column.title),
            h(
              'ul',
              null,
              ...(column.links ?? []).map((link) =>
                h('li', null, h('a', { href: '#' }, link.label)),
              ),
            ),
          ),
        ),
      ),
      h(
        'div',
        { className: 'wrap footer-bottom' },
        h('span', null, (site.copyright ?? '').replace('{year}', year)),
      ),
    ),
  );
}
