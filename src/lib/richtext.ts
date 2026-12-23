import { href } from './router';

/**
 * Plain text with links, for copy that the app and the static pages (scripts/prerender.mjs) both print:
 * "[words](target)". A target is c:<case id>, n:<chart id>, ch:<chapter id>, a site path or a full URL.
 */
export type Seg = { text: string; href?: string; external?: boolean };

function target(t: string): string {
  const m = t.match(/^(c|n|ch):(.+)$/);
  if (!m) return t;
  return m[1] === 'c' ? href.case(m[2]) : m[1] === 'n' ? href.numbers(m[2]) : href.chapter(m[2]);
}

export function segments(s: string): Seg[] {
  const out: Seg[] = [];
  let at = 0;
  for (const m of s.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > at) out.push({ text: s.slice(at, m.index) });
    const to = target(m[2]);
    out.push({ text: m[1], href: to, external: /^https?:/.test(to) });
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push({ text: s.slice(at) });
  return out;
}
