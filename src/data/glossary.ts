// Plain-language definitions for terms readers meet in the case files.
// `cs` = case-sensitive match (for acronyms that are also ordinary letter runs).
export interface Term {
  match: string[];
  cs?: boolean;
  title: string;
  def: string;
}

export const GLOSSARY: Term[] = [
  { match: ['ED'], cs: true, title: 'ED (Enforcement Directorate)', def: 'Central agency under the Finance Ministry that investigates money laundering and foreign-exchange violations. It can raid, attach property and arrest.' },
  { match: ['CBI'], cs: true, title: 'CBI (Central Bureau of Investigation)', def: 'India’s main federal police agency. It works under the Personnel Ministry, which reports to the Prime Minister.' },
  { match: ['PMLA'], cs: true, title: 'PMLA', def: 'Prevention of Money Laundering Act, 2002. Bail under it is very hard: the accused must convince the court they are probably not guilty.' },
  { match: ['ECIR', 'ECIRs'], cs: true, title: 'ECIR', def: 'Enforcement Case Information Report: the ED’s own version of an FIR, used to open a money-laundering case.' },
  { match: ['FIR', 'FIRs'], cs: true, title: 'FIR (First Information Report)', def: 'The police complaint that starts a criminal case.' },
  { match: ['chargesheet', 'chargesheets', 'chargesheeted'], title: 'Chargesheet', def: 'The investigating agency’s final report to the court, listing the accused, the charges and the evidence.' },
  { match: ['closure report', 'closure reports'], title: 'Closure report', def: 'A report in which the investigating agency tells the court it found no case and asks to close it. A court has to accept it before the case ends.' },
  { match: ['C-summary'], title: 'C-summary', def: 'A Maharashtra police closure report saying the complaint was a mistake of fact or a civil dispute, not a crime.' },
  { match: ['approver', 'approvers'], title: 'Approver', def: 'An accused who agrees to testify for the prosecution in return for a pardon.' },
  { match: ['discharged', 'discharge'], title: 'Discharge', def: 'A court drops an accused before trial because the evidence is not enough even to frame charges.' },
  { match: ['quashed', 'quash', 'quashes', 'quashing'], title: 'Quash', def: 'A higher court cancels a case, an FIR or an order.' },
  { match: ['cognisance', 'cognizance'], title: 'Cognisance', def: 'A court formally taking note of an offence so that a case can go ahead.' },
  { match: ['anticipatory bail'], title: 'Anticipatory bail', def: 'Bail granted before an arrest, so the person cannot be taken into custody.' },
  { match: ['sanction'], title: 'Sanction', def: 'Government permission needed before a public servant or minister can be prosecuted. Withholding it can freeze a case for years.' },
  { match: ['CAG'], cs: true, title: 'CAG (Comptroller and Auditor General)', def: 'The constitutional auditor of all government spending. Its reports are tabled in Parliament.' },
  { match: ['electoral bonds', 'electoral bond', 'bonds'], title: 'Electoral bonds', def: 'Bearer instruments sold only by SBI from 2018 to 2024 that let anyone, including companies, give parties unlimited money without the public knowing who paid whom. The Supreme Court struck the scheme down on 15 February 2024.' },
  { match: ['benami'], title: 'Benami', def: 'Property held in someone else’s name to hide the real owner. Illegal under the Benami Transactions Act.' },
  { match: ['Lokpal'], cs: true, title: 'Lokpal', def: 'The national anti-corruption ombudsman, set up in 2019 to probe complaints against public servants, including ministers.' },
  { match: ['SEBI'], cs: true, title: 'SEBI', def: 'Securities and Exchange Board of India, the stock-market regulator.' },
  { match: ['NBDSA'], cs: true, title: 'NBDSA', def: 'News Broadcasting and Digital Standards Authority: the TV news industry’s own regulator. It can warn or fine its member channels.' },
  { match: ['RTI'], cs: true, title: 'RTI (Right to Information)', def: 'The 2005 law that lets any citizen demand government records.' },
  { match: ['UAPA'], cs: true, title: 'UAPA', def: 'Unlawful Activities (Prevention) Act, India’s main anti-terror law. Bail is rarely granted under it.' },
  { match: ['EOW'], cs: true, title: 'EOW (Economic Offences Wing)', def: 'The financial-crime unit of a state police force. It answers to the state government.' },
  { match: ['ACB'], cs: true, title: 'ACB (Anti-Corruption Bureau)', def: 'A state police unit that investigates bribery by public servants. It answers to the state government.' },
  { match: ['Section 17A'], title: 'Section 17A', def: 'Added to the Prevention of Corruption Act in 2018: police need government approval before even inquiring into a public servant’s official decisions.' },
  { match: ['NDA'], cs: true, title: 'NDA', def: 'National Democratic Alliance, the BJP-led coalition in power at the Centre.' },
  { match: ['Mahayuti'], title: 'Mahayuti', def: 'Maharashtra’s ruling alliance of the BJP, Eknath Shinde’s Shiv Sena and Ajit Pawar’s NCP.' },
  { match: ['SIT'], cs: true, title: 'SIT', def: 'Special Investigation Team, often ordered by a court when it does not trust the regular agency.' },
  { match: ['PIL', 'PILs'], cs: true, title: 'PIL', def: 'Public Interest Litigation: a case filed in court on a matter of public concern, by someone not directly harmed.' },
  { match: ['CVC'], cs: true, title: 'CVC', def: 'Central Vigilance Commission, the watchdog over corruption by central government employees. It also supervises the CBI in corruption cases.' },
  { match: ['NIA'], cs: true, title: 'NIA', def: 'National Investigation Agency, the central anti-terror agency, under the Home Ministry.' },
  { match: ['Form 17C'], title: 'Form 17C', def: 'The record of total votes cast at each polling booth, signed by the presiding officer and given to candidates’ agents.' },
  { match: ['SIR'], cs: true, title: 'SIR (Special Intensive Revision)', def: 'A house-to-house re-check of the voter list, where voters may have to prove eligibility with documents.' },
  { match: ['money bill', 'Money Bill'], title: 'Money bill', def: 'A bill only the Lok Sabha can pass. The Rajya Sabha, where the government may lack a majority, cannot block it.' },
  { match: ['ordinance'], title: 'Ordinance', def: 'A law issued by the government when Parliament is not sitting. It lapses unless Parliament passes it.' },
  { match: ['Model Code of Conduct'], title: 'Model Code of Conduct', def: 'The Election Commission’s rules for parties and candidates once an election is announced, including a ban on appeals based on religion.' },
];
