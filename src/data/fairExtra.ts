import type { ChartSource } from '../types/atlas';
import type { FairTest } from './fair';

/**
 * Fair tests whose numbers come from research/work/fair/*.json.
 * Each value is copied from the source named beside it; the research file keeps the full trail.
 */

/* ---------------- cash: research/work/fair/cash.json ---------------- */

const RBI_HANDBOOK_2021: ChartSource = {
  outlet: 'RBI Handbook of Statistics',
  title: 'Table 226: Select Monetary Ratios (GDP/C)',
  date: '2021-09-15',
  url: 'https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=20631',
  type: 'govt',
};
const RBI_HANDBOOK_2026: ChartSource = {
  outlet: 'RBI Handbook of Statistics',
  title: 'Table 234: Select Monetary Ratios (GDP/C)',
  date: '2026-07-31',
  url: 'https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=24059',
  type: 'govt',
};
const RBI_AR_2018: ChartSource = {
  outlet: 'RBI Annual Report 2017-18',
  title: 'Chapter VIII, Currency Management',
  date: '2018-08-29',
  url: 'https://rbi.org.in/Scripts/AnnualReportPublications.aspx?Id=1235',
  type: 'govt',
};
const RBI_AR_2024: ChartSource = {
  outlet: 'RBI Annual Report 2023-24',
  title: 'Chapter VIII, Currency Management',
  date: '2024-05-30',
  url: 'https://www.rbi.org.in/Scripts/AnnualReportPublications.aspx?Id=1408',
  type: 'govt',
};
const BT_CIC_FY25: ChartSource = {
  outlet: 'Business Today',
  title: 'Currency in circulation hits Rs 37.2 lakh crore in FY25',
  date: '2025-05-19',
  url: 'https://www.businesstoday.in/amp/magazine/deep-dive/story/cash-in-vogue-currency-in-circulation-hits-rs-372-lakh-crore-in-fy25-vs-rs-145-lakh-crore-in-fy15-476790-2025-05-19',
  type: 'news',
};
const BT_RBI_COVID: ChartSource = {
  outlet: 'Business Today, quoting the RBI Annual Report 2020-21',
  title: 'Notes in circulation go up due to cautionary holding of cash amid COVID-19',
  date: '2021-05-27',
  url: 'https://www.businesstoday.in/latest/economy-politics/story/notes-in-circulation-go-up-due-to-cautionary-holding-of-cash-amid-covid-19-pandemic-rbi-297107-2021-05-27',
  type: 'news',
};
const RBI_PAPER: ChartSource = {
  outlet: 'RBI Occasional Paper',
  title: 'Cash versus Digital Payment Transactions in India: Decoding the Currency Demand Paradox',
  date: '2023-06-23',
  url: 'https://www.rbi.org.in/Scripts/bs_viewcontent.aspx?Id=4344',
  type: 'govt',
};
const UPI_FY25: ChartSource = {
  outlet: 'Angel One, from news reports',
  title: 'UPI dominates digital payments, hits 84% share in FY25',
  date: '2025-10-06',
  url: 'https://www.angelone.in/news/economy/upi-dominates-digital-payments-hits-84-share-in-fy25',
  type: 'news',
};
const FAKE_NOTES: ChartSource = {
  outlet: 'Business Today, citing the RBI annual report',
  title: 'RBI flags 20% jump in fake Rs 500 notes',
  date: '2026-05-29',
  url: 'https://www.businesstoday.in/amp/india/story/rbi-flags-20-jump-in-fake-rs500-notes-years-after-demonetisation-drive-534028-2026-05-29',
  type: 'news',
};

const cash: FairTest = {
  id: 'cash',
  area: 'Note ban and cash',
  question: 'Did the note ban leave India using less cash?',
  headline: 'Cash more than doubled. Measured against the economy, the note ban’s dent was gone within three years.',
  then: { value: '₹16.63', label: 'lakh crore in circulation, March 2016' },
  now: { value: '₹37.20', label: 'lakh crore in circulation, March 2025' },
  defence: 'The economy grew, and a bigger economy uses more cash. The RBI also says people hoarded notes during Covid.',
  defenceSource: BT_RBI_COVID,
  test: 'Measure cash as a share of GDP. If the ban worked, the share should stay below where it was before November 2016.',
  charts: [
    {
      id: 'fair-cash-to-gdp',
      kicker: 'RBI Handbook of Statistics',
      title: 'Cash with the public, as a share of GDP',
      explain: 'Average currency held by the public over each year, divided by GDP. A ratio, so a growing economy alone does not raise it.',
      type: 'line',
      unit: '% of GDP',
      yLabel: '% of GDP',
      points: [
        { x: '2010-11', y: 11.14 },
        { x: '2011-12', y: 11.09 },
        { x: '2012-13', y: 10.92 },
        { x: '2013-14', y: 10.64 },
        { x: '2014-15', y: 10.57 },
        { x: '2015-16', y: 10.71 },
        { x: '2016-17', y: 8.98, note: 'The year of the note ban' },
        { x: '2017-18', y: 9.04 },
        { x: '2018-19', y: 10.07 },
        { x: '2019-20', y: 10.63, note: 'Back to the pre-ban level, before Covid' },
        { x: '2020-21', y: 13.19, note: 'Covid year' },
        { x: '2021-22', y: 12.21 },
        { x: '2022-23', y: 11.61 },
        { x: '2023-24', y: 10.89 },
        { x: '2024-25', y: 10.48 },
        { x: '2025-26', y: 9.77 },
      ],
      marks: [
        { x: '2016-17', label: 'Note ban' },
        { x: '2020-21', label: 'Covid' },
      ],
      sources: [RBI_HANDBOOK_2021, RBI_HANDBOOK_2026],
    },
    {
      id: 'fair-cash-raw',
      kicker: 'RBI annual reports',
      title: 'Currency in circulation at 31 March, in ₹ lakh crore',
      explain: 'Notes and coins. It fell in March 2017, right after the ban, and has climbed every year since.',
      type: 'line',
      unit: '₹ lakh crore',
      yLabel: '₹ lakh crore',
      points: [
        { x: '2013-14', y: 13.0 },
        { x: '2014-15', y: 14.48 },
        { x: '2015-16', y: 16.63 },
        { x: '2016-17', y: 13.35 },
        { x: '2017-18', y: 18.29 },
        { x: '2018-19', y: 21.37 },
        { x: '2019-20', y: 24.47 },
        { x: '2020-21', y: 28.54 },
        { x: '2021-22', y: 31.34 },
        { x: '2022-23', y: 33.78 },
        { x: '2023-24', y: 35.11 },
        { x: '2024-25', y: 37.2 },
      ],
      marks: [{ x: '2016-17', label: 'Note ban' }],
      sources: [RBI_AR_2018, RBI_AR_2024, BT_CIC_FY25],
    },
  ],
  verdict: 'partly',
  verdictText:
    'A bigger economy explains most of the rupee rise. In proportion, cash fell from 10.7% of GDP before the ban to 9.0% the year after, and was back at 10.6% by 2019-20, before Covid. It is 9.8% now, but the share was already drifting down before 2016, so that small fall is hard to credit to the ban.',
  credit:
    'Digital payments took off. UPI moved about ₹261 lakh crore in 2024-25, up from almost nothing in 2016-17 (news reports of NPCI data). Fake notes caught by banks fell from 7.6 lakh in 2016-17 to 2.2 lakh in 2024-25.',
  sources: [RBI_HANDBOOK_2021, RBI_HANDBOOK_2026, RBI_AR_2018, RBI_AR_2024, BT_CIC_FY25, BT_RBI_COVID, RBI_PAPER, UPI_FY25, FAKE_NOTES],
  caseId: 'demonetisation-99-percent-notes-returned',
};

/* ---------------- agencies, banks, bonds: research/work/fair/agencies-banks-bonds.json ---------------- */

const src = (outlet: string, title: string, date: string, url: string, type: ChartSource['type']): ChartSource => ({ outlet, title, date: date || undefined, url, type });

const ED_MERITS = src('Bar and Bench, reporting a Lok Sabha reply', 'ED initiated 6,444 cases since 2014; convictions in 53 of 56 on merits', '2025-12-08', 'https://www.barandbench.com/news/law-policy/ed-initiated-6444-cases-since-2014-secured-convictions-in-53-out-of-56-on-merits-government-to-parliament', 'parliament');
const ED_120 = src('Taxscan, reporting a Lok Sabha reply', '120 convicted in 6,312 ED money-laundering cases, 2014 to 2025', '2025-12-01', 'https://www.taxscan.in/top-stories/120-convicted-in-6312-ed-money-laundering-cases-between-2014-2025-parliament-data-1439888', 'parliament');
const REUTERS_ED = src('Reuters, via Dawn', 'Indian financial crime agency faces accusations of targeting Modi opponents', '2024-03-22', 'https://www.dawn.com/news/1823159', 'international');
const ELEX_2014 = src('Election Commission results, via Wikipedia', '2014 Indian general election results', '2014-05-16', 'https://en.wikipedia.org/wiki/Results_of_the_2014_Indian_general_election', 'international');
const ELEX_2019 = src('Election Commission results, via Wikipedia', '2019 Indian general election results', '2019-05-23', 'https://en.wikipedia.org/wiki/Results_of_the_2019_Indian_general_election', 'international');
const ELEX_2024 = src('Election Commission results, via Wikipedia', '2024 Indian general election', '2024-06-04', 'https://en.wikipedia.org/wiki/2024_Indian_general_election', 'international');
const IE_ART14 = src('The Indian Express analysis, reported by Article 14', 'Court criticism of ED grows', '2025-09-01', 'https://tribe.article-14.com/post/-crossing-all-limits-court-criticism-of-ed-grows-as-supreme-court-reconsiders-sweeping-powers-it-granted-68d363275995e', 'investigation');
const WRITEOFF_10Y = src('Outlook Business, reporting a Lok Sabha reply', 'Banks write off bad loans worth Rs 16.35 lakh crore in last 10 years', '2025-03-17', 'https://www.outlookbusiness.com/news/banks-write-off-bad-loans-worth-rs-1635-lakh-crore-in-last-10-years', 'parliament');
const RECOVERY_14 = src('Outlook Business, reporting a Rajya Sabha reply', 'PSU banks recover 14% of written-off loans in last 5 years', '2023-03-28', 'https://www.outlookbusiness.com/news/psu-banks-recover-14-of-written-off-loans-in-last-5-years-finance-minister-news-274069', 'parliament');
const FM_WRITEOFF = src('Outlook India, reporting the Finance Minister in the Lok Sabha', 'Loans worth Rs 10,09,511 crore written off in last five financial years', '2022-12-19', 'https://www.outlookindia.com/national/loans-worth-rs-10-09-511-written-off-in-last-five-financial-years-sitharaman-news-246216', 'parliament');
const FSR_2015 = src('RBI Financial Stability Report', 'June 2015, Chapter II', '2015-06-25', 'https://www.rbi.org.in/Scripts/PublicationReportDetails.aspx?ID=817', 'govt');
const NPA_2018 = src('The Quint, citing the RBI Trend and Progress report', 'Gross NPAs jump from 9.3% to 11.2% in FY18', '2018-12-29', 'https://www.thequint.com/amp/story/news/business/gross-npas-jump-from-93-to-112-in-fy18-rbi-report', 'news');
const FSR_2023 = src('RBI Financial Stability Report', 'June 2023, Chapter II', '2023-06-28', 'https://www.rbi.org.in/Scripts/PublicationReportDetails.aspx?ID=1238', 'govt');
const RBI_TP_2025 = src('RBI', 'Report on Trend and Progress of Banking in India 2024-25', '2025-12-29', 'https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=61902', 'govt');
const NPA_SPLIT = src('Deccan Chronicle, on the RBI Trend and Progress report', "RBI report card says banks' NPAs at multi-decade lows", '2025-12-29', 'https://www.deccanchronicle.com/business/rbi-report-card-says-banks-npas-at-multi-decade-lows-1927039', 'news');
const FSR_2026 = src('Business Today, on the RBI Financial Stability Report', 'Bank NPAs may edge up to 1.9% by FY28', '2026-06-30', 'https://www.businesstoday.in/latest/corporate/story/bank-npas-may-edge-up-to-1-9-by-fy28-despite-stronger-balance-sheets-rbi-in-financial-stability-report-540134-2026-06-30', 'news');
const BONDS_SBI = src('Scroll, using SBI data', 'Amit Shah cited wrong data to underplay BJP share of electoral bonds', '2024-03-16', 'https://scroll.in/article/1065281/home-minister-amit-shah-cited-wrong-data-to-underplay-bjps-share-of-electoral-bonds', 'news');
const SHAH = src('The News Minute', 'Amit Shah cited wrong data to underplay BJP share of electoral bonds', '2024-03-16', 'https://www.thenewsminute.com/news/hm-amit-shah-cited-wrong-data-to-underplay-bjps-share-of-electoral-bonds', 'news');
const SC_BONDS = src('Supreme Court of India', 'Association for Democratic Reforms v Union of India', '2024-02-15', 'https://indiankanoon.org/doc/121499464/', 'court');
const ADR_FY24 = src('ADR', 'BJP tops income list of national parties for FY 2023-24', '2025-02-18', 'https://www.adrindia.org/content/bjp-tops-income-list-of-national-parties-for-fy-2023-24-with-rs-434047-crore-adr', 'investigation');

/** Extra charts and text for the ED raids test, merged into the atlas-built card in fair.ts. */
export const ED_EXTRA = {
  defence: 'The law was widened, so more cases are expected. And the government says the ED wins almost every case it takes to a verdict: 53 of 56 judgments on merits, a 94.6% conviction rate.',
  defenceSource: ED_MERITS,
  test: 'Count convictions against every case the ED opened, not only the few that reached a verdict.',
  verdictText: 'The 94.6% is correct arithmetic, but it covers 56 cases out of 6,444 investigations: fewer than 1 in 100 has reached a verdict. Against cases registered, convictions are under 2%: 120 of 6,312 by October 2025.',
  merits: {
    id: 'fair-ed-merits',
    kicker: 'Lok Sabha reply, December 2025',
    title: '6,444 investigations since 2014. 56 judgments on merits.',
    explain: 'The 94.6% conviction rate the government cites is 53 of these 56. The rest of the cases are still under investigation or at trial.',
    type: 'meter' as const,
    total: { label: 'Money-laundering investigations since 2014', value: 6444 },
    part: { label: 'Reached a judgment on merits', value: 56 },
    sources: [ED_MERITS],
  },
  sources: [ED_MERITS, ED_120],
};

const edTargets: FairTest = {
  id: 'ed-targets',
  area: 'Enforcement Directorate',
  question: 'Does the ED probe the opposition more than its size explains?',
  headline: 'The opposition holds about a third of Parliament. It made up 95% of the politicians the ED went after.',
  then: { value: '35%', label: 'Opposition share of Lok Sabha seats, 2019' },
  now: { value: '95%', label: 'Opposition share of politicians probed by the ED, 2014 to 2022' },
  defence: 'There are plenty of opposition politicians, so many of the people the ED probes will be from the opposition.',
  test: 'Compare the opposition’s share of the politicians probed with its share of seats in the Lok Sabha.',
  charts: [
    {
      id: 'fair-ed-seat-share',
      kicker: 'Seats against probes',
      title: 'Opposition share of seats, and of politicians the ED probed',
      explain: 'Seat shares count every party outside the NDA. The probe share is from an Indian Express count of 121 prominent politicians; the government publishes no party breakdown.',
      type: 'bars',
      unit: '%',
      rows: [
        { label: 'Lok Sabha seats, 2014', value: 38.1 },
        { label: 'Lok Sabha seats, 2019', value: 35.0 },
        { label: 'Lok Sabha seats, 2024', value: 46.0 },
        { label: 'Politicians probed by the ED, 2014 to 2022', value: 95, highlight: true },
      ],
      sources: [ELEX_2014, ELEX_2019, ELEX_2024, IE_ART14],
    },
  ],
  verdict: 'worse',
  verdictText: 'The opposition held 35% to 46% of Lok Sabha seats over these years but made up 95% of the politicians the ED went after (115 of 121). Reuters, counting separately, found nearly 150 opposition politicians against 4 from the BJP.',
  sources: [IE_ART14, REUTERS_ED, ELEX_2014, ELEX_2019, ELEX_2024],
};

const writeoffs: FairTest = {
  id: 'writeoffs',
  area: 'Banks',
  question: 'Were bad loans fixed, or written off?',
  headline: 'Bad loans fell sharply, but public sector banks recovered only about 14% of what they wrote off.',
  then: { value: '₹58,786 cr', label: 'Loans written off in 2014-15' },
  now: { value: '₹1.70 lakh cr', label: 'Loans written off in 2023-24' },
  defence: 'A write-off is bookkeeping, not a waiver: the borrower still owes the money and banks keep trying to recover it. And bad loans have fallen to a multi-decade low.',
  defenceSource: FM_WRITEOFF,
  test: 'Check how much written-off money came back, and how much of the fall in bad loans came from recovery.',
  charts: [
    {
      id: 'fair-gnpa',
      kicker: 'RBI',
      title: 'Bad loans as a share of all bank loans, March of each year',
      explain: 'Gross non-performing assets of scheduled commercial banks. Years without a checked figure are left out.',
      type: 'bars',
      unit: '%',
      rows: [
        { label: '2015', value: 4.6 },
        { label: '2017', value: 9.3 },
        { label: '2018', value: 11.2, highlight: true },
        { label: '2023', value: 3.9 },
        { label: '2024', value: 2.7 },
        { label: '2025', value: 2.2 },
        { label: '2026', value: 1.8 },
      ],
      sources: [FSR_2015, NPA_2018, FSR_2023, RBI_TP_2025, FSR_2026],
    },
    {
      id: 'fair-writeoff-recovery',
      kicker: 'Rajya Sabha reply, March 2023',
      title: 'Public sector banks got back 14% of what they wrote off',
      explain: 'Five years to March 2022, in ₹ lakh crore. The government has not given a recovery total for the full ten years.',
      type: 'meter',
      unit: 'lakh crore',
      total: { label: 'Written off (₹ lakh crore)', value: 7.34 },
      part: { label: 'Recovered (₹ lakh crore)', value: 1.03 },
      sources: [RECOVERY_14],
    },
  ],
  verdict: 'partly',
  verdictText: 'The defence is partly right: bad loans fell from 11.2% of all loans in 2018 to 1.8% in 2026. But public sector banks recovered only 14% of what they wrote off in the five years to March 2022, and in 2024-25 recoveries and upgrades explained only 43% of the fall in bad loans.',
  credit: 'Bank balance sheets are far healthier than in 2018, and bad loans are at a multi-decade low.',
  sources: [WRITEOFF_10Y, FM_WRITEOFF, RECOVERY_14, NPA_SPLIT, FSR_2015, NPA_2018, FSR_2023, RBI_TP_2025, FSR_2026],
  caseId: 'bank-write-offs-16-lakh-crore-since-2014-recovery',
};

const bonds: FairTest = {
  id: 'bonds',
  area: 'Electoral bonds',
  question: 'Did the BJP get more bond money than its size explains?',
  headline: 'The BJP’s bond share matches its seats, not its votes, and the Supreme Court struck the scheme down.',
  then: { value: '37.4%', label: 'BJP share of the vote, 2019' },
  now: { value: '50%', label: 'BJP share of all bond money, 2018 to 2024' },
  defence: 'The ruling party with the most MPs naturally gets the most donations. Amit Shah made this case in March 2024, using figures that SBI’s data later showed were wrong.',
  defenceSource: SHAH,
  test: 'Set the BJP’s share of bond money against its share of seats and of votes.',
  charts: [
    {
      id: 'fair-bonds-share',
      kicker: 'SBI data and 2019 results',
      title: 'Bond money against the BJP’s size',
      explain: 'The BJP cashed ₹8,252 crore of ₹16,492 crore in bonds between March 2018 and January 2024.',
      type: 'bars',
      unit: '%',
      rows: [
        { label: 'Share of Lok Sabha seats, 2019', value: 55.9 },
        { label: 'Share of bond money', value: 50.0, highlight: true },
        { label: 'Share of the vote, 2019', value: 37.4 },
      ],
      sources: [BONDS_SBI, ELEX_2019],
    },
  ],
  verdict: 'partly',
  verdictText: 'By seats the defence holds: 50% of bond money is a little under the BJP’s 56% of seats. By votes it does not: 1.3 times its 37% share. In February 2024 the Supreme Court held the scheme unconstitutional, and the size of a party does not answer that.',
  sources: [BONDS_SBI, SHAH, ELEX_2019, SC_BONDS, ADR_FY24],
  caseId: 'bjp-half-of-bond-money-pre-2019-buyers-unnamed',
};

/* ---------------- press, audit, Covid: research/work/fair/press-audit-covid.json ---------------- */

const RSF_2026 = src('Reporters Without Borders', 'India country profile', '2026-04-30', 'https://rsf.org/en/country/india', 'international');
const RSF_2022 = src('Reporters Without Borders', 'World Press Freedom Index 2022, India', '', 'https://rsf.org/en/index?year=2022', 'international');
const RSF_2023 = src('Reporters Without Borders', 'World Press Freedom Index 2023, India', '', 'https://rsf.org/en/index?year=2023', 'international');
const RSF_2024 = src('Reporters Without Borders', 'World Press Freedom Index 2024, India', '', 'https://rsf.org/en/index?year=2024', 'international');
const RSF_2021 = src('Reporters Without Borders', 'World Press Freedom Index 2021, India', '', 'https://rsf.org/en/index?year=2021', 'international');
const RSF_2014 = src('Reporters Without Borders', 'World Press Freedom Index 2014, India', '', 'https://rsf.org/en/index?year=2014', 'international');
const RSF_METHOD = src('Reporters Without Borders', 'The 2022 index: a new methodology', '', 'https://rsf.org/en/rsf-s-2022-world-press-freedom-index-new-era-polarisation', 'international');
const THAKUR = src('Outlook, reporting a Rajya Sabha reply', 'Government rejects World Press Freedom Index findings', '2022-07-21', 'https://www.outlookindia.com/national/government-rejects-world-press-freedom-index-findings-says-methodology-questionable-non-transparent--news-210949', 'parliament');
const FH = (edition: number, url: string) => src('Freedom House', `Freedom in the World ${edition}: India`, '', url, 'international');
const FH_2015 = { ...FH(2015, 'https://www.ecoi.net/en/document/296800'), date: '2015-01-28' };
const FH_2021 = FH(2021, 'https://freedomhouse.org/country/india/freedom-world/2021');
const FH_2026 = FH(2026, 'https://freedomhouse.org/country/india/freedom-world/2026');
const VDEM = src('V-Dem Institute', 'Democracy Report 2025', '', 'https://www.v-dem.net/documents/60/V-dem-dr__2025_lowres.pdf', 'international');

const press: FairTest = {
  id: 'press',
  area: 'Press freedom',
  question: 'Did press freedom really fall, or did the measuring change?',
  headline: 'Measured the same way every year, India’s freedom scores have fallen since 2014.',
  then: { value: '78', label: 'Freedom House score out of 100, 2014' },
  now: { value: '62', label: 'Freedom House score out of 100, 2025' },
  defence: 'Reporters Without Borders changed its method in 2022, so old and new ranks cannot be compared. The government calls the index flawed, citing a “very low sample size”.',
  defenceSource: THAKUR,
  test: 'Use measures that do not mix methods: RSF’s score since 2022 only, and Freedom House, which scores India the same way every year.',
  charts: [
    {
      id: 'fair-freedom-house',
      kicker: 'Freedom House, Freedom in the World',
      title: 'India’s freedom score out of 100, by the year it covers',
      explain: 'Political rights plus civil liberties. India moved from Free to Partly Free in the report covering 2020.',
      type: 'line',
      yLabel: 'score out of 100',
      points: [
        { x: 2014, y: 78 },
        { x: 2015, y: 77 },
        { x: 2016, y: 77 },
        { x: 2017, y: 77 },
        { x: 2018, y: 75 },
        { x: 2019, y: 71 },
        { x: 2020, y: 67, note: 'Downgraded to Partly Free' },
        { x: 2021, y: 66 },
        { x: 2022, y: 66 },
        { x: 2023, y: 66 },
        { x: 2024, y: 63 },
        { x: 2025, y: 62 },
      ],
      marks: [{ x: 2020, label: 'Partly Free' }],
      sources: [FH_2015, FH_2021, FH_2026],
    },
    {
      id: 'fair-rsf-score',
      kicker: 'Reporters Without Borders',
      title: 'RSF press freedom score, on its current method only',
      explain: 'Out of 100; higher is freer. RSF says scores before 2022 should not be compared with these.',
      type: 'line',
      yLabel: 'score out of 100',
      points: [
        { x: 2022, y: 41.0 },
        { x: 2023, y: 36.62 },
        { x: 2024, y: 31.28 },
        { x: 2025, y: 32.96 },
        { x: 2026, y: 31.96 },
      ],
      sources: [RSF_2022, RSF_2023, RSF_2024, RSF_2026],
    },
  ],
  verdict: 'worse',
  verdictText: 'The government has a point about the ranks: on RSF’s old method India barely moved, from 140th in 2014 to 142nd in 2021. But on the new method its score fell from 41.0 in 2022 to 32.0 in 2026, Freedom House cut India from 78 to 62 out of 100, and V-Dem has classed it an electoral autocracy since 2017.',
  sources: [RSF_2014, RSF_2021, RSF_2022, RSF_2026, RSF_METHOD, THAKUR, FH_2015, FH_2021, FH_2026, VDEM],
};

const SCROLL_CAG = src('Scroll, count of CAG reports presented in Parliament', 'Analysis of CAG audit reports, 2014 to 2019', '2020-07-19', 'https://amp.scroll.in/article/967903/scroll_in', 'investigation');
const HINDU_CAG = src('Scroll, citing The Hindu', 'Only 18 CAG reports on the Centre tabled in Parliament in 2023', '2023-12-21', 'https://scroll.in/latest/1060938/scroll_in', 'investigation');
const ETV_CAG = src('ETV Bharat, quoting an unnamed CAG source', 'CAG takes a Covid-19 hit: 40-50 audit reports will be delayed', '2020-08-08', 'https://etvbharat.com/english/bharat/bharat-news/cag-takes-a-covid-19-hit-40-50-audit-reports-will-miss-deadlines-will-be-delayed/na20200808195833951', 'news');

const cag: FairTest = {
  id: 'cag-reports',
  area: 'Government audit (CAG)',
  question: 'Did the auditor stop reporting because of Covid?',
  headline: 'Audit reports to Parliament halved two years before Covid, and stayed low after it.',
  then: { value: '37', label: 'CAG reports presented in Parliament a year, 2014 to 2017' },
  now: { value: '18', label: 'CAG reports on the Union government tabled in 2023' },
  defence: 'Covid stopped field audits. A CAG source said in 2020 that 40 to 50 of about 150 reports due that year would slip.',
  defenceSource: ETV_CAG,
  test: 'Look at the years before Covid, and after it. If Covid were the cause, 2018 and 2019 would look like 2014 to 2017, and 2023 would have recovered.',
  charts: [
    {
      id: 'fair-cag-parliament',
      kicker: 'CAG reports presented in Parliament',
      title: 'CAG audit reports presented in Parliament, by year',
      explain: 'No checked count was found for 2020 to 2022. Red years fall after the drop.',
      type: 'bars',
      unit: 'reports',
      rows: [
        { label: '2014', value: 32 },
        { label: '2015', value: 31 },
        { label: '2016', value: 47 },
        { label: '2017', value: 38 },
        { label: '2018', value: 17, highlight: true },
        { label: '2019', value: 21, highlight: true },
        { label: '2023', value: 18, highlight: true },
      ],
      sources: [SCROLL_CAG, HINDU_CAG],
    },
  ],
  verdict: 'worse',
  verdictText: 'Covid did delay audits in 2020. But the fall came first: 37 reports a year in 2014 to 2017, then 17 in 2018 and 21 in 2019, before the pandemic. In 2023, well after it, Parliament got 18.',
  sources: [SCROLL_CAG, HINDU_CAG, ETV_CAG],
  caseId: 'cag-reports-fewer-tabled-auditors-transferred',
};

const WHO_GLOBAL = src('World Health Organization', 'Global excess deaths associated with COVID-19, 2020 and 2021', '2022-05-05', 'https://www.who.int/data/stories/global-excess-deaths-associated-with-COVID-19-january-2020-december-2021', 'international');
const WHO_PR = src('World Health Organization', '14.9 million excess deaths associated with the COVID-19 pandemic', '2022-05-05', 'https://www.who.int/news/item/05-05-2022-14.9-million-excess-deaths-were-associated-with-the-covid-19-pandemic-in-2020-and-2021', 'international');
const MOH = src('Scroll, quoting the Health Ministry', "India's Covid-19 toll could be nearly ten times official figure, says WHO", '2022-05-05', 'https://scroll.in/latest/1023332/scroll_in', 'news');
const FPJ = src('Free Press Journal', 'India strongly objects to WHO claims of 4.7 million Covid deaths', '2022-05-05', 'https://www.freepressjournal.in/amp/india/india-strongly-objects-to-whos-claims-of-47-million-covid-deaths-using-mathematical-models', 'news');
const CRS_2020 = src('Scroll, on Civil Registration System data', 'Death registrations rose by 6.2% in 2020', '2022-05-04', 'https://scroll.in/latest/1023225/scroll_in', 'news');
const TNM_2021 = src('The News Minute, on CRS and MCCD 2021 reports', 'India saw over 20 lakh excess deaths in 2021', '2025-05-10', 'https://www.thenewsminute.com/news/india-saw-over-20-lakh-excess-deaths-in-2021-official-covid-19-toll-was-only-33-lakh', 'news');

const covid: FairTest = {
  id: 'covid',
  area: 'Covid deaths',
  question: 'Did India undercount Covid deaths more than other countries?',
  headline: 'Every country undercounted. India’s gap was more than three times the world’s.',
  then: { value: '4.81 lakh', label: 'Official Covid deaths, 2020 and 2021' },
  now: { value: '47 lakh', label: 'WHO estimate of extra deaths, same years' },
  defence: 'Every country undercounted, and the WHO number is a model, not a count. The Health Ministry said models “should not be used” for India, and registered deaths rose only 6.2% in 2020.',
  defenceSource: MOH,
  test: 'Compare India’s gap with the world’s, and check India’s own death registry for 2021.',
  charts: [
    {
      id: 'fair-covid-ratio',
      kicker: 'WHO estimates, 2020 and 2021',
      title: 'Extra deaths for every Covid death officially reported',
      explain: 'WHO’s central estimate of excess deaths divided by reported Covid deaths. India: 47 lakh against 4.81 lakh. World: 14.91 million against about 5.42 million.',
      type: 'bars',
      unit: 'times',
      rows: [
        { label: 'India', value: 9.8, highlight: true },
        { label: 'World', value: 2.75 },
      ],
      sources: [WHO_GLOBAL, FPJ],
    },
  ],
  verdict: 'worse',
  verdictText: 'India’s estimated extra deaths were about 9.8 times its official toll, against 2.75 times for the world. The ministry is right that 2020 looked near normal. In 2021, registered deaths jumped by about 21 lakh, and the government’s own cause-of-death report counted 4.13 lakh Covid deaths against its 3.3 lakh headline.',
  sources: [WHO_PR, WHO_GLOBAL, MOH, FPJ, CRS_2020, TNM_2021],
  caseId: 'covid-toll-official-vs-who-vs-civil-registry',
};

export const FAIR_EXTRA: FairTest[] = [cash, edTargets, bonds, writeoffs, press, cag, covid];
