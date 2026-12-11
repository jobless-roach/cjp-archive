/** Open data downloads. scripts/prerender.mjs writes these files to dist/data/; the Data page lists them. */
export const DATA_FILES = [
  { file: 'cases.csv', what: 'One row per case', detail: 'Headline, chapter, evidence label, outcome, start and end dates, place, money involved, number of sources and the link to its page.' },
  { file: 'sources.csv', what: 'One row per source', detail: 'Which case cites it, title, outlet, date, kind of source (court, CAG, Parliament, news...), the address and an archived copy where we made one.' },
  { file: 'people.csv', what: 'One row per person or organisation', detail: 'Name, type, party, role, and how many cases they appear in.' },
  { file: 'cases.json', what: 'Everything, in full', detail: 'Each case with its numbered claims and the sources behind each one, the official response, the verdict, the dated timeline and the people involved.' },
];
