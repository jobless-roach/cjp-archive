// Public addresses of the project. Change here if the repo or domain moves.
export const SITE_URL = 'https://cjparchive.site';
export const REPO_URL = 'https://github.com/jobless-roach/cjp-archive';
export const ISSUES_URL = `${REPO_URL}/issues`;
export const TAGLINE = 'India, Modi-fied.';
/** The archive's own accounts (the anonymous project persona). Used in the footer and as the organisation's sameAs. */
export const SOCIAL = [
  { name: 'X', url: 'https://x.com/jobless_roach' },
  { name: 'Instagram', url: 'https://www.instagram.com/jobless_roach/' },
] as const;

/** The dataset's DOI on Zenodo. This one always leads to the newest deposited version. */
export const DATA_DOI = '10.5281/zenodo.25566789';
export const DATA_DOI_URL = `https://doi.org/${DATA_DOI}`;
/** Copies of the dataset on other hosts, each checked to be public. Listed on the data page and as the dataset's sameAs. */
export const DATA_COPIES: { name: string; url: string }[] = [
  { name: 'Zenodo', url: DATA_DOI_URL },
  { name: 'Kaggle', url: 'https://www.kaggle.com/datasets/joblessroach/cjp-archive-india-corruption-case-files-2014-2026' },
  { name: 'Hugging Face', url: 'https://huggingface.co/datasets/jobless-roach/cjp-archive-india-corruption-cases' },
];

/** Shown on the method page (app and static copy). Keep it true to what index.html and public/_headers load. */
export const PRIVACY_NOTE =
  'This site runs no ads. We count visits two ways: Cloudflare Web Analytics, which sets no cookies, and Google Analytics, loaded through Google Tag Manager, which sets a cookie to tell new visits from repeat ones. Both record the page, the country and the kind of browser. Google says Analytics does not store IP addresses. A content blocker stops both, and the site works the same without them. Pages and fonts load from this domain. Some photos come from Wikimedia Commons and video thumbnails from YouTube; a clip loads from YouTube’s privacy-enhanced player only when you press play.';
