/** The story's eight parts. Kept in its own small file so the front page can list them without loading the 3D story code. */
export interface Part {
  n: number;
  title: string;
  /** The question this part answers, shown on its title card. */
  q: string;
}

export const PARTS: Part[] = [
  { n: 1, title: 'The promise', q: 'He promised to end corruption. How do we check that?' },
  { n: 2, title: 'The raids', q: 'The agencies got busier. Who did they go after, and what came of it?' },
  { n: 3, title: 'The washing machine', q: 'What happened to accused leaders who switched to the BJP?' },
  { n: 4, title: 'The money heist', q: 'Who got the secret donations, and who was paying?' },
  { n: 5, title: 'The vault', q: 'Where did the public money go, and who is allowed to check?' },
  { n: 6, title: 'GODI media', q: 'What did prime-time TV tell people, and was it true?' },
  { n: 7, title: 'The silence', q: 'What do independent counts say about press freedom and Covid deaths?' },
  { n: 8, title: 'The score', q: 'Twelve years on, how did the cases end?' },
];
