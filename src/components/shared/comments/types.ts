// Shapes of what /api/comments sends, and the state one comment section keeps.

export type Comment = {
  id: number;
  author: string | null;
  owner: boolean;
  mine: boolean;
  reason: string | null;
  state: 'published' | 'held' | 'deleted' | 'removed';
  body: string | null;
  version: string | null;
  createdAt: string;
  editedAt: string | null;
  replies?: Comment[];
};
export type Page = {
  page: number;
  pages: number;
  total: number;
  signedIn: boolean;
  moderator: boolean;
  /** False when the owner has closed new comments (/admin/manage/settings). */
  open?: boolean;
  /** Longest comment allowed (/admin/manage/settings). */
  maxLength?: number;
  comments: Comment[];
};
export type Copy = Record<string, string>;
export const VISIBLE_REPLIES = 3;

/** One comment section on the page: its settings, elements and state. */
export type Section = {
  root: HTMLElement;
  copy: Copy;
  project: string;
  version: string | null;
  locale: string;
  list: HTMLOListElement;
  state: HTMLElement;
  count: HTMLElement;
  pages: HTMLElement;
  composer: HTMLElement;
  heading: HTMLElement;
  dateFormat: Intl.DateTimeFormat;
  page: number;
  me: { displayName: string } | null;
  /** Set by the API when the signed-in account is the site owner. */
  moderator: boolean;
  open: boolean;
  /** Longest comment allowed; the API sends the owner's setting. */
  maxLength: number;
  /** Threads whose replies are all shown. */
  expanded: Set<number>;
  /** Reloads the current page of comments (set in Comments.client.ts). */
  load: () => Promise<void>;
};
