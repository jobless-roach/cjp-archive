import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { select } from 'd3-selection';
import 'd3-transition';
import { zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom';
import { Maximize2, Minus, Plus, Search, X } from 'lucide-react';
import { CASE_BY_ID, ENTITY_BY_ID, linksFor } from '../data/atlas';
import { CHAPTER_BY_ID, CHAPTERS } from '../data/meta';
import { agencyShort, buildWeb, ENDING, ENDING_META, SIDE_META, sideOf, thumb, type CaseTie, type Ending, type GNode, type Side, type Web } from '../lib/graph';
import { fmtCrore, fmtDate, hostOf, initials } from '../lib/format';
import { href } from '../lib/router';
import type { CaseFile, ChapterId, Entity, Link } from '../types/atlas';
import { Avatar, EvidenceBadge, OutcomeStamp } from './ui';

/* ---------- marks shared by every graph on the site ---------- */

export function CaseMark({ ending, size = 10, x = 0, y = 0 }: { ending: Ending; size?: number; x?: number; y?: number }) {
  return <rect className={`cm cm-${ending}`} x={x - size / 2} y={y - size / 2} width={size} height={size} rx={size * 0.22} />;
}

export function EndingKey({ compact }: { compact?: boolean }) {
  return (
    <div className={`viz-key${compact ? ' compact' : ''}`}>
      {(['away', 'open', 'cleared', 'held'] as Ending[]).map((k) => (
        <span key={k} title={ENDING_META[k].long}>
          <svg width="14" height="14" aria-hidden>
            <CaseMark ending={k} size={11} x={7} y={7} />
          </svg>
          {ENDING_META[k].label}
        </span>
      ))}
    </div>
  );
}

export function SideKey() {
  return (
    <div className="viz-key">
      {(['bjp', 'switched', 'other', 'org', 'agency'] as Side[]).map((s) => (
        <span key={s}>
          <svg width="16" height="16" aria-hidden>
            <PersonRing side={s} cx={8} cy={8} r={6} />
          </svg>
          {SIDE_META[s]}
        </span>
      ))}
      <span>
        <svg width="26" height="16" aria-hidden>
          <path d="M3,12 Q13,0 23,12" className="clink-key" />
        </svg>
        Curved line: a documented link between two cases
      </span>
    </div>
  );
}

/** Ring around a person: gold for BJP, half grey half gold for those who joined, ink for the rest; firms are squares. */
function PersonRing({ side, cx, cy, r }: { side: Side; cx: number; cy: number; r: number }) {
  if (side === 'org') return <rect className="pr pr-org" x={cx - r} y={cy - r} width={r * 2} height={r * 2} rx={2} />;
  if (side === 'agency') return <path className="pr pr-agency" d={`M${cx},${cy - r} L${cx + r},${cy} L${cx},${cy + r} L${cx - r},${cy} Z`} />;
  if (side === 'switched')
    return (
      <g className="pr pr-switched">
        <path d={`M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r}`} className="half-old" />
        <path d={`M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r}`} className="half-new" />
      </g>
    );
  return <circle className={`pr pr-${side}`} cx={cx} cy={cy} r={r} />;
}

/* ---------- the full map ---------- */

const BaseLayer = memo(function BaseLayer({ web, dimCase, dimEnt }: { web: Web; dimCase: (n: GNode) => boolean; dimEnt: (n: GNode) => boolean }) {
  return (
    <g className="base">
      <g className="ties">
        {web.ties.map((t, i) => (
          <line key={i} x1={t.s.x} y1={t.s.y} x2={t.x} y2={t.y} className={dimCase(t.s) ? 'dim' : ''} />
        ))}
      </g>
      <g className="links">
        {web.links.map((l, i) => (
          <line key={i} x1={l.s.x} y1={l.s.y} x2={l.t.x} y2={l.t.y} className={`${l.soft ? 'soft' : ''}${dimCase(l.t) ? ' dim' : ''}`} />
        ))}
      </g>
      <g className="clinks">
        {web.caseLinks.map((l, i) => (
          <path key={i} d={arc(l)} className={dimCase(l.s) && dimCase(l.t) ? 'dim' : ''} />
        ))}
      </g>
      <g className="cases">
        {web.nodes.filter((n) => n.kind === 'case').map((n) => (
          <g key={n.id} data-id={n.id} className={`hit${dimCase(n) ? ' dim' : ''}`}>
            <CaseMark ending={n.ending!} size={9} x={n.x} y={n.y} />
          </g>
        ))}
      </g>
      <g className="people">
        {web.nodes.filter((n) => n.kind === 'entity').map((n) => (
          <EntityNode key={n.id} n={n} dim={dimEnt(n)} />
        ))}
      </g>
    </g>
  );
});

/** A gentle curve between two cases, so case-to-case links read differently from a person's straight lines. */
export function arc(l: CaseTie) {
  const x1 = l.s.x!, y1 = l.s.y!, x2 = l.t.x!, y2 = l.t.y!;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const k = 0.18;
  return `M${x1},${y1} Q${mx - dy * k},${my + dx * k} ${x2},${y2}`;
}

function EntityNode({ n, hot, dim }: { n: GNode; hot?: boolean; dim?: boolean }) {
  const e = n.e!;
  if (n.side === 'agency') {
    const r = n.r;
    return (
      <g data-id={n.id} className={`hit ent s-agency${hot ? ' hot' : ''}${dim ? ' dim' : ''}`}>
        <path d={`M${n.x},${n.y! - r} L${n.x! + r},${n.y} L${n.x},${n.y! + r} L${n.x! - r},${n.y} Z`} className="agency-fill" />
        <text x={n.x} y={n.y! + 3.5} textAnchor="middle" className="agency-ini" style={{ fontSize: Math.max(7, r * 0.55) }}>
          {agencyShort(e.name)}
        </text>
      </g>
    );
  }
  const img = thumb(e.photo);
  const clip = `wc-${n.id}${hot ? '-h' : ''}`;
  const inner = n.r - 2.5;
  return (
    <g data-id={n.id} className={`hit ent s-${n.side}${hot ? ' hot' : ''}${dim ? ' dim' : ''}`}>
      {n.side === 'org' ? (
        <rect x={n.x! - inner} y={n.y! - inner} width={inner * 2} height={inner * 2} rx={3} className="ent-fill" />
      ) : (
        <circle cx={n.x} cy={n.y} r={inner} className="ent-fill" />
      )}
      {img && n.side !== 'org' ? (
        <>
          <clipPath id={clip}>
            <circle cx={n.x} cy={n.y} r={inner} />
          </clipPath>
          <image href={img} x={n.x! - inner} y={n.y! - inner} width={inner * 2} height={inner * 2} clipPath={`url(#${clip})`} preserveAspectRatio="xMidYMin slice" />
        </>
      ) : (
        <text x={n.x} y={n.y! + inner * 0.32} textAnchor="middle" className="ini" style={{ fontSize: Math.max(7, inner * 0.8) }}>
          {initials(e.name)}
        </text>
      )}
      <PersonRing side={n.side!} cx={n.x!} cy={n.y!} r={n.r - 1} />
    </g>
  );
}

function shortName(name: string, max = 22) {
  const s = name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

export function NetworkMap({ initial }: { initial?: string }) {
  const web = useMemo(() => buildWeb(), []);
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [sel, setSel] = useState<string | null>(initial && web.byId.has(initial) ? initial : null);
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [chapter, setChapter] = useState<ChapterId | ''>('');
  const [onlySwitch, setOnlySwitch] = useState(false);
  const [query, setQuery] = useState('');

  const { x0, y0, x1, y1 } = web.bounds;
  const vw = x1 - x0;
  const vh = y1 - y0;
  // On phones the map fills the frame's height and crops the sides (pan to see them), so marks stay tappable.
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Zoom and pan. The transform is written straight to the DOM so panning never re-renders 1,500 marks.
  // Text is sized in screen pixels (--u = map units per screen pixel), so names stay readable at every zoom
  // and zooming in spreads them apart instead of blowing them up.
  const kRef = useRef(1);
  const [wheelHint, setWheelHint] = useState(false);
  useEffect(() => {
    const svg = svgRef.current;
    const wrap = wrapRef.current;
    if (!svg || !wrap) return;
    const setUnit = () => {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const base = narrow ? Math.max(r.width / vw, r.height / vh) : Math.min(r.width / vw, r.height / vh);
      wrap.style.setProperty('--u', String(1 / (base * kRef.current)));
    };
    let hintT = 0;
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.8, 8])
      .translateExtent([[x0 - vw * 0.3, y0 - vh * 0.3], [x1 + vw * 0.3, y1 + vh * 0.3]])
      // A plain mouse wheel scrolls the page; Ctrl/Cmd + wheel (and trackpad pinch, which sends ctrlKey) zooms.
      .filter((ev: Event) => {
        if (ev.type === 'wheel') {
          const w = ev as WheelEvent;
          if (w.ctrlKey || w.metaKey) return true;
          setWheelHint(true);
          window.clearTimeout(hintT);
          hintT = window.setTimeout(() => setWheelHint(false), 1400);
          return false;
        }
        return !(ev as MouseEvent).button;
      })
      .on('zoom', (ev) => {
        gRef.current?.setAttribute('transform', ev.transform.toString());
        kRef.current = ev.transform.k;
        wrap.dataset.zoom = ev.transform.k >= 3.5 ? 'near' : ev.transform.k >= 1.8 ? 'mid' : 'far';
        setUnit();
      })
      .on('end', () => declutter.current());
    zoomRef.current = z;
    select(svg).call(z).on('dblclick.zoom', null);
    setUnit();
    const ro = new ResizeObserver(() => {
      setUnit();
      declutter.current();
    });
    ro.observe(svg);
    return () => {
      ro.disconnect();
      window.clearTimeout(hintT);
      select(svg).on('.zoom', null);
    };
  }, [x0, y0, x1, y1, vw, vh, narrow]);

  const flyTo = (id: string, k = 3) => {
    const n = web.byId.get(id);
    const svg = svgRef.current;
    if (!n || !svg || !zoomRef.current) return;
    // On wide screens the detail card covers the right ~380px, so centre the mark in the space left of it.
    const r = svg.getBoundingClientRect();
    const base = r.width ? Math.min(r.width / vw, r.height / vh) : 1;
    const cx = x0 + vw / 2 - (narrow ? 0 : 190 / base);
    const cy = y0 + vh / 2;
    const t = zoomIdentity.translate(cx, cy).scale(k).translate(-n.x!, -n.y!);
    select(svg).transition().duration(700).call(zoomRef.current.transform, t);
  };
  const reset = () => svgRef.current && zoomRef.current && select(svgRef.current).transition().duration(500).call(zoomRef.current.transform, zoomIdentity);
  const zoomBy = (f: number) => svgRef.current && zoomRef.current && select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, f);

  useEffect(() => {
    if (initial && web.byId.has(initial)) window.setTimeout(() => flyTo(initial, 2.6), 200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dimCase = useMemo(() => {
    if (!chapter && !onlySwitch) return () => false;
    return (n: GNode) => {
      if (chapter && n.chapter !== chapter) return true;
      if (onlySwitch && !(web.neighbours.get(n.id) || new Set()).size) return true;
      if (onlySwitch) return ![...(web.neighbours.get(n.id) || [])].some((p) => web.byId.get(p)?.side === 'switched');
      return false;
    };
  }, [chapter, onlySwitch, web]);

  // People stay bright when they match the filter: switchers for the washing-machine view, anyone in the chosen chapter otherwise.
  const dimEnt = useMemo(() => {
    if (!chapter && !onlySwitch) return () => false;
    return (n: GNode) => {
      if (onlySwitch && n.side !== 'switched') return true;
      if (chapter && ![...(web.neighbours.get(n.id) || [])].some((c) => web.byId.get(c)?.chapter === chapter)) return true;
      return false;
    };
  }, [chapter, onlySwitch, web]);

  const focus = hover?.id || sel;
  const hot = useMemo(() => {
    if (!focus) return null;
    const ids = new Set([focus, ...(web.neighbours.get(focus) || [])]);
    // For a person, also show the other people in their cases.
    const n = web.byId.get(focus);
    if (n?.kind === 'entity' && n.side !== 'agency') for (const c of web.neighbours.get(focus) || []) for (const p of web.neighbours.get(c) || []) if (web.byId.get(p)?.kind === 'entity' && web.byId.get(p)?.side !== 'agency') ids.add(p);
    return ids;
  }, [focus, web]);

  const pick = (target: EventTarget | null) => (target as Element | null)?.closest?.('[data-id]')?.getAttribute('data-id') || null;

  const entities = useMemo(() => web.nodes.filter((n) => n.kind === 'entity').sort((a, b) => b.degree - a.degree), [web]);
  // Name tiers: the busiest names always show; the rest appear as you zoom in, or when their mark is highlighted.
  // Agencies already carry their initials inside the diamond, so their full names wait for a close zoom.
  const tierOf = (n: GNode) => (n.side === 'agency' ? 3 : n.degree >= 6 ? 1 : n.degree >= 3 ? 2 : 3);

  // Hide any name that would overlap a busier one (entities are sorted busiest first). Runs after every render
  // and at the end of each zoom, because both change which names are showing and where they sit on screen.
  const declutter = useRef(() => {});
  declutter.current = () => {
    const g = gRef.current;
    if (!g) return;
    const texts = Array.from(g.querySelectorAll<SVGTextElement>('.labels .nlbl'));
    texts.forEach((t) => t.classList.remove('clash'));
    const kept: DOMRect[] = [];
    for (const t of texts) {
      if (getComputedStyle(t).display === 'none') continue;
      const r = t.getBoundingClientRect();
      if (!r.width) continue;
      const hit = kept.some((k) => r.left < k.right + 3 && r.right > k.left - 3 && r.top < k.bottom - 1 && r.bottom > k.top + 1);
      if (hit && !t.classList.contains('focus')) t.classList.add('clash');
      else kept.push(r);
    }
  };
  useEffect(() => declutter.current());
  const hubs = entities.slice(0, 10);

  const search = (q: string) => {
    const s = q.trim().toLowerCase();
    if (!s) return;
    const hit =
      entities.find((n) => n.e!.name.toLowerCase() === s) ||
      entities.find((n) => n.e!.name.toLowerCase().includes(s)) ||
      web.nodes.find((n) => n.kind === 'case' && n.c!.headline.toLowerCase().includes(s));
    if (hit) {
      setSel(hit.id);
      flyTo(hit.id, hit.kind === 'case' ? 3.5 : 2.6);
    }
  };

  const selNode = sel ? web.byId.get(sel) : null;
  const hovNode = hover ? web.byId.get(hover.id) : null;

  const PRESETS: { label: string; run: () => void }[] = [
    { label: 'The washing machine', run: () => { setChapter(''); setOnlySwitch(true); setSel(null); reset(); } },
    { label: 'Follow Adani', run: () => { setChapter(''); setOnlySwitch(false); setSel('p-gautam-adani'); flyTo('p-gautam-adani', 2.4); } },
    { label: 'Electoral bonds', run: () => { setOnlySwitch(false); setSel(null); setChapter('bonds-money'); } },
    { label: 'Agencies and the opposition', run: () => { setOnlySwitch(false); setSel(null); setChapter('agency-raj'); } },
    { label: 'TV and the press', run: () => { setOnlySwitch(false); setSel(null); setChapter('godi-media'); } },
    { label: 'Clear', run: () => { setOnlySwitch(false); setSel(null); setChapter(''); reset(); } },
  ].filter((p) => p.label !== 'Follow Adani' || web.byId.has('p-gautam-adani'));

  return (
    <div className="web" ref={wrapRef} data-zoom="far">
      <div className="chip-row web-presets" aria-label="Quick views">
        <span className="label">Quick views</span>
        {PRESETS.map((p) => (
          <button key={p.label} className="chip" onClick={p.run}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="web-controls">
        <form
          className="web-search"
          onSubmit={(ev) => {
            ev.preventDefault();
            search(query);
          }}
        >
          <Search size={16} aria-hidden />
          <input list="web-names" value={query} onChange={(ev) => setQuery(ev.target.value)} placeholder="Find a name or a case" aria-label="Find a name or a case" />
          <datalist id="web-names">
            {entities.map((n) => (
              <option key={n.id} value={n.e!.name} />
            ))}
          </datalist>
          <button type="submit" className="btn small">Find</button>
        </form>
        <label className="web-select">
          <span className="label">Chapter</span>
          <select value={chapter} onChange={(ev) => setChapter(ev.target.value as ChapterId | '')}>
            <option value="">All 16 chapters</option>
            {CHAPTERS.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.title}
              </option>
            ))}
          </select>
        </label>
        <label className="web-toggle">
          <input type="checkbox" checked={onlySwitch} onChange={(ev) => setOnlySwitch(ev.target.checked)} />
          <span>Only cases of leaders who joined the BJP or an ally</span>
        </label>
      </div>

      <div className="web-stage">
        <div className="web-canvas">
          <svg
            ref={svgRef}
            viewBox={`${x0} ${y0} ${vw} ${vh}`}
            preserveAspectRatio={narrow ? 'xMidYMid slice' : 'xMidYMid meet'}
            role="img"
            aria-label={`Map of ${web.nodes.filter((n) => n.kind === 'case').length} cases and the ${entities.length} people, firms and channels that appear in two or more of them`}
            className={`web-svg${hot ? ' active' : ''}${chapter || onlySwitch ? ' filtered' : ''}`}
            onPointerMove={(ev) => {
              const id = pick(ev.target);
              if (!id) return hover && setHover(null);
              const box = wrapRef.current!.querySelector('.web-canvas')!.getBoundingClientRect();
              if (hover?.id !== id) setHover({ id, x: ev.clientX - box.left, y: ev.clientY - box.top });
            }}
            onPointerLeave={() => setHover(null)}
            onClick={(ev) => {
              const id = pick(ev.target);
              setSel(id);
            }}
          >
            <g ref={gRef}>
              <BaseLayer web={web} dimCase={dimCase} dimEnt={dimEnt} />
              {/* Chapter names sit above the marks (with a paper halo) so a dense cluster never hides its own title. */}
              <g className="anchors">
                {web.anchors.map((a) => (
                  <text key={a.id} x={a.x} y={a.y} textAnchor={a.x < -260 ? 'end' : a.x > 260 ? 'start' : 'middle'} className={`anchor${chapter && chapter !== a.id ? ' dim' : ''}`}>
                    {a.title}
                  </text>
                ))}
              </g>
              {hot && (
                <g className="overlay">
                  {web.caseLinks
                    .filter((l) => l.s.id === focus || l.t.id === focus)
                    .map((l, i) => (
                      <path key={'c' + i} d={arc(l)} className="clink" />
                    ))}
                  {web.links
                    .filter((l) => hot.has(l.s.id) && hot.has(l.t.id) && (l.s.id === focus || l.t.id === focus || web.byId.get(focus!)?.kind === 'entity'))
                    .map((l, i) => (
                      <line key={i} x1={l.s.x} y1={l.s.y} x2={l.t.x} y2={l.t.y} className={l.s.id === focus || l.t.id === focus ? 'main' : ''} />
                    ))}
                  {[...hot].map((id) => web.byId.get(id)).filter((n): n is GNode => !!n && n.kind === 'case').map((n) => (
                    <g key={n.id} data-id={n.id} className="hit">
                      <CaseMark ending={n.ending!} size={n.id === focus ? 15 : 11} x={n.x} y={n.y} />
                    </g>
                  ))}
                  {[...hot].map((id) => web.byId.get(id)).filter((n): n is GNode => !!n && n.kind === 'entity').map((n) => (
                    <EntityNode key={n.id} n={n} hot />
                  ))}
                </g>
              )}
              <g className="labels">
                {entities.map((n) => {
                  const t = tierOf(n);
                  const dim = (hot && !hot.has(n.id)) || (!hot && dimEnt(n));
                  return (
                    <text key={n.id} x={n.x} y={n.y! + n.r} dy="1.05em" textAnchor="middle" className={`nlbl t${t}${dim ? ' dim' : ''}${hot?.has(n.id) ? ' on' : ''}${n.id === focus ? ' focus' : ''}`}>
                      {shortName(n.e!.name, t === 1 ? 24 : 20)}
                    </text>
                  );
                })}
              </g>
            </g>
          </svg>
          <div className="web-zoom">
            <button className="icon-btn" onClick={() => zoomBy(1.5)} aria-label="Zoom in" title="Zoom in">
              <Plus size={16} />
            </button>
            <button className="icon-btn" onClick={() => zoomBy(1 / 1.5)} aria-label="Zoom out" title="Zoom out">
              <Minus size={16} />
            </button>
            <button className="icon-btn" onClick={reset} aria-label="Show the whole map" title="Show the whole map">
              <Maximize2 size={15} />
            </button>
          </div>
          <div className={`web-wheel${wheelHint ? ' on' : ''}`} aria-hidden>
            <span>
              Hold <kbd className="kbd">Ctrl</kbd> and scroll to zoom the map, or use the + and − buttons
            </span>
          </div>
          {hovNode && hover && (
            <div
              className={`web-tip${hover.x > (wrapRef.current?.querySelector('.web-canvas')?.clientWidth || 9999) - 320 ? ' flip' : ''}`}
              style={{ left: hover.x, top: hover.y } as CSSProperties}
            >
              {hovNode.kind === 'case' ? (
                <>
                  <span className="label">{CHAPTER_BY_ID[hovNode.chapter!].title}, {ENDING_META[hovNode.ending!].label.toLowerCase()}</span>
                  <strong>{hovNode.c!.headline}</strong>
                </>
              ) : (
                <>
                  <span className="label">{SIDE_META[hovNode.side!]}</span>
                  <strong>{hovNode.e!.name}</strong>
                  <span>In {hovNode.degree} cases</span>
                </>
              )}
            </div>
          )}
          <p className="web-hint">{narrow ? 'Drag to move, pinch to zoom. Tap any mark.' : 'Drag to move. Ctrl + scroll or the buttons to zoom. Click any mark.'}</p>
          <aside className={`web-panel${selNode ? ' open' : ''}`} aria-live="polite" aria-label="Details">
            {selNode?.kind === 'entity' ? (
              <EntityPanel n={selNode} web={web} onPick={(id) => { setSel(id); flyTo(id, 3); }} onClose={() => setSel(null)} />
            ) : selNode?.kind === 'case' ? (
              <CasePanel c={selNode.c!} web={web} onPick={(id) => { setSel(id); flyTo(id, 2.6); }} onClose={() => setSel(null)} />
            ) : null}
          </aside>
        </div>
      </div>

      <div className="web-legend">
        <div className="web-legend-read">
          <span className="label">How to read it</span>
          <p>Each small square is one case, grouped by chapter. Each circle is a person, firm or channel in two or more cases, with a line to every case they are in. Bigger circle, more cases.</p>
        </div>
        <div>
          <span className="label">How the case ended</span>
          <EndingKey />
        </div>
        <div>
          <span className="label">Who the person is</span>
          <SideKey />
        </div>
      </div>
      <div className="web-start">
        <span className="label">Start with the most connected</span>
        <div className="web-hubs">
          {hubs.map((n) => (
            <button key={n.id} className={`focus-btn${sel === n.id ? ' on' : ''}`} onClick={() => { setSel(n.id); flyTo(n.id, 2.4); }}>
              <Avatar entity={n.e} /> {shortName(n.e!.name, 22)} <small>{n.degree}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function EndingBar({ cases }: { cases: CaseFile[] }) {
  const n = { away: 0, open: 0, cleared: 0, held: 0 } as Record<Ending, number>;
  for (const c of cases) n[ENDING[c.outcome]]++;
  const total = cases.length || 1;
  return (
    <div className="ending-bar" role="img" aria-label={`${n.away} got away, ${n.open} still open, ${n.cleared} cleared, ${n.held} held to account`}>
      {(['away', 'open', 'cleared', 'held'] as Ending[]).filter((k) => n[k]).map((k) => (
        <span key={k} className={`eb-${k}`} style={{ flexGrow: n[k] / total }} title={`${ENDING_META[k].label}: ${n[k]}`}>
          {n[k]}
        </span>
      ))}
    </div>
  );
}

function EntityPanel({ n, web, onPick, onClose }: { n: GNode; web: Web; onPick: (id: string) => void; onClose: () => void }) {
  const e = n.e!;
  const cases = [...(web.neighbours.get(n.id) || [])].map((id) => CASE_BY_ID[id]).filter(Boolean).sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  return (
    <div className="web-card">
      <button className="web-close" onClick={onClose} aria-label="Close">
        <X size={16} />
      </button>
      <div className="person-row">
        <Avatar entity={e} size="lg" />
        <div>
          <span className={`side-chip s-${n.side}`}>{SIDE_META[n.side!]}</span>
          <h3 className="h3">{e.name}</h3>
        </div>
      </div>
      {e.role && <p className="web-role">{e.role}</p>}
      <span className="label">How their {cases.length} cases ended</span>
      <EndingBar cases={cases} />
      <ul className="web-cases">
        {cases.map((c) => (
          <li key={c.id}>
            <button onClick={() => onPick(c.id)}>
              <svg width="12" height="12" aria-hidden>
                <CaseMark ending={ENDING[c.outcome]} size={10} x={6} y={6} />
              </svg>
              <span>{c.headline}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="web-actions">
        <a className="btn small" href={href.person(e.id)}>Their full record</a>
        <a className="btn small ghost" href={href.connections(e.id)}>Their circle</a>
      </div>
    </div>
  );
}

/** What backs a case-to-case tie: its source page, or the people both cases share, each a link. */
export function TieEvidence({ link, other }: { link: Link; other: CaseFile }) {
  if (link.sourceUrl) return <span className="tie-src">Source: <a href={link.sourceUrl} target="_blank" rel="noreferrer">{hostOf(link.sourceUrl)}</a></span>;
  const via = (link.via || []).map((id) => ENTITY_BY_ID[id]).filter(Boolean);
  if (via.length)
    return (
      <span className="tie-src">
        Both name{' '}
        {via.slice(0, 3).map((e, i) => (
          <span key={e.id} className="via-people">
            {i > 0 ? ', ' : ''}
            <a href={href.person(e.id)}>{e.name}</a>
          </span>
        ))}
      </span>
    );
  const first = other.sources.find((x) => x.url) || null;
  if (first)
    return (
      <span className="tie-src">
        Source on that case: <a href={first.url} target="_blank" rel="noreferrer">{first.outlet || hostOf(first.url)}</a>
      </span>
    );
  return (
    <span className="tie-src">
      Record: <a href={href.case(other.id)}>the sources on that case</a>
    </span>
  );
}

function CasePanel({ c, web, onPick, onClose }: { c: CaseFile; web: Web; onPick: (id: string) => void; onClose: () => void }) {
  const people = c.people.map((p) => ENTITY_BY_ID[p]).filter((e): e is Entity => !!e && ['person', 'company', 'media'].includes(e.type));
  const linked = linksFor(c.id).slice(0, 8);
  return (
    <div className="web-card">
      <button className="web-close" onClick={onClose} aria-label="Close">
        <X size={16} />
      </button>
      <span className="label">{CHAPTER_BY_ID[c.chapter].title}, {fmtDate(c.dateStart)}</span>
      <h3 className="h3">{c.headline}</h3>
      <div className="case-meta" style={{ margin: '10px 0' }}>
        <OutcomeStamp outcome={c.outcome} />
        <EvidenceBadge ev={c.evidence} />
      </div>
      {c.money && <p className="web-money">{fmtCrore(c.money.crore)}: {c.money.label}</p>}
      <p className="web-role">{c.outcomeText}</p>
      {people.length > 0 && (
        <>
          <span className="label">People in it</span>
          <div className="web-hubs">
            {people.slice(0, 10).map((e) => (
              <button key={e.id} className="focus-btn" onClick={() => (web.byId.has(e.id) ? onPick(e.id) : (window.location.hash = href.person(e.id)))}>
                <Avatar entity={e} /> {shortName(e.name, 20)}
              </button>
            ))}
          </div>
        </>
      )}
      {linked.length > 0 && (
        <>
          <span className="label">Tied to</span>
          <ul className="web-cases">
            {linked.map(({ other, link }) => (
              <li key={other.id}>
                <button onClick={() => onPick(other.id)}>
                  <svg width="12" height="12" aria-hidden>
                    <CaseMark ending={ENDING[other.outcome]} size={10} x={6} y={6} />
                  </svg>
                  <span>
                    {other.headline}
                    <small>{link.kind === 'shared' ? 'Same people' : link.why}</small>
                  </span>
                </button>
                <TieEvidence link={link} other={other} />
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="web-actions">
        <a className="btn small" href={href.case(c.id)}>Open the case</a>
      </div>
    </div>
  );
}

/* ---------- small web for one case: people around it, their other cases outside ---------- */

export function CaseWeb({ c }: { c: CaseFile }) {
  const [hov, setHov] = useState<string | null>(null);
  const people = c.people
    .map((p) => ENTITY_BY_ID[p])
    .filter((e): e is Entity => !!e && ['person', 'company', 'media'].includes(e.type))
    .sort((a, b) => b.caseIds.length - a.caseIds.length)
    .slice(0, 8);
  const others = new Map<string, Set<string>>();
  for (const p of people) for (const id of p.caseIds) if (id !== c.id && CASE_BY_ID[id]) {
    if (!others.has(id)) others.set(id, new Set());
    others.get(id)!.add(p.id);
  }
  for (const { other, link } of linksFor(c.id)) if (link.kind !== 'shared' && !others.has(other.id)) others.set(other.id, new Set());
  const outer = [...others.entries()].sort((a, b) => b[1].size - a[1].size).slice(0, 18);
  if (!people.length && !outer.length) return null;
  const S = 340;
  const C = S / 2;
  const pr = 78;
  const orr = 145;
  const pPos = new Map(people.map((p, i) => {
    const a = (i / Math.max(people.length, 1)) * Math.PI * 2 - Math.PI / 2;
    return [p.id, { x: C + Math.cos(a) * pr, y: C + Math.sin(a) * pr }];
  }));
  const oPos = outer.map(([id, via], i) => {
    // Sit each outer case near the people that tie it in.
    const vs = [...via].map((v) => pPos.get(v)!).filter(Boolean);
    const base = vs.length ? Math.atan2(vs.reduce((s, p) => s + p.y - C, 0), vs.reduce((s, p) => s + p.x - C, 0)) : (i / outer.length) * Math.PI * 2;
    return { id, via, a: base };
  });
  // Spread outer marks so they do not overlap.
  oPos.sort((a, b) => a.a - b.a);
  const minGap = (Math.PI * 2) / Math.max(oPos.length, 12);
  for (let i = 1; i < oPos.length; i++) if (oPos[i].a - oPos[i - 1].a < minGap) oPos[i].a = oPos[i - 1].a + minGap;
  const hovCase = hov ? CASE_BY_ID[hov] : null;
  const hovEnt = hov ? ENTITY_BY_ID[hov] : null;
  return (
    <div className="case-web">
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`${c.headline}: people in it and their other cases`}>
        {oPos.map((o) => {
          const x = C + Math.cos(o.a) * orr;
          const y = C + Math.sin(o.a) * orr;
          const on = hov === o.id || (hov && o.via.has(hov));
          return (
            <g key={o.id}>
              {[...o.via].map((v) => {
                const p = pPos.get(v)!;
                return <line key={v} x1={p.x} y1={p.y} x2={x} y2={y} className={`cw-l${on ? ' on' : ''}`} />;
              })}
              {!o.via.size && <line x1={C} y1={C} x2={x} y2={y} className={`cw-l direct${on ? ' on' : ''}`} />}
              <a href={href.case(o.id)} onMouseEnter={() => setHov(o.id)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(o.id)} onBlur={() => setHov(null)}>
                <CaseMark ending={ENDING[CASE_BY_ID[o.id].outcome]} size={on ? 14 : 11} x={x} y={y} />
              </a>
            </g>
          );
        })}
        {people.map((p) => {
          const pos = pPos.get(p.id)!;
          return <line key={p.id} x1={C} y1={C} x2={pos.x} y2={pos.y} className={`cw-l spoke${hov === p.id ? ' on' : ''}`} />;
        })}
        <CaseMark ending={ENDING[c.outcome]} size={24} x={C} y={C} />
        {people.map((p) => {
          const pos = pPos.get(p.id)!;
          const side = sideOf(p);
          const img = thumb(p.photo);
          return (
            <a key={p.id} href={href.person(p.id)} onMouseEnter={() => setHov(p.id)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(p.id)} onBlur={() => setHov(null)}>
              <clipPath id={`cw-${c.id}-${p.id}`}>
                <circle cx={pos.x} cy={pos.y} r={15} />
              </clipPath>
              <circle cx={pos.x} cy={pos.y} r={15} className="ent-fill" />
              {img && side !== 'org' ? (
                <image href={img} x={pos.x - 15} y={pos.y - 15} width={30} height={30} clipPath={`url(#cw-${c.id}-${p.id})`} preserveAspectRatio="xMidYMin slice" />
              ) : (
                <text x={pos.x} y={pos.y + 4} textAnchor="middle" className="ini" style={{ fontSize: 11 }}>
                  {initials(p.name)}
                </text>
              )}
              <PersonRing side={side} cx={pos.x} cy={pos.y} r={16} />
              <text x={pos.x} y={pos.y + (pos.y >= C ? 30 : -21)} textAnchor="middle" className="cw-name">
                {shortName(p.name.split(' ').length > 2 && side !== 'org' ? p.name.split(' ').slice(-2).join(' ') : p.name, 16)}
              </text>
            </a>
          );
        })}
      </svg>
      <p className="case-web-cap">
        {hovCase ? (
          <strong>{hovCase.headline}</strong>
        ) : hovEnt ? (
          <strong>{hovEnt.name}: in {hovEnt.caseIds.length} case{hovEnt.caseIds.length === 1 ? '' : 's'}</strong>
        ) : (
          <>The case in the middle; its people around it; their other cases on the outer ring. Point at a mark to name it.</>
        )}
      </p>
      <EndingKey compact />
    </div>
  );
}
