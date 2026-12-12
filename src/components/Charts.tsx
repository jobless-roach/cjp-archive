import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Chart, ChartRow } from '../types/atlas';
import { PRIMARY_SOURCE_TYPES, SOURCE_TYPE_LABEL } from '../data/meta';
import { fmtDate } from '../lib/format';
import { href } from '../lib/router';

// Emphasis pair (validated: CVD dE 10.5, normal dE 20.8, contrast >= 3:1 on card surface).
const ACCENT = '#d7261e';
const CONTEXT = '#766e62'; // dark enough for white or ink labels to pass AA
const TRACK = '#e4ddcc';
const GRID = '#e4ddcc';

const nf = (n: number) => n.toLocaleString('en-IN');

/* ---------- reveal on scroll: bars grow, lines draw, figures count up ---------- */
const SeenCtx = createContext(true);

function useSeen<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

/** A figure that counts up from zero the first time its chart scrolls into view. */
function Fig({ value }: { value: number }) {
  const seen = useContext(SeenCtx);
  const [v, setV] = useState(seen ? value : 0);
  const started = useRef(false);
  useEffect(() => {
    if (!seen || started.current) return;
    started.current = true;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 1400);
      setV(value * (1 - Math.pow(1 - t, 4)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, value]);
  const dec = value % 1 && value < 100 ? 2 : 0;
  return <>{v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec })}</>;
}

const stagger = (i: number) => ({ '--i': i }) as CSSProperties;

function compact(n: number): string {
  if (n >= 100000) return `${(n / 100000).toFixed(n >= 1000000 ? 0 : 1).replace(/\.0$/, '')}L`;
  if (n >= 10000) return `${Math.round(n / 1000)}K`;
  return nf(n);
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const m = v / p;
  // Finer steps keep the line from hugging the floor (55 tops out at 60, not 100).
  const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => m <= k) || 10;
  return step * p;
}

/* ---------- tooltip (enhances; every value is also labelled or in the table) ---------- */
interface Tip { x: number; y: number; value: string; label: string; note?: string }

function useTip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const show = (e: React.PointerEvent | React.FocusEvent, value: string, label: string, note?: string) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const px = 'clientX' in e ? e.clientX : r.left + r.width / 2;
    const py = 'clientY' in e ? e.clientY : r.top;
    setTip({ x: Math.min(px - box.left, box.width - 180), y: py - box.top - 12, value, label, note });
  };
  const node = tip ? (
    <div className="ch-tip" style={{ left: Math.max(0, tip.x), top: tip.y }} role="status">
      <strong>{tip.value}</strong>
      <span>{tip.label}</span>
      {tip.note && <em>{tip.note}</em>}
    </div>
  ) : null;
  return { ref, show, hide: () => setTip(null), node };
}

/* ---------- ranked / emphasis bars ---------- */
export function Bars({ rows, unit = '' }: { rows: ChartRow[]; unit?: string }) {
  const t = useTip();
  const max = Math.max(...rows.map((r) => r.value || 0));
  const fmt = (v: number) => (unit === '%' ? `${v}%` : `${nf(v)}${unit && unit !== '%' ? ` ${unit}` : ''}`);
  return (
    <div className="ch-bars" ref={t.ref} onPointerLeave={t.hide}>
      {rows.map((r, ri) => {
        const w = max ? ((r.value || 0) / max) * 100 : 0;
        return (
          <div
            key={r.label}
            className="ch-row"
            style={stagger(ri)}
            tabIndex={0}
            aria-label={`${r.label}: ${fmt(r.value || 0)}`}
            onPointerMove={(e) => t.show(e, fmt(r.value || 0), r.label, r.note)}
            onFocus={(e) => t.show(e, fmt(r.value || 0), r.label, r.note)}
            onBlur={t.hide}
          >
            <span className="ch-lbl">{r.label}</span>
            <span className="ch-track">
              <span className="ch-bar" style={{ width: `${Math.max(w, 0.6)}%`, background: r.highlight ? ACCENT : CONTEXT }} />
              <BarVal w={w}>
                {fmt(r.value || 0)}
              </BarVal>
            </span>
          </div>
        );
      })}
      {t.node}
    </div>
  );
}

/** A bar's value: just past the bar's end, or inside it when the bar is long enough that the text would run off a narrow screen.
 *  Inside text is white: 4.9:1 on the red, 5:1 on the grey. */
function BarVal({ w, children }: { w: number; children: ReactNode }) {
  const inside = w > 72;
  return (
    <span
      className={`ch-val${inside ? ' in' : ''}`}
      style={inside ? { left: `calc(${w}% - 8px)`, color: '#fff' } : { left: `calc(${Math.max(w, 0.6)}% + 8px)` }}
    >
      {children}
    </span>
  );
}

/* ---------- before / after per metric (small multiples, each its own scale) ---------- */
export function Pairs({ chart }: { chart: Chart }) {
  const t = useTip();
  return (
    <div ref={t.ref} onPointerLeave={t.hide} style={{ position: 'relative' }}>
      <div className="ch-legend">
        <span><i style={{ background: CONTEXT }} />{chart.beforeLabel}</span>
        <span><i style={{ background: ACCENT }} />{chart.afterLabel}</span>
      </div>
      <div className="ch-pairs">
        {(chart.rows || []).map((r, ri) => {
          const max = Math.max(r.before || 0, r.after || 0);
          const mult = r.before ? (r.after || 0) / r.before : 0;
          return (
            <div key={r.label} className="ch-pair" style={stagger(ri * 2)}>
              <div className="ch-pair-head">
                <span className="ch-lbl">{r.label}</span>
                {mult >= 2 && <span className="ch-mult">{mult >= 10 ? Math.round(mult) : mult.toFixed(1)}×</span>}
              </div>
              {(['before', 'after'] as const).map((k) => {
                const v = r[k] || 0;
                const w = max ? (v / max) * 100 : 0;
                const label = k === 'before' ? chart.beforeLabel || '' : chart.afterLabel || '';
                return (
                  <div
                    key={k}
                    className="ch-track"
                    tabIndex={0}
                    aria-label={`${r.label}, ${label}: ${nf(v)}`}
                    onPointerMove={(e) => t.show(e, nf(v), `${r.label}, ${label}`)}
                    onFocus={(e) => t.show(e, nf(v), `${r.label}, ${label}`)}
                    onBlur={t.hide}
                  >
                    <span className="ch-bar" style={{ width: `${Math.max(w, 0.6)}%`, background: k === 'after' ? ACCENT : CONTEXT }} />
                    <BarVal w={w}>
                      {nf(v)}
                    </BarVal>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {t.node}
    </div>
  );
}

/* ---------- meter: a part against its whole ---------- */
export function Meter({ chart }: { chart: Chart }) {
  const total = chart.total!.value;
  const part = chart.part!.value;
  const pct = (part / total) * 100;
  const oneIn = part ? Math.round(total / part) : 0;
  return (
    <div className="ch-meter">
      <div className="ch-meter-figs">
        <div>
          <span className="ch-fig"><Fig value={total} /></span>
          <span className="ch-figlbl"><i style={{ background: TRACK, border: '1px solid #cfc7b6' }} />{chart.total!.label}</span>
        </div>
        <div>
          <span className="ch-fig" style={{ color: ACCENT }}><Fig value={part} /></span>
          <span className="ch-figlbl"><i style={{ background: ACCENT }} />{chart.part!.label}</span>
        </div>
        {oneIn > 1 && (
          <div>
            <span className="ch-fig">1 in {nf(oneIn)}</span>
            <span className="ch-figlbl">{pct < 1 ? `${pct.toFixed(2)}%` : `${pct.toFixed(1)}%`}</span>
          </div>
        )}
      </div>
      <div className="ch-meter-track" role="img" aria-label={`${nf(part)} of ${nf(total)}`}>
        <span style={{ width: `max(4px, ${pct}%)`, background: ACCENT }} />
      </div>
    </div>
  );
}

/* ---------- tall segmented bar: one whole, <= 6 parts ---------- */
export function Split({ chart }: { chart: Chart }) {
  const t = useTip();
  const parts = chart.parts || [];
  const total = parts.reduce((s, p) => s + (p.value || 0), 0);
  return (
    <div ref={t.ref} onPointerLeave={t.hide} style={{ position: 'relative' }}>
      <div className="ch-split" role="img" aria-label={parts.map((p) => `${p.label}: ${p.value}`).join(', ')}>
        {parts.map((p) => {
          const share = total ? ((p.value || 0) / total) * 100 : 0;
          const fill = p.highlight ? ACCENT : CONTEXT;
          return (
            <span
              key={p.label}
              tabIndex={0}
              style={{ flex: `${share} 0 0`, background: fill }}
              onPointerMove={(e) => t.show(e, `${nf(p.value || 0)} (${Math.round(share)}%)`, p.label, p.note)}
              onFocus={(e) => t.show(e, `${nf(p.value || 0)} (${Math.round(share)}%)`, p.label, p.note)}
              onBlur={t.hide}
            >
              {share >= 12 ? `${Math.round(share)}%` : ''}
            </span>
          );
        })}
      </div>
      <div className="ch-legend" style={{ marginTop: 10 }}>
        {parts.map((p) => (
          <span key={p.label}>
            <i style={{ background: p.highlight ? ACCENT : CONTEXT }} />
            {p.label}: {nf(p.value || 0)}
          </span>
        ))}
      </div>
      {t.node}
    </div>
  );
}

/* ---------- line: change over time, one series ---------- */
export function Line({ chart }: { chart: Chart }) {
  const pts = chart.points || [];
  const ref = useRef<HTMLDivElement>(null);
  const [hi, setHi] = useState<number | null>(null);
  const W = 640;
  const H = 240;
  const P = { l: 44, r: 92, t: chart.yLabel || chart.marks?.length ? 28 : 14, b: 28 };
  const ys = pts.map((p) => p.y);
  const yMax = chart.invert ? Math.max(...ys) : niceMax(Math.max(...ys));
  const yMin = chart.invert ? Math.min(...ys) : 0;
  const span = yMax - yMin || 1;
  const x = (i: number) => P.l + (pts.length < 2 ? 0 : (i / (pts.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => (chart.invert ? P.t + ((v - yMin) / span) * (H - P.t - P.b) : H - P.b - ((v - yMin) / span) * (H - P.t - P.b));
  const ticks = useMemo(() => {
    const n = 4;
    return Array.from({ length: n + 1 }, (_, i) => {
      const v = yMin + (span * i) / n;
      return span < 20 ? Math.round(v * 10) / 10 : Math.round(v);
    });
  }, [yMin, span]);
  if (pts.length < 2) return null;
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.y)}`).join(' ');
  const area = `${d} L${x(pts.length - 1)},${chart.invert ? P.t : H - P.b} L${x(0)},${chart.invert ? P.t : H - P.b} Z`;
  const last = pts.length - 1;
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    pts.forEach((_, i) => {
      if (Math.abs(x(i) - sx) < Math.abs(x(best) - sx)) best = i;
    });
    setHi(best);
  };
  const tipX = hi != null ? (x(hi) / W) * 100 : 0;
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ch-line" onPointerMove={onMove} onPointerLeave={() => setHi(null)} role="img" aria-label={chart.title}>
        {chart.yLabel && (
          <text x={P.l} y={P.t - 2} fontSize={11.5} fill="#5e574d">
            {chart.yLabel}
          </text>
        )}
        {ticks.map((tk) => (
          <g key={tk}>
            <line x1={P.l} x2={W - P.r} y1={y(tk)} y2={y(tk)} stroke={GRID} strokeWidth={1} />
            <text x={P.l - 8} y={y(tk) + 4} textAnchor="end" fontSize={11} fill="#5e574d">
              {compact(tk)}
            </text>
          </g>
        ))}
        {pts.map((p, i) =>
          pts.length <= 14 || i % Math.ceil(pts.length / 10) === 0 || i === last ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="#5e574d">
              {String(p.x)}
            </text>
          ) : null,
        )}
        {(chart.marks || []).map((mk) => {
          const mi = pts.findIndex((p) => String(p.x) === String(mk.x));
          if (mi < 0) return null;
          return (
            <g key={String(mk.x)}>
              <line x1={x(mi)} x2={x(mi)} y1={P.t} y2={H - P.b} stroke="#5e574d" strokeWidth={1} />
              <text x={x(mi) + 6} y={P.t + 10} fontSize={12} fill="#2b2621" fontWeight={600}>
                {mk.label}
              </text>
            </g>
          );
        })}
        <path d={area} fill={ACCENT} className="ch-line-area" />
        <path d={d} pathLength={1} className="ch-line-path" fill="none" stroke={ACCENT} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
        {hi != null && <line x1={x(hi)} x2={x(hi)} y1={P.t} y2={H - P.b} stroke="#14110f" strokeWidth={1} />}
        <circle cx={x(last)} cy={y(pts[last].y)} r={5} fill={ACCENT} stroke="#fbf8f1" strokeWidth={2} />
        <text x={x(last) + 8} y={y(pts[last].y) + 4} fontSize={13} fontWeight={700} fill="#14110f">
          {nf(pts[last].y)}
        </text>
        {hi != null && <circle cx={x(hi)} cy={y(pts[hi].y)} r={5} fill={ACCENT} stroke="#fbf8f1" strokeWidth={2} />}
      </svg>
      {hi != null && (
        <div className="ch-tip" style={{ left: `calc(${Math.min(tipX, 75)}% )`, top: 0 }}>
          <strong>{nf(pts[hi].y)}{chart.unit ? ` ${chart.unit}` : ''}</strong>
          <span>{String(pts[hi].x)}</span>
          {pts[hi].note && <em>{pts[hi].note}</em>}
        </div>
      )}
    </div>
  );
}

/* ---------- table view twin ---------- */
function ChartTable({ chart }: { chart: Chart }) {
  if (chart.type === 'pairs')
    return (
      <table className="ch-table">
        <thead><tr><th /><th>{chart.beforeLabel}</th><th>{chart.afterLabel}</th></tr></thead>
        <tbody>{(chart.rows || []).map((r) => <tr key={r.label}><td>{r.label}</td><td>{nf(r.before || 0)}</td><td>{nf(r.after || 0)}</td></tr>)}</tbody>
      </table>
    );
  if (chart.type === 'meter')
    return (
      <table className="ch-table"><tbody>
        <tr><td>{chart.total!.label}</td><td>{nf(chart.total!.value)}</td></tr>
        <tr><td>{chart.part!.label}</td><td>{nf(chart.part!.value)}</td></tr>
      </tbody></table>
    );
  if (chart.type === 'line')
    return <table className="ch-table"><tbody>{(chart.points || []).map((p) => <tr key={String(p.x)}><td>{p.x}</td><td>{nf(p.y)}</td></tr>)}</tbody></table>;
  const rows = chart.type === 'split' ? chart.parts || [] : chart.rows || [];
  return <table className="ch-table"><tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td>{nf(r.value || 0)}{chart.unit === '%' ? '%' : ''}</td></tr>)}</tbody></table>;
}

export function ChartBody({ chart }: { chart: Chart }) {
  switch (chart.type) {
    case 'pairs':
      return <Pairs chart={chart} />;
    case 'meter':
      return <Meter chart={chart} />;
    case 'split':
      return <Split chart={chart} />;
    case 'line':
      return <Line chart={chart} />;
    default:
      return <Bars rows={chart.rows || []} unit={chart.unit} />;
  }
}

export function ChartCard({ chart, extra, permalink = true }: { chart: Chart; extra?: ReactNode; permalink?: boolean }) {
  const [table, setTable] = useState(false);
  const [ref, seen] = useSeen<HTMLElement>();
  return (
    <SeenCtx.Provider value={seen}>
    <figure ref={ref} className={`ch-card${seen ? ' seen' : ''}`} id={`chart-${chart.id}`}>
      {chart.kicker && <span className="kicker">{chart.kicker}</span>}
      <h3 className="ch-title">{chart.title}</h3>
      <p className="ch-explain">{chart.explain}</p>
      <div className="ch-body">{table ? <ChartTable chart={chart} /> : <ChartBody chart={chart} />}</div>
      {extra}
      <figcaption className="ch-foot">
        <span className="ch-src">
          {chart.derivedFrom && (
            <a href={chart.derivedFrom.href}>Computed from: {chart.derivedFrom.text}</a>
          )}
          {chart.sources.length > 0 && 'Source:'}{' '}
          {chart.sources.map((s, i) => (
            <a key={i} href={s.url} target="_blank" rel="noreferrer">
              {PRIMARY_SOURCE_TYPES.includes(s.type) && <span className="stype primary" style={{ marginRight: 6 }}>{SOURCE_TYPE_LABEL[s.type]}</span>}
              {s.outlet}
              {s.date ? `, ${fmtDate(s.date)}` : ''} <ExternalLink size={11} style={{ verticalAlign: -1 }} />
            </a>
          ))}
        </span>
        <span className="ch-actions">
          <button className="chip" onClick={() => setTable((v) => !v)}>{table ? 'Show chart' : 'Show the numbers'}</button>
          {chart.caseId && <a className="chip" href={href.case(chart.caseId)}>Read the case</a>}
          {permalink && <a className="chip" href={href.numbers(chart.id)} title="This chart on its own page, to link or share">Link to this chart</a>}
        </span>
      </figcaption>
    </figure>
    </SeenCtx.Provider>
  );
}
