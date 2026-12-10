import raw from './circus.json';

export type CircusCategory = 'bhakti' | 'war-fantasy' | 'made-up' | 'softball' | 'hate' | 'distraction' | 'stunt';

export interface CircusVideo {
  id: string;
  url: string;
  title: string;
  by: string;
  kind: 'clip' | 'fact-check' | 'critique' | 'report' | 'response';
}

export interface CircusItem {
  id: string;
  date: string;
  category: CircusCategory;
  channel: string;
  anchor: string;
  title: string;
  said: string;
  saidHindi?: string;
  truth: string;
  outcome?: string;
  videos: CircusVideo[];
  sources: { outlet: string; title: string; date: string; url: string; type: string }[];
}

/** Absurd, fawning, false or hateful things Indian TV aired, each with the source that documents it. Newest first. */
export const CIRCUS = raw as CircusItem[];

export const CIRCUS_CATS: Record<CircusCategory, { label: string; line: string; color: string }> = {
  'war-fantasy': { label: 'Wars won in the studio', line: 'Cities captured on TV that nobody captured', color: '#d7261e' },
  'made-up': { label: 'Fake or doctored', line: 'Stories and clips that were not true', color: '#7b3fa0' },
  bhakti: { label: 'Modi as god', line: 'Anchors and leaders treating the prime minister as divine', color: '#b87a00' },
  softball: { label: 'Soft interviews', line: 'Interviews with no hard questions', color: '#2266b0' },
  hate: { label: 'Hate as news', line: 'Shows that targeted Muslims or invented a "jihad"', color: '#14110f' },
  distraction: { label: 'Distraction', line: 'Hours on anything except jobs, prices and health', color: '#1e7a55' },
  stunt: { label: 'Studio stunts', line: 'War rooms, shouting and props', color: '#a51b14' },
};

/** Prime-time topic counts from two studies, read off their published tables. */
export const DEBATE_COUNTS = [
  {
    id: 'nl-2024',
    title: '429 prime-time segments, 1 Feb to 12 Apr 2024',
    who: 'Six anchors on Republic, News18 India, Times Now, Aaj Tak, Times Now Navbharat and CNN-News18',
    rows: [
      { label: 'Attacking the opposition', value: 224 },
      { label: 'Praising Modi and his government', value: 116 },
      { label: 'Hindu-Muslim or communal', value: 24 },
      { label: 'Questions for the government', value: 6 },
      { label: 'Jobs and education', value: 5 },
    ],
    source: {
      outlet: 'Newslaundry',
      title: 'In run-up to LS polls on TV, 52% primetime segments against Oppn, around 1% on jobs, education',
      date: '2024-04-23',
      url: 'https://www.newslaundry.com/2024/04/23/in-run-up-to-ls-polls-on-tv-52-primetime-segments-against-oppn-around-1-on-jobs-education',
    },
  },
  {
    id: 'bose-2019',
    title: '202 Hindi debates on four channels, October 2019',
    who: 'Counted by journalist Meghnad Bose',
    rows: [
      { label: 'Attacking Pakistan', value: 79 },
      { label: 'Attacking the opposition', value: 66 },
      { label: 'Praising Modi, the BJP and the RSS', value: 36 },
      { label: 'Ram Mandir', value: 14 },
      { label: 'Economy, jobs, health, farmers', value: 0 },
    ],
    source: {
      outlet: 'Meghnad Bose',
      title: 'Indian TV media coverage analysis',
      date: '2019-10',
      url: 'https://meghnadbose.github.io/indian-tv-media-coverage-analysis',
    },
  },
];
