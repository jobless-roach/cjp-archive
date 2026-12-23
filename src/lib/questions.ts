import { CASE_BY_ID, casesInChapter, CHARTS, derivedCharts, moneyCases, spinCases, washRows } from '../data/atlas';
import { CIRCUS } from '../data/circus';
import { EVIDENCE_META, partyLabel } from '../data/meta';
import type { ChapterId, Chart, Entity, Evidence, Outcome } from '../types/atlas';
import { href } from './router';

/**
 * Short answers to what people type into Google about each section ("electoral bonds party wise",
 * "ed conviction rate", "godi media meaning"). Every number is read from the site's own data, so an
 * answer can never drift from the chart or case it summarises. Shown by <Questions> in the app and
 * written into the static pages by scripts/prerender.mjs.
 */
export interface QA {
  id: string;
  q: string;
  a: string;
  links?: { to: string; text: string }[];
  sources?: { url: string; outlet: string }[];
}

const nf = (n: number) => Math.round(n).toLocaleString('en-IN');
const chart = (id: string): Chart | undefined => CHARTS.find((c) => c.id === id) || derivedCharts().find((c) => c.id === id);
const srcOf = (c?: { sources?: { url: string; outlet?: string; title?: string }[] }, n = 3) =>
  (c?.sources || []).slice(0, n).map((s) => ({ url: s.url, outlet: s.outlet || s.title || new URL(s.url).hostname }));
const caseLink = (id: string, text?: string) => (CASE_BY_ID[id] ? [{ to: href.case(id), text: text || CASE_BY_ID[id].headline }] : []);
const chartLink = (id: string, text: string) => (chart(id) ? [{ to: href.numbers(id), text }] : []);
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** First sentence, without breaking on "Report No. 1" or "Rs. 5". */
const firstSentence = (t: string) => (t.match(/^.*?(?<!\b(?:No|Rs|Dr|Mr|Mrs|St|vs))[.!?](?=\s+[A-Z"'‘“(]|$)/)?.[0] || t).trim();

function washQs(): QA[] {
  const rows = washRows();
  const out: QA[] = [];
  out.push({
    id: 'who-joined',
    q: 'Which leaders joined the BJP after corruption cases?',
    a: `This page tracks ${rows.length} of them, among them ${list(rows.slice(0, 8).map((r) => r.person.name))}. Each row has three dates: when the leader was accused, when they joined the BJP or an ally, and what happened to the case after that.`,
    links: rows.slice(0, 4).map((r) => ({ to: href.case(r.caseFile.id), text: `${r.person.name}: the case file` })),
  });
  const speed = chart('derived-relief-speed');
  if (speed) {
    out.push({
      id: 'relief',
      q: 'How many got relief after switching sides?',
      a: `${speed.title} Relief here means the first good news in a leader's case after the switch: a closure report, a clean chit, released assets or a quashed charge. A switch followed by relief is a sequence of dates. It does not prove a deal, and each case page gives the court's or agency's reasons where there are any.`,
      links: chartLink(speed.id, 'Days from switch to relief: the chart'),
    });
  }
  out.push({
    id: 'what-is',
    q: "What is the 'washing machine' in Indian politics?",
    a: "It is a nickname for a pattern: a politician facing a corruption probe joins the BJP or an ally, and the case slows down, is closed, or ends in relief for them. This page lays the cases out leader by leader, with dates and sources, so you can judge the pattern yourself.",
  });
  return out;
}

function moneyQs(): QA[] {
  const out: QA[] = [];
  const party = chart('bonds-by-party-2018-2024');
  if (party?.rows?.length) {
    const rows = party.rows;
    const total = rows.reduce((a, r) => a + (r.value || 0), 0);
    const [top, ...rest] = [...rows].filter((r) => !/other/i.test(r.label)).sort((a, b) => (b.value || 0) - (a.value || 0));
    out.push({
      id: 'party-wise',
      q: 'How much did each party get from electoral bonds?',
      a: `The ${top.label} cashed Rs ${nf(top.value || 0)} crore from March 2018 to January 2024, ${Math.round(((top.value || 0) / total) * 100)}% of the Rs ${nf(total)} crore all parties cashed. Next came ${list(rest.slice(0, 4).map((r) => `${r.label} (Rs ${nf(r.value || 0)} crore)`))}. These totals are Newslaundry's analysis of the SBI data released on the Supreme Court's orders.`,
      links: chartLink(party.id, 'Electoral bonds party-wise: the chart'),
      sources: srcOf(party),
    });
  }
  const top = CASE_BY_ID['future-gaming-ed-probe-bonds-who-got-what'];
  if (top) {
    out.push({ id: 'top-buyer', q: 'Who bought the most electoral bonds?', a: top.dek, links: caseLink(top.id, 'Future Gaming: the case file'), sources: srcOf(top, 2) });
  }
  const probed = chart('probed-firms-bonds-bjp-share');
  if (probed?.total && probed.part) {
    const paired = moneyCases()
      .filter((c) => c.chapter === 'bonds-money')
      .sort((a, b) => (b.money?.crore || 0) - (a.money?.crore || 0))
      .slice(0, 4);
    out.push({
      id: 'raided',
      q: 'Which companies bought electoral bonds while facing raids?',
      a: `${firstSentence(probed.explain)} Together they bought Rs ${nf(probed.total.value)} crore of bonds, and the BJP encashed Rs ${nf(probed.part.value)} crore of that. The case files below each set out two dated facts, the agency action and the donation. Neither proves a bribe on its own.`,
      links: paired.map((c) => ({ to: href.case(c.id), text: c.headline })),
      sources: srcOf(probed),
    });
  }
  const sc = CASE_BY_ID['sc-strikes-down-electoral-bonds-unanimously'];
  if (sc) out.push({ id: 'struck-down', q: 'Why did the Supreme Court strike down electoral bonds?', a: sc.dek, links: caseLink(sc.id, 'The judgment: case file'), sources: srcOf(sc, 2) });
  return out;
}

/** TV channels by how often they are named in what we documented (circus moments and on-air claims). */
const CHANNELS: [string, RegExp][] = [
  ['Zee News', /zee news/i],
  ['Republic TV and Republic Bharat', /republic/i],
  ['Aaj Tak', /aaj tak/i],
  ['Times Now and Times Now Navbharat', /times now/i],
  ['News18 and its regional channels', /news ?18/i],
  ['India TV', /india tv\b/i],
  ['ABP News', /abp/i],
  ['India Today', /india today/i],
  ['DD News', /\bdd (news|national)/i],
  ['News Nation', /news nation/i],
  ['Sudarshan News', /sudarshan/i],
];

export function channelCounts(): { name: string; n: number }[] {
  const names = [...CIRCUS.map((x) => x.channel || ''), ...spinCases().map((c) => c.mediaSpin?.who || '')];
  return CHANNELS.map(([name, re]) => ({ name, n: names.filter((t) => re.test(t)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
}

function tvQs(): QA[] {
  const out: QA[] = [];
  out.push({
    id: 'meaning',
    q: "What does 'godi media' mean?",
    a: "Godi is Hindi for lap. Godi media is a nickname, popularised by the journalist Ravish Kumar, for TV channels and newspapers seen as sitting in the government's lap: repeating its line and going after its critics. It is an insult, not a formal category. This page does not sort channels into teams. It sets what was said on air against the record.",
    sources: [
      { url: 'https://scroll.in/article/1077310/why-the-rise-of-godi-media-is-a-disaster-for-indian-democracy-and-economic-growth', outlet: 'Scroll' },
      { url: 'https://en.wikipedia.org/wiki/Godi_media', outlet: 'Wikipedia' },
    ],
  });
  const counts = channelCounts();
  const moments = CIRCUS.length + spinCases().length;
  if (counts.length) {
    out.push({
      id: 'channels',
      q: 'Which channels come up most in the record?',
      a: `Across the ${moments} on-air moments on this page, the channels named most often are ${list(counts.slice(0, 6).map((c) => `${c.name} (${c.n})`))}. Some moments name several channels. This counts what we documented, not every broadcast, so it is not a ranking of all channels.`,
    });
  }
  const boom = chart('boom-media-misreporting-2023');
  if (boom) out.push({ id: 'boom', q: 'How often do Indian news outlets get it wrong?', a: `${boom.title} ${boom.explain}`, links: chartLink(boom.id, 'The chart'), sources: srcOf(boom) });
  return out;
}

function numbersQs(): QA[] {
  const out: QA[] = [];
  const pmla = chart('pmla-cases-vs-convictions');
  const pol = chart('ed-politicians-cases-convictions');
  const edCase = CASE_BY_ID['pmla-8391-cases-55-convictions'];
  if (pmla?.total && pmla.part && pol?.total && pol.part) {
    const govt = edCase?.officialLine ? `${firstSentence(edCase.officialLine.text)} ` : '';
    out.push({
      id: 'ed-conviction-rate',
      q: "What is the ED's conviction rate?",
      a: `It depends on what you divide by. ${govt}Against the cases it opens, convictions are rare: Parliament was told of ${nf(pmla.part.value)} convictions in the years when ${nf(pmla.total.value)} money-laundering cases were registered, 2014 to 2024. They are not the same cases, so that is not a rate, but it shows how few cases reach a verdict. Against politicians, the ED registered ${nf(pol.total.value)} cases from April 2015 to February 2025 and won ${nf(pol.part.value)} convictions.`,
      links: [...chartLink(pmla.id, 'PMLA cases and convictions'), ...chartLink(pol.id, 'ED cases against politicians'), ...(edCase ? caseLink(edCase.id, 'The case file') : [])],
      sources: [...srcOf(pmla, 1), ...srcOf(pol, 1)],
    });
  }
  const rsf = CASE_BY_ID['rsf-press-freedom-rank-india-2014-2026'];
  const ranks = [...(rsf?.whatHappened[0]?.text.matchAll(/(\d{4}): (\d+)/g) || [])].map((m) => ({ y: +m[1], r: +m[2] }));
  if (rsf && ranks.length > 3) {
    const best = ranks.reduce((a, b) => (b.r < a.r ? b : a));
    const worst = ranks.reduce((a, b) => (b.r > a.r ? b : a));
    const first = ranks[0];
    const last = ranks[ranks.length - 1];
    out.push({
      id: 'press-freedom-rank',
      q: "How has India's press freedom rank changed since 2014?",
      a: `Reporters Without Borders ranked India ${first.r}th of 180 countries in ${first.y}, before Narendra Modi took office. Its best place since was ${best.r}rd in ${best.y}; its worst was ${worst.r}st in ${worst.y}. In ${last.y} it was ${last.r}th. RSF changed its method in 2022 and advises care when comparing with earlier years.`.replace(/(\d+)(st|nd|rd|th)\b/g, (_, n) => `${n}${ordinal(+n)}`),
      links: [...caseLink(rsf.id, 'Rank by year: the case file'), ...chartLink('rsf-press-freedom-score', 'The score since 2022')],
      sources: srcOf(rsf, 2),
    });
  }
  const wo = chart('bank-writeoffs-by-year');
  if (wo?.points?.length) {
    const sum = wo.points.reduce((a, p) => a + p.y, 0);
    const peak = wo.points.reduce((a, p) => (p.y > a.y ? p : a));
    const fy = (y: number | string) => `${y}-${String(+y + 1).slice(2)}`;
    out.push({
      id: 'write-offs',
      q: 'How much bad debt have Indian banks written off since 2014?',
      a: `Rs ${nf(sum)} crore in the ${wo.points.length} years from ${fy(wo.points[0].x)} to ${fy(wo.points[wo.points.length - 1].x)}, by the finance minister's own figures to the Lok Sabha. The peak was ${fy(peak.x)}, at Rs ${nf(peak.y)} crore in one year. The government says a write-off is not a waiver and banks keep trying to recover the money.`,
      links: chartLink(wo.id, 'Write-offs year by year'),
      sources: srcOf(wo, 2),
    });
  }
  const cag = chart('cag-reports-filed-per-year');
  if (cag) out.push({ id: 'cag-reports', q: 'Are fewer CAG audit reports coming out?', a: `Yes, from 2018. ${cag.title} The count is the highest report number in CAG's own library for each year. ${cag.explain.split(/(?<=\.)\s+(?=[A-Z])/).pop()}`, links: chartLink(cag.id, 'CAG reports, year by year'), sources: srcOf(cag, 2) });
  return out;
}

function ordinal(n: number) {
  const t = n % 100;
  if (t >= 11 && t <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
}

const EVIDENCE_PHRASE: Record<Evidence, string> = {
  court: 'court records',
  audit: 'government audits',
  'official-data': "the government's own data",
  investigation: 'investigative reporting',
  allegation: 'allegations by a named person or party',
};
const OUTCOME_PHRASE: Record<Outcome, string> = {
  pending: 'still pending',
  buried: 'buried',
  ignored: 'ignored',
  rewarded: 'ended with the accused rewarded',
  'punished-messenger': 'ended with the messenger punished',
  'partial-action': 'saw partial action',
  'struck-down': 'struck down by a court',
  convicted: 'ended in a conviction',
  cleared: 'ended with the accused cleared',
};
const tally = <K extends string>(keys: K[], order: K[]) => order.map((k) => [k, keys.filter((x) => x === k).length] as const).filter(([, n]) => n > 0);
const EVIDENCE_ORDER: Evidence[] = ['court', 'audit', 'official-data', 'investigation', 'allegation'];

/** One line on a chapter's evidence, counted from its cases. */
export function chapterTally(id: ChapterId): string {
  const cases = casesInChapter(id);
  const ev = tally(cases.map((c) => c.evidence), EVIDENCE_ORDER);
  return `Of the ${cases.length} cases in this chapter, ${list(ev.map(([k, m]) => `${m} ${m === 1 ? 'rests' : 'rest'} on ${EVIDENCE_PHRASE[k]}`))}.`;
}

const SITE_MYNETA = 'https://www.myneta.info/';

/**
 * Quick answers for a person or organisation page, built from the cases that name them. They state
 * plainly what the count is (case files in this archive) and what it is not (charges or FIRs).
 */
export function personQuestions(e: Entity): QA[] {
  const cases = e.caseIds.map((id) => CASE_BY_ID[id]).filter(Boolean);
  const n = cases.length;
  if (!n) return [];
  const years = cases.map((c) => c.year).filter(Boolean).sort();
  const span = years.length ? (years[0] === years[years.length - 1] ? `in ${years[0]}` : `from ${years[0]} to ${years[years.length - 1]}`) : '';
  const strongest = [...cases].sort((a, b) => (EVIDENCE_META[b.evidence]?.rank || 0) - (EVIDENCE_META[a.evidence]?.rank || 0) || String(b.sortKey).localeCompare(String(a.sortKey)));
  // Headlines can be two sentences ("Court gave bail. CBI arrested him."); join them so a list of them still reads.
  const named = (c: (typeof cases)[number]) => `${c.headline.replace(/\.\s*$/, '').replace(/\.\s+(?=[A-Z])/g, ', then ')} (${c.year})`;
  const isPerson = e.type === 'person';
  const out: QA[] = [];
  out.push({
    id: 'cases',
    q: isPerson ? `What cases is ${e.name} named in?` : `What cases involve ${e.name}?`,
    a: `${e.name} ${isPerson ? 'is named in' : 'turns up in'} ${n} case ${n === 1 ? 'file' : 'files'} in CJP Archive${span ? `, ${span}` : ''}. ${n === 1 ? 'It is' : n <= 3 ? 'They are' : 'The best-documented are'}: ${strongest.slice(0, 3).map(named).join('; ')}${n > 3 ? `; and ${n - 3} more listed on this page` : ''}.`,
    links: strongest.slice(0, 3).map((c) => ({ to: href.case(c.id), text: c.headline })),
  });
  if (n >= 2) {
    const ev = tally(cases.map((c) => c.evidence), EVIDENCE_ORDER);
    out.push({
      id: 'evidence',
      q: `How strong is the evidence in ${isPerson ? 'these' : 'its'} cases?`,
      a: `Of the ${n}, ${list(ev.map(([k, m]) => `${m} ${m === 1 ? 'rests' : 'rest'} on ${EVIDENCE_PHRASE[k]}`))}. Each case file carries one evidence label for its central claim, lists every source, and gives the official response or the accused person's defence.`,
    });
    const oc = tally(cases.map((c) => c.outcome), ['pending', 'buried', 'ignored', 'rewarded', 'punished-messenger', 'partial-action', 'struck-down', 'convicted', 'cleared']);
    out.push({
      id: 'outcome',
      q: `How did the cases end?`,
      a: `As of the latest update: ${list(oc.map(([k, m]) => `${m} ${OUTCOME_PHRASE[k]}`))}. "Buried" means a probe closed or went quiet without a finding; "pending" means it is still before a court or agency.`,
    });
  }
  const hist = e.partyHistory || [];
  if (isPerson && hist.length >= 2) {
    out.push({
      id: 'party',
      q: `Did ${e.name} change parties?`,
      a: `Yes. ${hist.map((p) => `${partyLabel(p.party)} ${String(p.from || '').slice(0, 4)}${p.to ? ` to ${String(p.to).slice(0, 4)}` : ' onwards'}`).join('; ')}. The case files show what happened to any probe before and after the switch.`,
    });
  }
  if (isPerson && (e.party || hist.length)) {
    out.push({
      id: 'not-charges',
      q: `Is this the number of criminal cases against ${e.name}?`,
      a: `No. The ${n} ${n === 1 ? 'case is' : 'cases are'} files in this archive that name ${e.name}, as an accused person, a minister or official in charge, a complainant or a beneficiary. ${n === 1 ? 'It is' : 'They are'} not a list of FIRs or charges. The criminal cases a candidate has to declare are in their election affidavit, which ADR publishes on MyNeta.`,
      sources: [{ url: SITE_MYNETA, outlet: 'MyNeta (ADR): election affidavits' }],
    });
  }
  return out;
}

export function questionsFor(page: 'washing-machine' | 'money' | 'tv' | 'numbers'): QA[] {
  switch (page) {
    case 'washing-machine':
      return washQs();
    case 'money':
      return moneyQs();
    case 'tv':
      return tvQs();
    case 'numbers':
      return numbersQs();
  }
}
