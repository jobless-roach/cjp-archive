import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { CASE_BY_ID, CHARTS, derivedCharts } from '../data/atlas';
import { CHAPTER_BY_ID, CHAPTERS } from '../data/meta';
import { chartName } from '../lib/seo';
import { questionsFor } from '../lib/questions';
import { Questions } from './Questions';
import { href } from '../lib/router';
import { ChartCard } from './Charts';
import { SectionHead, ShareCardImage } from './ui';
import { CasesByYear, EndingsByChapter, EvidenceLadder, MostConnected, WhereCases } from './Overview';

const CAG_ID = 'cag-reports-filed-per-year';

const ERAS = [
  { from: 2010, to: 2013, label: 'UPA-II' },
  { from: 2014, to: 2017, label: 'Modi, first four years' },
  { from: 2018, to: 2024, label: 'The slump' },
  { from: 2025, to: 2026, label: "Since" },
];
const ELECTIONS = [2014, 2019, 2024];

/** CAG reports on the Union government, one column per year, with era averages. */
function CagYears() {
  const chart = CHARTS.find((c) => c.id === CAG_ID);
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (setSeen(true), io.disconnect()), { threshold: 0.25 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  const rows = useMemo(() => (chart?.rows || []).map((r) => ({ year: parseInt(r.label, 10), value: r.value || 0, partial: /so far/.test(r.label), note: r.note })), [chart]);
  if (!chart || !rows.length) return null;
  const W = 1000;
  const H = 360;
  const pad = { l: 44, r: 16, t: 54, b: 46 };
  const max = 60;
  const bw = (W - pad.l - pad.r) / rows.length;
  const x = (i: number) => pad.l + i * bw;
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const avg = (from: number, to: number) => {
    const r = rows.filter((d) => d.year >= from && d.year <= to && !d.partial);
    return r.length ? r.reduce((a, d) => a + d.value, 0) / r.length : 0;
  };
  const peak = rows.reduce((a, d) => (d.value > a.value ? d : a), rows[0]);
  const low = rows.filter((d) => !d.partial).reduce((a, d) => (d.value < a.value ? d : a), rows[0]);
  const h = hover != null ? rows[hover] : null;
  return (
    <section className="section cag-feature" id="cag">
      <div className="wrap">
        <div className="cag-head" data-rail="CAG reports, year by year">
          <span className="kicker">{chart.kicker}</span>
          <h2 className="h2">{chart.title}</h2>
          <p className="dek">{chart.explain}</p>
        </div>
        <div className={`cag-chart${seen ? ' seen' : ''}`} ref={ref}>
          <div className="cag-figs">
            <div>
              <b>{peak.value}</b>
              <span>at the peak, {peak.year}</span>
            </div>
            <div>
              <b>{low.value}</b>
              <span>at the low, {low.year}</span>
            </div>
            <div>
              <b>{avg(2014, 2017).toFixed(0)}</b>
              <span>a year, 2014-2017</span>
            </div>
            <div className="hot">
              <b>{avg(2018, 2024).toFixed(0)}</b>
              <span>a year, 2018-2024</span>
            </div>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={chart.title} onMouseLeave={() => setHover(null)}>
            {[0, 10, 20, 30, 40, 50, 60].map((v) => (
              <g key={v}>
                <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="cag-grid" />
                <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" className="cag-axis">
                  {v}
                </text>
              </g>
            ))}
            {ERAS.map((e) => {
              const i0 = rows.findIndex((d) => d.year === e.from);
              const i1 = rows.findIndex((d) => d.year === e.to);
              if (i0 < 0 || i1 < 0) return null;
              const a = avg(e.from, e.to);
              return (
                <g key={e.label} className={`cag-era${e.label === 'The slump' ? ' slump' : ''}`}>
                  <rect x={x(i0) + 2} y={pad.t - 40} width={x(i1 + 1) - x(i0) - 4} height={22} rx={3} />
                  <text x={(x(i0) + x(i1 + 1)) / 2} y={pad.t - 25} textAnchor="middle">
                    {e.label}
                    {a > 0 && rows.filter((d) => d.year >= e.from && d.year <= e.to && !d.partial).length > 1 && <tspan className="cag-avg-t"> · avg {a.toFixed(0)}</tspan>}
                  </text>
                  {a > 0 && rows.filter((d) => d.year >= e.from && d.year <= e.to && !d.partial).length > 1 && <line x1={x(i0) + 4} x2={x(i1 + 1) - 4} y1={y(a)} y2={y(a)} className="cag-avg" />}
                </g>
              );
            })}
            {rows.map((d, i) => {
              const slump = d.year >= 2018 && d.year <= 2024;
              return (
                <g key={d.year} className={`cag-col${slump ? ' slump' : ''}${d.partial ? ' partial' : ''}${hover === i ? ' on' : ''}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}>
                  <rect x={x(i)} y={pad.t - 40} width={bw} height={H - pad.t - pad.b + 40} className="cag-hit" />
                  <rect
                    x={x(i) + bw * 0.16}
                    y={y(d.value)}
                    width={bw * 0.68}
                    height={y(0) - y(d.value)}
                    className="cag-bar"
                    style={{ transitionDelay: `${i * 45}ms` }}
                  />
                  <text x={x(i) + bw / 2} y={y(d.value) - 7} textAnchor="middle" className="cag-val" style={{ transitionDelay: `${i * 45 + 500}ms` }}>
                    {d.partial ? `${d.value}+` : d.value}
                  </text>
                  <text x={x(i) + bw / 2} y={H - pad.b + 18} textAnchor="middle" className="cag-yr">
                    {`’${String(d.year).slice(2)}`}
                  </text>
                  {ELECTIONS.includes(d.year) && (
                    <text x={x(i) + bw / 2} y={H - pad.b + 34} textAnchor="middle" className="cag-el">
                      polls
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <div className="cag-tip" aria-live="polite">
            {h ? (
              <>
                <b>{h.year}</b>: {h.partial ? `at least ${h.value} Union reports so far (the year is not over)` : `${h.value} Union audit reports`}
                {ELECTIONS.includes(h.year) && ', a general election year'}
                {h.note ? `. ${h.note}` : '.'}
              </>
            ) : (
              <>Point at a year for its count. Red columns are 2018 to 2024.</>
            )}
          </div>
          <div className="cag-foot">
            <div className="cag-src">
              {chart.sources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
                  {s.outlet}
                  {s.date ? `, ${s.date.slice(0, 4)}` : ''} <ExternalLink size={11} />
                </a>
              ))}
            </div>
            <button className="btn small ghost" onClick={() => setTable((t) => !t)}>
              {table ? 'Hide the numbers' : 'Show the numbers'}
            </button>
            {chart.caseId && (
              <a className="btn small" href={href.case(chart.caseId)}>
                Read the case: auditors moved after the reports
              </a>
            )}
          </div>
          {table && (
            <table className="method-table cag-table">
              <thead>
                <tr>
                  <th>Year</th>
                  <th>Union audit reports</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.year}>
                    <td className="mono">{d.year}</td>
                    <td>{d.partial ? `${d.value} so far` : d.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}

export function NumbersPage() {
  const derived = useMemo(() => derivedCharts(), []);
  const groups = CHAPTERS.map((ch) => ({ ch, charts: CHARTS.filter((c) => c.chapter === ch.id && c.id !== CAG_ID) })).filter((g) => g.charts.length);
  const loose = CHARTS.filter((c) => !c.chapter);
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <main>
      <header className="chap-head numbers-head">
        <div className="wrap">
          <h1 className="display">
            <span className="kicker h1-k">India in numbers since 2014</span> Modi-fied
          </h1>
          <p className="dek" style={{ maxWidth: '62ch' }}>
            What twelve years did to the numbers, in {CHARTS.length} charts. Each says in one sentence what it shows and names the record its numbers come from: answers given in Parliament, audit reports, court filings and election data. Tap “Show the numbers” for the plain table.
          </p>
        </div>
      </header>
      <nav className="jumpbar" aria-label="Jump to a section">
        <div className="wrap jumpbar-in">
          <a href="#cag" onClick={jump('cag')} className="hot">
            CAG year by year
          </a>
          <a href="#glance" onClick={jump('glance')}>
            At a glance
          </a>
          {groups.map(({ ch, charts }) => (
            <a key={ch.id} href={`#n-${ch.id}`} onClick={jump(`n-${ch.id}`)}>
              {ch.title} <small>{charts.length}</small>
            </a>
          ))}
          <a href="#derived" onClick={jump('derived')}>
            From our files
          </a>
        </div>
      </nav>
      <CagYears />
      <section className="section tint" id="glance">
        <div className="wrap">
          <SectionHead title="The whole file at a glance">Counted from our own case files: what we documented, not every case in India.</SectionHead>
          <div className="ov-grid">
            <EndingsByChapter />
            <EvidenceLadder />
            <CasesByYear />
            <MostConnected />
            <WhereCases />
          </div>
        </div>
      </section>
      {groups.map(({ ch, charts }) => (
        <section key={ch.id} className="section" id={`n-${ch.id}`}>
          <div className="wrap">
            <SectionHead title={ch.title}>{ch.line}</SectionHead>
            <div className="ch-grid">
              {charts.map((c) => (
                <div key={c.id} id={`chart-${c.id}`}>
                  <ChartCard chart={c} />
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
      {loose.length > 0 && (
        <section className="section">
          <div className="wrap ch-grid">
            {loose.map((c) => (
              <div key={c.id} id={`chart-${c.id}`}>
                <ChartCard chart={c} />
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="section tint" id="derived">
        <div className="wrap">
          <SectionHead title="What this file shows">Counted from the dated, sourced entries in our own case files.</SectionHead>
          <div className="ch-grid">
            {derived.map((c) => (
              <ChartCard key={c.id} chart={c} />
            ))}
          </div>
        </div>
      </section>
      <Questions items={questionsFor('numbers')} tint={false} />
    </main>
  );
}

/** One chart on its own page (/numbers/<id>/), so it can be found, linked and shared by itself. */
export function ChartPage({ id }: { id: string }) {
  const all = useMemo(() => [...CHARTS, ...derivedCharts()], []);
  const chart = all.find((c) => c.id === id);
  if (!chart) return <NumbersPage />;
  const ch = chart.chapter ? CHAPTER_BY_ID[chart.chapter] : undefined;
  const name = chartName(chart);
  const cf = chart.caseId ? CASE_BY_ID[chart.caseId] : undefined;
  const more = all.filter((c) => c.id !== chart.id && c.chapter === chart.chapter).slice(0, 6);
  return (
    <main>
      <header className="chap-head chart-head">
        <div className="wrap">
          <nav className="crumbs mono" aria-label="Breadcrumb">
            <a href={href.numbers()}>Modi-fied: all the numbers</a>
            {ch && (
              <>
                {' / '}
                <a href={href.chapter(ch.id)}>{ch.title}</a>
              </>
            )}
          </nav>
          <span className="kicker">{chart.kicker && chart.kicker !== name ? chart.kicker : 'India in numbers'}</span>
          <h1 className="h1" style={{ maxWidth: '24ch' }}>{name}</h1>
        </div>
      </header>
      <section className="section">
        <div className="wrap chart-solo">
          <ChartCard chart={{ ...chart, kicker: undefined }} permalink={false} />
          <ShareCardImage path={href.numbers(chart.id)} what="This chart as a share card." />
          {cf && (
            <p className="chart-case">
              <span className="kicker">The case file</span>
              <a href={href.case(cf.id)}>{cf.headline}</a>
              <span className="muted">{cf.dek}</span>
            </p>
          )}
        </div>
      </section>
      {more.length > 0 && (
        <section className="section tint">
          <div className="wrap">
            <SectionHead title={ch ? `More on ${ch.title.toLowerCase().startsWith('the ') ? ch.title.slice(4) : ch.title}` : 'More charts'} action={<a className="btn small ghost" href={href.numbers()}>All {all.length} charts</a>} />
            <ul className="chart-more">
              {more.map((c) => (
                <li key={c.id}>
                  <a href={href.numbers(c.id)}>
                    <b>{chartName(c)}</b>
                    <span>{c.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
