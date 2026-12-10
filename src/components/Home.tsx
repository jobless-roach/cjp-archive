import { useMemo } from 'react';
import { Play } from 'lucide-react';
import { ACTIVE_CHAPTERS, atlas, CASES, casesInChapter, moneyCases, spinCases, washRows } from '../data/atlas';
import { FAIR_TESTS } from '../data/fair';
import { PARTS } from '../story/parts';
import { href } from '../lib/router';
import { FairTable } from './Fair';
import { CaseCard, SectionHead } from './ui';
import { TvCard } from './Features';
import { MoneyFlow } from './Flow';
import { WashFunnel, WashSwimlane, washStats } from './WashViz';
import { EndingsByChapter, MostConnected } from './Overview';

export function Home() {
  const wash = useMemo(() => washRows(), []);
  const washSt = useMemo(() => washStats(wash), [wash]);
  const bonds = atlas.charts.find((c) => c.id === 'bonds-by-party-2018-2024');
  const rails = useMemo(() => moneyCases().sort((a, b) => (b.money?.crore || 0) - (a.money?.crore || 0)), []);
  const spins = useMemo(() => spinCases(), []);
  const buried = CASES.filter((c) => ['buried', 'ignored', 'rewarded'].includes(c.outcome)).length;
  const strongest = useMemo(
    () => CASES.filter((c) => c.evidence === 'court' || c.evidence === 'audit').sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 6),
    [],
  );
  const s = atlas.stats;
  const worse = FAIR_TESTS.filter((t) => t.verdict === 'worse').length;

  return (
    <main>
      <a className="story-banner" href={href.story()}>
        <span className="wrap sb-in">
          <span className="sb-play" aria-hidden>
            <Play size={18} fill="currentColor" />
          </span>
          <span className="sb-text">
            <span className="sb-title">Watch the story in 6 minutes</span>
            <span className="sb-sub">Eight short parts, every number linked to its source.</span>
          </span>
          <ol className="sb-parts" aria-label="The eight parts">
            {PARTS.map((p) => (
              <li key={p.n}>
                <b>{String(p.n).padStart(2, '0')}</b>
                {p.title}
              </li>
            ))}
          </ol>
        </span>
      </a>

      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="kicker">Narendra Modi, 2014</div>
            <h1 className="display hero-title">
              “Na khaunga,
              <br />
              na khane <span className="red">dunga.</span>”
            </h1>
            <p className="hero-lede">He promised to end corruption. This site checks that promise against court orders, audits and the government's own data.</p>
            <div className="hero-actions">
              <a className="btn" href={href.worse()}>
                See what got worse
              </a>
              <a className="btn ghost" href={href.all()}>
                Browse all {s.cases} cases
              </a>
            </div>
          </div>
          <div className="hero-stats">
            <a className="stat" href={href.wash()}>
              <span className="stat-num">{wash.length}</span>
              <span className="stat-text">leaders faced a probe or a corruption charge, then joined the BJP or an ally.</span>
            </a>
            <a className="stat" href={href.all()}>
              <span className="stat-num">{buried}</span>
              <span className="stat-text">cases ended with a closure report, a clean chit, a reward or no probe at all.</span>
            </a>
            <a className="stat" href={href.tv()}>
              <span className="stat-num">{spins.length}</span>
              <span className="stat-text">times TV or the BJP IT cell aired a claim the record contradicts.</span>
            </a>
            <a className="stat" href={href.method()}>
              <span className="stat-num">{s.primarySources}</span>
              <span className="stat-text">court orders, audits, Parliament answers and official records cited.</span>
            </a>
          </div>
        </div>
      </section>

      {FAIR_TESTS.length > 0 && (
        <section className="section">
          <div className="wrap">
            <SectionHead
              title="What got worse, and is there an innocent explanation?"
              action={
                <a className="btn ghost" href={href.worse()}>
                  See every test
                </a>
              }
            >
              For each worsening we take the best excuse, then check it with a fairer measure. {worse} of {FAIR_TESTS.length} still look worse. For the rest, the excuse explains part of the change, and we say which part.
            </SectionHead>
            <FairTable />
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <SectionHead
            title="How the cases ended, and who keeps turning up"
            action={
              <a className="btn" href={href.connections()}>
                Open the map of who links to whom
              </a>
            }
          >
            Every case in the file, sorted by chapter and by how it ended. On the right, the names that appear in the most cases. Tap any bar.
          </SectionHead>
          <div className="ov-grid">
            <EndingsByChapter />
            <MostConnected n={10} />
          </div>
        </div>
      </section>

      {wash.length > 0 && (
        <section className="section tint">
          <div className="wrap">
            <SectionHead
              title="The washing machine"
              action={
                <a className="btn ghost" href={href.wash()}>
                  All {wash.length} leaders
                </a>
              }
            >
              Accused of corruption, often by the BJP itself. Then they joined the BJP or an ally, and the case went quiet. Below: the leaders who got relief, each on the same timeline.
            </SectionHead>
            <WashFunnel stats={washSt} />
            <div style={{ marginTop: 32 }}>
              <WashSwimlane rows={wash} limit={10} />
            </div>
          </div>
        </section>
      )}

      {rails.length > 0 && (
        <section className="section">
          <div className="wrap">
            <SectionHead
              title="The money heist"
              action={
                <a className="btn ghost" href={href.money()}>
                  Open the {rails.length} heist files
                </a>
              }
            >
              Half of all electoral bond money went to one party. The heist files lay each company's raids and payments on one timeline. A sequence of dates is not proof of a deal.
            </SectionHead>
            {bonds?.rows && (
              <MoneyFlow
                title="Where ₹16,492 crore of electoral bonds went"
                explain="Bonds cashed between March 2018 and January 2024. Each band is as wide as the money."
                source="All bonds cashed"
                total={bonds.rows.reduce((a, r) => a + (r.value || 0), 0)}
                targets={bonds.rows.map((r) => ({ label: r.label, value: r.value || 0, highlight: r.highlight, note: r.note }))}
                sources={bonds.sources}
              />
            )}
          </div>
        </section>
      )}

      {spins.length > 0 && (
        <section className="section dark">
          <div className="wrap">
            <SectionHead
              title="GODI media"
              action={
                <a className="btn on-dark" href={href.tv()}>
                  All {spins.length} cases
                </a>
              }
            >
              What TV told you on prime time, checked against courts, fact-checkers and the broadcast regulator.
            </SectionHead>
            <div className="tv-grid">
              {spins.slice(0, 2).map((c) => (
                <TvCard key={c.id} c={c} />
              ))}
            </div>
          </div>
        </section>
      )}

      {strongest.length > 0 && (
        <section className="section">
          <div className="wrap">
            <SectionHead
              title="Proven in court or by the auditor"
              action={
                <a className="btn ghost" href={href.method()}>
                  How we label evidence
                </a>
              }
            >
              The cases where a judge or the Comptroller and Auditor General put it on paper.
            </SectionHead>
            <div className="grid">
              {strongest.map((c) => (
                <CaseCard key={c.id} c={c} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section tint">
        <div className="wrap">
          <SectionHead title="Every chapter">Pick a subject. Each chapter opens with its best-documented case.</SectionHead>
          <div className="chapters">
            {ACTIVE_CHAPTERS.map((ch) => (
              <a key={ch.id} className="chap" href={href.chapter(ch.id)}>
                <span className="count">{casesInChapter(ch.id).length}</span>
                <span className="h3">{ch.title}</span>
                <p>{ch.line}</p>
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
