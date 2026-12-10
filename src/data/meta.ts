import type { ChapterId, Evidence, Kind, Outcome, SourceType } from '../types/atlas';

export interface ChapterMeta {
  id: ChapterId;
  title: string;
  kicker: string;
  line: string;
}

/** Plain-language "how it works" steps shown at the top of a chapter. */
export const HOW_IT_WORKS: Partial<Record<ChapterId, { steps: string[]; note?: string }>> = {
  'washing-machine': {
    steps: [
      'An opposition leader faces a raid, an FIR, or BJP leaders calling them corrupt in public.',
      'The leader joins the BJP or a BJP ally, often with a ministry, a ticket or a Rajya Sabha seat.',
      'The agency files a closure report, stops pressing the case, or a tribunal releases seized property.',
    ],
    note: 'Not every case went this way, and some courts gave reasons. Each card shows the dates so you can judge the sequence yourself.',
  },
  'bonds-money': {
    steps: [
      'A company buys electoral bonds from SBI. No limit, and the public is not told who bought them.',
      'It hands the bonds to a party, which cashes them within 15 days.',
      'Voters cannot see who paid whom. The government, through SBI, could.',
    ],
    note: 'The Supreme Court struck the scheme down on 15 February 2024 and forced SBI to publish the data. That data is what this chapter uses.',
  },
  'agency-raj': {
    steps: [
      'The ED or CBI opens a case. Under the money-laundering law, bail is very hard to get.',
      'Raids, arrests and months or years in jail follow, long before any trial.',
      'Very few cases reach a verdict. The process itself becomes the punishment.',
    ],
    note: 'Parliament was told in February 2026 that the ED had 8,391 money-laundering cases and convictions in 55.',
  },
  'godi-media': {
    steps: [
      'A channel airs the government’s claim as fact, or a fake that suits the ruling party.',
      'Fact-checkers, courts or the industry regulator show it was false.',
      'The channel rarely corrects it on air. Fines, when they come, are small.',
    ],
  },
  'rigging-referee': {
    steps: [
      'Bodies meant to be neutral, like the Election Commission, governors and Speakers, take decisions.',
      'Those decisions repeatedly favour the ruling party: timing, appointments, rules, recognition of splits.',
      'Courts step in late, if at all, after the result has already changed hands.',
    ],
  },
  cronies: {
    steps: [
      'A business group close to the government wins licences, airports, ports or coal contracts.',
      'Regulators and state lenders go easy when questions are raised.',
      'Investigations abroad move faster than investigations at home.',
    ],
  },
};

// Order = reading order on the home page.
export const CHAPTERS: ChapterMeta[] = [
  { id: 'washing-machine', title: 'The washing machine', kicker: 'Defectors', line: 'Accused of corruption by the BJP. Joined the BJP. Cases went quiet.' },
  { id: 'agency-raj', title: 'Agencies on a leash', kicker: 'ED, CBI, tax raids', line: 'Raids, arrests and years in jail, aimed almost entirely at the opposition. Convictions: barely any.' },
  { id: 'bonds-money', title: 'The money heist', kicker: 'Electoral bonds', line: 'Secret bonds, funds nobody may audit, and donors who paid soon after a raid.' },
  { id: 'deals', title: 'The deals', kicker: 'Party bargains', line: 'Votes in Parliament on one side. Relief in court on the other.' },
  { id: 'cronies', title: 'Friends of the government', kicker: 'Adani and Ambani', line: 'Airports, ports, coal and contracts for the groups that grew with this government.' },
  { id: 'public-loot', title: 'What the auditor found', kicker: 'CAG reports', line: 'The government\'s own auditor counted the waste. Then the reports were shelved.' },
  { id: 'collapse', title: 'Built to fall', kicker: 'Collapses', line: 'Inaugurated for the cameras. Collapsed weeks or months later.' },
  { id: 'rigging-referee', title: 'Rigging the referee', kicker: 'Elections and governors', line: 'The Election Commission, governors and Speakers, bent toward one party.' },
  { id: 'godi-media', title: 'GODI media', kicker: 'TV lies', line: 'Channels that aired fakes, ran the government\'s script, and never paid for it.' },
  { id: 'muzzled', title: 'Muzzled', kicker: 'Press freedom', line: 'Reporters jailed, newsrooms raided, accounts blocked, owners replaced.' },
  { id: 'cover-up', title: 'What they hid', kicker: 'Modi-fied data', line: 'Deaths not counted, surveys junked, growth numbers questioned, Parliament told "no data".' },
  { id: 'fled', title: 'Flew away', kicker: 'Bank frauds', line: 'Big borrowers left the country. Lakhs of crores in loans were written off.' },
  { id: 'state-scams', title: 'In BJP-run states', kicker: 'States', line: 'Scams, paper leaks and fake offices where the BJP ran the government.' },
  { id: 'spy-deals', title: 'Spyware and secret deals', kicker: 'Rafale and Pegasus', line: 'Fighter jets, spyware on phones, and a government that refused to answer.' },
  { id: 'protected', title: 'Protected', kicker: 'Impunity', line: 'When the accused were BJP leaders or allies, the system bent for them.' },
  { id: 'policy-harm', title: 'Decisions that hurt', kicker: 'Policy', line: 'Demonetisation, farm laws, forests handed over. Promises versus records.' },
];

export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c])) as Record<ChapterId, ChapterMeta>;

export const EVIDENCE_META: Record<Evidence, { label: string; short: string; explain: string; rank: number }> = {
  court: { label: 'Court record', short: 'Court', explain: 'A court judgment, order or conviction supports the core claim.', rank: 5 },
  audit: { label: 'Govt audit', short: 'Audit', explain: 'The Comptroller and Auditor General (CAG) or another statutory audit found it.', rank: 4 },
  'official-data': { label: "Govt's own data", short: 'Official', explain: 'Government records, answers in Parliament, or ECI / SBI / RBI data show it.', rank: 3 },
  investigation: { label: 'Investigation', short: 'Reported', explain: 'Documented by named investigative outlets. Not yet tested in court.', rank: 2 },
  allegation: { label: 'Allegation', short: 'Alleged', explain: 'Claimed by a named person or party. Unproven. Read it as a claim.', rank: 1 },
};

export const OUTCOME_META: Record<Outcome, { stamp: string; tone: 'red' | 'ink' | 'green' }> = {
  buried: { stamp: 'Case buried', tone: 'red' },
  rewarded: { stamp: 'Rewarded', tone: 'red' },
  pending: { stamp: 'Still pending', tone: 'ink' },
  'struck-down': { stamp: 'Struck down', tone: 'green' },
  convicted: { stamp: 'Convicted', tone: 'green' },
  ignored: { stamp: 'Ignored', tone: 'red' },
  'punished-messenger': { stamp: 'Messenger punished', tone: 'red' },
  cleared: { stamp: 'Cleared', tone: 'ink' },
  'partial-action': { stamp: 'Partial action', tone: 'ink' },
};

export const KIND_META: Record<Kind, { label: string; group: 'heat' | 'switch' | 'money' | 'relief' | 'record' | 'quiet' }> = {
  probe: { label: 'Probe opened', group: 'heat' },
  raid: { label: 'Raid', group: 'heat' },
  arrest: { label: 'Arrest', group: 'heat' },
  chargesheet: { label: 'Chargesheet', group: 'heat' },
  switch: { label: 'Joined BJP / NDA', group: 'switch' },
  donation: { label: 'Money to BJP', group: 'money' },
  contract: { label: 'Contract / favour', group: 'money' },
  relief: { label: 'Relief', group: 'relief' },
  verdict: { label: 'Court', group: 'record' },
  report: { label: 'Report', group: 'record' },
  denial: { label: 'Denial', group: 'quiet' },
  'cover-up': { label: 'Cover-up', group: 'quiet' },
  law: { label: 'Law changed', group: 'record' },
  statement: { label: 'In their words', group: 'switch' },
  event: { label: 'Event', group: 'quiet' },
};

export const SOURCE_TYPE_LABEL: Record<SourceType, string> = {
  court: 'Court',
  cag: 'CAG audit',
  parliament: 'Parliament',
  govt: 'Govt record',
  investigation: 'Investigation',
  news: 'News report',
  factcheck: 'Fact-check',
  international: 'International',
  video: 'Video',
};

export const PRIMARY_SOURCE_TYPES: SourceType[] = ['court', 'cag', 'parliament', 'govt'];

export const PARTY_LABEL: Record<string, string> = {
  'party-bjp': 'BJP',
  'party-inc': 'Congress',
  'party-rjd': 'RJD',
  'party-jdu': 'JD(U)',
  'party-ncp': 'NCP',
  'party-ncp-sp': 'NCP (SP)',
  'party-shiv-sena': 'Shiv Sena',
  'party-shiv-sena-ubt': 'Shiv Sena (UBT)',
  'party-tmc': 'TMC',
  'party-aap': 'AAP',
  'party-tdp': 'TDP',
  'party-ysrcp': 'YSRCP',
  'party-brs': 'BRS',
  'party-jds': 'JD(S)',
  'party-bsp': 'BSP',
  'party-sp': 'SP',
  'party-dmk': 'DMK',
  'party-aiadmk': 'AIADMK',
  'party-jmm': 'JMM',
  'party-bjd': 'BJD',
  'party-cpim': 'CPI(M)',
};

export const partyLabel = (id?: string) => (id ? PARTY_LABEL[id] || id.replace(/^party-/, '').toUpperCase() : '');
