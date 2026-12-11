import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, CornerDownLeft, Dice5, Search, X } from 'lucide-react';
import { atlas, CASE_BY_ID, CASES, CHARTS, ENTITY_BY_ID, searchCases, searchPeople } from '../data/atlas';
import { CHAPTER_BY_ID } from '../data/meta';
import { CIRCUS } from '../data/circus';
import OVERPAID from '../data/overpaid.json';
import { currentUrl, href, navigate, toUrl, type Route } from '../lib/router';
import {
  interchanges,
  LINE_BY_ID,
  LINE_STOPS,
  LINES,
  neighbours,
  primaryLine,
  STATION_BY_ID,
  STATIONS,
  stationFor,
  type LineId,
  type Station,
} from '../lib/sitemap';

const chapterOfCase = (id: string) => CASE_BY_ID[id]?.chapter;
export const currentStation = (route: Route) => stationFor(route, chapterOfCase);

export const randomCaseHref = () => {
  const pool = CASES.filter((c) => c.evidence !== 'allegation');
  const c = pool[Math.floor(Math.random() * pool.length)] || CASES[0];
  return href.case(c.id);
};

/* ---------- trail: the last few places this reader went (per browser, optional) ---------- */

interface Crumb {
  to: string;
  label: string;
  kind: string;
}
const TRAIL_KEY = 'receipts-trail-v1';

function readTrail(): Crumb[] {
  try {
    // Older visits stored #/ links; read them as paths.
    return (JSON.parse(localStorage.getItem(TRAIL_KEY) || '[]') as Crumb[]).map((c) => ({ ...c, to: toUrl(c.to) }));
  } catch {
    return [];
  }
}

function crumbFor(route: Route): Crumb | null {
  if (route.name === 'case') {
    const c = CASE_BY_ID[route.id];
    return c ? { to: href.case(c.id), label: c.headline, kind: 'Case' } : null;
  }
  if (route.name === 'person') {
    const e = ENTITY_BY_ID[route.id];
    return e ? { to: href.person(e.id), label: e.name, kind: 'Person' } : null;
  }
  const s = currentStation(route);
  if (!s || s.id === 'home') return null;
  return { to: s.to, label: s.label, kind: s.kind === 'chapter' ? 'Chapter' : s.kind === 'year' ? 'Year' : 'Page' };
}

export function useTrail(route: Route) {
  useEffect(() => {
    const c = crumbFor(route);
    if (!c) return;
    try {
      const next = [c, ...readTrail().filter((x) => x.to !== c.to)].slice(0, 6);
      localStorage.setItem(TRAIL_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: the trail is a nicety */
    }
  }, [route]);
}

/* ---------- keyboard: "/" or Ctrl+K opens the index, "g" then a letter jumps ---------- */

export function useShortcuts(openIndex: () => void) {
  useEffect(() => {
    let armed = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t?.isContentEditable) return;
      if (e.key === '/' || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        openIndex();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (armed && Date.now() - armed < 1400) {
        armed = 0;
        const k = e.key.toLowerCase();
        if (k === 'r') {
          navigate(randomCaseHref());
          return;
        }
        if (k === 'i') {
          openIndex();
          return;
        }
        const s = STATIONS.find((x) => x.key === k);
        if (s) navigate(s.to);
        return;
      }
      if (e.key === 'g') armed = Date.now();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIndex]);
}

/* ---------- the metro map ---------- */

const pathFor = (line: LineId) =>
  LINE_STOPS[line]
    .map((id) => STATION_BY_ID[id])
    .filter(Boolean)
    .map((s, i) => `${i ? 'L' : 'M'}${s.x} ${s.y}`)
    .join(' ');

function labelPos(s: Station): { x: number; y: number; anchor: 'start' | 'middle' | 'end' } {
  switch (s.side) {
    case 'l':
      return { x: s.x - 14, y: s.y + 4, anchor: 'end' };
    case 'r':
      return { x: s.x + 14, y: s.y + 4, anchor: 'start' };
    case 't':
      return { x: s.x, y: s.y - 16, anchor: 'middle' };
    default:
      return { x: s.x, y: s.y + 26, anchor: 'middle' };
  }
}

export function MetroMap({
  here,
  onPick,
  hover,
  setHover,
  focusLine,
}: {
  here?: Station;
  onPick: (s: Station) => void;
  hover?: Station;
  setHover: (s?: Station) => void;
  focusLine?: LineId;
}) {
  const reduced = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const order: LineId[] = ['years', 'hidden', 'media', 'money', 'agency', 'record'];
  return (
    <svg className="metro" viewBox="0 0 1080 480" role="img" aria-label="Map of the site as a metro network">
      <defs>
        <pattern id="metro-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="var(--metro-grid)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="1080" height="480" fill="url(#metro-grid)" />
      {order.map((id, i) => {
        const l = LINE_BY_ID[id];
        const dim = focusLine && focusLine !== id;
        const d = pathFor(id);
        return (
          <g key={id} className={`mline${dim ? ' dim' : ''}`}>
            <path d={d} pathLength={1} className="mline-path" stroke={l.color} strokeWidth={id === 'record' ? 9 : id === 'years' ? 4 : 7} style={{ animationDelay: `${i * 120}ms` }} />
            {!reduced && (
              <circle r={id === 'record' ? 5 : 4} className="train" fill="#fff" stroke={l.color} strokeWidth={2.5}>
                <animateMotion dur={`${8 + i * 1.7}s`} repeatCount="indefinite" path={d} keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" />
              </circle>
            )}
          </g>
        );
      })}
      {STATIONS.map((s) => {
        const isHere = here?.id === s.id;
        const isHover = hover?.id === s.id;
        const multi = s.lines.length > 1;
        const dim = focusLine && !s.lines.includes(focusLine);
        const lp = labelPos(s);
        const l = LINE_BY_ID[s.lines[s.lines.length - 1]];
        return (
          <g
            key={s.id}
            className={`mstation k-${s.kind}${isHere ? ' here' : ''}${isHover ? ' hover' : ''}${dim ? ' dim' : ''}`}
            transform={`translate(0 0)`}
            tabIndex={0}
            role="link"
            aria-label={`${s.label}${s.count != null ? `, ${s.count} ${s.countLabel}` : ''}`}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(undefined)}
            onFocus={() => setHover(s)}
            onClick={() => onPick(s)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(s))}
          >
            <circle cx={s.x} cy={s.y} r={18} className="hit" />
            {isHere && <circle cx={s.x} cy={s.y} r={13} className="here-ring" />}
            {s.kind === 'year' ? (
              <circle cx={s.x} cy={s.y} r={isHover ? 6 : 4} fill={isHere ? '#fff' : l.color} stroke={l.color} strokeWidth={2} />
            ) : multi ? (
              <circle cx={s.x} cy={s.y} r={isHover ? 11 : 9} fill="#fff" stroke="var(--ink)" strokeWidth={3.5} />
            ) : (
              <circle cx={s.x} cy={s.y} r={isHover ? 8.5 : 6.5} fill="#fff" stroke={s.lines[0] === 'record' ? 'var(--ink)' : l.color} strokeWidth={3.5} />
            )}
            {s.kind === 'year' ? (
              <text x={s.x - 8} y={s.y - 7} className="mlabel year" textAnchor="end">
                {s.label.slice(2) === '14' || s.label === '2026' || isHover || isHere ? s.label : `’${s.label.slice(2)}`}
              </text>
            ) : (
              <text x={lp.x} y={lp.y} className={`mlabel${s.kind === 'page' ? ' page' : ''}`} textAnchor={lp.anchor}>
                {s.short || s.label}
                {s.count != null && s.kind === 'chapter' && <tspan className="mcount"> {s.count}</tspan>}
              </text>
            )}
          </g>
        );
      })}
      {here && (
        <g className="you" pointerEvents="none">
          <text x={here.x} y={here.y + (here.side === 'b' ? 44 : here.side === 't' ? -32 : -18)} textAnchor="middle" className="you-label">
            You are here
          </text>
        </g>
      )}
    </svg>
  );
}

/** Phone-sized index: each line as a vertical strip map. */
function LineStrips({ here, onPick }: { here?: Station; onPick: (s: Station) => void }) {
  return (
    <div className="lstrips">
      {LINES.filter((l) => l.id !== 'years').map((l) => (
        <div key={l.id} className="lstrip" style={{ ['--lc' as string]: l.color }}>
          <div className="lstrip-head">
            <span className="lstrip-dot" />
            <b>{l.name}</b>
            <span>{l.blurb}</span>
          </div>
          <ol>
            {LINE_STOPS[l.id].map((id) => {
              const s = STATION_BY_ID[id];
              if (!s) return null;
              return (
                <li key={id} className={here?.id === id ? 'here' : ''}>
                  <a
                    href={s.to}
                    onClick={(e) => {
                      e.preventDefault();
                      onPick(s);
                    }}
                  >
                    <span className={`sdot${s.lines.length > 1 ? ' x' : ''}`} />
                    <span className="sname">{s.label}</span>
                    {s.count != null && <span className="scount">{s.count}</span>}
                    {here?.id === id && <span className="shere">You are here</span>}
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      <div className="lstrip" style={{ ['--lc' as string]: LINE_BY_ID.years.color }}>
        <div className="lstrip-head">
          <span className="lstrip-dot" />
          <b>Year line</b>
          <span>One stop a year.</span>
        </div>
        <div className="lstrip-years">
          {LINE_STOPS.years.slice(1).map((id) => {
            const s = STATION_BY_ID[id];
            return (
              <a
                key={id}
                href={s.to}
                className={here?.id === id ? 'on' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  onPick(s);
                }}
              >
                {s.label}
                <small>{s.count}</small>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- one search box for everything ---------- */

interface Hit {
  key: string;
  group: string;
  title: string;
  sub?: string;
  to: string;
  color?: string;
}

const ENTITY_GROUP: Record<string, string> = { person: 'Person', party: 'Party', company: 'Company', agency: 'Agency', media: 'Channel or outlet', institution: 'Institution', scheme: 'Scheme' };

function searchAll(q: string): Hit[] {
  const s = q.trim().toLowerCase();
  if (s.length < 2) return [];
  const words = s.split(/\s+/);
  const has = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const out: Hit[] = [];
  const yearHit = s.match(/^(20[12]\d)$/);
  if (yearHit) {
    const st = STATION_BY_ID[`y${yearHit[1]}`];
    if (st) out.push({ key: st.id, group: 'Year', title: `${st.label}: ${st.count} cases`, sub: 'Every case that started that year', to: st.to, color: LINE_BY_ID.years.color });
  }
  for (const st of STATIONS) {
    if (st.kind === 'year') continue;
    if (has(`${st.label} ${st.short || ''} ${st.blurb}`)) {
      const l = LINE_BY_ID[st.lines[st.lines.length - 1]];
      out.push({ key: st.id, group: st.kind === 'chapter' ? 'Chapter' : 'Page', title: st.label, sub: st.blurb, to: st.to, color: l.color });
    }
  }
  for (const p of searchPeople(q).slice(0, 5)) {
    out.push({ key: `p-${p.id}`, group: ENTITY_GROUP[p.type] || 'Name', title: p.name, sub: `${p.caseIds.length} case${p.caseIds.length === 1 ? '' : 's'}`, to: href.person(p.id) });
  }
  for (const c of searchCases(q).slice(0, 10)) {
    out.push({ key: `c-${c.id}`, group: 'Case', title: c.headline, sub: CHAPTER_BY_ID[c.chapter]?.title, to: href.case(c.id) });
  }
  for (const ch of CHARTS.filter((c) => has(`${c.title} ${c.kicker || ''}`)).slice(0, 4)) {
    out.push({ key: `ch-${ch.id}`, group: 'Chart', title: ch.title, sub: ch.kicker, to: ch.id === 'cag-reports-filed-per-year' ? `${href.numbers()}?at=cag` : `${href.numbers()}?at=chart-${ch.id}` });
  }
  for (const x of (OVERPAID as { id: string; item: string; headline: string; where: string }[]).filter((o) => has(`${o.item} ${o.headline} ${o.where}`)).slice(0, 4)) {
    out.push({ key: `o-${x.id}`, group: 'Mehenga Mart', title: x.headline, sub: `${x.item} · ${x.where}`, to: `${href.overpaid()}?at=op-${x.id}`, color: LINE_BY_ID.money.color });
  }
  for (const x of CIRCUS.filter((c) => has(`${c.title} ${c.channel} ${c.anchor} ${c.said}`)).slice(0, 4)) {
    out.push({ key: `x-${x.id}`, group: 'The circus', title: x.title, sub: x.channel, to: `${href.tv()}?at=circus-${x.id}`, color: LINE_BY_ID.media.color });
  }
  return out;
}

const SHORTCUTS: [string, string][] = [
  ['/', 'Open this index'],
  ['g h', 'Front page'],
  ['g s', 'The story'],
  ['g n', 'Modi-fied (numbers)'],
  ['g c', 'Connections'],
  ['g g', 'GODI media'],
  ['g p', 'The circus'],
  ['g t', 'Timeline'],
  ['g m', 'Money heist'],
  ['g o', 'Mehenga Mart (paid too much)'],
  ['g w', 'Washing machine'],
  ['g a', 'All cases'],
  ['g r', 'Random receipt'],
];

export function IndexOverlay({ route, onClose }: { route: Route; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState<Station>();
  const [focusLine, setFocusLine] = useState<LineId>();
  const inputRef = useRef<HTMLInputElement>(null);
  const here = currentStation(route);
  const hits = useMemo(() => searchAll(q), [q]);
  const trail = useMemo(() => readTrail().filter((c) => c.to !== currentUrl()), []);

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    document.querySelector(`[data-hit="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onInputKey = (e: React.KeyboardEvent) => {
    if (!hits.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(hits.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(hits[active].to);
    }
  };

  const shown = hover || here;
  const groups = hits.reduce<{ g: string; items: { h: Hit; i: number }[] }[]>((acc, h, i) => {
    const last = acc[acc.length - 1];
    if (last && last.g === h.group) last.items.push({ h, i });
    else acc.push({ g: h.group, items: [{ h, i }] });
    return acc;
  }, []);

  return (
    <div className="ix" role="dialog" aria-modal="true" aria-label="Site index">
      <div className="ix-top">
        <div className="wrap ix-top-in">
          <span className="ix-title">The Index</span>
          <label className="ix-search">
            <Search size={20} />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onInputKey}
              placeholder="Search everything: a name, a scam, a channel, a year…"
              aria-label="Search the whole site"
            />
            {q && (
              <button className="ix-clear" onClick={() => setQ('')} aria-label="Clear">
                <X size={16} />
              </button>
            )}
          </label>
          <button className="ix-close" onClick={onClose} aria-label="Close index">
            <span className="hide-sm">Esc</span> <X size={20} />
          </button>
        </div>
      </div>

      <div className="ix-body">
        {q.trim().length >= 2 ? (
          <div className="wrap ix-results">
            {!hits.length && <p className="ix-empty">Nothing matches “{q}”. Try a surname, a company, a channel or a year.</p>}
            {groups.map(({ g, items }) => (
              <section key={g}>
                <h3 className="ix-group">{g}</h3>
                {items.map(({ h, i }) => (
                  <a
                    key={h.key}
                    href={h.to}
                    data-hit={i}
                    className={`ix-hit${i === active ? ' on' : ''}`}
                    onMouseEnter={() => setActive(i)}
                    onClick={(e) => {
                      e.preventDefault();
                      go(h.to);
                    }}
                  >
                    {h.color && <span className="ix-hit-dot" style={{ background: h.color }} />}
                    <span className="ix-hit-t">{h.title}</span>
                    {h.sub && <span className="ix-hit-s">{h.sub}</span>}
                    {i === active && <CornerDownLeft size={15} className="ix-enter" />}
                  </a>
                ))}
              </section>
            ))}
          </div>
        ) : (
          <div className="wrap ix-map-wrap">
            <div className="ix-legend" role="group" aria-label="Highlight a line">
              {LINES.map((l) => (
                <button
                  key={l.id}
                  className={`ix-line${focusLine === l.id ? ' on' : ''}`}
                  style={{ ['--lc' as string]: l.color, ['--lon' as string]: l.on }}
                  onMouseEnter={() => setFocusLine(l.id)}
                  onMouseLeave={() => setFocusLine(undefined)}
                  onFocus={() => setFocusLine(l.id)}
                  onBlur={() => setFocusLine(undefined)}
                  onClick={() => go(STATION_BY_ID[LINE_STOPS[l.id][l.id === 'record' ? 0 : 1]].to)}
                >
                  <i /> {l.name}
                </button>
              ))}
            </div>
            <div className="ix-map">
              <MetroMap here={here} onPick={(s) => go(s.to)} hover={hover} setHover={setHover} focusLine={focusLine} />
              {shown && (
                <div className="ix-card" style={{ ['--lc' as string]: LINE_BY_ID[shown.lines[shown.lines.length - 1]].color }}>
                  <span className="ix-card-k">{shown === here && !hover ? 'You are here' : shown.kind === 'chapter' ? 'Chapter' : shown.kind === 'year' ? 'Year' : 'Station'}</span>
                  <b>{shown.label}</b>
                  <p>{shown.blurb}</p>
                  <span className="ix-card-meta">
                    {shown.lines.map((id) => (
                      <span key={id} className="ix-card-line" style={{ background: LINE_BY_ID[id].color, color: LINE_BY_ID[id].on }}>
                        {LINE_BY_ID[id].name}
                      </span>
                    ))}
                    {shown.count != null && (
                      <span className="mono">
                        {shown.count} {shown.countLabel}
                      </span>
                    )}
                  </span>
                </div>
              )}
            </div>
            <LineStrips here={here} onPick={(s) => go(s.to)} />
            <div className="ix-foot">
              <div>
                <h3 className="ix-group">Quick jumps</h3>
                <div className="ix-quick">
                  <button className="ix-pill hot" onClick={() => go(randomCaseHref())}>
                    <Dice5 size={16} /> Random receipt
                  </button>
                  <button className="ix-pill" onClick={() => go(href.story())}>
                    Watch the story
                  </button>
                  <button className="ix-pill" onClick={() => go(`${href.numbers()}?at=cag`)}>
                    CAG year by year
                  </button>
                  <button className="ix-pill" onClick={() => go(`${href.tv()}?at=circus`)}>
                    The circus
                  </button>
                </div>
                {trail.length > 0 && (
                  <>
                    <h3 className="ix-group" style={{ marginTop: 18 }}>
                      Your trail
                    </h3>
                    <ol className="ix-trail">
                      {trail.slice(0, 5).map((c) => (
                        <li key={c.to}>
                          <a
                            href={c.to}
                            onClick={(e) => {
                              e.preventDefault();
                              go(c.to);
                            }}
                          >
                            <span className="mono">{c.kind}</span> {c.label}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </div>
              <div className="hide-touch">
                <h3 className="ix-group">Keyboard</h3>
                <dl className="ix-keys">
                  {SHORTCUTS.map(([k, v]) => (
                    <div key={k}>
                      <dt>
                        {k.split(' ').map((x, i) => (
                          <kbd key={i}>{x}</kbd>
                        ))}
                      </dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- end-of-page "next station" board ---------- */

export function NextStop({ route }: { route: Route }) {
  const here = currentStation(route);
  if (!here || route.name === 'home') return null;
  const lineId = primaryLine(here);
  const { prev, next, line } = neighbours(here, lineId);
  const changes = interchanges(here, lineId);
  const onCase = route.name === 'case' || route.name === 'person';
  return (
    <nav
      className="nextstop"
      aria-label="Where to next"
      style={{ ['--lc' as string]: line.id === 'record' ? '#e9e2d3' : line.color, ['--lon' as string]: line.id === 'record' ? '#14110f' : line.on }}
    >
      <div className="wrap">
        <div className="ns-line">
          <span className="ns-badge">{line.name}</span>
          {onCase ? (
            <span className="ns-now">
              This file sits on the <b>{here.label}</b> stop.{' '}
              <a href={here.to}>Back to the station</a>
            </span>
          ) : (
            <span className="ns-now">
              Now at <b>{here.label}</b>
            </span>
          )}
        </div>
        <div className="ns-track">
          <span className="ns-rail" />
          {prev ? (
            <a className="ns-stop prev" href={prev.to}>
              <ArrowLeft size={16} />
              <span>
                <small>Previous</small>
                {prev.label}
              </span>
            </a>
          ) : (
            <span />
          )}
          <span className="ns-stop cur" aria-current="page">
            <i />
          </span>
          {next ? (
            <a className="ns-stop next" href={next.to}>
              <span>
                <small>Next station</small>
                {next.label}
              </span>
              <ArrowRight size={16} />
            </a>
          ) : (
            <a className="ns-stop next" href={href.home()}>
              <span>
                <small>End of the line</small>
                Back to the front page
              </span>
              <ArrowRight size={16} />
            </a>
          )}
        </div>
        {changes.length > 0 && (
          <div className="ns-change">
            <span className="label">Change here for</span>
            {changes.map((l) => {
              const first = STATION_BY_ID[LINE_STOPS[l.id][l.id === 'record' ? 0 : 1]];
              return (
                <a key={l.id} href={first.to} style={{ background: l.color, color: l.on }}>
                  {l.name}: {first.label}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}

/* ---------- "on this page": a scroll-spy rail built from the page's own section titles ---------- */

export function PageRail({ route }: { route: Route }) {
  const [items, setItems] = useState<{ el: HTMLElement; label: string }[]>([]);
  const [on, setOn] = useState(-1);
  const [open, setOpen] = useState(false);
  const [peek, setPeek] = useState(false);
  // Collect the page's own section titles. Pages render in stages, so look again a few times.
  useEffect(() => {
    setItems([]);
    setOpen(false);
    const collect = () => {
      const seen = new Set<HTMLElement>();
      const els = Array.from(document.querySelectorAll<HTMLElement>('main [data-rail], main h2')).filter((el) => {
        if (!el.offsetParent || seen.has(el)) return false;
        // An h2 inside a [data-rail] block is that block's own title: count the block once.
        const host = el.closest<HTMLElement>('[data-rail]');
        if (host && host !== el) return false;
        seen.add(el);
        return true;
      });
      setItems(
        els
          .map((el) => ({ el, label: (el.getAttribute('data-rail') || el.textContent || '').replace(/\s+/g, ' ').trim() }))
          .filter((x) => x.label && x.label.length < 140),
      );
    };
    const timers = [300, 1200, 3000].map((ms) => window.setTimeout(collect, ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [route]);
  useEffect(() => {
    if (items.length < 2) return;
    const onScroll = () => {
      const y = window.innerHeight * 0.3;
      let idx = -1;
      items.forEach((it, i) => {
        if (it.el.getBoundingClientRect().top < y) idx = i;
      });
      setOn(idx);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);
  // Show the new section's name for a moment whenever the reader scrolls into it.
  useEffect(() => {
    if (on < 0) return;
    setPeek(true);
    const t = window.setTimeout(() => setPeek(false), 1800);
    return () => window.clearTimeout(t);
  }, [on]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  if (items.length < 2) return null;
  const go = (el: HTMLElement) => {
    setOpen(false);
    const y = el.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: y, behavior: 'smooth' });
  };
  const short = (t: string, n = 46) => (t.length > n ? `${t.slice(0, n - 2)}…` : t);
  const cur = on >= 0 ? items[on] : undefined;
  return (
    <>
      <nav className={`rail-spy${peek ? ' peek' : ''}`} aria-label="On this page">
        <span className="rs-title">
          <span className="rs-label">On this page </span>
          <b>
            {on >= 0 ? on + 1 : 0}/{items.length}
          </b>
        </span>
        <div className="rs-list">
          {/* The track runs from the first dot's centre to the last dot's centre, never past them. */}
          <span className="rs-track" aria-hidden>
            <span className="rs-fill" style={{ height: `${on <= 0 ? 0 : (on / (items.length - 1)) * 100}%` }} />
          </span>
          {items.map((it, i) => (
            <button key={i} className={i === on ? 'on' : i < on ? 'past' : ''} onClick={() => go(it.el)} aria-current={i === on ? 'true' : undefined}>
              <i />
              <span>{short(it.label)}</span>
            </button>
          ))}
        </div>
      </nav>
      <div className={`rail-pop${open ? ' open' : ''}`}>
        {open && (
          <div className="rp-sheet" role="dialog" aria-label="Sections on this page">
            <span className="rs-title">On this page</span>
            <ol>
              {items.map((it, i) => (
                <li key={i}>
                  <button className={i === on ? 'on' : ''} onClick={() => go(it.el)}>
                    <span className="rp-n">{i + 1}</span>
                    {short(it.label, 70)}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
        <button className="rp-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="rp-ico" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span className="rp-txt">
            <small>
              On this page · {on >= 0 ? on + 1 : 0}/{items.length}
            </small>
            {short(cur?.label || items[0].label, 34)}
          </span>
        </button>
      </div>
    </>
  );
}

/* ---------- scroll progress on the masthead ---------- */

export function ScrollProgress() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const p = h.scrollHeight - h.clientHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${p > 0 ? Math.min(1, h.scrollTop / p) : 0})`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return <span className="mast-progress" ref={ref} aria-hidden />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="kbd">{children}</kbd>;
}

export const totalCases = () => atlas.stats.cases;
