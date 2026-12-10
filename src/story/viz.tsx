import { useEffect, useMemo, useRef, useState } from 'react';
import { CASES, moneyCases, washRows, type WashRow } from '../data/atlas';
import { EVIDENCE_META, partyLabel } from '../data/meta';
import { daysBetween, fmtDate, fmtShortDate, gapLabel } from '../lib/format';
import { href } from '../lib/router';
import type { CaseFile, Chart } from '../types/atlas';

export const REDUCED = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ordinal = (n: number) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
};

const inr = (n: number, d = 0) => n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

/* ---------------- count-up ---------------- */

export function CountUp({ to, active, dur = 1700, delay = 0, decimals = 0, prefix = '', suffix = '' }: { to: number; active: boolean; dur?: number; delay?: number; decimals?: number; prefix?: string; suffix?: string }) {
  const [v, setV] = useState(REDUCED ? to : 0);
  useEffect(() => {
    if (REDUCED) return setV(to);
    if (!active) return setV(0);
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / dur));
      setV(to * (1 - Math.pow(1 - t, 4)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, to, dur, delay]);
  return (
    <span className="st-count">
      {prefix}
      {inr(v, decimals)}
      {suffix}
    </span>
  );
}

/* ---------------- typewriter ---------------- */

export function Typer({ text, active, speed = 34, delay = 0, className }: { text: string; active: boolean; speed?: number; delay?: number; className?: string }) {
  const [n, setN] = useState(REDUCED ? text.length : 0);
  useEffect(() => {
    if (REDUCED) return setN(text.length);
    if (!active) return setN(0);
    let i = 0;
    let iv = 0;
    const start = window.setTimeout(() => {
      iv = window.setInterval(() => {
        i += 1;
        setN(i);
        if (i >= text.length) window.clearInterval(iv);
      }, speed);
    }, delay);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(iv);
    };
  }, [active, text, speed, delay]);
  return (
    <span className={className}>
      {text.slice(0, n)}
      <span className={`st-caret${n >= text.length ? ' done' : ''}`} aria-hidden>
        ▌
      </span>
      <span className="sr">{text}</span>
    </span>
  );
}

/* ---------------- day clock ---------------- */

export const OATH = '2014-05-26';
export function daysInPower(): number {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return (daysBetween(OATH, today) || 0) + 1;
}

/* ---------------- split-letter headline ---------------- */

export function Shout({ text, active, className = '' }: { text: string; active: boolean; className?: string }) {
  return (
    <span className={`st-shout ${className}${active ? ' on' : ''}`} aria-label={text}>
      {text.split(' ').map((word, w, words) => {
        const offset = words.slice(0, w).join(' ').length + (w ? 1 : 0);
        return (
          <span key={w} className="st-word" aria-hidden>
            {word.split('').map((ch, i) => (
              <span key={i} style={{ transitionDelay: `${0.25 + (offset + i) * 0.04}s` }}>
                {ch}
              </span>
            ))}
            {w < words.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </span>
  );
}

/* ---------------- bars (dark) ---------------- */

export function StoryBars({ rows, active, unit = '', fmt, delay = 0 }: { rows: { label: string; value: number; highlight?: boolean; note?: string }[]; active: boolean; unit?: string; fmt?: (v: number) => string; delay?: number }) {
  const max = Math.max(...rows.map((r) => r.value));
  const f = fmt || ((v: number) => `${inr(v, v < 10 && v % 1 ? 2 : 0)}${unit ? ` ${unit}` : ''}`);
  return (
    <div className={`st-bars${active ? ' on' : ''}`}>
      {rows.map((r, i) => (
        <div key={r.label} className={`st-bar-row${r.highlight ? ' hi' : ''}`} title={r.note}>
          <span className="st-bar-lbl">{r.label}</span>
          <span className="st-bar-track">
            <span className="st-bar" style={{ width: `${Math.max(0.8, (r.value / max) * 100)}%`, transitionDelay: `${delay + i * 0.12}s` }} />
            <span className="st-bar-val" style={{ opacity: active ? 1 : 0, transitionDelay: `${delay + 0.6 + i * 0.12}s` }}>
              {f(r.value)}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------------- annotated line ---------------- */

export function StoryLine({ chart, active, notes = {}, height = 260 }: { chart: Chart; active: boolean; notes?: Record<string, string>; height?: number }) {
  const pts = chart.points || [];
  const W = 640;
  const H = height;
  const P = { l: 46, r: 30, t: 34, b: 30 };
  const ys = pts.map((p) => p.y);
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const pad = (max - min) * 0.12 || 1;
  // Round the top of the axis to a readable number (15, not 13.7).
  const niceCeil = (v: number) => {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => v / p <= k) || 10) * p;
  };
  const lo = chart.invert ? min - pad : 0;
  const hi = chart.invert ? max + pad : niceCeil(max * 1.08);
  const x = (i: number) => P.l + (i / Math.max(1, pts.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => (chart.invert ? P.t + ((v - lo) / (hi - lo)) * (H - P.t - P.b) : H - P.b - ((v - lo) / (hi - lo)) * (H - P.t - P.b));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const base = chart.invert ? P.t : H - P.b;
  const area = `${d} L${x(pts.length - 1)},${base} L${x(0)},${base} Z`;
  // The worst point: highest rank number, or the peak value.
  const extreme = ys.indexOf(max);
  const fmtY = (v: number) => (v >= 100000 ? `${(v / 100000).toFixed(2)}L` : v < 100 && v % 1 ? v.toFixed(1) : inr(v));
  return (
    <svg className={`st-line${active ? ' on' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={chart.title}>
      <defs>
        <linearGradient id={`g-${chart.id}`} x1="0" x2="0" y1={chart.invert ? '1' : '0'} y2={chart.invert ? '0' : '1'}>
          <stop offset="0" stopColor="#ff2a1a" stopOpacity=".45" />
          <stop offset="1" stopColor="#ff2a1a" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((k) => {
        const v = lo + (hi - lo) * k;
        return (
          <g key={k}>
            <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="st-grid" />
            <text x={P.l - 8} y={y(v) + 4} textAnchor="end" className="st-axis">
              {chart.invert ? Math.round(v) : fmtY(v)}
            </text>
          </g>
        );
      })}
      <path d={area} fill={`url(#g-${chart.id})`} className="st-area" />
      <path d={d} pathLength={1} className="st-path" />
      {pts.map((p, i) => {
        const note = notes[String(p.x)];
        const isFirst = i === 0;
        const isLast = i === pts.length - 1;
        const show = note || isFirst || isLast || i === extreme;
        return (
          <g key={i} className="st-pt" style={{ transitionDelay: `${0.4 + (i / pts.length) * 1.6}s` }}>
            <circle cx={x(i)} cy={y(p.y)} r={show ? 5 : 2.5} className={i === extreme ? 'ext' : ''} />
            {show && (
              <text x={x(i)} y={y(p.y) + (chart.invert ? 20 : -12)} textAnchor={isLast ? 'end' : isFirst ? 'start' : 'middle'} className="st-val">
                {chart.invert ? ordinal(p.y) : fmtY(p.y)}
              </text>
            )}
            {(isFirst || isLast || note || (String(p.x).length <= 4 && i % 3 === 0)) && (
              <text x={x(i)} y={H - 8} textAnchor="middle" className="st-axis">
                {String(p.x)}
              </text>
            )}
            {note && (
              <text x={x(i)} y={chart.invert ? y(p.y) + 38 : y(p.y) - 30} textAnchor="middle" className="st-note">
                {note}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------- meter (part of a whole) ---------------- */

export function StoryMeter({ total, part, active, totalLabel, partLabel }: { total: number; part: number; active: boolean; totalLabel: string; partLabel: string }) {
  const pct = (part / total) * 100;
  return (
    <div className={`st-meter${active ? ' on' : ''}`}>
      <div className="st-meter-track">
        <span style={{ width: `${Math.max(0.6, pct)}%` }} />
      </div>
      <div className="st-meter-legend">
        <span>
          <i className="r" />
          {partLabel}
        </span>
        <span>
          <i />
          {totalLabel}
        </span>
      </div>
    </div>
  );
}

/* ---------------- washing machine drum ---------------- */

export interface CleanRow {
  row: WashRow;
  days: number;
}

export function washStats() {
  const switched = washRows();
  const cleaned: CleanRow[] = switched
    .map((row) => ({ row, days: daysBetween(row.switched?.date, row.relief?.date) ?? -1 }))
    .filter((x) => x.row.relief && x.days >= 0)
    .sort((a, b) => a.days - b.days);
  return { rows: switched, cleaned };
}

function pathOf(r: WashRow) {
  const h = r.person.partyHistory;
  if (h && h.length >= 2) {
    const names = h.map((p) => partyLabel(p.party));
    return names.filter((n, i) => n !== names[i - 1]).join(' → ');
  }
  return '';
}

export function Drum({ rows, cleanIds, active }: { rows: WashRow[]; cleanIds: Set<string>; active: boolean }) {
  const faces = rows.length;
  const step = 360 / faces;
  const radius = Math.round((faces * 40) / (2 * Math.PI));
  return (
    <div className={`st-washer${active ? ' on' : ''}`} aria-label="Names of leaders on the washing-machine board">
      <div className="st-washer-body">
        <div className="st-washer-panel">
          <span className="dial" />
        </div>
        <div className="st-door">
          <div className="st-door-glass">
            <div className="st-drum" style={{ ['--r' as string]: `${radius}px` }}>
              {rows.map((r, i) => (
                <div key={r.person.id} className={`st-face${cleanIds.has(r.person.id) ? ' clean' : ''}`} style={{ transform: `rotateX(${i * step}deg) translateZ(${radius}px)` }}>
                  <b>{r.person.name}</b>
                  <small>{pathOf(r)}</small>
                </div>
              ))}
            </div>
            <div className="st-suds" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CleanList({ items, active }: { items: CleanRow[]; active: boolean }) {
  return (
    <ol className={`st-clean${active ? ' on' : ''}`}>
      {items.map(({ row, days }, i) => (
        <li key={row.person.id} style={{ transitionDelay: `${0.5 + i * 0.12}s` }}>
          <a href={href.case(row.caseFile.id)}>
            <span className="who">{row.person.name}</span>
            <span className="path">
              joined {fmtShortDate(row.switched?.date)} · relief {fmtShortDate(row.relief?.date)}
            </span>
            <span className="what">{row.relief?.text}</span>
            <span className="gap">{gapLabel(days)}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- raid then donation rails ---------------- */

const HEAT = ['raid', 'probe', 'arrest', 'chargesheet'];
const precise = (d?: string) => !!d && /^\d{4}-\d{2}-\d{2}/.test(d);

export interface RailRow {
  c: CaseFile;
  heat: CaseFile['timeline'][number];
  paid: CaseFile['timeline'][number];
  days: number;
  exact: boolean;
}

export function railRows(limit = 6): RailRow[] {
  const out: RailRow[] = [];
  for (const c of moneyCases()) {
    const heat = c.timeline.find((t) => HEAT.includes(t.kind));
    const paid = heat && c.timeline.find((t) => t.kind === 'donation' && t.date > heat.date);
    const days = heat && paid ? daysBetween(heat.date, paid.date) : null;
    if (!heat || !paid || days == null || days < 0) continue;
    const exact = precise(heat.date) && precise(paid.date);
    // A month-only date cannot support a gap shorter than a month.
    if (!exact && days < 31) continue;
    out.push({ c, heat, paid, days, exact });
  }
  return out.sort((a, b) => a.days - b.days).slice(0, limit);
}

export function Rails({ rows, active }: { rows: RailRow[]; active: boolean }) {
  const maxDays = Math.max(...rows.map((r) => r.days), 30);
  return (
    <div className={`st-rails${active ? ' on' : ''}`}>
      {rows.map((r, i) => {
        const w = (r.days / maxDays) * 100;
        return (
          <a key={r.c.id} className="st-rail" href={href.case(r.c.id)} style={{ transitionDelay: `${0.3 + i * 0.15}s` }}>
            <div className="st-rail-txt">
              <span className="a">
                <i className="dot heat" />
                {fmtDate(r.heat.date)}: {r.heat.text}
              </span>
              <span className="b">
                <i className="dot money" />
                {fmtDate(r.paid.date)}: {r.paid.text}
              </span>
            </div>
            <div className="st-rail-bar">
              <span className="gapbar" style={{ width: `${Math.max(2, w)}%`, transitionDelay: `${0.6 + i * 0.15}s` }} />
              <span className="days">
                {r.exact ? `${r.days} days` : `about ${gapLabel(r.days)}`}
              </span>
            </div>
          </a>
        );
      })}
    </div>
  );
}

/* ---------------- PM CARES: zoom to find the spending ---------------- */

export function Vault({ total, spent, active }: { total: number; spent: number; active: boolean }) {
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    if (!active) return setZoom(false);
    const t = window.setTimeout(() => setZoom(true), REDUCED ? 0 : 1500);
    return () => window.clearTimeout(t);
  }, [active]);
  const side = Math.sqrt(spent / total) * 100;
  const origin = { x: 68, y: 64 };
  const scale = Math.min(60, 22 / side);
  return (
    <div className={`st-vault${active ? ' on' : ''}${zoom ? ' zoom' : ''}`}>
      <div className="st-vault-frame">
        <div className="st-vault-inner" style={{ transform: zoom ? `scale(${scale})` : 'scale(1)', transformOrigin: `${origin.x + side / 2}% ${origin.y + side / 2}%` }}>
          <div className="st-vault-big">
            <span>₹{inr(total)} crore</span>
            <small>closing balance, 2024-25</small>
          </div>
          <div className="st-vault-spent" style={{ left: `${origin.x}%`, top: `${origin.y}%`, width: `${side}%`, height: `${side}%` }} />
        </div>
        <div className="st-vault-callout">
          <b>₹{inr(spent * 100)} lakh</b>
          <span>spent in the year. Everything red around it stayed in the fund.</span>
        </div>
        <div className="st-vault-lens">×{Math.round(scale)}</div>
      </div>
      <button className="st-chip" onClick={() => setZoom((z) => !z)}>
        {zoom ? 'Zoom out' : 'Zoom in'}
      </button>
    </div>
  );
}

/* ---------------- demonetisation: 1,000 notes ---------------- */

export function Notes({ kept, active }: { kept: number; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [returned, setReturned] = useState(0);
  const order = useMemo(() => {
    const idx = Array.from({ length: 1000 }, (_, i) => i);
    let s = 9;
    for (let i = idx.length - 1; i > 0; i--) {
      s = (s * 16807) % 2147483647;
      const j = s % (i + 1);
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  }, []);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const cols = 40;
    const rows = 25;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth;
    const H = (W / cols) * rows * 0.62;
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.height = `${H}px`;
    ctx.scale(dpr, dpr);
    const cw = W / cols;
    const ch = H / rows;
    const back = 1000 - kept;
    const rank = new Int32Array(1000);
    order.forEach((n, r) => (rank[n] = r));
    let raf = 0;
    const t0 = performance.now() + 900;
    const dur = REDUCED ? 1 : 3200;
    const draw = (now: number) => {
      const t = active ? Math.min(1, Math.max(0, (now - t0) / dur)) : 0;
      const doneUpTo = Math.floor(back * (1 - Math.pow(1 - t, 2)));
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < 1000; i++) {
        const x = (i % cols) * cw;
        const y = Math.floor(i / cols) * ch;
        const isKept = rank[i] >= back;
        const gone = !isKept && rank[i] < doneUpTo;
        ctx.fillStyle = gone ? 'rgba(239,230,210,.13)' : isKept && t >= 1 ? '#ff2a1a' : 'rgba(255,42,26,.78)';
        ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);
        if (isKept && t >= 1) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
        }
      }
      setReturned(doneUpTo);
      if (active && t < 1) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active, kept, order]);
  return (
    <div className="st-notes">
      <canvas ref={ref} aria-label={`${1000 - kept} of every 1,000 banned notes came back; ${kept} did not`} />
      <div className="st-notes-legend">
        <span>
          <i className="back" /> Back in the banks: <b>{inr(returned)}</b>
        </span>
        <span>
          <i className="kept" /> Never returned: <b>{kept}</b>
        </span>
      </div>
    </div>
  );
}

/* ---------------- TV said vs record ---------------- */

export function TvLies({ cases, active }: { cases: CaseFile[]; active: boolean }) {
  const [k, setK] = useState(0);
  const [reveal, setReveal] = useState(false);
  useEffect(() => {
    if (!active) {
      setReveal(false);
      return;
    }
    setReveal(false);
    const a = window.setTimeout(() => setReveal(true), REDUCED ? 0 : 2600);
    const b = window.setTimeout(() => setK((x) => (x + 1) % cases.length), 9500);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [active, k, cases.length]);
  const c = cases[k];
  if (!c?.mediaSpin) return null;
  const court = c.evidence === 'court';
  return (
    <div className="st-tv-wrap">
      <div className={`st-tv${reveal ? ' reveal' : ''}`} key={c.id}>
        <div className="st-tv-screen">
          <div className="st-tv-top">
            <span className="live">Live</span>
            <span className="who">{c.mediaSpin.who}</span>
          </div>
          <div className="st-tv-claim">
            <span className="breaking">Breaking</span>
            <Typer text={c.mediaSpin.claim} active={active} speed={18} className="st-tv-typed" />
          </div>
          <div className="st-tv-record">
            <span className="rec-lbl">The record</span>
            <p>{c.mediaSpin.reality}</p>
            <span className={`st-stamp${court ? ' court' : ''}`}>{court ? 'Court record' : 'False'}</span>
          </div>
        </div>
        <a className="st-tv-case" href={href.case(c.id)}>
          {c.headline} <span>· {EVIDENCE_META[c.evidence].label} · read the receipts →</span>
        </a>
      </div>
      <div className="st-tv-dots" role="tablist">
        {cases.map((x, i) => (
          <button key={x.id} className={i === k ? 'on' : ''} onClick={() => setK(i)} aria-label={`Show ${x.headline}`} />
        ))}
      </div>
    </div>
  );
}

export function tvCases(): CaseFile[] {
  const pick = [
    'op-sindoor-karachi-port-destroyed-tv-fiction',
    'sudarshan-news-upsc-jihad-supreme-court-stay',
    'tablighi-corona-jihad-tv-bombay-hc-nbsa',
    'amit-malviya-clipped-farmer-video-twitter-manipulated-media',
    'zee-news-rahul-gandhi-wayanad-clip-udaipur-apology',
  ];
  const chosen = pick.map((id) => CASES.find((c) => c.id === id)).filter((c): c is CaseFile => !!c?.mediaSpin);
  return chosen.length >= 3 ? chosen : CASES.filter((c) => c.mediaSpin).slice(0, 5);
}
