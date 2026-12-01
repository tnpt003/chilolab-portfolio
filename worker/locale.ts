// Shows each visitor the language of where they are. A visitor who arrives
// from outside the site (a typed address, a search result, a shared link) on
// a page in the other language is sent to the same page in theirs: Vietnamese
// in Vietnam, English elsewhere. Once they move around the site, the language
// they browse in is kept in a cookie and wins over the guess, so pressing the
// language switch sticks. Search engines and link previews are never
// redirected, so both languages stay indexed (the pages carry hreflang).
// The country comes from Cloudflare per request and is not stored.
import type { Env } from './env';

type Locale = 'vi' | 'en';

export const LANG_COOKIE = 'chilolab_lang';
const YEAR = 60 * 60 * 24 * 365;

// Paths with their own routing, or not pages at all.
const SKIP = /^\/(?:en\/)?(?:api|admin|user|media|_astro)(?:\/|$)/;
const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|lighthouse|pagespeed|headless|curl|wget|python|node-fetch|go-http/i;

function localeOf(path: string): Locale {
  return path === '/en' || path.startsWith('/en/') ? 'en' : 'vi';
}

function pathIn(locale: Locale, path: string) {
  const bare = localeOf(path) === 'en' ? path.slice(3) || '/' : path;
  if (locale === 'vi') return bare;
  return bare === '/' ? '/en' : `/en${bare}`;
}

function cookie(request: Request): Locale | null {
  const match = /(?:^|;\s*)chilolab_lang=(vi|en)(?:;|$)/.exec(
    request.headers.get('Cookie') ?? '',
  );
  return (match?.[1] as Locale | undefined) ?? null;
}

function country(request: Request) {
  const cf = (request as { cf?: { country?: string } }).cf;
  return (
    cf?.country ??
    request.headers.get('CF-IPCountry') ??
    ''
  ).toUpperCase();
}

function fromThisSite(request: Request, url: URL) {
  const referer = request.headers.get('Referer');
  if (!referer) return false;
  try {
    return new URL(referer).origin === url.origin;
  } catch {
    return false;
  }
}

/** A browser opening a page, as opposed to a script, an image or a bot. */
function isPageVisit(request: Request, path: string) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  if (SKIP.test(path) || /\.[a-z0-9]+$/i.test(path)) return false;
  const dest = request.headers.get('Sec-Fetch-Dest');
  if (
    dest
      ? dest !== 'document'
      : !request.headers.get('Accept')?.includes('text/html')
  )
    return false;
  return !BOT.test(request.headers.get('User-Agent') ?? '');
}

/**
 * Serves a page, first sending the visitor to their language when they come
 * from outside the site, and remembering the language they browse in.
 */
export async function page(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (!isPageVisit(request, path)) return env.ASSETS.fetch(request);

  const here = localeOf(path);
  const saved = cookie(request);

  if (fromThisSite(request, url)) {
    const response = await env.ASSETS.fetch(request);
    if (saved === here || !response.ok) return response;
    const remembered = new Response(response.body, response);
    remembered.headers.append(
      'Set-Cookie',
      `${LANG_COOKIE}=${here}; Path=/; Max-Age=${YEAR}; Secure; SameSite=Lax`,
    );
    return remembered;
  }

  const want: Locale | null =
    saved ??
    (country(request) ? (country(request) === 'VN' ? 'vi' : 'en') : null);
  if (want && want !== here) {
    const target = pathIn(want, path);
    // Only when the page exists in that language (a draft may not).
    const head = await env.ASSETS.fetch(
      new Request(new URL(target, url), { method: 'HEAD' }),
    );
    if (head.ok)
      return new Response(null, {
        status: 302,
        headers: {
          Location: target + url.search,
          'Cache-Control': 'private, no-store',
          Vary: 'Cookie',
        },
      });
  }
  return env.ASSETS.fetch(request);
}
