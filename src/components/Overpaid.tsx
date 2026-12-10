import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import raw from '../data/overpaid.json';
import { CASE_BY_ID } from '../data/atlas';
import { fmtDate } from '../lib/format';
import { href } from '../lib/router';

/** The section's street name, like "Washing machine" and "GODI media". Mehenga is Hindi for expensive. */
export const MART = 'Mehenga Mart';

type Cat = 'big' | 'roads' | 'health' | 'covid' | 'small' | 'publicity';
type Ev = 'cag' | 'court' | 'inquiry' | 'govt' | 'rti' | 'investigation' | 'allegation';
type Kind = 'market' | 'median' | 'other-buyer' | 'rate-list' | 'approved' | 'earlier' | 'cost' | 'claim' | 'official';

interface Source {
  outlet: string;
  title: string;
  date: string;
  url: string;
  type: string;
}

interface Overpay {
  id: string;
  cat: Cat;
  date: string;
  where: string;
  item: string;
  unit: string;
  paid: number | null;
  paidText: string;
  benchmark: number | null;
  benchmarkText: string;
  benchmarkKind?: Kind;
  /** true when the benchmark is itself a bulk or tender price, false when it is one unit at a shop */
  benchmarkBulk?: boolean | null;
  paidIncludes?: string;
  quantity?: string;
  scale: 'crore' | 'rupees';
  evidence: Ev;
  disputed: boolean;
  caseId?: string;
  extraCrore?: number;
  headline: string;
  summary: string;
  theirSide: string;
  outcome: string;
  /** A local, regional-language or small outlet that reported it */
  local?: { outlet: string; kind: string };
  sources: Source[];
}

const DATA = raw as Overpay[];

const CATS: Record<Cat, string> = {
  small: 'Small things',
  health: 'Health buying',
  covid: 'Covid buying',
  publicity: 'Shows and publicity',
  roads: 'Roads',
  big: 'Big deals',
};

/** Strength of what the figure rests on. Official findings first. */
const EVIDENCE: Record<Ev, { label: string; official: boolean }> = {
  cag: { label: 'CAG audit', official: true },
  court: { label: 'Court record', official: true },
  inquiry: { label: 'Official inquiry', official: true },
  govt: { label: "Govt's own papers", official: true },
  rti: { label: 'RTI reply', official: true },
  investigation: { label: 'News investigation', official: false },
  allegation: { label: 'Allegation', official: false },
};

/** What the "fair price" on a receipt actually is. Readers asked; each receipt names its kind. */
const KIND: Record<Kind, { label: string; note: string }> = {
  market: {
    label: 'Shop price for one',
    note: 'What one unit cost in the market. A government buying hundreds should pay less than a shop, so the real gap is probably bigger than shown.',
  },
  median: {
    label: 'Median of many buyers',
    note: 'The middle price across many government purchases of the same item. Half of them paid less. Bulk buying is already in it.',
  },
  'other-buyer': {
    label: 'Another buyer or supplier',
    note: 'What another government body or supplier charged for the same item, usually in bulk too. Where the specs differ, the receipt says so.',
  },
  'rate-list': {
    label: "Government's own rate list",
    note: 'The price the government itself fixed for the item. Paying above its own list needs a written reason.',
  },
  approved: {
    label: 'Approved cost',
    note: 'What the project was cleared at before the money went out. Overruns can have reasons; the receipt prints them.',
  },
  earlier: {
    label: 'Earlier estimate or bid',
    note: 'An earlier price for the same job. Costs rise with time and design changes, so read these with the reply.',
  },
  cost: {
    label: "Supplier's own cost",
    note: 'What the seller paid for the goods. Some margin is fair; the receipt shows how much was added on top.',
  },
  claim: {
    label: "One side's estimate",
    note: 'A number from a critic or the opposition, not an audit. These are hatched and marked as allegations.',
  },
  official: {
    label: "Government's own figure",
    note: 'Used when the fight is over how much was spent at all. The paid figure is then the critics\' estimate.',
  },
};

const KIND_ORDER: Kind[] = ['market', 'median', 'other-buyer', 'rate-list', 'cost', 'approved', 'earlier', 'official', 'claim'];

type Sort = 'gap' | 'new' | 'old';
const SORTS: Record<Sort, string> = { gap: 'Biggest gap first', new: 'Newest first', old: 'Oldest first' };

const ratio = (x: Overpay) => (x.paid && x.benchmark ? x.paid / x.benchmark : null);
const fmtX = (r: number) => (r >= 10 ? `${Math.round(r)}×` : `${r.toFixed(1).replace(/\.0$/, '')}×`);
const pad = (n: number) => String(n).padStart(3, '0');
const region = (x: Overpay) => x.where.split(',')[0].trim();

/** Short money for tags: ₹15,490 / ₹8.6 lakh / ₹250.8 cr / ₹2 lakh cr */
function money(v: number, scale: Overpay['scale']) {
  const rs = scale === 'crore' ? v * 1e7 : v;
  const trim = (n: number) => (n >= 100 ? Math.round(n).toLocaleString('en-IN') : n >= 10 ? n.toFixed(1).replace(/\.0$/, '') : n.toFixed(2).replace(/\.?0+$/, ''));
  if (rs >= 1e12) return `₹${trim(rs / 1e12)} lakh cr`;
  if (rs >= 1e7) return `₹${trim(rs / 1e7)} cr`;
  if (rs >= 1e5) return `₹${trim(rs / 1e5)} lakh`;
  return `₹${Math.round(rs).toLocaleString('en-IN')}`;
}

function when(d: string) {
  if (/^\d{4}$/.test(d)) return d;
  return fmtDate(d);
}

const dateKey = (d: string) => (d.length === 4 ? `${d}-06` : d);

/**
 * One block is the fair price. Red blocks are what was paid on top of it.
 * Linear and countable, so 14× really looks ten times worse than 1.4×.
 */
function Blocks({ r, cap = 60 }: { r: number; cap?: number }) {
  const shown = Math.min(r, cap);
  const full = Math.floor(shown);
  const part = shown - full;
  return (
    <span className="mm-blocks" aria-hidden="true">
      {Array.from({ length: full }, (_, i) => (
        <i key={i} className={i === 0 ? 'fair' : undefined} />
      ))}
      {part > 0.04 && <i className="part" style={{ width: `calc(var(--blk) * ${part.toFixed(2)})` }} />}
      {r > cap && <em>+{Math.round(r - cap)}</em>}
    </span>
  );
}

function Receipt({ x, n }: { x: Overpay; n: number }) {
  const r = ratio(x);
  const ev = EVIDENCE[x.evidence];
  const kind = x.benchmarkKind ? KIND[x.benchmarkKind] : null;
  const linked = x.caseId && CASE_BY_ID[x.caseId];
  const shopForOne = x.benchmarkKind === 'market' && x.benchmarkBulk !== true;
  const unit = x.unit !== 'total' && x.unit !== 'extra cost' ? x.unit : '';
  return (
    <article className={`rc${x.disputed ? ' disputed' : ''}`} id={`op-${x.id}`}>
      <div className="rc-paper">
        <header className="rc-top">
          <span className="rc-no">
            No. {pad(n)} · {when(x.date)}
          </span>
          <span className={`rc-stamp${ev.official ? ' official' : ''}`}>
            {ev.label}
            {x.disputed ? ', disputed' : ''}
          </span>
        </header>
        <p className="rc-where">{x.where}</p>
        <h3 className="rc-head">{x.headline}</h3>
        <p className="rc-item">
          {x.item}
          {unit && <span> · {unit}</span>}
          {x.quantity && <span> · {x.quantity}</span>}
        </p>

        <div className="rc-price">
          <div className="paid">
            <span className="rc-k">Paid</span>
            <p>{x.paidText}</p>
          </div>
          <div className="fair">
            <span className="rc-k">{x.disputed && x.evidence === 'allegation' ? 'Compared with' : 'Fair price'}</span>
            <p>{x.benchmarkText}</p>
            {kind && <span className="rc-kind">{kind.label}</span>}
          </div>
        </div>
        {x.paidIncludes && <p className="rc-inc">The price paid included {x.paidIncludes}.</p>}

        <div className="rc-total">
          {r && r > 1 ? (
            <>
              <p>
                <b>{fmtX(r)}</b>
                <span>{x.disputed ? 'the fair price, if the claim holds' : 'the fair price'}</span>
              </p>
              <Blocks r={r} cap={40} />
            </>
          ) : x.extraCrore ? (
            <p>
              <b className="mid">₹{x.extraCrore.toLocaleString('en-IN')} cr</b>
              <span>extra cost</span>
            </p>
          ) : (
            <p>
              <span>No single ratio here. The story below has the gap.</span>
            </p>
          )}
        </div>
        {shopForOne && r && <p className="rc-bulk">Compared with a shop price for one. Bulk buyers usually pay less, so the gap is probably bigger.</p>}

        <p className="rc-sum">{x.summary}</p>
        <dl className="rc-more">
          {x.theirSide && (
            <div>
              <dt>Their side</dt>
              <dd>{x.theirSide}</dd>
            </div>
          )}
          <div>
            <dt>What happened</dt>
            <dd>{x.outcome}</dd>
          </div>
        </dl>

        <footer className="rc-foot">
          {x.local && (
            <p className="rc-local">
              Local reporting: <b>{x.local.outlet}</b>
            </p>
          )}
          <p className="rc-src">
            <span>Sources</span>
            {x.sources.slice(0, 5).map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer" title={`${s.title} (${s.date})`}>
                {s.outlet} <ExternalLink size={11} aria-hidden="true" />
              </a>
            ))}
          </p>
          {linked && (
            <a className="rc-case" href={href.case(x.caseId!)}>
              Read the full case file
            </a>
          )}
          <p className="rc-paidby" aria-hidden="true">
            Paid by: you, the taxpayer
          </p>
        </footer>
      </div>
    </article>
  );
}

/** Every receipt with a paid and a fair price, as countable blocks. */
function MultiplesChart({ onPick }: { onPick: (id: string) => void }) {
  const rows = useMemo(
    () =>
      DATA.map((x) => ({ x, r: ratio(x) }))
        .filter((d): d is { x: Overpay; r: number } => d.r != null && d.r > 1)
        .sort((a, b) => b.r - a.r),
    [],
  );
  return (
    <figure className="mm-chart" data-rail="Times the fair price">
      <figcaption>
        <h2 className="h2">How many times the fair price</h2>
        <p className="mm-key">
          <span>
            <i className="k-fair" /> 1 block = the fair price
          </span>
          <span>
            <i className="k-paid" /> paid on top
          </span>
          <span>
            <i className="k-disp" /> disputed or an allegation
          </span>
        </p>
      </figcaption>
      <ol className="mm-rows">
        {rows.map(({ x, r }, i) => (
          <li key={x.id} className={x.disputed ? 'disputed' : undefined}>
            <button onClick={() => onPick(x.id)} aria-label={`${x.item}: ${fmtX(r)} the fair price. Show the receipt.`}>
              <span className="mm-rank">{i + 1}</span>
              <span className="mm-l">
                <b>{x.item}</b>
                <small>
                  {region(x)} · {x.date.slice(0, 4)} · {EVIDENCE[x.evidence].label}
                </small>
              </span>
              <Blocks r={r} />
              <span className="mm-v">{fmtX(r)}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mm-note">Each ratio is the paid price divided by the fair price, both from the same receipt. Tap a row to read it.</p>
    </figure>
  );
}

/** The front-window price tag: the biggest gap that rests on an official finding. */
function PriceTag({ x, onPick }: { x: Overpay; onPick: (id: string) => void }) {
  const r = ratio(x)!;
  return (
    <button className="mm-tag" onClick={() => onPick(x.id)} aria-label={`${x.item}: paid ${x.paidText}, fair price ${x.benchmarkText}. Show the receipt.`}>
      <span className="mm-tag-in">
        <span className="mm-tag-item">{x.item}</span>
        <span className="mm-tag-was">
          Should cost <s>{money(x.benchmark!, x.scale)}</s>
        </span>
        <span className="mm-tag-now">{money(x.paid!, x.scale)}</span>
        <span className="mm-tag-x">
          {fmtX(r)} the fair price · {EVIDENCE[x.evidence].label}
        </span>
      </span>
    </button>
  );
}

function FairPrice() {
  const counts = DATA.reduce<Partial<Record<Kind, number>>>((a, x) => (x.benchmarkKind ? ((a[x.benchmarkKind] = (a[x.benchmarkKind] || 0) + 1), a) : a), {});
  const kinds = KIND_ORDER.filter((k) => counts[k]);
  return (
    <section className="section mm-fairsec" data-rail="What fair price means">
      <div className="wrap mm-fair">
        <div>
          <h2 className="h2">What "fair price" means here</h2>
          <p className="mm-lede">
            Every receipt compares what was paid with one benchmark, and names it. The benchmarks are not all the same kind, so they do not all cut the same way.
          </p>
          <dl className="mm-kinds">
            {kinds.map((k) => (
              <div key={k}>
                <dt>
                  {KIND[k].label} <small>{counts[k]} {counts[k] === 1 ? 'receipt' : 'receipts'}</small>
                </dt>
                <dd>{KIND[k].note}</dd>
              </div>
            ))}
          </dl>
        </div>
        <aside className="mm-bulk">
          <h3 className="h3">What about bulk buying?</h3>
          <p>
            <b>We do not adjust any number for bulk.</b> Each receipt prints the benchmark its source gave, and says what kind it is.
          </p>
          <p>
            <b>Against a shop price, the real gap is probably bigger.</b> A government buying hundreds of something should pay less than a shop. The finance ministry's own buying manual
            says MRPs "usually include significant margins for distributors, wholesalers and retailers".
          </p>
          <p>
            <b>It can cut the other way.</b> A tender price may also cover delivery, installation, training or a warranty that a shop price does not. When the source says what the price
            covered, the receipt says so.
          </p>
          <p>
            <b>The government's own portal is no guarantee.</b> On GeM, the rules say buyers "may" check that a price is reasonable. The Economic Survey 2021-22 compared 22 items and found
            10 cheaper on GeM than on other sites.
          </p>
          <p>
            A <b>median</b> is the middle price across many buyers: half paid less, half paid more. A few times the median is not proof of a scam, but it is the gap an auditor should ask about.
          </p>
          <p className="mm-cite">
            Sources:{' '}
            <a href="https://old.nitdelhi.ac.in/wp-content/uploads/2024/08/Manual-for-Procurement-of-Goods.pdf" target="_blank" rel="noreferrer">
              Manual for Procurement of Goods, Ministry of Finance, 2022 update (para 2.1.1 and 4.17.5)
            </a>
            ;{' '}
            <a href="https://indiabudget.gov.in/economicsurvey/ebook_es2022/files/basic-html/page99.html" target="_blank" rel="noreferrer">
              Economic Survey 2021-22, p. 73
            </a>
            .
          </p>
        </aside>
      </div>
    </section>
  );
}

function LocalDesk({ onOutlet }: { onOutlet: (o: string) => void }) {
  const outlets = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of DATA) if (x.local) m.set(x.local.outlet, (m.get(x.local.outlet) || 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, []);
  if (!outlets.length) return null;
  const total = outlets.reduce((s, [, c]) => s + c, 0);
  return (
    <section className="section mm-localsec" data-rail="Local reporters">
      <div className="wrap mm-local">
        <div>
          <h2 className="h2">Found by local reporters</h2>
          <p>
            {total} of these receipts rest on reporting by a city paper, a regional-language daily or a small news site. Tap an outlet to see its receipts.
          </p>
        </div>
        <ul className="mm-outlets">
          {outlets.map(([o, c]) => (
            <li key={o}>
              <button onClick={() => onOutlet(o)}>
                {o} <small>{c}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function OverpaidPage({ focus }: { focus?: string }) {
  const [cat, setCat] = useState<Cat | 'all'>((focus as Cat) in CATS ? (focus as Cat) : 'all');
  const [where, setWhere] = useState('all');
  const [sort, setSort] = useState<Sort>('gap');
  const [officialOnly, setOfficialOnly] = useState(false);
  const [outlet, setOutlet] = useState<string | null>(null);

  const counts = useMemo(() => DATA.reduce<Record<string, number>>((a, x) => ((a[x.cat] = (a[x.cat] || 0) + 1), a), {}), []);
  const regions = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of DATA) m.set(region(x), (m.get(region(x)) || 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, []);
  const official = DATA.filter((x) => EVIDENCE[x.evidence].official).length;
  const localCount = DATA.filter((x) => x.local).length;
  const hero = useMemo(() => {
    const withR = DATA.filter((x) => ratio(x) && x.paid && x.benchmark);
    const solid = withR.filter((x) => EVIDENCE[x.evidence].official && !x.disputed);
    const pool = solid.length ? solid : withR;
    return pool.sort((a, b) => ratio(b)! - ratio(a)!)[0];
  }, []);

  const list = DATA.filter(
    (x) =>
      (cat === 'all' || x.cat === cat) &&
      (where === 'all' || region(x) === where) &&
      (!officialOnly || EVIDENCE[x.evidence].official) &&
      (!outlet || x.local?.outlet === outlet),
  ).sort((a, b) =>
    sort === 'gap' ? (ratio(b) || 0) - (ratio(a) || 0) : sort === 'new' ? dateKey(b.date).localeCompare(dateKey(a.date)) : dateKey(a.date).localeCompare(dateKey(b.date)),
  );
  const filtered = cat !== 'all' || where !== 'all' || officialOnly || !!outlet;
  const clear = () => {
    setCat('all');
    setWhere('all');
    setOfficialOnly(false);
    setOutlet(null);
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return null;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: 'smooth' });
    return el;
  };
  const pick = (id: string) => {
    clear();
    window.setTimeout(() => {
      const el = scrollTo(`op-${id}`);
      if (!el) return;
      el.classList.add('flash');
      window.setTimeout(() => el.classList.remove('flash'), 2200);
    }, 50);
  };
  const pickOutlet = (o: string) => {
    clear();
    setOutlet(o);
    window.setTimeout(() => scrollTo('op-list'), 50);
  };

  return (
    <main className="op-page">
      <header className="mm-hero">
        <div className="wrap mm-hero-in">
          <div className="mm-hero-text">
            <span className="kicker">Paid too much</span>
            <h1 className="mm-sign">
              <span className="display">{MART}</span>
              <span className="mm-sign-sub">Open since 2014 · No discounts · The bill goes to you</span>
            </h1>
            <p className="dek">
              <i lang="hi">Mehenga</i> is Hindi for expensive. This is the shop where public money buys a ₹14 tube for ₹943, an 89-paise tablet for ₹24 and a ₹1,990 router for ₹11,398. Those three
              come from an internal inquiry and two CAG audits. Each receipt names what was paid, a fair price, and where both numbers come from.
            </p>
            <ul className="mm-stats">
              <li>
                <b>{DATA.length}</b> receipts
              </li>
              <li>
                <b>{official}</b> rest on an audit, a court, an inquiry, an RTI reply or the government's own papers
              </li>
              {localCount > 0 && (
                <li>
                  <b>{localCount}</b> reported by local outlets
                </li>
              )}
            </ul>
          </div>
          {hero && <PriceTag x={hero} onPick={pick} />}
        </div>
      </header>

      <section className="section mm-chartsec">
        <div className="wrap">
          <MultiplesChart onPick={pick} />
        </div>
      </section>

      <FairPrice />
      <LocalDesk onOutlet={pickOutlet} />

      <section className="section tint" id="op-list">
        <div className="wrap">
          <div className="mm-listhead" data-rail="All receipts">
            <h2 className="h2">Every receipt</h2>
            <p>A green stamp means an audit, a court, an inquiry, an RTI reply or the government's own papers. A grey stamp means a press investigation or an allegation. Every figure links to its source. Found a better number? The record wins; tell us and we will fix it in public.</p>
          </div>
          <div className="mm-controls">
            <div className="mm-chips" role="group" aria-label="Filter by kind of purchase">
              <button className={`cxf${cat === 'all' ? ' on' : ''}`} onClick={() => setCat('all')} aria-pressed={cat === 'all'}>
                All <small>{DATA.length}</small>
              </button>
              {(Object.keys(CATS) as Cat[])
                .filter((k) => counts[k])
                .map((k) => (
                  <button key={k} className={`cxf${cat === k ? ' on' : ''}`} onClick={() => setCat(k)} aria-pressed={cat === k}>
                    {CATS[k]} <small>{counts[k]}</small>
                  </button>
                ))}
            </div>
            <div className="mm-tools">
              <label className="mm-select">
                <span>Where</span>
                <select value={where} onChange={(e) => setWhere(e.target.value)}>
                  <option value="all">Anywhere</option>
                  {regions.map(([r, c]) => (
                    <option key={r} value={r}>
                      {r} ({c})
                    </option>
                  ))}
                </select>
              </label>
              <label className="mm-select">
                <span>Sort</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  {(Object.keys(SORTS) as Sort[]).map((s) => (
                    <option key={s} value={s}>
                      {SORTS[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="cx-check">
                <input type="checkbox" checked={officialOnly} onChange={(e) => setOfficialOnly(e.target.checked)} /> Only official findings
              </label>
            </div>
          </div>
          <p className="mm-count" aria-live="polite">
            {list.length} {list.length === 1 ? 'receipt' : 'receipts'}
            {outlet && <> reported by {outlet}</>}
            {cat !== 'all' && <> in {CATS[cat].toLowerCase()}</>}
            {where !== 'all' && <> from {where}</>}
            {officialOnly && <>, official findings only</>}
            {filtered && (
              <button className="mm-clear" onClick={clear}>
                Clear filters
              </button>
            )}
          </p>
          <div className="rc-wall">
            {list.map((x) => (
              <Receipt key={x.id} x={x} n={DATA.indexOf(x) + 1} />
            ))}
          </div>
          {!list.length && (
            <p className="mm-empty">
              Nothing matches these filters.{' '}
              <button className="mm-clear" onClick={clear}>
                Clear filters
              </button>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
