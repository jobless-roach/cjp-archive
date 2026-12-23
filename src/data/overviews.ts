import type { ChapterId } from '../types/atlas';

/**
 * The chapter in a few paragraphs: a question people ask, a short answer, then what the case files show together,
 * including the ones that cut the other way. Shown at the top of each chapter (and of the washing machine,
 * electoral bonds and GODI media pages) and written into their static copies.
 *
 * Every figure and date comes from the case file or chart it links to. If you change a case, check the chapter
 * it sits in. Links use the "[words](target)" form of src/lib/richtext.ts; the build fails on a link to a page that
 * does not exist (scripts/prerender.mjs).
 */
export interface Overview {
  q: string;
  a: string;
  paras: string[];
}

export const OVERVIEWS: Record<ChapterId, Overview> = {
  'washing-machine': {
    q: 'What happens to corruption cases when leaders join the BJP?',
    a: 'In most of the cases tracked here, they slowed down, stalled or closed. The Indian Express counted 25 opposition politicians facing central agencies who joined the BJP or its allies between 2014 and April 2024. [In 23 of those cases the probe was closed or stalled](c:indian-express-25-leaders-23-relief).',
    paras: [
      'Many of the names are from Maharashtra. The CBI moved to close the Air India case [eight months after Praful Patel switched sides](c:praful-patel-air-india-cbi-closure-ed-attachment-quashed). A tribunal released properties worth about Rs 1,000 crore [right after Ajit Pawar took oath again in December 2024](c:ajit-pawar-benami-properties-released-after-oath). The ED case against Hasan Mushrif ended in November 2026 [on the agency\'s own closure report](c:hasan-mushrif-ed-sugar-factory-case-closed-2026).',
      'Two chief ministers are in this chapter. A BJP booklet named Himanta Biswa Sarma a prime suspect in the Louis Berger bribery case in 2015. He joined the party a month later, and in May 2026 [the CBI recommended dropping the case](c:himanta-louis-berger-bjp-booklet-to-cm). The BJP [deleted its own copy of the Narada sting video](c:suvendu-narada-clip-deleted-to-cm) when Suvendu Adhikari joined. He became chief minister of West Bengal in May 2026.',
      'Some cases do not fit. A CBI court [convicted Gali Janardhana Reddy](c:gali-janardhana-reddy-krpp-merger-conviction) about a year after he merged his party into the BJP, though his sentence is suspended pending appeal. Courts are [still summoning Naveen Jindal](c:naveen-jindal-coal-accused-bjp-ticket). Chhagan Bhujbal was discharged in the main case against him [nearly two years before he switched](c:chhagan-bhujbal-maharashtra-sadan-ed-case-ends). A switch followed by relief is a sequence of dates. It does not prove a deal.',
    ],
  },
  'agency-raj': {
    q: 'Who does the ED go after, and how often does it win?',
    a: 'Mostly opposition politicians, by press counts, and few of its cases have reached a verdict. The Finance Ministry told Parliament in February 2026 that the ED had recorded 8,391 money-laundering cases and that [courts had decided 58 of them on the merits, with convictions in 55](c:pmla-8391-cases-55-convictions).',
    paras: [
      'The government reads that as a 94.82% conviction rate. It is also a verdict in fewer than one of every hundred cases recorded. Searches grew much faster than verdicts: [84 raids in 2004 to 2014, then 7,264 in 2014 to 2024](c:ed-searches-46-to-2600-a-year), by PTI\'s count of official data. An Indian Express tally to September 2022 found that [115 of 121 prominent politicians probed by the ED were from the opposition](c:ed-politicians-95-percent-opposition). The government says it keeps no party-wise data.',
      'Jail often came long before trial. Manish Sisodia spent [17 months inside](c:sisodia-17-months-jail-trial-promise) and the trial had not begun when he got bail. Arvind Kejriwal got bail from a trial court on 20 June 2024 and was [arrested by the CBI on 26 June](c:kejriwal-bail-20-june-cbi-arrest-26-june). In February 2026 a Delhi court [discharged both men and 21 others](c:delhi-excise-case-23-discharged-2026) in the CBI case. The CBI has challenged that order.',
      'Not every case against an opposition leader has fallen apart. Courts have upheld corruption charges in [Lalu Prasad\'s railway hotels case](c:lalu-irctc-hotels-case-2017-2026), charged 41 people in the [land-for-jobs case](c:lalu-land-for-jobs-cbi-case-2022-2026) and framed charges against [Hemant Soren](c:hemant-soren-ed-arrest-bail-charges). The agencies have been corrected too: in 2023 the Supreme Court held [two extensions given to the ED\'s own director](c:ed-director-sk-mishra-extensions-illegal) illegal.',
    ],
  },
  'bonds-money': {
    q: 'Who got the electoral bond money, and who paid it?',
    a: 'The BJP cashed close to half. Data released on the Supreme Court\'s orders shows it took Rs 6,060.51 crore from April 2019, 47.5% of the total. [Buyers of about Rs 4,002 crore of earlier bonds are still unnamed](c:bjp-half-of-bond-money-pre-2019-buyers-unnamed).',
    paras: [
      'Newslaundry matched the data to agency action and found [36 companies whose purchases coincided with ED, CBI or income tax action](c:raid-then-bond-36-firms-4392-crore). They bought Rs 4,392 crore, and the BJP cashed Rs 1,666 crore of it. Some gaps are short. Rungta Sons was raided on 7 December 2023, bought Rs 50 crore of bonds on 11 January, and [the BJP redeemed them on 19 January](c:shirdi-sai-rungta-raided-december-2023-bonds-january-2024).',
      'The money did not go to one party alone. The biggest buyer, Future Gaming, was under ED investigation, and [most of its money went to the TMC, the DMK and the YSRCP](c:future-gaming-ed-probe-bonds-who-got-what). Haldia Energy gave [Rs 281 crore to the TMC and Rs 81 crore to the BJP](c:haldia-energy-rpsg-cbi-case-bonds-mostly-to-tmc).',
      'The warnings came early. [The RBI objected in writing in January 2017](c:rbi-warned-electoral-bonds-finance-ministry-overruled-2017), and [the Election Commission called the law changes retrograde](c:election-commission-objection-finance-act-2017-money-bill). The Supreme Court [struck the scheme down 5-0 on 15 February 2024](c:sc-strikes-down-electoral-bonds-unanimously), then refused a court-monitored probe that August [as premature](c:sc-refuses-bond-quid-pro-quo-sit-and-aftermath), so no court has tested whether any bond bought a favour. Corporate money has since moved to electoral trusts, which gave the BJP [Rs 3,157 crore in 2024-25, 82.5% of what they paid out](c:trusts-replace-bonds-bjp-rs-3157-crore-2024-25).',
    ],
  },
  deals: {
    q: 'Did parties trade support in Parliament for relief in court?',
    a: 'No record proves it. What this chapter has is timing: parties that moved toward the BJP, and what happened to the cases against their leaders around the same dates. Four of the seven files rest on reporting, and three are allegations.',
    paras: [
      'In 2019 Narendra Modi said Chandrababu Naidu used the Polavaram dam project as an ATM. Naidu\'s party rejoined the NDA in March 2024, and a court later [accepted the closure of the skill-development case against him](c:naidu-polavaram-atm-to-nda-skill-case-closed). Nitish Kumar left the RJD alliance in 2017 weeks after a CBI case on his deputy. After he quit the NDA in 2022, Amit Shah said he would never be let back in. [He was back in January 2024](c:nitish-quit-rjd-cbi-case-shah-never-then-nda-2024).',
      'Jagan Mohan Reddy was arrested by the CBI in 2012 and faces 11 chargesheets, but [no trial had started by August 2024](c:jagan-ysrcp-cbi-cases-no-trial-modi-bills). His party backed the government on the CAA, Article 370 and the farm laws. A Congress MP alleges a link. No record shows one.',
      'In Maharashtra, the Election Commission gave the names and symbols of the Shiv Sena and the NCP [to the factions that allied with the BJP](c:ncp-sena-splits-ed-probes-ec-symbols). In December 2026 a new delimitation package passed [with at least nine opposition and independent MPs recorded as voting for it](c:delimitation-bill-defeated-april-passed-december), less than eight months after an earlier bill fell short.',
    ],
  },
  cronies: {
    q: 'What does the record show about Adani, Ambani and the government?',
    a: 'Rule changes and tenders that worked out in their favour, questions regulators have not settled, and several clean chits. Adani won [all six airports offered in 2019](c:adani-six-airports-2019-finance-ministry-objections) after a finance ministry note suggesting a two-airport cap went undiscussed.',
    paras: [
      'Other decisions followed a similar line. Maharashtra cancelled a Rs 7,200 crore bid to redevelop Dharavi, and [Adani won the retender at Rs 5,069 crore](c:dharavi-seclink-bid-scrapped-adani-retender). The Supreme Court dismissed the first bidder\'s challenge in December 2026. In August 2024 the power ministry changed its export rules in a way that [only Adani\'s Godda plant could use at the time](c:adani-godda-india-changed-power-export-rules).',
      'The investigations at home have mostly ended without a finding against the group. The Supreme Court [refused a separate probe in January 2024](c:hindenburg-supreme-court-no-sit-jan-2024) and left the matter to SEBI. SEBI [closed the Rs 1,282 crore Adicorp case](c:sebi-clears-adani-adicorp-milestone-sept-2025) because the rule it would have broken came later. In the United States, prosecutors alleged [about Rs 2,029 crore in promised bribes](c:adani-us-indictment-solar-bribes-rs-2029-crore), then asked to drop the case. A judge [dismissed the fraud counts in August 2026](c:adani-us-case-dropped-doj-sec-2026), and neither side\'s claims were tested at trial. The group denies wrongdoing throughout.',
      'Closeness has not always meant protection. The government is [claiming USD 2.81 billion from Reliance](c:kg-d6-gas-migration-reliance-ongc-mediation) over gas that migrated from an ONGC block, a dispute now in mediation, and the CBI [booked Anil Ambani in August 2025](c:anil-ambani-group-bank-fraud-ed-cbi) over loans SBI had tagged as fraud. He denies wrongdoing.',
    ],
  },
  'public-loot': {
    q: 'What did the CAG find in the Modi government\'s schemes?',
    a: 'Cost overruns, weak checks and money spent on the wrong things. Reports from August 2023 alone cover Bharatmala, the Dwarka Expressway, Ayushman Bharat, the UDAN flights scheme and Swadesh Darshan. An audit finding is not a finding of theft, and each case file carries the ministry\'s reply where there is one.',
    paras: [
      'On highways, the auditor found [Rs 8,46,588 crore sanctioned for 26,316 km](c:bharatmala-phase1-cost-overruns-escrow-cag) of Bharatmala roads. The Cabinet had cleared Rs 5,35,000 crore for 34,800 km. It put the Dwarka Expressway at about [Rs 250 crore a kilometre against a norm of Rs 18.20 crore](c:dwarka-expressway-rs-250-crore-per-km-cag). The road ministry says that comparison ignores the type of road.',
      'On welfare and transport, [7.5 lakh Ayushman Bharat beneficiaries](c:ayushman-bharat-pmjay-cag-dummy-numbers-dead-patients) were registered on the mobile number 9999999999. Of 774 subsidised flight routes, [403 never started](c:udan-cag-403-of-774-routes-never-started). A rail safety fund paid for [crockery, furniture and foot massagers](c:rail-safety-fund-foot-massagers-cag-2022) while the railways put in far less of their own share than promised.',
      'Fewer of these reports now reach Parliament. The average was about 40 a year in 2014 to 2018 and 22 a year in 2019 to 2023, and [three senior audit officers were transferred](c:cag-reports-fewer-tabled-auditors-transferred) weeks after the August 2023 reports. Publicity did better. The Centre told the Lok Sabha it spent [Rs 5,987 crore on advertising in eleven years](c:govt-ad-spend-rs-6491-crore-since-2014), and a panel led by a BJP MP found that [78.91% of Beti Bachao Beti Padhao money released to states](c:beti-bachao-beti-padhao-79-percent-funds-media) in 2016-19 went on media.',
    ],
  },
  collapse: {
    q: 'Which bridges, roofs and statues fell, and who was held responsible?',
    a: 'This chapter follows twelve failures between 2022 and 2025. The deadliest was the Morbi footbridge in Gujarat, [where 135 people died](c:morbi-bridge-collapse-oreva-no-tender). The response was often to suspend engineers, or to arrest a contractor.',
    paras: [
      'Morbi had warning signs on paper. A clock-maker got a 15-year contract without bids, reopened the bridge without a fitness certificate, and it fell four days later. In Pune district, the Kundmala bridge [had already been declared unsafe](c:kundmala-bridge-pune-declared-unsafe-collapse-2025) when it fell and killed four. In Bihar, [ten bridges fell in two weeks](c:bihar-bridge-collapses-aguwani-ghat-and-2024-spate) in 2024 and the state suspended 15 engineers. When the Gambhira bridge broke in Gujarat in July 2025, killing 22, [four engineers were suspended](c:gambhira-bridge-collapse-vadodara-2025).',
      'Some of the structures were new. The Shivaji statue at Sindhudurg, unveiled by the Prime Minister in December 2023, [collapsed nine months later](c:sindhudurg-shivaji-statue-collapse-modi-unveiled). The canopy at Jabalpur\'s new airport terminal [tore in rain within four months of him opening it](c:airport-canopies-fall-delhi-t1-jabalpur-rajkot-2024). The roof that killed one person at Delhi\'s Terminal 1 the next day was older: it dated from 2008-09.',
      'Accountability is the thin part. A government panel blamed the road agency and the builder for the [Silkyara tunnel collapse](c:silkyara-tunnel-collapse-navayuga-41-trapped) that trapped 41 workers, and no FIR was reported. An inquiry into the Mumbai hoarding that killed 17 [recommended FIRs against police and civic officials](c:ghatkopar-hoarding-criminal-conspiracy-inquiry-2026) in March 2026, almost two years later.',
    ],
  },
  'rigging-referee': {
    q: 'What have courts said about governors and the Election Commission?',
    a: 'Courts have ruled against the Centre or its governors several times, sometimes too late to change who held power. In 2023 the Supreme Court said Maharashtra\'s governor [had no objective basis to call the 2022 floor test](c:maharashtra-2022-governor-floor-test-shinde), but could not restore the government that fell.',
    paras: [
      'In 2016 courts [undid President\'s rule in Uttarakhand and restored the earlier position in Arunachal Pradesh](c:arunachal-uttarakhand-2016-president-rule-reversed-by-courts). In 2024 the Supreme Court counted eight ballots that a presiding officer had invalidated and [changed the winner of the Chandigarh mayor\'s election](c:chandigarh-mayor-poll-ballots-defaced-supreme-court). In April 2025 it held that Tamil Nadu\'s governor [acted illegally by sitting on bills](c:governors-sat-on-bills-tamil-nadu-punjab-kerala). Seven months later another bench said [courts cannot set deadlines for governors](c:supreme-court-opinion-nov-2025-no-deadlines-for-governors).',
      'The way election commissioners are chosen changed as well. The Court put the Chief Justice on the selection panel in March 2023. Parliament\'s law, in force from January 2024, [gave that seat to a Cabinet minister](c:cec-appointment-act-2023-chief-justice-removed-from-panel). Arun Goel was [shortlisted, approved and appointed in a single day](c:arun-goel-appointed-in-one-day-then-resigned) while the Court was hearing the question.',
      'On voter lists the record is mixed. Bihar\'s 2025 revision left about 65 lakh names out of the draft. The Supreme Court ordered the deletions published and later [upheld the exercise](c:bihar-sir-2025-65-lakh-names-supreme-court). Rahul Gandhi\'s claim of about one lakh stolen votes in a Bengaluru segment [is an allegation](c:mahadevapura-voter-roll-allegation-and-ec-reply-2025), which the Commission calls misleading. In Aland, police [chargesheeted a former BJP MLA](c:aland-voter-deletion-attempt-chargesheet-ex-bjp-mla) over attempts to delete voters. He denies it.',
    ],
  },
  'godi-media': {
    q: 'What has Indian TV news got wrong, and did anyone pay for it?',
    a: 'Fake footage, misquotes and communal claims, and rarely a penalty. The broadcasters\' own regulator took 11 months to rule on an Aaj Tak show about Muslim areas, then [warned the channel and ordered the video taken down](c:nbdsa-aaj-tak-nalanda-muslim-bharat-ticker). There was no fine.',
    paras: [
      'Operation Sindoor in May 2025 has the clearest examples. Five channels told viewers the Navy had attacked Karachi port, which [said it was running normally](c:op-sindoor-karachi-port-destroyed-tv-fiction). Aaj Tak and ABP News aired [2023 footage from Gaza](c:op-sindoor-gaza-footage-islamabad-claims) as strikes on Pakistan. Zee News and News18 called a teacher killed by shelling in Poonch a terrorist, and [a magistrate ordered an FIR against both](c:poonch-court-fir-zee-news18-teacher-called-terrorist).',
      'Courts have criticised channels more often than they have punished them. The Bombay High Court called some Republic and Times Now coverage of Sushant Singh Rajput\'s death [prima facie contemptuous and took no action](c:ssr-media-trial-bombay-hc-republic-times-now). The Supreme Court did step in to stop the rest of [Sudarshan News\'s "UPSC Jihad" series](c:sudarshan-news-upsc-jihad-supreme-court-stay).',
      'How often does it happen? BOOM counted [77 false or misleading reports by Indian outlets in 2023](c:boom-2023-media-misreporting-audit-pentagon-blast), led by the News18 group with 21. Some claims in this chapter are disputed: Zee stands by its [2016 JNU footage](c:zee-news-jnu-2016-videos-producer-quit-delhi-probe), and the outlets named in [Cobrapost\'s sting](c:cobrapost-operation-136-media-hindutva-sting) denied it or called the tapes doctored.',
    ],
  },
  muzzled: {
    q: 'How free is the press in India since 2014?',
    a: 'Less free by the best-known measure. Reporters Without Borders ranked India [140th of 180 countries in 2014, 161st in 2023 and 157th in 2026](c:rsf-press-freedom-rank-india-2014-2026). The government calls the index flawed. The case files show how the pressure works: arrests, raids, blocking orders and advertising money.',
    paras: [
      'Several arrests did not survive in court, but the months in jail did. The Supreme Court held the arrest of [NewsClick\'s founder](c:newsclick-purkayastha-uapa-arrest-struck-down) illegal. [Siddique Kappan](c:siddique-kappan-hathras-journalist-jailed-uapa) was stopped on his way to Hathras in October 2020 and left jail in February 2023. A court quashed the detention of Kashmir journalist [Majid Hyderi](c:majid-hyderi-psa-detention-quashed-2025) after 17 months, calling the grounds vague.',
      'Raids have followed critical coverage. Tax teams went to [Dainik Bhaskar](c:bhaskar-newslaundry-newsclick-tax-raids-2021) in July 2021 after its reports on undercounted Covid deaths, and to [the BBC](c:bbc-documentary-blocked-then-tax-survey-2023) weeks after the government blocked its film on Narendra Modi. No court or agency has linked the BBC survey to the film. Online, X said it was told to block [more than 8,000 accounts](c:x-twitter-blocking-orders-farm-protest-to-8000-accounts-2025) in May 2025.',
      'Courts have pushed back on the rules too. A 2023 change that let a government unit label news about the government as fake was [held unconstitutional by a Bombay High Court judge](c:fact-check-unit-struck-down-broadcast-bill-withdrawn-2024) asked to break a tie in 2024. Ownership is another part of the story: by the end of 2022 [the Adani Group held about 64.7% of NDTV](c:adani-ndtv-takeover-ravish-kumar-exit-reliance-jiostar), and its founders had left the board.',
    ],
  },
  'cover-up': {
    q: 'What data has the government delayed, dropped or disputed?',
    a: 'A jobs survey [held back until after the 2019 election](c:plfs-2017-18-jobs-report-withheld-until-after-2019-election), a spending survey [that was never released](c:nso-consumer-expenditure-survey-2017-18-scrapped), and the 2021 census, [now set for 2027](c:census-2021-not-held-welfare-lists-frozen-on-2011-data). On migrant workers, farmers and bodies in the Ganga, ministers [told Parliament they had no data](c:no-data-answers-migrants-farmers-ganga-bodies).',
    paras: [
      'Covid deaths are the largest gap. The official toll for 2021 was about 3.3 lakh. The government\'s own registry later showed [21 lakh more deaths in 2021 than in 2020](c:covid-toll-official-vs-who-vs-civil-registry), from all causes. Gujarat issued [1.23 lakh death certificates in 71 days](c:gujarat-death-certificates-vs-covid-count-divya-bhaskar) of 2021 while counting 4,218 Covid deaths. Parliament was told that [no state had specifically reported a death from lack of oxygen](c:no-deaths-due-to-lack-of-oxygen-rajya-sabha-reply), though hospitals had told courts otherwise.',
      'Finding out has become harder. Parliament amended the RTI Act in 2019, and in 2025 another law [removed the public interest test for personal information](c:rti-amendment-2019-dpdp-8-1-j-and-commission-vacancies). After Operation Sindoor, the Chief of Defence Staff confirmed early air losses [but gave no number](c:sindoor-jet-losses-no-count). After Pahalgam, a minister acknowledged lapses. A year later, The Wire reported, [the government had not said what they were](c:pahalgam-lapses-admitted-nobody-accountable).',
      'Some suspicions here did not hold up, and the files say so. The Supreme Court found that [Judge Loya died of natural causes](c:judge-loya-death-caravan-supreme-court-natural-causes). It refused a probe into the [Sahara and Birla papers](c:sahara-birla-papers-gujarat-cm-entries-sc-refuses-probe) for lack of cogent material. A forensic report found the [Manipur audio tapes](c:manipur-biren-singh-tapes-resignation) had been manipulated.',
    ],
  },
  fled: {
    q: 'How much have fugitives and defaulters cost Indian banks?',
    a: 'The government told the Lok Sabha in December 2025 that 15 declared fugitives [owe banks about Rs 58,000 crore, of which Rs 19,187 crore had been recovered](c:fugitive-economic-offenders-lok-sabha-15-names). Separately, banks wrote off [Rs 16.35 lakh crore of loans](n:bank-writeoffs-by-year) in the ten years to 2023-24.',
    paras: [
      'The exits were not always a surprise to the agencies. The CBI\'s first lookout notice for Vijay Mallya said to stop him leaving. [A second one, less than six weeks later, only asked to be told](c:mallya-lookout-circular-diluted-then-london). A whistleblower wrote to the Prime Minister\'s Office about Mehul Choksi in July 2016, and [Choksi and Nirav Modi left India on 1 January 2018](c:nirav-modi-pnb-fraud-pmo-complaint-davos-photo), by the CBI\'s account. Antigua says India [cleared Choksi for citizenship there](c:mehul-choksi-antigua-clearance-red-notice-belgium).',
      'Cases against borrowers who stayed also moved slowly. State Bank of India complained about ABG Shipyard in November 2019, and [the CBI registered an FIR 27 months later](c:abg-shipyard-22842-crore-fir-three-years-after-complaint). In the Sterling Biotech case, the Supreme Court agreed to quash proceedings against two accused [once they deposited Rs 5,100 crore](c:sandesara-sterling-biotech-supreme-court-settlement).',
      'A write-off is not a waiver: the bank clears the loan from its books and can keep chasing the borrower. In practice little comes back. RBI data released under the RTI Act shows [about 16% recovered](c:bank-write-offs-16-lakh-crore-since-2014-recovery) of what was written off to September 2024. Since June 2023, banks can also [settle with wilful defaulters](c:rbi-june-2023-compromise-settlement-wilful-defaulters) if their boards approve.',
    ],
  },
  'state-scams': {
    q: 'How many exam papers have leaked, and what happened after?',
    a: 'The Indian Express counted [41 leaks in government job exams across 15 states in five years](c:paper-leaks-41-in-15-states-pattern), hitting 1.4 crore applicants. Its 2026 review of 45 major cases found two convictions. They are not limited to one party\'s states: Newslaundry placed 41 of its 68 state cases in NDA-ruled ones.',
    paras: [
      'In the BJP-run states covered here, the leaks repeat. By one count Gujarat has had [13 since 2014](c:gujarat-recruitment-paper-leaks-since-2014). Uttar Pradesh cancelled a constable exam [taken by 48 lakh people](c:up-police-constable-exam-2024-cancelled-48-lakh). Uttarakhand passed a tough anti-leak law in 2023, and [its graduate-level exam leaked in 2025](c:uttarakhand-uksssc-leaks-2021-2025). In Karnataka the officer who ran police recruitment [was arrested](c:karnataka-psi-recruitment-scam-adgp-amrit-paul). For the national NEET exam of 2024, the CBI [has chargesheeted 45 people](c:neet-ug-2024-leak-pradhan-denial).',
      'Other files are about deaths that basic checks might have prevented. More than 60 children died in Gorakhpur in 2017 [after a supplier cut oxygen over unpaid bills](c:up-gorakhpur-brd-oxygen-deaths-kafeel-khan). Spurious liquor killed [42 people in Gujarat](c:gujarat-botad-hooch-deaths-2022), where alcohol is banned. A committee linked 24 deaths in Indore to [contaminated drinking water](c:indore-bhagirathpura-water-deaths-judicial-panel-2026).',
      'On money, the findings vary. The Supreme Court cancelled [88 Goa mining leases renewed in haste](c:goa-88-mining-leases-renewed-in-haste). In Karnataka, a commission found no proof of a fixed 40% cut on contracts, but [found merit in kickback claims against two former BJP MLAs](c:karnataka-40-percent-commission-nagamohan-das).',
    ],
  },
  'spy-deals': {
    q: 'What do we know about Rafale and Pegasus?',
    a: 'Neither has ended in a finding of guilt. The Supreme Court declined to order a Rafale probe in 2018, then [corrected an error in its own judgment and declined again in 2019](c:rafale-supreme-court-cag-report-sealed-cover-error). Its Pegasus committee found malware on five of 29 phones and [could not say whether it was Pegasus](c:pegasus-supreme-court-committee-no-cooperation).',
    paras: [
      'On Rafale, the documents raise questions the courts did not answer. The Hindu reported that the Defence Ministry objected to parallel talks by the Prime Minister\'s Office, and that [anti-bribery clauses were dropped days before the deal was signed](c:rafale-pmo-parallel-talks-anti-corruption-clauses-waived). Mediapart alleges that Dassault paid a middleman millions in commissions, which his lawyer calls baseless. A French judicial investigation opened in 2021 [was still running in February 2026](c:rafale-mediapart-sushen-gupta-french-probe).',
      'On Pegasus, the government has [never said whether it bought the spyware](c:pegasus-indian-targets-govt-never-said-if-bought). The Supreme Court\'s committee reported that the Centre did not cooperate. In October 2023 Apple [warned opposition MPs and journalists](c:apple-threat-notifications-2023-opposition-journalists) of state-sponsored attacks on their phones. The IT minister called the alerts vague.',
      'The Bhima Koregaon case belongs here because of what was found on the laptops. A US forensics firm says a hacker [planted the incriminating letters](c:bhima-koregaon-arsenal-planted-evidence-laptops). The NIA has rejected its report, and the trial had not begun by May 2026. One of the accused, the 84-year-old priest Stan Swamy, [died waiting for bail](c:stan-swamy-death-in-custody-sipper).',
    ],
  },
  protected: {
    q: 'What happened when BJP leaders or allies were the accused?',
    a: 'The endings differ. Courts gave life terms to former BJP MLA [Kuldeep Sengar](c:unnao-sengar-expelled-after-crash-sentence-suspension) and to [Prajwal Revanna](c:prajwal-revanna-nda-candidate-diplomatic-passport), an MP from the BJP\'s ally JD(S). Others were discharged or acquitted. What the files share is a state or a party that stepped in, or was slow to act.',
    paras: [
      'Governments sometimes acted for the convicted or the accused. Gujarat [freed 11 men serving life in the Bilkis Bano gang rape and murder case](c:bilkis-bano-convicts-remission-gujarat-usurped-power) in 2022. The Supreme Court quashed their release in 2024. Uttar Pradesh tried to [withdraw a rape case against former Union minister Chinmayanand](c:chinmayanand-shahjahanpur-case-withdrawal-refused-2018). A magistrate and the High Court refused. Two Jammu and Kashmir ministers [attended a rally for the accused in the Kathua case](c:kathua-bjp-ministers-hindu-ekta-manch-rally), then resigned. Six men were convicted.',
      'Elsewhere the problem was delay. Delhi Police registered FIRs against Brij Bhushan Sharan Singh [only after the wrestlers went to the Supreme Court](c:brij-bhushan-wrestlers-fir-after-supreme-court). A court acquitted him in August 2026, and four wrestlers have appealed. Five years after eight people died at [Lakhimpur Kheri](c:lakhimpur-kheri-ashish-mishra-teni), the trial of a then Union minister\'s son was still hearing witnesses.',
      'Some of the accused were cleared. A court discharged Amit Shah in the Sohrabuddin case in 2014, and [the other 22 accused were acquitted](c:sohrabuddin-amit-shah-charged-2010-discharged-2014-acquittals), a verdict the Bombay High Court upheld in 2026. In Hathras, the court convicted one man of culpable homicide and found no confirmation of rape. The High Court had separately questioned [the police\'s night cremation of the victim](c:hathras-night-cremation-up-police).',
    ],
  },
  'policy-harm': {
    q: 'What did demonetisation and the farm laws achieve?',
    a: 'Demonetisation did not wipe out black money held in cash: [99.3% of the banned notes came back to banks](c:demonetisation-99-percent-notes-returned). The farm laws were repealed in 2021 after a year of protests. The committee promised in return, on minimum support prices, [had filed no report by May 2026](c:msp-committee-four-years-no-report).',
    paras: [
      'The RBI\'s own board had doubts. Minutes released under the RTI Act show it noted that [most black money sits in gold and property, not cash](c:rbi-board-minutes-demonetisation-black-money), and approved the note ban the same evening. The Supreme Court upheld the decision 4 to 1 in January 2023. The one dissent held that it [needed a law passed by Parliament](c:supreme-court-dissent-demonetisation-unlawful).',
      'The farm bills went through the Rajya Sabha [by voice vote while the opposition demanded a count](c:farm-laws-rajya-sabha-voice-vote-hidden-panel-report). Farmers\' unions say nearly 700 people died during the protests. The agriculture minister told Parliament [his ministry had no record](c:farm-protest-deaths-no-record).',
      'Forest and environment rules are the other thread. A wildlife panel approved [2,121 of 2,186 projects in protected areas](c:nbwl-standing-committee-approved-protected-area-projects), by Article 14\'s count. A 2023 law [narrowed what counts as a forest](c:forest-conservation-amendment-act-2023-forest-definition), though the Supreme Court has kept the wider meaning in force for now. On Great Nicobar, a tribal council [withdrew its consent to a mega port](c:great-nicobar-project-tribal-consent-forest-rights) that the Green Tribunal cleared in 2026.',
    ],
  },
};
