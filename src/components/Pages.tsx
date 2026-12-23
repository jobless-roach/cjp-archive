import { Fragment, useMemo, useState } from 'react';
import { atlas, CASES, casesInChapter, chartsForChapter, ACTIVE_CHAPTERS, derivedCharts, moneyCases, spinCases, washRows } from '../data/atlas';
import { ChartCard } from './Charts';
import { CHAPTER_BY_ID, EVIDENCE_META, HOW_IT_WORKS, KIND_META, OUTCOME_META, SOURCE_TYPE_LABEL } from '../data/meta';
import type { CaseFile, ChapterId, Evidence, Outcome, SourceType } from '../types/atlas';
import { fmtDate, hostOf } from '../lib/format';
import { href } from '../lib/router';
import { DATA_COPIES, DATA_DOI, DATA_DOI_URL, ISSUES_URL, PRIVACY_NOTE, REPO_URL } from '../lib/site';
import { questionsFor } from '../lib/questions';
import { Questions } from './Questions';
import { CaseCard, EvidenceBadge, OutcomeStamp, SectionHead } from './ui';
import { TvCard, WashCard } from './Features';
import { CaseTimeline, keyGap, datedEvents, TimelineKey } from './Timeline';
import { MoneyFlow } from './Flow';
import { WashFunnel, WashSwimlane, washStats } from './WashViz';
import { ChapterEndingMini } from './Overview';
import { EndingKey } from './Web';
import { Circus } from './Circus';
import { CIRCUS } from '../data/circus';
import { ABOUT } from '../data/about';
import { byMonth, yearEvents } from '../lib/events';
import { ChapterOverview, RichText } from './RichText';
import { DATA_FILES } from '../data/dataFiles';
import { fmtCrore, gapLabel } from '../lib/format';

type Sort = 'newest' | 'oldest' | 'strongest' | 'money';
const sorters: Record<Sort, (a: CaseFile, b: CaseFile) => number> = {
  newest: (a, b) => b.sortKey.localeCompare(a.sortKey),
  oldest: (a, b) => a.sortKey.localeCompare(b.sortKey),
  strongest: (a, b) => EVIDENCE_META[b.evidence].rank - EVIDENCE_META[a.evidence].rank || b.sources.length - a.sources.length,
  money: (a, b) => (b.money?.crore || 0) - (a.money?.crore || 0),
};

function SortChips({ sort, setSort }: { sort: Sort; setSort: (s: Sort) => void }) {
  return (
    <div className="chap-tabs" role="group" aria-label="Sort">
      {(['strongest', 'newest', 'oldest', 'money'] as Sort[]).map((s) => (
        <button key={s} className={`chip${sort === s ? ' on' : ''}`} onClick={() => setSort(s)}>
          {s === 'strongest' ? 'Strongest evidence' : s === 'money' ? 'Most money' : s[0].toUpperCase() + s.slice(1)}
        </button>
      ))}
    </div>
  );
}

function PageHead({ kicker, title, line, children }: { kicker: string; title: string; line?: string; children?: React.ReactNode }) {
  return (
    <header className="chap-head">
      <div className="wrap">
        <h1 className="display">
          <span className="kicker h1-k">{kicker}</span> {title}
        </h1>
        {line && (
          <p className="dek" style={{ maxWidth: '60ch' }}>
            {line}
          </p>
        )}
        {children}
      </div>
    </header>
  );
}

export function HowItWorks({ id }: { id: ChapterId }) {
  const h = HOW_IT_WORKS[id];
  if (!h) return null;
  return (
    <div className="how" data-rail="How it works">
      <span className="label" style={{ color: 'var(--ink)' }}>How it works</span>
      <ol>
        {h.steps.map((s, i) => (
          <li key={i}>
            <span className="how-n">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {h.note && <p className="how-note">{h.note}</p>}
    </div>
  );
}

export function ChapterPage({ id }: { id: string }) {
  const ch = CHAPTER_BY_ID[id as ChapterId];
  const [sort, setSort] = useState<Sort>('strongest');
  const list = useMemo(() => (ch ? [...casesInChapter(ch.id)].sort(sorters[sort]) : []), [ch, sort]);
  if (!ch) return <main className="wrap empty">No such chapter.</main>;
  const wash = ch.id === 'washing-machine' ? washRows() : [];
  const rails = ch.id === 'bonds-money' ? moneyCases() : [];
  const spins = ch.id === 'godi-media' ? spinCases().filter((c) => c.chapter === 'godi-media') : [];
  const charts = [...chartsForChapter(ch.id), ...derivedCharts().filter((c) => c.chapter === ch.id)];
  return (
    <main>
      <PageHead kicker={`${ch.kicker}: ${list.length} cases`} title={ch.title} line={ch.line}>
        <div className="chap-endings">
          <span className="label">How these {list.length} cases ended</span>
          <ChapterEndingMini id={ch.id} />
          <EndingKey compact />
          <a className="btn small ghost" href={href.connections()}>See this chapter on the map</a>
        </div>
        <HowItWorks id={ch.id} />
        <div className="chap-tabs">
          {ACTIVE_CHAPTERS.map((c) => (
            <a key={c.id} href={href.chapter(c.id)} className={`chip${c.id === ch.id ? ' on' : ''}`}>
              {c.title}
            </a>
          ))}
        </div>
      </PageHead>
      <ChapterOverview id={ch.id} />
      {charts.length > 0 && (
        <section className="section" data-rail="In numbers">
          <h2 className="sr">In numbers</h2>
          <div className="wrap ch-grid">
            {charts.map((c) => (
              <ChartCard key={c.id} chart={c} />
            ))}
          </div>
        </section>
      )}
      {wash.length > 0 && (
        <section className="section tint" data-rail="Who switched, and when">
          <h2 className="sr">Who switched, and when</h2>
          <div className="wrap">
            <WashSwimlane rows={wash} />
          </div>
        </section>
      )}
      {rails.length > 0 && (
        <section className="section tint" data-rail="The heist files">
          <h2 className="sr">The heist files</h2>
          <div className="wrap">
            <TimelineKey />
            <div className="heist-list">
              {rails.map((c, i) => (
                <HeistFile key={c.id} c={c} n={i + 1} />
              ))}
            </div>
          </div>
        </section>
      )}
      {spins.length > 0 && (
        <section className="section dark" data-rail="What TV said">
          <h2 className="sr">What TV said</h2>
          <div className="wrap tv-grid">
            {spins.map((c) => (
              <TvCard key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}
      <section className="section" data-rail={`All ${list.length} cases`}>
          <h2 className="sr">All {list.length} cases</h2>
        <div className="wrap">
          <SortChips sort={sort} setSort={setSort} />
          <div className="grid" style={{ marginTop: 20 }}>
            {list.map((c, i) => (
              <CaseCard key={c.id} c={c} lead={i === 0 && sort === 'strongest'} showChapter={false} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export function AllCases() {
  const [sort, setSort] = useState<Sort>('newest');
  const [ev, setEv] = useState<Evidence | 'all'>('all');
  const [out, setOut] = useState<Outcome | 'all'>('all');
  const list = useMemo(
    () => CASES.filter((c) => (ev === 'all' || c.evidence === ev) && (out === 'all' || c.outcome === out)).sort(sorters[sort]),
    [sort, ev, out],
  );
  return (
    <main>
      <PageHead kicker={`Scams and corruption cases in India since 2014: ${atlas.stats.cases} cases, ${atlas.stats.sources.toLocaleString('en-IN')} sources`} title="Every case" line="Filter by how strong the evidence is, or by how the case ended.">
        <div className="chap-tabs" data-rail="Filter by evidence">
          <button className={`chip${ev === 'all' ? ' on' : ''}`} onClick={() => setEv('all')}>Any evidence</button>
          {(Object.keys(EVIDENCE_META) as Evidence[]).map((e) => (
            <button key={e} className={`chip${ev === e ? ' on' : ''}`} onClick={() => setEv(e)}>
              {EVIDENCE_META[e].label} ({atlas.stats.byEvidence[e] || 0})
            </button>
          ))}
        </div>
        <div className="chap-tabs" data-rail="Filter by ending">
          <button className={`chip${out === 'all' ? ' on' : ''}`} onClick={() => setOut('all')}>Any outcome</button>
          {(Object.keys(OUTCOME_META) as Outcome[]).filter((o) => atlas.stats.byOutcome[o]).map((o) => (
            <button key={o} className={`chip${out === o ? ' on' : ''}`} onClick={() => setOut(o)}>
              {OUTCOME_META[o].stamp} ({atlas.stats.byOutcome[o]})
            </button>
          ))}
        </div>
      </PageHead>
      <section className="section" data-rail={`${list.length} cases`}>
          <h2 className="sr">{list.length} cases</h2>
        <div className="wrap">
          <SortChips sort={sort} setSort={setSort} />
          <div className="grid" style={{ marginTop: 20 }}>
            {list.map((c) => (
              <CaseCard key={c.id} c={c} />
            ))}
          </div>
          {!list.length && <p className="empty">Nothing matches both filters.</p>}
        </div>
      </section>
    </main>
  );
}

export function WashPage() {
  const rows = useMemo(() => washRows(), []);
  const stats = useMemo(() => washStats(rows), [rows]);
  return (
    <main>
      <PageHead
        kicker="Leaders who joined the BJP after corruption cases"
        title="The washing machine"
        line="Accused of corruption, often by the BJP itself. Then they joined the BJP or an ally, and the case went quiet. Each row below is one leader, on the same timeline."
      />
      <section className="section">
        <div className="wrap">
          <WashFunnel stats={stats} />
        </div>
      </section>
      <ChapterOverview id="washing-machine" />
      <section className="section tint">
        <div className="wrap">
          <SectionHead title="The spin cycle">
            Red is the accusation, yellow is the day they joined, green is the relief. The green bar shows how long the relief took. Tap a row for the case file.
          </SectionHead>
          <WashSwimlane rows={rows} />
          <p className="muted" style={{ marginTop: 20, maxWidth: '70ch', fontSize: 15 }}>
            A switch followed by relief is a sequence of dates. It does not prove a deal. Where a court gave reasons, the case page shows them.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <SectionHead title="Before and after, leader by leader" />
          <div className="wash-grid">
            {rows.map((r) => (
              <WashCard key={r.person.id} row={r} />
            ))}
          </div>
        </div>
      </section>
      <section className="section tint">
        <div className="wrap">
          <SectionHead title="All washing-machine cases" />
          <div className="grid">
            {casesInChapter('washing-machine').map((c) => (
              <CaseCard key={c.id} c={c} showChapter={false} />
            ))}
          </div>
        </div>
      </section>
      <Questions items={questionsFor('washing-machine')} />
    </main>
  );
}

/** One company's case as a heist file: the money, the key gap, and every dated step. */
function HeistFile({ c, n }: { c: CaseFile; n: number }) {
  const gap = keyGap(datedEvents(c));
  return (
    <article className="heist">
      <header className="heist-head">
        <span className="heist-n">File {n}</span>
        <h3 className="h3">
          <a href={href.case(c.id)}>{c.headline}</a>
        </h3>
        <div className="heist-figs">
          {c.money && (
            <span>
              <b>{fmtCrore(c.money.crore)}</b>
              <small>{c.money.label}</small>
            </span>
          )}
          {gap && (
            <span className="gap">
              <b>{gapLabel(gap.days)}</b>
              <small>{gap.label}</small>
            </span>
          )}
        </div>
      </header>
      <CaseTimeline c={c} />
      <div className="heist-foot">
        <EvidenceBadge ev={c.evidence} withLink={false} />
        <OutcomeStamp outcome={c.outcome} />
        <a className="text-link" href={href.case(c.id)}>
          Open the case file
        </a>
      </div>
    </article>
  );
}

export function MoneyPage() {
  const files = useMemo(() => moneyCases().sort((a, b) => (b.money?.crore || 0) - (a.money?.crore || 0)), []);
  const rest = casesInChapter('bonds-money').filter((c) => !files.includes(c));
  const bonds = atlas.charts.find((c) => c.id === 'bonds-by-party-2018-2024');
  const probed = atlas.charts.find((c) => c.id === 'probed-firms-bonds-bjp-share');
  const bondTotal = (bonds?.rows || []).reduce((a, r) => a + (r.value || 0), 0);
  return (
    <main>
      <PageHead
        kicker="Electoral bonds, raids and donations"
        title="The money heist"
        line="Where the secret bond money went, and the companies that paid soon after an agency came knocking. Bond data is from SBI's 2024 disclosure, ordered by the Supreme Court."
      />
      {(bonds?.rows || probed?.total) && (
        <section className="section" data-rail="Where the bond money went">
          <h2 className="sr">Where the bond money went</h2>
          <div className="wrap flow-grid">
            {bonds?.rows && (
              <MoneyFlow
                title="Where ₹16,492 crore of electoral bonds went"
                explain="Bonds cashed between March 2018 and January 2024, by the party that cashed them. Each band is as wide as the money."
                source="All bonds cashed"
                total={bondTotal}
                targets={bonds.rows.map((r) => ({ label: r.label, value: r.value || 0, highlight: r.highlight, note: r.note }))}
                sources={bonds.sources}
              />
            )}
            {probed?.total && probed.part && (
              <MoneyFlow
                title={`Firms facing the ED, CBI or tax department: ₹${probed.total.value.toLocaleString('en-IN')} crore`}
                explain="Bonds bought by 36 companies whose purchases came around agency action, per Newslaundry. The other parties' figure is the remainder."
                source="36 probed firms"
                total={probed.total.value}
                targets={[
                  { label: 'BJP', value: probed.part.value, highlight: true },
                  { label: 'All other parties', value: probed.total.value - probed.part.value },
                ]}
                sources={probed.sources}
              />
            )}
          </div>
        </section>
      )}
      <ChapterOverview id="bonds-money" />
      <section className="section tint">
        <div className="wrap">
          <HowItWorks id="bonds-money" />
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <SectionHead title="The heist files">
            One company per file. Each row of the timeline is a different actor: the agency, the money, and what came after. Numbers on the timeline match the list below it, and the yellow band marks the shortest gap between agency action and payment.
          </SectionHead>
          <TimelineKey />
          <div className="heist-list">
            {files.map((c, i) => (
              <HeistFile key={c.id} c={c} n={i + 1} />
            ))}
          </div>
        </div>
      </section>
      {rest.length > 0 && (
        <section className="section tint">
          <div className="wrap">
            <SectionHead title="How the money was hidden" />
            <div className="grid">
              {rest.map((c) => (
                <CaseCard key={c.id} c={c} showChapter={false} />
              ))}
            </div>
          </div>
        </section>
      )}
      <Questions items={questionsFor('money')} />
    </main>
  );
}

export function TvPage() {
  const spins = useMemo(() => spinCases(), []);
  const offenders = useMemo(() => {
    const names = ['Republic', 'Zee News', 'Aaj Tak', 'Times Now', 'News18', 'ABP', 'India TV', 'Sudarshan', 'ANI', 'BJP IT cell', 'Amit Malviya', 'Arnab Goswami', 'Sudhir Chaudhary', 'Navika Kumar', 'Rubika Liyaquat', 'Deepak Chaurasia', 'Amish Devgan', 'Suresh Chavhanke', 'Rahul Kanwal', 'Anjana Om Kashyap'];
    return names
      .map((n) => ({ n, count: spins.filter((c) => `${c.mediaSpin!.who} ${c.headline}`.toLowerCase().includes(n.toLowerCase())).length }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [spins]);
  const max = Math.max(1, ...offenders.map((o) => o.count));
  return (
    <main>
      <PageHead
        kicker="What TV said, and what the record shows"
        title="GODI media"
        line="Each card sets a claim that went on air against the court order, fact-check or official record that contradicts it. Below that, the circus: what prime time aired when nobody checked."
      >
        <div className="page-jump">
          <a href="#spin-files" onClick={(e) => (e.preventDefault(), document.getElementById('spin-files')?.scrollIntoView({ behavior: 'smooth' }))}>
            {spins.length} claims vs the record
          </a>
          <a href="#circus" onClick={(e) => (e.preventDefault(), document.getElementById('circus')?.scrollIntoView({ behavior: 'smooth' }))}>
            The circus: {CIRCUS.length} moments
          </a>
        </div>
      </PageHead>
      <ChapterOverview id="godi-media" />
      {offenders.length > 0 && (
        <section className="section tint">
          <div className="wrap">
            <SectionHead title="Names that come up most often" />
            <div style={{ display: 'grid', gap: 8, maxWidth: 720 }}>
              {offenders.map((o) => (
                <div key={o.n} style={{ display: 'grid', gridTemplateColumns: '190px 1fr 30px', gap: 12, alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--f-ui)', fontWeight: 700 }}>{o.n}</span>
                  <span style={{ height: 18, background: 'var(--red)', width: `${(o.count / max) * 100}%`, borderRadius: 2 }} />
                  <span className="mono">{o.count}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="section dark" id="spin-files">
        <div className="wrap">
          <div className="sec-head on-dark">
            <div>
              <h2 className="h2">What they said, what the record says</h2>
            </div>
          </div>
          <div className="tv-grid">
            {spins.map((c) => (
              <TvCard key={c.id} c={c} />
            ))}
          </div>
        </div>
      </section>
      <Circus />
      <Questions items={questionsFor('tv')} />
    </main>
  );
}

export function TimelinePage({ year }: { year?: string }) {
  const years = Array.from({ length: 13 }, (_, i) => 2014 + i);
  const s = atlas.stats;
  const maxYear = Math.max(1, ...years.map((y) => s.byYear[y] || 0));
  const shown = year ? [+year] : years;
  return (
    <main>
      <PageHead kicker={year ? `What happened in India in ${year}, from the record` : '2014 to 2026'} title={year || 'Year by year'} line={year ? `The cases that started in ${year}, then every raid, arrest, verdict, switch and donation dated that year.` : 'Cases by the year they started. Many run for years after.'}>
        <div className="years" data-rail="Cases by year">
          {years.map((y) => (
            <a key={y} href={year === String(y) ? href.timeline() : href.timeline(y)} className={year === String(y) ? 'on' : ''}>
              <span className="yc">{s.byYear[y] || ''}</span>
              <span className="bar" style={{ height: `${((s.byYear[y] || 0) / maxYear) * 100}%` }} />
              <span className="yl">{y}</span>
            </a>
          ))}
        </div>
      </PageHead>
      <section className="section" style={{ paddingTop: 10 }}>
        <div className="wrap">
          {shown.map((y) => {
            const list = CASES.filter((c) => c.year === y).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
            if (!list.length) return null;
            return (
              <div key={y} className="yearblock" id={`y${y}`} data-rail={String(y)}>
                <span className="display">{y}</span>
                <div className="ev-list">
                  {list.map((c) => (
                    <a key={c.id} className="ev-row" href={href.case(c.id)}>
                      <span className="mono">{fmtDate(c.dateStart).replace(/ \d{4}$/, '')}</span>
                      <span>
                        <span className="kicker">{CHAPTER_BY_ID[c.chapter]?.title}</span>
                        <span className="h3" style={{ display: 'block' }}>{c.headline}</span>
                        <span style={{ display: 'flex', gap: 10, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <EvidenceBadge ev={c.evidence} withLink={false} />
                          <OutcomeStamp outcome={c.outcome} />
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      {year && <YearEvents year={year} />}
    </main>
  );
}

/** Dated events of one year from every case file, month by month. */
function YearEvents({ year }: { year: string }) {
  const months = useMemo(() => byMonth(yearEvents(year)), [year]);
  if (!months.length) return null;
  return (
    <section className="section tint" data-rail="Month by month">
      <div className="read">
        <h2 className="h2">{year}, month by month</h2>
        {months.map((m) => (
          <div key={m.month}>
            <h3 className="h3 month-h">{m.month} {year}</h3>
            <ul className="month-events">
              {m.events.map((t, i) => (
                <li key={i}>
                  <span className="mono muted">{fmtDate(t.date)}</span> <b>{KIND_META[t.kind].label}.</b> {t.text}{' '}
                  <a href={href.case(t.c.id)} className="muted">The case file</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <main>
      <PageHead kicker="About" title="About this archive" line="An anonymous project that checks one government's promise against the record, and shows its sources." />
      <section className="section">
        <div className="read about">
          {ABOUT.map((b) => (
            <div key={b.id} id={b.id}>
              <h2 className="h2">{b.title}</h2>
              {b.paras.map((p, i) => (
                <p key={i}>
                  <RichText text={p} />
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export function MethodPage() {
  const s = atlas.stats;
  const typeCounts = CASES.flatMap((c) => c.sources).reduce<Record<string, number>>((acc, x) => ((acc[x.type] = (acc[x.type] || 0) + 1), acc), {});
  return (
    <main>
      <PageHead
        kicker="Method"
        title="How we check"
        line="The record decides. Every case cites the documents it rests on, and its badge shows the strongest kind of evidence behind its core claim."
      />
      <section className="section">
        <div className="read">
          <h2 className="h2">Evidence badges</h2>
          <table className="method-table" style={{ marginTop: 16 }}>
            <tbody>
              {(Object.keys(EVIDENCE_META) as Evidence[]).map((ev) => (
                <tr key={ev}>
                  <td style={{ width: 180 }}>
                    <EvidenceBadge ev={ev} withLink={false} />
                  </td>
                  <td>{EVIDENCE_META[ev].explain}</td>
                  <td className="mono">{s.byEvidence[ev] || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="h2" style={{ marginTop: 48 }}>How cases ended</h2>
          <table className="method-table" style={{ marginTop: 16 }}>
            <tbody>
              {(Object.keys(OUTCOME_META) as Outcome[]).map((o) => (
                <tr key={o}>
                  <td style={{ width: 220 }}>
                    <OutcomeStamp outcome={o} />
                  </td>
                  <td className="mono">{s.byOutcome[o] || 0} cases</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="h2" style={{ marginTop: 48 }}>Rules we follow</h2>
          <ol style={{ fontSize: 18 }}>
            <li>Every numbered point on a case page links to at least one source. Court orders, CAG audits, answers in Parliament and official data come first.</li>
            <li>News reports come from named outlets with documents or on-record sources. Retracted stories are never used.</li>
            <li>An allegation is labelled as one, and the person or party making it is named.</li>
            <li>Every case carries the government’s or the accused’s own defence, in their words where possible.</li>
            <li>A source marked “not opened by us” is one we found cited but could not load. Treat it with care.</li>
            <li>Sequences are shown as sequences. A raid followed by a donation is a pair of dated facts; we do not claim a bribe unless a court or agency has said so.</li>
          </ol>

          <h2 className="h2" style={{ marginTop: 48 }}>Found a mistake?</h2>
          <p style={{ fontSize: 18 }}>
            <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">Open an issue on GitHub</a> with the case and the source that shows we got it wrong. Corrections are made in public, so the change history shows what was fixed and when. The full code and data are at{' '}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">github.com/jobless-roach/cjp-archive</a>; anyone can check the numbers or host a copy.
          </p>

          <h2 className="h2" style={{ marginTop: 48 }}>Your privacy</h2>
          <p style={{ fontSize: 18 }}>{PRIVACY_NOTE}</p>

          <h2 className="h2" style={{ marginTop: 48 }}>What the {s.sources} sources are</h2>
          <table className="method-table" style={{ marginTop: 16 }}>
            <tbody>
              {Object.entries(typeCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([t, n]) => (
                  <tr key={t}>
                    <td>{SOURCE_TYPE_LABEL[t as SourceType] || t}</td>
                    <td className="mono">{n}</td>
                  </tr>
                ))}
            </tbody>
          </table>

          {atlas.unverified.length > 0 && <CheckedClaims />}
        </div>
      </section>
    </main>
  );
}

/** Claims we checked and kept off the site as fact: the ones the record contradicts, and the ones nobody could confirm. */
function CheckedClaims() {
  const isFalse = atlas.unverified.filter((u) => u.status === 'false');
  const dropped = atlas.unverified.filter((u) => u.status === 'dropped');
  const open = atlas.unverified.filter((u) => !u.status);
  const link = (s: string) => (
    <a key={s} href={s} target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 13, marginRight: 10 }}>
      {hostOf(s)}
    </a>
  );
  return (
    <>
      <h2 className="h2" style={{ marginTop: 48 }}>Claims we checked and did not publish</h2>
      <p className="muted">
        Every claim below was checked against the record. None of them appears on this site as fact. {isFalse.length} turned out to be false; {dropped.length} could not be confirmed from a source we could open.
        {open.length > 0 ? ` ${open.length} are still being checked.` : ''}
      </p>
      {isFalse.length > 0 && (
        <>
          <h3 className="h3" style={{ marginTop: 28 }}>Checked and found false ({isFalse.length})</h3>
          {isFalse.map((u, i) => (
            <div key={i} className="unv">
              <strong>{u.claim}</strong>
              <div style={{ marginTop: 4 }}>
                <span className="stamp red" style={{ marginRight: 8 }}>False</span>
                {u.whatWasFound}
              </div>
              {u.sources && u.sources.length > 0 && <div style={{ marginTop: 4 }}>{u.sources.slice(0, 3).map(link)}</div>}
            </div>
          ))}
        </>
      )}
      {dropped.length > 0 && (
        <details style={{ marginTop: 28 }}>
          <summary className="h3" style={{ cursor: 'pointer' }}>Left out because the record could not confirm them ({dropped.length})</summary>
          {dropped.map((u, i) => (
            <div key={i} className="unv">
              <strong>{u.claim}</strong>
              <div className="muted" style={{ marginTop: 4 }}>{u.whatWasFound}</div>
            </div>
          ))}
        </details>
      )}
      {open.length > 0 && (
        <details style={{ marginTop: 18 }}>
          <summary className="h3" style={{ cursor: 'pointer' }}>Still being checked ({open.length})</summary>
          {open.map((u, i) => (
            <div key={i} className="unv">
              <strong>{u.claim}</strong>
              <div className="muted" style={{ marginTop: 4 }}>{u.whatWasFound}</div>
            </div>
          ))}
        </details>
      )}
    </>
  );
}

export function DataPage() {
  const s = atlas.stats;
  return (
    <main>
      <PageHead
        kicker="Open data"
        title="Download the data"
        line={`All ${s.cases} cases and ${s.sources.toLocaleString('en-IN')} sources in files any spreadsheet or script can read. Check our work, build on it, or host a copy.`}
      />
      <section className="section" data-rail="Files">
        <h2 className="sr">Files</h2>
        <div className="read">
          <table className="method-table">
            <tbody>
              {DATA_FILES.map((f) => (
                <tr key={f.file}>
                  <td style={{ width: 170 }}>
                    <a className="mono" href={`/data/${f.file}`} download>
                      {f.file}
                    </a>
                  </td>
                  <td>
                    <strong>{f.what}.</strong> {f.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ marginTop: 16 }}>
            The raw case files, one JSON file per research batch, are in the <a href={`${REPO_URL}/tree/main/research/cases`} target="_blank" rel="noopener noreferrer">GitHub repository</a>, with the full history of every correction.
          </p>
          <p className="muted">
            Dated copies are also on{' '}
            {DATA_COPIES.map((c, i) => (
              <Fragment key={c.url}>
                {i > 0 && (i === DATA_COPIES.length - 1 ? ' and ' : ', ')}
                <a href={c.url} target="_blank" rel="noopener noreferrer">{c.name}</a>
              </Fragment>
            ))}
            . The files on this page are always the newest.
          </p>
        </div>
      </section>
      <section className="section tint" data-rail="What the labels mean">
        <div className="read">
          <h2 className="h2">What the labels mean</h2>
          <table className="method-table" style={{ marginTop: 16 }}>
            <tbody>
              {(Object.keys(EVIDENCE_META) as Evidence[]).map((ev) => (
                <tr key={ev}>
                  <td className="mono" style={{ width: 170 }}>{ev}</td>
                  <td>
                    <strong>{EVIDENCE_META[ev].label}.</strong> {EVIDENCE_META[ev].explain}
                  </td>
                  <td className="mono">{s.byEvidence[ev] || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="method-table" style={{ marginTop: 24 }}>
            <tbody>
              {(Object.keys(OUTCOME_META) as Outcome[]).map((o) => (
                <tr key={o}>
                  <td className="mono" style={{ width: 170 }}>{o}</td>
                  <td>{OUTCOME_META[o].stamp}</td>
                  <td className="mono">{s.byOutcome[o] || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="section" id="license" data-rail="Using it">
        <div className="read">
          <h2 className="h2">Using it</h2>
          <p style={{ fontSize: 18 }}>
            The data, the text and every page's share card are free to reuse under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>: credit CJP Archive and link to cjparchive.site. The code is MIT-licensed. Cite it as <em>CJP Archive, cjparchive.site</em>, with the date you downloaded it. In a paper or report you can cite the DOI: <a href={DATA_DOI_URL} target="_blank" rel="noopener noreferrer">{DATA_DOI}</a>. The data changes when we correct something, and the commit history on GitHub shows each change. If you find an error, <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">open an issue</a> with the source that shows it.
          </p>
          <p style={{ fontSize: 18 }}>
            A raid followed by a donation is two dated facts, not proof of a bribe. Keep the evidence label and the official response next to any claim you reuse, as the site does. <a href={href.method()}>How we check</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
