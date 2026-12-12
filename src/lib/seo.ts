/**
 * Search wording. Section and chapter names on the site are ours ("Built to fall", "Money heist");
 * people search in plain words ("bridge collapse in india list", "electoral bonds party wise").
 * The <title> leads with the plain words; the page's own heading keeps our name.
 * Phrases were picked from Google's autocomplete suggestions for India (December 2026).
 * Keep every phrase true to what the page holds.
 */

/** Chapter <title> lead-ins. */
export const CHAPTER_SEO: Record<string, string> = {
  'washing-machine': 'BJP washing machine: leaders who joined the BJP after corruption cases',
  'agency-raj': 'ED and CBI cases against opposition leaders: arrests, bail and convictions',
  'bonds-money': 'Electoral bonds, PM CARES and party funding',
  deals: 'Party switches and political deals: votes in Parliament, relief in court',
  cronies: 'Adani, Ambani and friends of the government: Hindenburg, SEBI and contracts',
  'public-loot': 'CAG reports on the Modi government: what the auditor found',
  collapse: 'Bridge collapses, leaks and failed projects in India since 2014',
  'rigging-referee': 'Election Commission, voter lists and governors: rigging the referee',
  'godi-media': 'GODI media: false claims and fake news aired on Indian TV',
  muzzled: 'Press freedom in India since 2014: journalists jailed, sites blocked, newsrooms raided',
  'cover-up': 'What the government hid: Covid deaths, Manipur, Pahalgam and missing data',
  fled: 'Bank frauds and fugitives: Nirav Modi, Mehul Choksi and loans written off',
  'state-scams': 'Paper leaks, hooch deaths and scams in BJP-ruled states',
  'spy-deals': 'Rafale deal and Pegasus spyware: what the record shows',
  protected: 'Protected: Bilkis Bano, Unnao, Hathras and cases where the system bent',
  'policy-harm': 'Demonetisation, farm laws and forest rules: promises against the record',
};

/** Plain names for each chart, used as the chart page's heading and <title> lead. */
export const CHART_SEO: Record<string, string> = {
  'bank-writeoffs-by-year': 'Bank loan write-offs in India by year since 2014',
  'fugitives-dues-vs-recovered': 'Fugitive economic offenders and what they owe banks',
  'bharatmala-approved-vs-sanctioned': 'Bharatmala CAG report: cost overruns',
  'dwarka-expressway-cost-per-km': 'Dwarka Expressway cost per km, from the CAG report',
  'rail-safety-fund-railways-share': 'Rail safety fund (RRSK) and the CAG report',
  'beti-bachao-media-spend': 'Beti Bachao Beti Padhao: how much went on publicity',
  'udan-routes-fate': 'UDAN scheme CAG report: routes that never started',
  'covid-official-vs-registry-vs-who': "India's Covid death toll: official count and excess deaths",
  'gujarat-death-certificates-vs-covid': 'Gujarat Covid deaths and death certificates, 2021',
  'sisodia-trial-promise-vs-jail': 'Manish Sisodia: time in jail and the trial promise',
  'probed-firms-bonds-bjp-share': 'Electoral bonds bought by companies facing ED, CBI or tax action',
  'cag-reports-filed-per-year': 'CAG audit reports per year since 2014',
  'gst-cess-collected-vs-transferred': 'GST compensation cess and the CAG finding',
  'exam-leaks-candidates-hit': 'Paper leaks in India: candidates affected',
  'boom-media-misreporting-2023': "Indian news outlets' misreporting: BOOM's 2023 count",
  'gujarat-odf-cag-no-toilet': 'Gujarat open-defecation-free claim and the CAG audit',
  'ed-raids-upa-vs-modi': 'ED raids under UPA and under Modi',
  'pmla-cases-vs-convictions': 'ED convictions under PMLA, 2014 to 2024',
  'ed-politicians-cases-convictions': 'ED cases against politicians and convictions',
  'ed-politicians-opposition-share': 'ED cases against opposition leaders',
  'cbi-opposition-share-upa-vs-nda': 'CBI cases against opposition leaders, UPA and NDA',
  'bonds-by-party-2018-2024': 'Electoral bonds party-wise: how much each party got',
  'trusts-after-bonds-2024-25': 'Electoral trusts after electoral bonds: who got the money',
  'bjp-income-by-year': 'BJP income by year',
  'income-bjp-vs-congress-2024-25': 'BJP and Congress income, 2024-25',
  'ls-2024-spend': 'BJP election spending, Lok Sabha 2024',
  'pm-cares-hoard': 'PM CARES fund balance and spending',
  'rsf-press-freedom-score': "India's World Press Freedom Index score",
  'freedom-house-india-score': "Freedom House India score: from Free to Partly Free",
  'demonetisation-notes-returned': 'Demonetisation: how much of the banned cash came back',
  'cash-in-circulation': 'Cash in circulation in India since demonetisation',
  'cash-to-gdp': 'Cash to GDP ratio in India',
};

/** The plain name of a chart: its search phrase if we wrote one, else its kicker or title. */
export function chartName(c: { id: string; kicker?: string; title: string }): string {
  return CHART_SEO[c.id] || (c.kicker && c.kicker !== 'From the case files' ? c.kicker : c.title);
}
