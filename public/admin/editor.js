// Editor layout and page-like previews for Sveltia CMS (loaded by boot.js
// once the CMS script has run).
//
// - The entry editor shows the form alone, full width like a page. A
//   "Xem trước" button next to Save swaps the form for a full-width preview
//   that uses the public site's stylesheet, with the unsaved changes; the
//   same button ("Quay lại sửa") returns to the form.
// - Projects, version notes and the privacy policy get preview templates
//   built from the same classes as the public pages (src/components).
//
// Sveltia has no API for toolbar buttons, so the button is added next to
// its Save button; if a CMS upgrade changes that markup, the button simply
// does not appear and the CMS keeps its own side-by-side preview.
//
// The parts live in ./editor/: common.js (shared helpers), layout.js (the
// form/preview switch), previews/*.js (one template per kind of entry).
// boot.js loads this file as a module.
import { CMS } from './editor/common.js';
import './editor/layout.js';
import { PrivacyPreview } from './editor/previews/privacy.js';
import { ProfilePreview } from './editor/previews/profile.js';
import { ProjectPreview } from './editor/previews/project.js';
import { UiPreview } from './editor/previews/ui.js';
import { VersionPreview } from './editor/previews/version.js';

// The site's stylesheet has a hashed name; read it from the homepage.
fetch('/', { credentials: 'same-origin' })
  .then((response) => response.text())
  .then((html) => {
    for (const [, href] of html.matchAll(
      /<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)"/g,
    ))
      CMS.registerPreviewStyle(href);
  })
  .catch(() => {});

// One entry holds both languages (config/settings.yml i18n), so one template each.
CMS.registerPreviewTemplate('profile', ProfilePreview);
CMS.registerPreviewTemplate('ui', UiPreview);
CMS.registerPreviewTemplate('projects', ProjectPreview);
CMS.registerPreviewTemplate('pet_versions', VersionPreview);
CMS.registerPreviewTemplate('auditor_versions', VersionPreview);
CMS.registerPreviewTemplate('privacy_site', PrivacyPreview);
CMS.registerPreviewTemplate('privacy_app', PrivacyPreview);
