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
  | { name: 'numbers' }
  | { name: 'overpaid'; focus?: string }
  | { name: 'all' }
  | { name: 'story'; slide?: number }
  | { name: 'worse'; focus?: string };

/** Pretty share URLs (/case/<id>/) are served as static pages that boot this app; read them when there is no hash. */
function pathRoute(): string {
  const m = window.location.pathname.match(/\/case\/([^/]+)\/?$/);
  return m ? `#/case/${m[1]}` : '';
}

export function parseHash(hash: string): Route {
  const h = (hash || pathRoute()).replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(query);
  switch (parts[0]) {
    case 'chapter':
      return parts[1] ? { name: 'chapter', id: parts[1] } : { name: 'home' };
    case 'case':
      return parts[1] ? { name: 'case', id: parts[1], claim: params.get('claim') || undefined } : { name: 'home' };
    case 'person':
      return parts[1] ? { name: 'person', id: parts[1] } : { name: 'home' };
    case 'washing-machine':
      return { name: 'washing-machine' };
    case 'money':
      return { name: 'money' };
    case 'connections':
      return { name: 'connections', focus: parts[1] };
    case 'timeline':
      return { name: 'timeline', year: parts[1] };
    case 'tv':
      return { name: 'tv' };
    case 'method':
      return { name: 'method' };
    case 'numbers':
      return { name: 'numbers' };
    case 'overpaid':
      return { name: 'overpaid', focus: parts[1] };
    case 'all':
      return { name: 'all' };
    case 'worse':
      return { name: 'worse', focus: params.get('t') || undefined };
    case 'story':
      return { name: 'story', slide: parts[1] ? Math.max(0, parseInt(parts[1], 10) - 1 || 0) : undefined };
    default:
      return { name: 'home' };
  }
}

export const href = {
  home: () => '#/',
  chapter: (id: string) => `#/chapter/${id}`,
  case: (id: string, claim?: number) => `#/case/${id}${claim != null ? `?claim=${claim}` : ''}`,
  person: (id: string) => `#/person/${id}`,
  wash: () => '#/washing-machine',
  money: () => '#/money',
  connections: (focus?: string) => `#/connections${focus ? `/${focus}` : ''}`,
  timeline: (year?: string | number) => `#/timeline${year ? `/${year}` : ''}`,
  tv: () => '#/tv',
  method: () => '#/method',
  numbers: () => '#/numbers',
  overpaid: (focus?: string) => `#/overpaid${focus ? `/${focus}` : ''}`,
  all: () => '#/all',
  worse: () => '#/worse',
  story: (slide?: number) => `#/story${slide ? `/${slide}` : ''}`,
};

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onHash = () => {
      const next = parseHash(window.location.hash);
      setRoute(next);
      if (next.name === 'story') return;
      if (!/claim=/.test(window.location.hash)) window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}

const basePath = () => window.location.pathname.replace(/case\/[^/]+\/?$/, '');
export const absoluteUrl = (hash: string) => `${window.location.origin}${basePath()}${hash}`;
/** Link that previews the case on WhatsApp / X (static page per case, see scripts/prerender.mjs). */
export const shareUrl = (caseId: string) => `${window.location.origin}${basePath()}case/${caseId}/`;
