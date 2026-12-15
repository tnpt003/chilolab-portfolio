// What every part of the user pages' script shares.

export type Copy = { [key: string]: string } & {
  errors: Record<string, string>;
  emailErrors: Record<string, string>;
  updates: Record<string, string>;
};

export type UserPage = {
  root: HTMLElement;
  copy: Copy;
  locale: string;
  /** The same-site page to return to after signing in, if one was given. */
  safeBack: string | null;
  /** The answer of /api/me, asked for once when the page opens. */
  me: Promise<any>;
};
