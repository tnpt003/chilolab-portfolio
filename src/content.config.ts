// Content collections: what fields each kind of content has. Astro reads this
// file; each collection's schema lives in src/collections/<name>.ts.
import { blocks } from './collections/blocks';
import { privacy, terms } from './collections/legal';
import { notes } from './collections/notes';
import { profile } from './collections/profile';
import { projects } from './collections/projects';
import { ui } from './collections/ui';
import { versions } from './collections/versions';

export const collections = {
  projects,
  blocks,
  versions,
  notes,
  profile,
  ui,
  privacy,
  terms,
};
