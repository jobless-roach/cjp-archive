import { ExternalLink } from 'lucide-react';
import { FAIR_TESTS, VERDICT_LABEL, type FairTest } from '../data/fair';
import { PRIMARY_SOURCE_TYPES, SOURCE_TYPE_LABEL } from '../data/meta';
import { fmtDate } from '../lib/format';
import { href } from '../lib/router';
import { ChartCard } from './Charts';
import { SectionHead } from './ui';

export function VerdictTag({ v }: { v: FairTest['verdict'] }) {
  return <span className={`verdict-tag v-${v}`}>{VERDICT_LABEL[v]}</span>;
}

/** One worsening, its innocent explanation, the fairer measure, and the verdict. */
export function FairCard({ t }: { t: FairTest }) {
  return (
    <article className="fair" id={`fair-${t.id}`} data-rail={t.area}>
      <header className="fair-head">
        <span className="kicker">{t.area}</span>
        <VerdictTag v={t.verdict} />
      </header>
      <h2 className="fair-q">{t.question}</h2>
      <div className="fair-grid">
        <div className="fair-text">
          <div className="fair-then-now">
            <div>
              <span className="fig">{t.then.value}</span>
              <span className="lbl">{t.then.label}</span>
            </div>
            <div className="now">
              <span className="fig">{t.now.value}</span>
              <span className="lbl">{t.now.label}</span>
            </div>
          </div>
          <dl className="fair-steps">
            <dt>The innocent explanation</dt>
            <dd>
              {t.defence}
              {t.defenceSource && (
                <>
                  {' '}
                  <a className="src-inline" href={t.defenceSource.url} target="_blank" rel="noreferrer">
                    {t.defenceSource.outlet}
                  </a>
                </>
              )}
            </dd>
            <dt>The fair test</dt>
            <dd>{t.test}</dd>
            <dt>What it shows</dt>
            <dd className="fair-verdict">{t.verdictText}</dd>
            {t.credit && (
              <>
                <dt>What did improve</dt>
                <dd>{t.credit}</dd>
              </>
            )}
          </dl>
          {t.caseId && (
            <a className="text-link" href={href.case(t.caseId)}>
              Read the full case file
            </a>
          )}
        </div>
        <div className="fair-charts">
          {t.charts.map((c) => (
            <ChartCard key={c.id} chart={c} />
          ))}
        </div>
      </div>
      <p className="fair-src">
        Sources:{' '}
        {dedupe(t.sources).map((s, i) => (
          <a key={i} href={s.url} target="_blank" rel="noreferrer">
            {PRIMARY_SOURCE_TYPES.includes(s.type) && <span className="stype primary">{SOURCE_TYPE_LABEL[s.type]}</span>} {s.outlet}
            {s.date ? `, ${fmtDate(s.date)}` : ''}
            <ExternalLink size={11} aria-hidden style={{ marginLeft: 3, verticalAlign: -1 }} />
          </a>
        ))}
      </p>
    </article>
  );
}

function dedupe<T extends { url: string }>(list: T[]): T[] {
  const seen = new Set<string>();
  return list.filter((s) => (seen.has(s.url) ? false : (seen.add(s.url), true)));
}

/** Compact scorecard for the home page. */
export function FairTable() {
  if (!FAIR_TESTS.length) return null;
  return (
    <table className="fair-table">
      <thead>
        <tr>
          <th scope="col">What changed</th>
          <th scope="col" colSpan={2}>
            The numbers
          </th>
          <th scope="col">After the fair test</th>
        </tr>
      </thead>
      <tbody>
        {FAIR_TESTS.map((t) => (
          <tr key={t.id}>
            <th scope="row">
              <a href={`${href.worse()}?t=${t.id}`}>{t.question}</a>
              <span className="area">{t.area}</span>
            </th>
            <td>
              <span className="fig">{t.then.value}</span>
              <span className="lbl">{t.then.label}</span>
            </td>
            <td>
              <span className="fig now">{t.now.value}</span>
              <span className="lbl">{t.now.label}</span>
            </td>
            <td>
              <VerdictTag v={t.verdict} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function WorsePage({ focus }: { focus?: string }) {
  const worse = FAIR_TESTS.filter((t) => t.verdict === 'worse').length;
  const ordered = focus ? [...FAIR_TESTS].sort((a, b) => Number(b.id === focus) - Number(a.id === focus)) : FAIR_TESTS;
  return (
    <main>
      <header className="chap-head">
        <div className="wrap">
          <span className="kicker">The fair test</span>
          <h1 className="display">What got worse</h1>
          <p className="dek" style={{ maxWidth: '60ch' }}>
            Raw numbers can mislead. An economy that grows needs more cash; a bigger country files more cases. So for each thing that got worse, we take the best innocent explanation and test it with a fairer measure.
          </p>
          <p className="fair-count">
            <b>{worse}</b> of {FAIR_TESTS.length} still look worse after the test. The other {FAIR_TESTS.length - worse} are partly explained, and each card says how.
          </p>
        </div>
      </header>
      <section className="section">
        <div className="wrap fair-list">
          {ordered.map((t) => (
            <FairCard key={t.id} t={t} />
          ))}
        </div>
      </section>
      <section className="section tint">
        <div className="wrap">
          <SectionHead title="How the test works">
            We look for the explanation a fair-minded supporter of the government would give, then pick a measure that would show it if it were true: a share of GDP instead of a rupee total, convictions instead of raids, the years before Covid instead of the Covid year. Where the explanation holds, we say so.
          </SectionHead>
        </div>
      </section>
    </main>
  );
}
