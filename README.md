<p align="center">
  <a href="https://cjparchive.site"><img src="public/og-card.png" alt="CJP Archive. India, Modi-fied. Twelve years of court orders, CAG audits, Parliament answers and official data." width="720"></a>
</p>

# CJP Archive: India, Modi-fied

**[cjparchive.site](https://cjparchive.site)** · an open, sourced archive of corruption, agency misuse, electoral bonds, CAG audit findings and press freedom under India's BJP governments, 2014 to 2026. Built from court orders, CAG audits, answers in Parliament and official data.

*"Na khaunga, na khane dunga."* In 2014 Narendra Modi promised to end corruption. This archive checks that promise against the government's own records. It has **299 cases** and **2,066 sources**, and every claim on the site links to the document it comes from.

## What's inside

| Section | What it tracks |
|---|---|
| **[Washing machine](https://cjparchive.site/washing-machine/)** | Leaders accused of corruption who joined the BJP or an ally, and what happened to their cases next |
| **[Money heist](https://cjparchive.site/electoral-bonds/)** | Electoral bonds: companies that were raided and then donated, using the data the Supreme Court made SBI publish |
| **[Mehenga Mart](https://cjparchive.site/mehenga-mart/)** | Bins, lights, medicines, roads and jets bought far above a fair price |
| **[Modi-fied](https://cjparchive.site/numbers/)** | India in numbers: every chart in one place, CAG reports year by year |
| **[GODI media](https://cjparchive.site/godi-media/)** | What prime-time TV said, set against what the record shows, plus "the circus" |
| **[Agencies on a leash](https://cjparchive.site/chapter/agency-raj/)** | ED, CBI and tax raids, who they target, and how few cases end in conviction |
| **[What the auditor found](https://cjparchive.site/chapter/public-loot/)** | CAG reports, year by year, and what was shelved |
| **[What they hid](https://cjparchive.site/chapter/cover-up/)** | Deaths not counted, surveys junked, a census not held, Parliament told "no data" |
| **[Rigging the referee](https://cjparchive.site/chapter/rigging-referee/)** | The Election Commission, governors and Speakers |
| **[Muzzled](https://cjparchive.site/chapter/muzzled/)** | Reporters jailed, newsrooms raided, accounts blocked |
| **[Built to fall](https://cjparchive.site/chapter/collapse/)** | Projects inaugurated for the cameras that collapsed soon after |

There is also a six-minute [story mode](https://cjparchive.site/story/), a [connections map](https://cjparchive.site/connections/) of the people and companies that recur across cases, [what got worse](https://cjparchive.site/what-got-worse/) with the fairest test we could find, and a [year-by-year timeline](https://cjparchive.site/timeline/). Every case has its own page, for example [/case/146-mps-suspended-december-2023-criminal-laws-passed/](https://cjparchive.site/case/146-mps-suspended-december-2023-criminal-laws-passed/).

## How claims are checked

- Court orders, CAG audits, Parliament answers and official data come first. 272 of the sources are primary records.
- News reports come from named outlets with documents or on-record sources. Retracted stories are never used.
- Allegations are labelled as allegations, and the person making them is named.
- Every case carries the government's or the accused's own defence, in their words where possible.
- A raid followed by a donation is shown as two dated facts. The site does not claim a bribe unless a court or agency has said so.
- Claims that could not be confirmed, or that the record contradicts, are listed on the [method page](https://cjparchive.site/method/) and kept off the site as fact.

## Open data

Download everything from **[cjparchive.site/data](https://cjparchive.site/data/)**:

| File | Contents |
|---|---|
| [`cases.csv`](https://cjparchive.site/data/cases.csv) | One row per case: headline, chapter, evidence label, outcome, dates, money involved, source counts, link |
| [`sources.csv`](https://cjparchive.site/data/sources.csv) | One row per source: the case that cites it, outlet, date, type (court, CAG, Parliament, news...), URL, archived copy |
| [`people.csv`](https://cjparchive.site/data/people.csv) | People, parties, companies, agencies and channels, with how many cases each appears in |
| [`cases.json`](https://cjparchive.site/data/cases.json) | Every case in full: numbered claims with their sources, official response, verdict, timeline, people |

The raw case files are in [`research/cases/`](research/cases). To cite the data, use the "Cite this repository" button (from [`CITATION.cff`](CITATION.cff)) or *CJP Archive, cjparchive.site*, with the date you downloaded it.

## Found an error?

[Report it](https://github.com/jobless-roach/cjp-archive/issues/new?template=correction.yml) with the case and the source that shows it is wrong. Corrections are made in public, so the commit history shows what changed and when. Know a case we are missing? [Suggest it](https://github.com/jobless-roach/cjp-archive/issues/new?template=new-case.yml), with documents.

## Mirrors welcome

The code and data are here so anyone can check them, copy them or host a mirror. It's a static site:

```bash
npm install
npm run build      # rebuilds src/data/atlas.json from research/, then writes dist/ with a static page per case
npx vite preview   # or upload dist/ to any static host, served from the domain root
```

- `research/cases/*.json`: every case, with its sources
- `src/data/`: the built dataset, charts, the circus and Mehenga Mart receipts
- `src/`: React + Vite + three.js front end
- `scripts/prerender.mjs`: writes a static HTML page for every case, chapter, person and section, plus the sitemap and the open data files

---

Keywords: India · corruption · accountability · transparency · electoral bonds · BJP washing machine · CAG audit · ED · CBI · Godi media · press freedom · open data · fact-check · civic tech · data journalism
