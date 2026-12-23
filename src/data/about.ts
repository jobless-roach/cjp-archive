import { atlas } from './atlas';
import { DATA_DOI, DATA_DOI_URL, ISSUES_URL, REPO_URL, SOCIAL } from '../lib/site';

/** The About page. Links use the "[words](target)" form of src/lib/richtext.ts. */
const nf = (n: number) => n.toLocaleString('en-IN');
const s = atlas.stats;
const count = (status: string) => atlas.unverified.filter((u) => u.status === status).length;

export const ABOUT: { id: string; title: string; paras: string[] }[] = [
  {
    id: 'what',
    title: 'What this is',
    paras: [
      `CJP Archive collects court orders, audit reports, answers given in Parliament, official data and named news reports on corruption, misuse of agencies, cover-ups and TV propaganda in India, 2014 to 2026. It holds ${nf(s.cases)} cases and ${nf(s.sources)} sources. ${nf(s.primarySources)} of those sources are primary records.`,
      'It follows one government on purpose. The BJP has run India since 2014, and Narendra Modi came in promising to end corruption. The archive checks that promise against the record. Cases against opposition leaders are here too, including ones that are [still standing in court](c:lalu-irctc-hotels-case-2017-2026), and where other parties took the money [the file says so](c:future-gaming-ed-probe-bonds-who-got-what).',
    ],
  },
  {
    id: 'who',
    title: 'Who runs it',
    paras: [
      'The people behind it stay anonymous. India has jailed reporters and raided newsrooms over this kind of work, as [the press freedom chapter](ch:muzzled) shows.',
      'So the archive does not ask you to trust its authors. Every claim links to the document it rests on, and you can open it yourself. The code and all the data are [public](/data/), so anyone can check the counts or keep a copy.',
      'The site runs no ads and sells nothing.',
    ],
  },
  {
    id: 'how',
    title: 'How a case gets in',
    paras: [
      'Every numbered point in a case file needs a source we can link to. Each file carries one evidence label, from court record down to allegation, and the response of the government or the person accused.',
      `Some claims do not make it. ${nf(count('false'))} that we checked turned out to be false, and ${nf(count('dropped'))} could not be confirmed from a source we could open. [How we check](/method/) lists them.`,
    ],
  },
  {
    id: 'mistakes',
    title: 'If we got something wrong',
    paras: [
      `[Open an issue on GitHub](${ISSUES_URL}) with the case and the source that shows the mistake. Anyone named in a case can do the same to add their response. Fixes are made in public, and [the change history](${REPO_URL}/commits/main) shows each one.`,
    ],
  },
  {
    id: 'use',
    title: 'Using and citing it',
    paras: [
      'The text, data and share cards are free to reuse under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with a link back. To cite a case, give its headline, "CJP Archive", the page address and the date you read it, and keep its evidence label.',
      `To cite the whole dataset, use its DOI, [${DATA_DOI}](${DATA_DOI_URL}). Zenodo, the research archive run by CERN, keeps that copy.`,
      `The project also posts on ${SOCIAL.map((x) => `[${x.name}](${x.url})`).join(' and ')}.`,
    ],
  },
];
