# Contributing

The archive is only as good as its sources, so every change has to come with one.

## Report an error

Use the [correction form](https://github.com/jobless-roach/cjp-archive/issues/new?template=correction.yml). Give the page, what is wrong, and the source that shows it. Corrections are made in public, and the commit history records what changed.

## Suggest a case

Use the [new case form](https://github.com/jobless-roach/cjp-archive/issues/new?template=new-case.yml). A case needs:

- documents first: court orders, CAG audits, answers in Parliament, official data;
- news reports only from named outlets with documents or on-record sources, never retracted stories;
- allegations labelled as allegations, with the person or party making them named;
- the government's or the accused's response, in their words where possible.

## Edit the data directly

Cases live in `research/cases/*.json`. After editing, run:

```bash
node scripts/build-atlas.mjs --check   # validates every case without writing
npm run build                          # rebuilds the dataset and the site
```

Open a pull request with the source for each change in its description.

## Conduct

Argue with the evidence, not the person. No personal attacks, no private individuals' details, no doxxing. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

By contributing you agree that your data and text are published under [CC BY 4.0](LICENSE-DATA) and your code under the [MIT license](LICENSE).
