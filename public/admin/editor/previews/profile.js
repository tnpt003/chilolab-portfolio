// Preview of the About page (profile).
import { h, page, value } from '../common.js';

// The About page's main parts: hero, experience, skills and contact. The
// live page also follows the section order set under Interface text.
export function ProfilePreview({ entry, getAsset }) {
  const facts = value(entry, 'facts') ?? [];
  const duties = value(entry, 'duties') ?? [];
  const skills = value(entry, 'skills') ?? [];
  const portrait = value(entry, 'portrait');
  return page(
    h(
      'div',
      { className: 'desk' },
      h(
        'section',
        { className: 'about-hero wrap' },
        h(
          'div',
          { className: 'about-hero-copy' },
          h('h1', null, value(entry, 'heading')),
          h('p', { className: 'lead' }, value(entry, 'lead')),
          h(
            'ul',
            { className: 'fact-list' },
            ...facts.map((fact) => h('li', null, fact.text)),
          ),
        ),
        portrait &&
          h('img', {
            src: getAsset(portrait)?.toString(),
            alt: '',
            style: { width: '240px', borderRadius: '50%' },
          }),
      ),
    ),
    h(
      'section',
      { className: 'about-block wrap' },
      h('h2', null, value(entry, 'experienceTitle')),
      h(
        'div',
        { className: 'job' },
        h('strong', null, value(entry, 'role')),
        ` · ${value(entry, 'company') ?? ''} · ${value(entry, 'jobPeriod') ?? ''}`,
        h('ul', null, ...duties.map((duty) => h('li', null, duty))),
      ),
    ),
    h(
      'section',
      { className: 'about-block wrap' },
      h('h2', null, value(entry, 'skillsTitle')),
      h('p', null, value(entry, 'skillsIntro')),
      ...skills.map((group) =>
        h(
          'div',
          null,
          h('h3', null, group.name),
          h(
            'ul',
            null,
            ...(group.items ?? []).map((item) => h('li', null, item)),
          ),
        ),
      ),
    ),
    h(
      'section',
      { className: 'contact wrap' },
      h('h2', null, value(entry, 'contactTitle')),
      h('p', null, value(entry, 'contactText')),
    ),
  );
}
