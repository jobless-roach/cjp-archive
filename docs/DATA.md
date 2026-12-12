# The CJP Archive dataset

Sourced case files on corruption, misuse of the ED and CBI, electoral bonds, CAG audit findings, collapses, press freedom, election bodies and TV propaganda in India, 2014 to 2026.

Download from **https://cjparchive.site/data/**. The files are rebuilt from `research/cases/*.json` on every deploy, so the commit history shows each change. Data and text are under [CC BY 4.0](../LICENSE-DATA): credit *CJP Archive, cjparchive.site*.

| File | Format | One row or item per |
|---|---|---|
| `cases.csv` | CSV, UTF-8 with BOM (opens cleanly in Excel) | case |
| `sources.csv` | CSV, UTF-8 with BOM | source cited by a case |
| `people.csv` | CSV, UTF-8 with BOM | person, party, company, agency or channel |
| `cases.json` | JSON | the whole archive: cases with claims, sources, timelines and people |
| `stats.json` | JSON | headline counts and build date |

## cases.csv

| Column | Meaning |
|---|---|
| `id` | Stable case id, also the last part of the case's address |
| `url` | The case page, `https://cjparchive.site/case/<id>/` |
| `headline` | One-line summary |
| `chapter`, `chapter_title` | Which part of the archive the case sits in (see below) |
| `evidence`, `evidence_label` | Strongest kind of evidence behind the core claim (see below) |
| `outcome`, `outcome_label` | How the case stands (see below) |
| `date_start`, `date_end`, `year` | When it began and, if it has, ended. `year` is the year it began |
| `where` | Place, if the case is local |
| `money_crore`, `money_label` | Money involved, in crore rupees, and how that figure is described |
| `sources` | Number of sources cited |
| `primary_sources` | How many of those are court records, CAG audits, Parliament answers or government records |
| `people` | People and organisations named in the case, separated by `; ` |
| `dek` | Two- or three-sentence summary |
| `outcome_text` | What happened in the end, in words |

## sources.csv

| Column | Meaning |
|---|---|
| `case_id`, `case_url` | The case that cites this source |
| `source_id` | Id of the source within the case |
| `title`, `outlet`, `date` | What it is, who published it, and when |
| `type`, `type_label` | `court`, `cag`, `parliament`, `govt` (primary records), or `investigation`, `news`, `factcheck`, `international`, `video` |
| `url` | Where it is |
| `archive_url` | An archived copy, when we have one |
| `opened_by_us` | `yes` if we opened and read it. `no` means we found it cited but could not load it; treat it with care |

## people.csv

| Column | Meaning |
|---|---|
| `id` | Stable id, also the last part of the person page's address |
| `name`, `type` | Name, and whether it is a person, party, company, agency or channel |
| `party` | Party, for politicians |
| `role` | One line on who they are |
| `cases` | How many cases they appear in |
| `url` | Their page, `https://cjparchive.site/person/<id>/` |

## Evidence labels

| Value | Label | Means |
|---|---|---|
| `court` | Court record | A court judgment, order or conviction supports the core claim |
| `audit` | Govt audit | The CAG or another statutory audit found it |
| `official-data` | Govt's own data | Government records, answers in Parliament, or ECI, SBI or RBI data show it |
| `investigation` | Investigation | Documented by named investigative outlets. Not yet tested in court |
| `allegation` | Allegation | Claimed by a named person or party. Unproven. Read it as a claim |

## Outcomes

| Value | Label |
|---|---|
| `buried` | Case buried |
| `rewarded` | Rewarded |
| `pending` | Still pending |
| `struck-down` | Struck down |
| `convicted` | Convicted |
| `ignored` | Ignored |
| `punished-messenger` | Messenger punished |
| `cleared` | Cleared |
| `partial-action` | Partial action |

## Chapters

`washing-machine`, `agency-raj`, `bonds-money`, `deals`, `cronies`, `public-loot`, `collapse`, `rigging-referee`, `godi-media`, `muzzled`, `cover-up`, `fled`, `state-scams`, `spy-deals`, `protected`, `policy-harm`. Titles and one-line descriptions are in `cases.json` under `chapters`.

## cases.json

```text
{
  name, url, source, license, generatedAt,
  stats:    { cases, sources, primarySources, byChapter, byEvidence, byOutcome, byYear, ... },
  chapters: [ { id, title, kicker, line } ],
  cases:    [ { id, headline, dek, chapter, evidence, outcome, outcomeText, verdict,
                dateStart, dateEnd, year, where, money,
                whatHappened: [ { text, sources: [sourceId] } ],   // numbered claims
                officialLine: { text, sources },                    // their side
                mediaSpin:    { who, claim, reality, sources },     // what TV said, if any
                timeline:     [ { date, kind, text, source } ],
                people:       [entityId],
                sources:      [ { id, title, outlet, date, type, url, archiveUrl, checked } ],
                tags } ],
  entities: [ { id, name, type, party, partyHistory, role, caseIds } ],
  links:    [ cases that share people or events ],
  threads:  [ { title, summary, steps: [ { date, text, caseId } ] } ]
}
```

## Reading it fairly

- A raid followed by a donation is two dated facts. It is not proof of a bribe unless a court or agency has said so.
- Keep the evidence label and the official response next to any claim you reuse.
- Counts describe what this archive documented, not every case in India.
