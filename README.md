<p align="center">
  <a href="https://cjparchive.site"><img src="public/og-card.png" alt="CJP Archive. India, Modi-fied. Twelve years of court orders, CAG audits, Parliament answers and official data." width="720"></a>
</p>

# CJP Archive: India, Modi-fied

**[cjparchive.site](https://cjparchive.site)** · the record on India's BJP governments, 2014 to 2026, built from court orders, CAG audits, answers in Parliament and official data.

*"Na khaunga, na khane dunga."* In 2014 Narendra Modi promised to end corruption. This archive checks that promise against the government's own records. It has **299 cases** and **2,066 sources**, and every claim on the site links to the document it comes from.

## What's inside

| Section | What it tracks |
|---|---|
| **Washing machine** | Leaders accused of corruption who joined the BJP or an ally, and what happened to their cases next |
| **Money heist** | Electoral bonds: companies that were raided and then donated, using the data the Supreme Court made SBI publish |
| **Mehenga Mart** | Bins, lights, roads and jets bought far above a fair price |
| **Modi-fied** | India in numbers: every chart in one place, CAG reports year by year |
| **GODI media** | What prime-time TV said, set against what the record shows, plus "the circus" |
| **Agencies on a leash** | ED, CBI and tax raids, who they target, and how few cases end in conviction |
| **What the auditor found** | CAG reports, year by year, and what was shelved |
| **What they hid** | Deaths not counted, surveys junked, a census not held, Parliament told "no data" |
| **Rigging the referee** | The Election Commission, governors and Speakers |
| **Muzzled** | Reporters jailed, newsrooms raided, accounts blocked |
| **Built to fall** | Projects inaugurated for the cameras that collapsed soon after |

The site also has a six-minute story mode, a metro-map index of every page, a people and connections map, and a year-by-year timeline.

## How claims are checked

- Court orders, CAG audits, Parliament answers and official data come first. 272 of the sources are primary records.
- News reports come from named outlets with documents or on-record sources. Retracted stories are never used.
- Allegations are labelled as allegations, and the person making them is named.
- Every case carries the government's or the accused's own defence, in their words where possible.
- A raid followed by a donation is shown as two dated facts. The site does not claim a bribe unless a court or agency has said so.
- Claims that could not be confirmed, or that the record contradicts, are listed on the [method page](https://cjparchive.site/#/method) and kept off the site as fact.

## Found an error?

[Open an issue](https://github.com/jobless-roach/cjp-archive/issues) with the case and the source that shows it is wrong. Corrections are made in public, so the commit history shows what changed and when.

## Mirrors welcome

The code and data are here so anyone can check them, copy them or host a mirror. It's a static site:

```bash
npm install
npm run build      # rebuilds src/data/atlas.json from research/, then writes dist/
npx vite preview   # or upload dist/ to any static host
```

- `research/cases/*.json`: every case, with its sources
- `src/data/`: the built dataset, charts, the circus and Mehenga Mart receipts
- `src/`: React + Vite + three.js front end

---

Topics: India · corruption · accountability · transparency · electoral bonds · CAG audit · ED CBI · Godi media · press freedom · open data · fact-check · civic tech
