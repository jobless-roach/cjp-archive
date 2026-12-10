const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtDate(d?: string): string {
  if (!d) return '';
  const m = d.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  if (!m) return d;
  const [, y, mo, da] = m;
  if (mo && da) return `${+da} ${MONTHS[+mo - 1]} ${y}`;
  if (mo) return `${MONTHS[+mo - 1]} ${y}`;
  return y;
}

export function fmtShortDate(d?: string): string {
  if (!d) return '';
  const m = d.match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return d;
  return m[2] ? `${MONTHS[+m[2] - 1]} ’${m[1].slice(2)}` : m[1];
}

export function toTime(d?: string): number | null {
  if (!d) return null;
  const m = d.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  if (!m) return null;
  return Date.UTC(+m[1], m[2] ? +m[2] - 1 : 6, m[3] ? +m[3] : m[2] ? 15 : 1);
}

export function daysBetween(a?: string, b?: string): number | null {
  const ta = toTime(a);
  const tb = toTime(b);
  if (ta == null || tb == null) return null;
  return Math.round((tb - ta) / 86400000);
}

export function gapLabel(days: number | null): string {
  if (days == null) return '';
  const d = Math.abs(days);
  if (d < 60) return `${d} day${d === 1 ? '' : 's'}`;
  if (d < 730) return `${Math.round(d / 30.4)} months`;
  return `${(d / 365.25).toFixed(1).replace(/\.0$/, '')} years`;
}

/** Rs crore -> compact Indian label: 1,23,456 Cr / 12.3 lakh Cr */
export function fmtCrore(cr: number): string {
  if (cr >= 100000) return `₹${(cr / 100000).toFixed(cr >= 1000000 ? 0 : 1).replace(/\.0$/, '')} lakh crore`;
  if (cr >= 1) return `₹${Math.round(cr).toLocaleString('en-IN')} crore`;
  return `₹${Math.round(cr * 100)} lakh`;
}

export function initials(name: string): string {
  return name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
