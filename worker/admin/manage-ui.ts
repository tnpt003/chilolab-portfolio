// Look and building blocks of the owner admin panel (/admin/manage).
// Deliberately unlike the public site: dark surfaces, an amber accent and a
// permanent "QUẢN TRỊ" bar, so the owner always knows which side they are on.
// Server-rendered and script-free; every value passes through escape().

export {
  type Admin,
  type Row,
  PER_PAGE,
  escape,
  kinds,
  feedbackStates,
  reasons,
  when,
} from './manage-ui/format';
export { button, formStart, checkbox, bulkBar } from './manage-ui/forms';
export {
  table,
  tabs,
  pager,
  filters,
  select,
  searchField,
  pageNumber,
  query,
  barChart,
} from './manage-ui/lists';
export { type Badges, layout, htmlHeaders } from './manage-ui/layout';
export { csv } from './manage-ui/csv';
