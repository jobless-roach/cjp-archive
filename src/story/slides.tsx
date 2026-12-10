import type { ReactNode } from 'react';
import { atlas, CASES } from '../data/atlas';
import { FAIR_TESTS, type FairTest } from '../data/fair';
import { href } from '../lib/router';
import type { Chart, ChartSource } from '../types/atlas';
import * as F from './formations';
import type { Scene3D, ViewOpts } from './formations';
import { CleanList, CountUp, daysInPower, Drum, Notes, Rails, railRows, Shout, StoryBars, StoryLine, StoryMeter, TvLies, tvCases, Typer, Vault, washStats } from './viz';
import { Receipts, SceneKey, type Receipt } from './keys';

export { PARTS, type Part } from './parts';
import { PARTS } from './parts';

/** Lets a slide's content move the story, e.g. the contents list and the recap cards. */
export interface StoryNav {
  go: (slide: number) => void;
}

export interface SlideSource {
  text: string;
  url?: string;
}

export interface Slide {
  id: string;
  part?: number;
  scene: (o: ViewOpts) => Scene3D | null;
  layout?: 'left' | 'center' | 'wide';
  body: (active: boolean, nav: StoryNav) => ReactNode;
  sources?: SlideSource[];
}

const nf = (n: number) => n.toLocaleString('en-IN');
const chart = F.chart;
const fair = (id: string) => FAIR_TESTS.find((t) => t.id === id);

function src(c?: { sources: ChartSource[] }): SlideSource[] {
  return (c?.sources || []).map((s) => ({ text: `${s.outlet}${s.date ? `, ${s.date.slice(0, 7)}` : ''}`, url: s.url }));
}

const ARCHIVE: SlideSource = { text: `Counted from the ${CASES.length} case files in this archive`, url: href.method() };

/** The innocent explanation next to what the fairer measure shows. */
function FairStrip({ t }: { t?: FairTest }) {
  if (!t) return null;
  return (
    <dl className="st-fair">
      <div className="def">
        <dt>
          <i aria-hidden /> The innocent explanation
        </dt>
        <dd>{t.defence}</dd>
      </div>
      <div className="test">
        <dt>
          <i aria-hidden /> The fair test
        </dt>
        <dd>{t.verdictText}</dd>
      </div>
    </dl>
  );
}

/** Render a fair-test chart in the story's dark style. */
function FairChart({ c, on }: { c: Chart; on: boolean }) {
  if (c.type === 'line' && c.points) {
    const notes = Object.fromEntries((c.marks || []).map((m) => [String(m.x), m.label]));
    return (
      <figure className="st-fig">
        <figcaption>{c.title}</figcaption>
        <StoryLine chart={c} active={on} notes={notes} height={240} />
      </figure>
    );
  }
  const rows = (c.rows || c.parts || []).map((r) => ({ label: r.label, value: r.value || 0, highlight: r.highlight, note: r.note }));
  if (!rows.length) return null;
  return (
    <figure className="st-fig">
      <figcaption>{c.title}</figcaption>
      <StoryBars rows={rows} active={on} unit={c.unit === '%' ? '%' : ''} fmt={c.unit === '%' ? (v) => `${v}%` : undefined} />
    </figure>
  );
}

/** Everything here is read from atlas.json or the fair-test file; a slide whose data is missing drops out. */
export function buildSlides(): Slide[] {
  const s = atlas.stats;
  const raids = chart('ed-raids-upa-vs-modi');
  const pmla = chart('pmla-cases-vs-convictions');
  const pol = chart('ed-politicians-cases-convictions');
  const opp = chart('ed-politicians-opposition-share');
  const cbi = chart('cbi-opposition-share-upa-vs-nda');
  const sisodia = chart('sisodia-trial-promise-vs-jail');
  const bonds = chart('bonds-by-party-2018-2024');
  const probed = chart('probed-firms-bonds-bjp-share');
  const trusts = chart('trusts-after-bonds-2024-25');
  const cares = chart('pm-cares-hoard');
  const demo = chart('demonetisation-notes-returned');
  const writeoffs = chart('bank-writeoffs-by-year');
  const fugitives = chart('fugitives-dues-vs-recovered');
  const boom = chart('boom-media-misreporting-2023');
  const covid = chart('covid-official-vs-registry-vs-who');
  const shahCase = CASES.find((c) => c.id === 'bjp-half-of-bond-money-pre-2019-buyers-unnamed');
  const cashT = fair('cash');

  const wash = washStats();
  const cleanIds = new Set(wash.cleaned.map((c) => c.row.person.id));
  const withinYear = wash.cleaned.filter((c) => c.days <= 365).length;
  const rails = railRows(5);
  const tv = tvCases();
  const noAccount = CASES.filter((c) => F.NO_ACCOUNT.includes(c.outcome)).length;
  const convicted = CASES.filter((c) => c.outcome === 'convicted').length;
  const court = s.byEvidence.court || 0;
  const alleg = s.byEvidence.allegation || 0;
  const days = daysInPower();
  const r0 = raids?.rows?.[0];
  const r1 = raids?.rows?.[1];
  const oppN = opp?.parts?.find((p) => p.highlight)?.value || 0;
  const oppTotal = (opp?.parts || []).reduce((a, p) => a + (p.value || 0), 0);
  const bjpBonds = bonds?.rows?.find((r) => r.highlight)?.value || 0;
  const allBonds = (bonds?.rows || []).reduce((a, r) => a + (r.value || 0), 0);
  const writeoffTotal = (writeoffs?.points || []).reduce((a, p) => a + p.y, 0);
  const kept = demo?.total && demo.part ? Math.round((demo.part.value / demo.total.value) * 1000) : 0;
  const busiest = Object.entries(s.byYear).filter(([y]) => +y >= 2014).sort((a, b) => b[1] - a[1])[0];
  // Filled in once the slide list is final (some slides drop out when their data is missing).
  const firstOf: Record<number, number> = {};
  const indexOf: Record<string, number> = {};
  const raidMult = r0?.before && r0.after ? Math.round(r0.after / r0.before) : 0;
  const covidRows = covid?.rows || [];
  const receipts = (): Receipt[] =>
    [
      raidMult > 0 && { id: 'raids', part: 2, big: `${raidMult}×`, text: `as many ED searches in ${raids?.afterLabel || '2014 to 2024'} as in ${raids?.beforeLabel || 'the decade before'}.` },
      !!pmla?.total && !!pmla.part && { id: 'pmla', part: 2, big: `${nf(pmla.part.value)} of ${nf(pmla.total.value)}`, text: 'money-laundering cases from 2014 to 2024 ended in a conviction.' },
      wash.rows.length > 0 && { id: 'washer', part: 3, big: nf(wash.rows.length), text: `leaders facing a probe or charge joined the BJP or an ally. ${wash.cleaned.length} later got relief.` },
      bjpBonds > 0 && { id: 'bonds', part: 4, big: `₹${nf(bjpBonds)} cr`, text: `in electoral bonds went to the BJP, half of all ₹${nf(Math.round(allBonds))} crore cashed.` },
      !!cares?.total && { id: 'vault', part: 5, big: `₹${nf(cares.total.value)} cr`, text: 'held by PM CARES in 2024-25. The PMO says the fund is outside RTI and CAG audit.' },
      kept > 0 && { id: 'notes', part: 5, big: `${(100 - (demo!.part!.value / demo!.total!.value) * 100).toFixed(1)}%`, text: 'of the notes banned in November 2016 came back to the banks.', tone: 'paper' as const },
      !!boom?.rows?.[0] && { id: 'tv', part: 6, big: String(boom.rows[0].value), text: `times BOOM fact-checked ${boom.rows[0].label.replace(/\s*\(.*\)/, '')} in 2023${boom.rows[0].value === Math.max(...boom.rows.map((r) => r.value || 0)) ? ', the most of any outlet it audited' : ''}.` },
      covidRows.length >= 2 && { id: 'covid', part: 7, big: `${covidRows[1].value} lakh`, text: `extra deaths in India's own death registry. The official Covid toll was ${covidRows[0].value} lakh.` },
      { id: 'score', part: 8, big: nf(noAccount), text: `of the ${nf(s.cases)} files ended with nobody held to account. ${convicted} ended in a conviction.` },
    ]
      .filter((x): x is Exclude<typeof x, false> => !!x && indexOf[x.id] != null)
      .map((x) => ({ part: x.part, partTitle: PARTS[x.part - 1].title, big: x.big, text: x.text, tone: 'tone' in x ? x.tone : 'red', slide: indexOf[x.id] }));

  const slides: (Slide | false)[] = [
    /* ---------------- cold open ---------------- */
    {
      id: 'open',
      scene: F.swirl,
      layout: 'center',
      body: (on, nav) => (
        <div className="st-open">
          <div className="st-kicker">
            <Typer text="26 May 2014. A new government takes the oath." active={on} speed={40} />
          </div>
          <h1 className="st-title">
            <Shout text="CJP Archive" active={on} />
          </h1>
          <p className="st-sub">Twelve years of BJP rule, told with court orders, audits, Parliament answers and the government's own numbers.</p>
          <div className="st-meta-row">
            <span>
              <b>{nf(s.cases)}</b> case files
            </span>
            <span>
              <b>{nf(s.sources)}</b> sources
            </span>
            <span>
              <b>{nf(days)}</b> days in power
            </span>
          </div>
          <nav className="st-toc" aria-label="The eight parts">
            {PARTS.map((p) => (
              <button key={p.n} onClick={() => firstOf[p.n] != null && nav.go(firstOf[p.n])}>
                <b>{String(p.n).padStart(2, '0')}</b>
                <span>{p.title}</span>
              </button>
            ))}
          </nav>
          <p className="st-hint">
            <span className="st-hint-keys" aria-hidden>
              <kbd>←</kbd>
              <kbd>→</kbd>
            </span>
            Use the arrow keys or swipe. Every slide has a Sources button.
          </p>
        </div>
      ),
    },

    /* ---------------- PART 1 ---------------- */
    {
      id: 'promise',
      part: 1,
      scene: F.wall,
      body: (on) => (
        <>
          <div className="st-kicker">Narendra Modi, 2014</div>
          <h2 className="st-h st-quote">
            “Na khaunga,
            <br />
            na khane <em>dunga.</em>”
          </h2>
          <p className="st-p">“I will not take a bribe, and I will not let anyone take one.”</p>
          <p className="st-p dim">
            The wall behind this text is <CountUp to={s.cases} active={on} /> case files from the years that followed. This story walks through them.
          </p>
          <SceneKey unit="one case file in this archive" unitShape="sheet" />
        </>
      ),
      sources: [ARCHIVE],
    },
    {
      id: 'evidence',
      part: 1,
      scene: F.byEvidence,
      body: (on) => (
        <>
          <div className="st-kicker">How strong is the proof?</div>
          <h2 className="st-h">
            <CountUp to={court} active={on} /> files rest on a court record. Only <CountUp to={alleg} active={on} /> are bare allegations, and they are labelled as such.
          </h2>
          <p className="st-p dim">Every file is badged by its strongest source, from a judge's order down to an untested claim.</p>
          <SceneKey
            unit="one case file"
            items={[
              { color: 'green', label: "A judge's order" },
              { color: 'blue', label: 'Government audit or official data' },
              { color: 'paper', label: 'Named news investigation' },
              { color: 'grey', label: 'Untested claim, labelled as one' },
            ]}
          />
        </>
      ),
      sources: [ARCHIVE],
    },

    /* ---------------- PART 2 ---------------- */
    !!r0?.before && !!r0.after && {
      id: 'raids',
      part: 2,
      scene: F.raids,
      body: (on) => (
        <>
          <div className="st-kicker">ED searches, ten years against ten years</div>
          <h2 className="st-h">
            <CountUp to={r0!.before!} active={on} /> raids before 2014. <span className="red"><CountUp to={r0!.after!} active={on} delay={500} dur={2400} /></span> after.
          </h2>
          <p className="st-p dim">
            {Math.round(r0!.after! / r0!.before!)} times as many searches as the decade before.
            {r1?.before && r1.after ? ` Arrests went from ${nf(r1.before)} to ${nf(r1.after)}.` : ''}
          </p>
          <SceneKey
            unit="one ED search"
            items={[
              { color: 'paper', label: raids?.beforeLabel || 'Before 2014' },
              { color: 'red', label: raids?.afterLabel || 'After 2014' },
            ]}
          />
          <FairStrip t={fair('ed-raids')} />
        </>
      ),
      sources: src(raids),
    },
    !!pmla?.total && {
      id: 'pmla',
      part: 2,
      scene: F.convictions,
      body: (on) => (
        <>
          <div className="st-kicker">Money-laundering cases, 2014 to 2024</div>
          <h2 className="st-h">
            <CountUp to={pmla!.total!.value} active={on} /> cases. <span className="red"><CountUp to={pmla!.part!.value} active={on} delay={800} /> convictions.</span>
          </h2>
          <p className="st-p dim">One conviction for every {Math.round(pmla!.total!.value / pmla!.part!.value)} cases. Find the red pillars in the field.</p>
          <SceneKey
            unit="one money-laundering case"
            items={[{ color: 'red', shape: 'pillar', label: 'A case that ended in conviction' }]}
          />
          {pol?.total && pol.part && (
            <div className="st-stat-row">
              <div>
                <b>{pol.total.value}</b>
                <span>ED cases against politicians</span>
              </div>
              <div className="red">
                <b>{pol.part.value}</b>
                <span>convictions</span>
              </div>
              {sisodia?.rows?.[1] && (
                <div>
                  <b>{sisodia.rows[1].value} months</b>
                  <span>Manish Sisodia spent in jail. Trial was promised in {sisodia.rows[0].value}.</span>
                </div>
              )}
            </div>
          )}
        </>
      ),
      sources: [...src(pmla), ...src(pol), ...src(sisodia)],
    },
    oppN > 0 && {
      id: 'targets',
      part: 2,
      scene: F.targets,
      body: (on) => (
        <>
          <div className="st-kicker">Who the ED goes after</div>
          <h2 className="st-h">
            Of {oppTotal} top politicians the ED went after, <span className="red"><CountUp to={oppN} active={on} /></span> were in the opposition.
          </h2>
          <SceneKey
            unit="one politician the ED pursued"
            unitShape="pillar"
            unitColor="red"
            items={[
              { color: 'red', shape: 'pillar', label: `Opposition: ${oppN}` },
              { color: 'paper', shape: 'pillar', label: `BJP or an ally: ${oppTotal - oppN}` },
            ]}
          />
          {fair('ed-targets') ? (
            <FairStrip t={fair('ed-targets')} />
          ) : (
            cbi?.rows && <StoryBars rows={cbi.rows.map((r) => ({ label: r.label, value: r.value || 0, highlight: r.highlight }))} active={on} fmt={(v) => `${v}% opposition`} delay={0.6} />
          )}
        </>
      ),
      sources: [...src(opp), ...src(fair('ed-targets'))],
    },

    /* ---------------- PART 3 ---------------- */
    wash.rows.length > 0 && {
      id: 'washer',
      part: 3,
      scene: (o) => F.drift(o, 'red'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">The washing machine</div>
            <h2 className="st-h">
              <CountUp to={wash.rows.length} active={on} /> leaders faced a probe or a corruption charge, then joined the BJP or an ally.
            </h2>
            <p className="st-p dim">
              {wash.cleaned.length} later got relief: a case closed, withdrawn or decided in their favour. {withinYear} got it within a year of switching.
            </p>
            <CleanList items={wash.cleaned.slice(0, 5)} active={on} />
          </div>
          <Drum rows={wash.rows} cleanIds={cleanIds} active={on} />
        </div>
      ),
      sources: [{ text: 'Dated entries in the washing-machine case files', url: href.wash() }],
    },

    /* ---------------- PART 4 ---------------- */
    bjpBonds > 0 && {
      id: 'bonds',
      part: 4,
      scene: F.bonds,
      body: (on) => (
        <>
          <div className="st-kicker">Electoral bonds, 2018 to 2024</div>
          <h2 className="st-h">
            <span className="red">
              ₹<CountUp to={bjpBonds} active={on} /> crore
            </span>{' '}
            in secret bonds went to one party.
          </h2>
          <p className="st-p dim">
            Half of all ₹{nf(Math.round(allBonds))} crore. The Supreme Court struck the scheme down in February 2024 and ordered the buyers' names made public.
          </p>
          <SceneKey
            unit={`₹${F.BRICK_CRORE} crore of bonds`}
            unitShape="brick"
            items={[
              { color: 'red', shape: 'brick', label: 'Cashed by the BJP' },
              { color: 'paper', shape: 'brick', label: 'Cashed by other parties' },
            ]}
          />
          {fair('bonds') ? (
            <FairStrip t={fair('bonds')} />
          ) : (
            shahCase?.mediaSpin && (
              <div className="st-vs">
                <div>
                  <span className="lbl">Amit Shah, March 2024</span>
                  <q>{shahCase.mediaSpin.claim}</q>
                </div>
                <div className="rec">
                  <span className="lbl">SBI's data</span>
                  <p>{shahCase.mediaSpin.reality.split('. The Lok Sabha')[0]}.</p>
                </div>
              </div>
            )
          )}
        </>
      ),
      sources: [...src(bonds), ...src(fair('bonds'))],
    },
    rails.length > 0 && {
      id: 'rails',
      part: 4,
      scene: (o) => F.drift(o, 'paper'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">Raided, then they paid</div>
            <h2 className="st-h">
              Firms facing the ED, CBI or tax department bought <span className="red">₹{probed?.total ? nf(probed.total.value) : ''} crore</span> of bonds.
            </h2>
            <p className="st-p dim">
              {probed?.part ? `The BJP cashed ₹${nf(probed.part.value)} crore of it. ` : ''}These are the shortest gaps in our files between agency action and payment. Dates show a sequence. They do not prove a deal.
            </p>
          </div>
          <Rails rows={rails} active={on} />
        </div>
      ),
      sources: [...src(probed), { text: 'Dated entries in the money-trail case files', url: href.money() }],
    },
    !!trusts?.parts && {
      id: 'reroute',
      part: 4,
      scene: (o) => F.drift(o, 'paper'),
      layout: 'wide',
      body: (on) => {
        const tot = trusts!.parts!.reduce((a, p) => a + (p.value || 0), 0);
        const bjp = trusts!.parts!.find((p) => p.highlight)!;
        return (
          <div className="st-two">
            <div>
              <div className="st-kicker">After the court struck down the bonds</div>
              <h2 className="st-h">
                The money moved to electoral trusts. <span className="red">{((bjp.value! / tot) * 100).toFixed(1)}%</span> of it went to the BJP.
              </h2>
              <p className="st-p dim">Money from electoral trusts in 2024-25, by the party that received it.</p>
            </div>
            <StoryBars rows={trusts!.parts!.map((p) => ({ label: p.label, value: p.value || 0, highlight: p.highlight }))} active={on} fmt={(v) => `₹${nf(Math.round(v))} crore`} />
          </div>
        );
      },
      sources: src(trusts),
    },

    /* ---------------- PART 5 ---------------- */
    !!cares?.total && {
      id: 'vault',
      part: 5,
      scene: (o) => F.drift(o, 'red'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">PM CARES, 2024-25</div>
            <h2 className="st-h">
              PM CARES held <span className="red">₹<CountUp to={cares!.total!.value} active={on} /> crore</span>. In a year it spent ₹{Math.round(cares!.part!.value * 100)} lakh.
            </h2>
            <p className="st-p dim">
              Spending was {((cares!.part!.value / cares!.total!.value) * 100).toFixed(2)}% of the balance, so the square zooms in to find it. The PMO tells courts the fund is a private trust, outside RTI and CAG audit.
            </p>
          </div>
          <Vault total={cares!.total!.value} spent={cares!.part!.value} active={on} />
        </div>
      ),
      sources: [...src(cares), { text: 'Case file: PM CARES', url: href.case('pm-cares-rs-8452-crore-not-public-authority') }],
    },
    kept > 0 && {
      id: 'notes',
      part: 5,
      scene: (o) => F.drift(o, 'paper'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">The note ban, 8 November 2016</div>
            <h2 className="st-h">
              The ban was meant to trap black money. <span className="red">{(100 - (demo!.part!.value / demo!.total!.value) * 100).toFixed(1)}%</span> of the notes came back.
            </h2>
            <p className="st-p dim">
              ₹{demo!.total!.value} lakh crore was banned overnight. Out of every 1,000 notes, {kept} did not return to the banks.
            </p>
          </div>
          <Notes kept={kept} active={on} />
        </div>
      ),
      sources: src(demo),
    },
    !!cashT && {
      id: 'cash',
      part: 5,
      scene: (o) => F.drift(o, 'paper'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">The note ban, the fair test</div>
            <h2 className="st-h">{cashT!.headline || cashT!.question}</h2>
            <FairStrip t={cashT} />
            {cashT!.credit && <p className="st-p dim st-credit">What did improve: {cashT!.credit}</p>}
          </div>
          <div className="st-stack">
            {cashT!.charts.map((c) => (
              <FairChart key={c.id} c={c} on={on} />
            ))}
          </div>
        </div>
      ),
      sources: src(cashT),
    },
    !!writeoffs?.points && {
      id: 'writeoffs',
      part: 5,
      scene: (o) => F.drift(o, 'paper'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">Bad loans written off, 2014-15 to 2023-24</div>
            <h2 className="st-h">
              Banks wrote off <span className="red">₹{(writeoffTotal / 100000).toFixed(2)} lakh crore</span> in ten years.
            </h2>
            {fair('writeoffs') ? (
              <FairStrip t={fair('writeoffs')} />
            ) : (
              fugitives?.total &&
              fugitives.part && (
                <>
                  <div className="st-mini-h">{fugitives.title}</div>
                  <StoryMeter total={fugitives.total.value} part={fugitives.part.value} active={on} totalLabel={`Owed: ₹${nf(fugitives.total.value)} crore`} partLabel={`Recovered: ₹${nf(fugitives.part.value)} crore`} />
                </>
              )
            )}
          </div>
          <div className="st-stack">
            <StoryLine chart={writeoffs!} active={on} notes={{ '2018': 'Peak' }} />
            {(fair('writeoffs')?.charts || []).slice(0, 1).map((c) => (
              <FairChart key={c.id} c={c} on={on} />
            ))}
          </div>
        </div>
      ),
      sources: [...src(writeoffs), ...src(fair('writeoffs')), ...src(fugitives)],
    },

    /* ---------------- PART 6 ---------------- */
    tv.length > 0 && {
      id: 'tv',
      part: 6,
      scene: (o) => F.drift(o, 'red'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">What TV said, and what the record shows</div>
            <h2 className="st-h">It aired on prime time. Courts and fact-checkers later showed it was false.</h2>
            {boom?.rows && (
              <>
                <div className="st-mini-h">{boom.title}</div>
                <StoryBars rows={boom.rows.map((r) => ({ label: r.label, value: r.value || 0, highlight: r.highlight }))} active={on} fmt={(v) => `${v}`} delay={0.3} />
              </>
            )}
          </div>
          <TvLies cases={tv} active={on} />
        </div>
      ),
      sources: [...tv.slice(0, 3).map((c) => ({ text: c.headline, url: href.case(c.id) })), ...src(boom)],
    },

    /* ---------------- PART 7 ---------------- */
    !!fair('press') && {
      id: 'press',
      part: 7,
      scene: (o) => F.drift(o, 'paper'),
      layout: 'wide',
      body: (on) => (
        <div className="st-two">
          <div>
            <div className="st-kicker">Press and civil freedom</div>
            <h2 className="st-h">{fair('press')!.headline}</h2>
            <FairStrip t={fair('press')} />
          </div>
          <div className="st-stack">
            {fair('press')!.charts.map((c) => (
              <FairChart key={c.id} c={c} on={on} />
            ))}
          </div>
        </div>
      ),
      sources: src(fair('press')),
    },
    !!covid?.rows && {
      id: 'covid',
      part: 7,
      scene: F.covid,
      body: (on) => (
        <>
          <div className="st-kicker">Covid deaths, 2020 and 2021</div>
          <h2 className="st-h">
            Official toll: {covid!.rows![0].value} lakh. India's own death registry: <span className="red"><CountUp to={covid!.rows![1].value || 0} decimals={1} active={on} /> lakh</span> extra deaths.
          </h2>
          <p className="st-p dim">The registry counts deaths from every cause. Extra deaths are how many more people died than in a normal year. The WHO estimate was {covid!.rows![2]?.value} lakh.</p>
          <SceneKey
            unit={`${nf(F.DEATH_UNIT)} deaths`}
            items={[
              { color: 'paper', label: covid!.rows![0].label },
              { color: 'red', label: covid!.rows![1].label },
              ...(covid!.rows![2] ? [{ color: 'grey' as const, label: covid!.rows![2].label }] : []),
            ]}
          />
          <FairStrip t={fair('covid')} />
        </>
      ),
      sources: [...src(covid), ...src(fair('covid'))],
    },

    /* ---------------- PART 8 ---------------- */
    {
      id: 'score',
      part: 8,
      scene: F.byOutcome,
      body: (on) => (
        <>
          <div className="st-kicker">Where the {s.cases} files stand today</div>
          <h2 className="st-h">
            <span className="red">
              <CountUp to={noAccount} active={on} />
            </span>{' '}
            ended with nobody held to account. <span className="green">{convicted}</span> ended in a conviction.
          </h2>
          <SceneKey
            unit="one case file"
            items={[
              { color: 'red', label: 'Closed, ignored, the accused rewarded, or the whistleblower punished' },
              { color: 'green', label: 'A conviction, or a court struck the decision down' },
              { color: 'paper', label: 'Still pending, partial action, or cleared' },
            ]}
          />
        </>
      ),
      sources: [ARCHIVE],
    },
    {
      id: 'years',
      part: 8,
      scene: F.byYear,
      body: () => (
        <>
          <div className="st-kicker">Year by year</div>
          <h2 className="st-h">There are files from every year since 2014. {busiest ? `${busiest[0]} added the most: ${busiest[1]}.` : ''}</h2>
          <p className="st-p dim">Files by the year the case began. This counts what we documented, not every case that happened.</p>
          <SceneKey
            unit="one case file"
            items={[
              { color: 'red', label: 'Ended with nobody held to account' },
              { color: 'paper', label: 'Any other ending so far' },
            ]}
          />
        </>
      ),
      sources: [ARCHIVE],
    },
    {
      id: 'receipts',
      scene: (o) => F.drift(o, 'red'),
      layout: 'wide',
      body: (on, nav) => (
        <div className="st-recap">
          <div className="st-kicker">The receipts, part by part</div>
          <h2 className="st-h">Twelve years in {['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][receipts().length] ?? receipts().length} numbers.</h2>
          <p className="st-p dim">Each figure is from a slide you just saw, with its source there. Pick one to go back.</p>
          <Receipts items={receipts()} active={on} go={nav.go} />
        </div>
      ),
    },
    {
      id: 'explore',
      scene: F.sandbox,
      layout: 'center',
      body: () => (
        <div className="st-end">
          <h2 className="st-h">Every block is a case file. Hover to read one, click to open it.</h2>
          <p className="st-p dim">
            {nf(s.sources)} sources, {nf(s.primarySources)} of them court orders, audits, Parliament answers or official records. If we got something wrong, the source is one click away.
          </p>
          <SceneKey
            unit="one case file; each tower is a chapter"
            items={[
              { color: 'red', label: 'Nobody held to account' },
              { color: 'green', label: 'Rests on a court record' },
              { color: 'blue', label: 'Audit or official data' },
            ]}
          />
          <div className="st-cta">
            <a className="st-btn" href={href.worse()}>
              See what got worse
            </a>
            <a className="st-btn ghost" href={href.home()}>
              Open the archive
            </a>
            <a className="st-btn ghost" href={href.method()}>
              How we check
            </a>
          </div>
        </div>
      ),
    },
  ];
  const out = slides.filter((x): x is Slide => !!x);
  out.forEach((sl, k) => {
    indexOf[sl.id] = k;
    if (sl.part != null && firstOf[sl.part] == null) firstOf[sl.part] = k;
  });
  return out;
}
