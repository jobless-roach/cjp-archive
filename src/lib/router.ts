import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'chapter'; id: string }
  | { name: 'case'; id: string; claim?: string }
  | { name: 'person'; id: string }
  | { name: 'washing-machine' }
  | { name: 'money' }
  | { name: 'connections'; focus?: string }
  | { name: 'timeline'; year?: string }
  | { name: 'tv' }
  | { name: 'method' }
  | { name: 'about' }
  | { name: 'numbers'; chart?: string }
  | { name: 'overpaid'; focus?: string }
  | { name: 'all' }
  | { name: 'data' }
  | { name: 'story'; slide?: number }
  | { name: 'worse'; focus?: string };

/*
 * Every page has a real path (/case/<id>/, /electoral-bonds/), so search engines can crawl and index it.
 * scripts/prerender.mjs writes a static HTML file for each of these paths; the app takes over once it loads.
 * Old links used the hash (#/money, #/case/<id>?claim=2). They still work: they are rewritten to the path on load.
 */

/** Ids of people and organisations: p-, c-, i-, m-, s- and party-. */
const ENTITY_ID = /^(p|c|i|m|s|party)-[a-z0-9-]+$/;

/** Parse "/electoral-bonds/?at=x" or the legacy "#/money?at=x" into a route. */
export function parsePath(input: string): Route {
  const h = input.replace(/^#?\/?/, '');
  const [address, fragment = ''] = h.split('#');
  const [path, query = ''] = address.split('?');
  const parts = path.split('/').filter(Boolean).map(safeDecode);
  const params = new URLSearchParams(query);
  switch (parts[0]) {
    case 'chapter':
      return parts[1] ? { name: 'chapter', id: parts[1] } : { name: 'home' };
    case 'case':
      return parts[1] ? { name: 'case', id: parts[1], claim: params.get('claim') || undefined } : { name: 'all' };
    case 'person':
      return parts[1] ? { name: 'person', id: parts[1] } : { name: 'connections' };
    case 'washing-machine':
      return { name: 'washing-machine' };
    case 'money':
    case 'electoral-bonds':
      return { name: 'money' };
    case 'connections':
      // The highlighted name is a fragment: one page, one address for search engines, however many names it can open on.
      return { name: 'connections', focus: parts[1] || (ENTITY_ID.test(fragment) ? fragment : undefined) };
    case 'timeline':
      return { name: 'timeline', year: parts[1] };
    case 'tv':
    case 'godi-media':
      return { name: 'tv' };
    case 'method':
      return { name: 'method' };
    case 'about':
      return { name: 'about' };
    case 'numbers':
      return parts[1] ? { name: 'numbers', chart: parts[1] } : { name: 'numbers' };
    case 'overpaid':
    case 'mehenga-mart':
      return { name: 'overpaid', focus: parts[1] };
    case 'all':
    case 'cases':
      return { name: 'all' };
    case 'data':
      return { name: 'data' };
    case 'worse':
    case 'what-got-worse':
      return { name: 'worse', focus: params.get('t') || undefined };
    case 'story':
      return { name: 'story', slide: parts[1] ? Math.max(0, parseInt(parts[1], 10) - 1 || 0) : undefined };
    default:
      return { name: 'home' };
  }
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const seg = (s: string | number) => encodeURIComponent(String(s));

export const href = {
  home: () => '/',
  chapter: (id: string) => `/chapter/${seg(id)}/`,
  case: (id: string, claim?: number) => `/case/${seg(id)}/${claim != null ? `?claim=${claim}` : ''}`,
  person: (id: string) => `/person/${seg(id)}/`,
  wash: () => '/washing-machine/',
  money: () => '/electoral-bonds/',
  connections: (focus?: string) => `/connections/${focus ? `#${seg(focus)}` : ''}`,
  timeline: (year?: string | number) => `/timeline/${year ? `${seg(year)}/` : ''}`,
  tv: () => '/godi-media/',
  method: () => '/method/',
  about: () => '/about/',
  numbers: (chart?: string) => `/numbers/${chart ? `${seg(chart)}/` : ''}`,
  overpaid: (focus?: string) => `/mehenga-mart/${focus ? `${seg(focus)}/` : ''}`,
  all: () => '/cases/',
  data: () => '/data/',
  worse: () => '/what-got-worse/',
  story: (slide?: number) => `/story/${slide ? `${slide}/` : ''}`,
};

/** The canonical path of a route (without query). */
export function pathOf(r: Route): string {
  switch (r.name) {
    case 'chapter':
      return href.chapter(r.id);
    case 'case':
      return href.case(r.id);
    case 'person':
      return href.person(r.id);
    case 'washing-machine':
      return href.wash();
    case 'money':
      return href.money();
    case 'connections':
      return href.connections(r.focus);
    case 'timeline':
      return href.timeline(r.year);
    case 'tv':
      return href.tv();
    case 'method':
      return href.method();
    case 'about':
      return href.about();
    case 'numbers':
      return href.numbers(r.chart);
    case 'overpaid':
      return href.overpaid(r.focus);
    case 'all':
      return href.all();
    case 'data':
      return href.data();
    case 'worse':
      return href.worse();
    case 'story':
      return href.story(r.slide != null ? r.slide + 1 : undefined);
    default:
      return href.home();
  }
}

/** Turn a legacy "#/money?at=x" link into "/electoral-bonds/?at=x". Paths pass through unchanged. */
export function toUrl(to: string): string {
  if (!to.startsWith('#/')) return to;
  const query = to.includes('?') ? to.slice(to.indexOf('?')) : '';
  return pathOf(parsePath(to)) + query;
}

const NAV_EVENT = 'cjp:navigate';

/** Go to a path inside the app without reloading the page. */
export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const url = toUrl(to);
  if (opts.replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  window.dispatchEvent(new Event(NAV_EVENT));
}

/** Path + query of the current page, the form links use. */
export const currentUrl = () => window.location.pathname + window.location.search;

/** Query parameter of the current page (?at=, ?thread=, ?claim=). */
export const queryParam = (name: string) => new URLSearchParams(window.location.search).get(name);

function currentRoute(): Route {
  if (window.location.hash.startsWith('#/')) return parsePath(window.location.hash);
  return parsePath(window.location.pathname + window.location.search + window.location.hash);
}

/** Rewrite an old #/ address to its path so it can be bookmarked and shared as the real page. */
function upgradeLegacyHash() {
  if (!window.location.hash.startsWith('#/')) return false;
  window.history.replaceState(null, '', toUrl(window.location.hash));
  return true;
}

/** Same-origin links to app pages navigate in place; files (.csv, .json, .png) and new-tab clicks load normally. */
function onLinkClick(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest?.('a');
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const raw = a.getAttribute('href');
  if (!raw) return;
  if (raw.startsWith('#/')) {
    e.preventDefault();
    navigate(raw);
    return;
  }
  if (raw.startsWith('#')) return;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return;
  if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash) return;
  e.preventDefault();
  navigate(url.pathname + url.search + url.hash);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(currentRoute);
  useEffect(() => {
    if (upgradeLegacyHash()) setRoute(currentRoute());
    const onNav = () => {
      const next = currentRoute();
      setRoute(next);
      if (next.name === 'story') return;
      if (!queryParam('claim') && !window.location.hash) window.scrollTo({ top: 0 });
    };
    const onPop = () => setRoute(currentRoute());
    const onHash = () => {
      if (upgradeLegacyHash()) onNav();
      else if (window.location.pathname === href.connections()) setRoute(currentRoute());
    };
    window.addEventListener(NAV_EVENT, onNav);
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    document.addEventListener('click', onLinkClick);
    return () => {
      window.removeEventListener(NAV_EVENT, onNav);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onLinkClick);
    };
  }, []);
  return route;
}

export const absoluteUrl = (path: string) => `${window.location.origin}${toUrl(path)}`;
/** Link that previews the case on WhatsApp / X (static page per case, see scripts/prerender.mjs). */
export const shareUrl = (caseId: string) => `${window.location.origin}${href.case(caseId)}`;
