import { useEffect, useState } from 'react';
import { ExternalLink, FileText, Link2, Play } from 'lucide-react';
import { CASE_BY_ID, chartsForCase, ENTITY_BY_ID, linksFor, threadsFor } from '../data/atlas';
import { ChartCard } from './Charts';
import { CaseTimeline, datedEvents, TimelineKey } from './Timeline';
import { archiveUrl, Cite, Explained } from './Explain';
import { CHAPTER_BY_ID, KIND_META, PRIMARY_SOURCE_TYPES, SOURCE_TYPE_LABEL, partyLabel } from '../data/meta';
import type { CaseFile, Media } from '../types/atlas';
import { fmtCrore, fmtDate, hostOf } from '../lib/format';
import { absoluteUrl, href } from '../lib/router';
import { Avatar, copyText, EvidenceBadge, KindIcon, kindGroup, OutcomeStamp, ShareBar, Toast, useToast } from './ui';
import { CaseWeb, TieEvidence } from './Web';

const SPOT_LABEL: Record<string, string> = {
  'small-outlet': 'Small outlet',
  'regional-language': 'Regional language',
  'independent-journalist': 'Independent journalist',
  youtube: 'YouTube',
  rti: 'RTI',
  academic: 'Research paper',
  'foreign-filing': 'Foreign filing',
};

function VideoItem({ m }: { m: Media }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="media-item">
      <div className="frame">
        {play ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${m.videoId}?autoplay=1&rel=0`}
            title={m.caption}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <>
            <img src={m.thumb} alt="" loading="lazy" />
            <button className="play" onClick={() => setPlay(true)} aria-label={`Play: ${m.caption}`}>
              <span>
                <Play size={28} fill="#fff" />
              </span>
            </button>
          </>
        )}
      </div>
      <div className="cap">
        {m.caption}
        <span className="credit">
          {m.credit},{' '}
          <a href={m.url} target="_blank" rel="noreferrer">
            YouTube
          </a>
        </span>
      </div>
    </div>
  );
}

function ImageItem({ m }: { m: Media }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <div className="media-item">
      <div className="frame" style={{ background: 'var(--paper-2)' }}>
        <img src={m.url} alt={m.caption} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} style={{ objectFit: 'contain' }} />
      </div>
      <div className="cap">
        {m.caption}
        <span className="credit">
          {m.sourcePage ? (
            <a href={m.sourcePage} target="_blank" rel="noreferrer">
              {m.credit}
            </a>
          ) : (
            m.credit
          )}
        </span>
      </div>
    </div>
  );
}

const MIX_ORDER = ['court', 'cag', 'parliament', 'govt', 'investigation', 'international', 'factcheck', 'news', 'video'] as const;
const MIX_COLOR: Record<string, string> = { court: '#1e5b45', cag: '#1f3a5f', parliament: '#1f3a5f', govt: '#1f3a5f', investigation: '#14110f', international: '#14110f', factcheck: '#5e574d', news: '#8f877a', video: '#8f877a' };

/** One thin bar showing what kind of records this case rests on. */
function SourceMix({ c }: { c: CaseFile }) {
  const counts = MIX_ORDER.map((t) => ({ t, n: c.sources.filter((s) => s.type === t).length })).filter((x) => x.n);
  if (!counts.length) return null;
  return (
    <div className="mix" aria-label="What this case rests on">
      <div className="mix-bar">
        {counts.map((x) => (
          <span key={x.t} style={{ flex: `${x.n} 0 0`, background: MIX_COLOR[x.t] }} title={`${x.n} ${SOURCE_TYPE_LABEL[x.t]}`} />
        ))}
      </div>
      <div className="mix-legend">
        {counts.map((x) => (
          <span key={x.t}>
            <i style={{ background: MIX_COLOR[x.t] }} />
            {x.n} {SOURCE_TYPE_LABEL[x.t].toLowerCase()}
          </span>
        ))}
      </div>
    </div>
  );
}

export function CasePage({ id, claim }: { id: string; claim?: string }) {
  const c = CASE_BY_ID[id];
  const [toast, notify] = useToast();
  useEffect(() => {
    if (claim) window.setTimeout(() => document.getElementById(`claim-${claim}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
  }, [claim, id]);
  useEffect(() => {
    if (c) document.title = `${c.headline} | CJP Archive`;
    return () => {
      document.title = 'CJP Archive: the record, 2014–2026';
    };
  }, [c]);

  if (!c) {
    return (
      <main className="wrap empty">
        <h1 className="h2">That case is not in the file.</h1>
        <p>
          <a href={href.all()}>See all cases</a>
        </p>
      </main>
    );
  }

  const ch = CHAPTER_BY_ID[c.chapter];
  const people = c.people.map((p) => ENTITY_BY_ID[p]).filter(Boolean);
  const persons = people.filter((p) => p.type === 'person');
  const orgs = people.filter((p) => p.type !== 'person');
  const related = linksFor(c.id).slice(0, 8);
  const threads = threadsFor(c.id);
  const videos = c.media.filter((m) => m.type === 'video' && m.videoId);
  const images = c.media.filter((m) => m.type === 'image');
  const docs = c.media.filter((m) => m.type === 'document');
  const primaryCount = c.sources.filter((s) => PRIMARY_SOURCE_TYPES.includes(s.type)).length;
  const spot = c.sources.filter((s) => s.spotlight);
  const srcIndex = (sid?: string) => (sid ? c.sources.findIndex((s) => s.id === sid) + 1 : 0);
  // Same numbering as the markers on the timeline graphic.
  const dated = datedEvents(c);
  // Each glossary term is explained once per page, at its first appearance.
  const seen = new Set<string>();

  return (
    <main>
      <div className="wrap">
        <div className="crumbs">
          <a href={href.home()}>Home</a> / <a href={href.chapter(c.chapter)}>{ch.title}</a>
        </div>
        <header className="case-head">
          <span className="kicker">
            {ch.title}, {c.where}
          </span>
          <h1 className="h1">{c.headline}</h1>
          <p className="dek" style={{ maxWidth: '62ch' }}>
            <Explained text={c.dek} seen={seen} />
          </p>
          {c.verdict && (
            <p className="case-short">
              <span className="label">In short</span>
              {c.verdict}
            </p>
          )}
          {c.money && (
            <div className="case-money">
              <span className="display">{fmtCrore(c.money.crore)}</span>
              <span className="moneylbl">{c.money.label}</span>
            </div>
          )}
          <div className="case-meta">
            <EvidenceBadge ev={c.evidence} />
            <OutcomeStamp outcome={c.outcome} big />
            <span className="mono">
              {fmtDate(c.dateStart)}
              {c.dateEnd ? ` to ${fmtDate(c.dateEnd)}` : ''}
            </span>
            <span className="mono">
              {c.sources.length} sources, {primaryCount} primary
            </span>
          </div>
          <SourceMix c={c} />
          {c.outcomeText && (
            <p style={{ margin: '14px 0 0', fontFamily: 'var(--f-ui)', fontWeight: 700, fontSize: 16 }}>
              Where it stands: <span style={{ fontWeight: 500 }}>{c.outcomeText}</span>
            </p>
          )}
        </header>

        <div className="case-body">
          <article>
            <section className="block">
              <h2 className="block-title">
                <span className="n">01</span> What happened
              </h2>
              <ol className="claims">
                {c.whatHappened.map((w, i) => (
                  <li key={i} id={`claim-${i + 1}`} className={claim === String(i + 1) ? 'target' : ''}>
                    <Explained text={w.text} seen={seen} />
                    <Cite ids={w.sources} c={c} />
                    <button
                      className="claim-link"
                      onClick={async () => notify((await copyText(absoluteUrl(href.case(c.id, i + 1)))) ? 'Link to this point copied' : 'Copy failed')}
                    >
                      <Link2 size={11} /> link
                    </button>
                  </li>
                ))}
              </ol>
            </section>

            {chartsForCase(c.id).length > 0 && (
              <section className="block">
                <h2 className="block-title">
                  <span className="n">01b</span> In one chart
                </h2>
                <div style={{ display: 'grid', gap: 16 }}>
                  {chartsForCase(c.id).map((ch) => (
                    <ChartCard key={ch.id} chart={ch} />
                  ))}
                </div>
              </section>
            )}

            {c.timeline.length > 0 && (
              <section className="block">
                <h2 className="block-title">
                  <span className="n">02</span> The dates
                </h2>
                <CaseTimeline c={c} list={false} />
                {datedEvents(c).length >= 2 && <TimelineKey />}
                <ol className="tl">
                  {c.timeline.map((t, i) => {
                    const g = kindGroup(t.kind);
                    const n = srcIndex(t.source);
                    const num = dated.indexOf(t) + 1;
                    return (
                      <li key={i}>
                        <span className={`dot k-${g}`}>
                          <KindIcon kind={t.kind} />
                        </span>
                        <span className="when">
                          {num > 0 && <span className="tl-n">{num}</span>}
                          {fmtDate(t.date)}
                        </span>
                        <span className="what">
                          <span className={`kindlbl t-${g}`}>{KIND_META[t.kind].label}</span>
                          {t.text}
                          {n > 0 && <Cite ids={[t.source!]} c={c} />}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            {(c.officialLine || c.mediaSpin) && (
              <section className="block">
                <h2 className="block-title">
                  <span className="n">03</span> Their version vs the record
                </h2>
                {c.officialLine && (
                  <div className="versus" style={{ marginBottom: 16 }}>
                    <div className="them">
                      <span className="label">What they say</span>
                      <p>
                        {c.officialLine.text}
                        <Cite ids={c.officialLine.sources} c={c} />
                      </p>
                    </div>
                    <div className="rec">
                      <span className="label">What the record shows now</span>
                      <p>{c.whatHappened[c.whatHappened.length - 1]?.text}</p>
                    </div>
                  </div>
                )}
                {c.mediaSpin && (
                  <div className="tv" style={{ cursor: 'default' }}>
                    <div className="tv-who">
                      <span>{c.mediaSpin.who || 'On air'}</span>
                      <span className="live">Aired</span>
                    </div>
                    <div className="tv-said">
                      <span className="x">What they told you</span>
                      {c.mediaSpin.claim}
                    </div>
                    <div className="tv-rec">
                      <span className="x">What the record shows</span>
                      {c.mediaSpin.reality}
                      <Cite ids={c.mediaSpin.sources} c={c} />
                    </div>
                  </div>
                )}
              </section>
            )}


            {(videos.length > 0 || images.length > 0 || docs.length > 0) && (
              <section className="block">
                <h2 className="block-title">
                  <span className="n">04</span> Watch and read the originals
                </h2>
                {(videos.length > 0 || images.length > 0) && (
                  <div className="media-grid" style={{ marginBottom: 14 }}>
                    {videos.map((m) => (
                      <VideoItem key={m.url} m={m} />
                    ))}
                    {images.map((m) => (
                      <ImageItem key={m.url} m={m} />
                    ))}
                  </div>
                )}
                <div style={{ display: 'grid', gap: 10 }}>
                  {docs.map((m) => (
                    <a key={m.url} className="doc-link" href={m.url} target="_blank" rel="noreferrer">
                      <FileText size={22} style={{ flexShrink: 0 }} />
                      <span>
                        <strong>{m.caption}</strong>
                        <span className="credit mono" style={{ display: 'block', color: 'var(--muted)', fontSize: 12 }}>
                          {m.credit}, {hostOf(m.url)}
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
              </section>
            )}

            <section className="block">
              <h2 className="block-title">
                <span className="n">05</span> The receipts
              </h2>
              {spot.length > 0 && (
                <div className="radar">
                  <div className="radar-head">
                    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
                      <circle cx="13" cy="13" r="11" fill="none" stroke="var(--ink)" strokeWidth="2" />
                      <circle cx="13" cy="13" r="6" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
                      <circle cx="13" cy="13" r="2.5" fill="var(--red)" />
                    </svg>
                    <div>
                      <strong style={{ fontFamily: 'var(--f-ui)' }}>Under the radar</strong>
                      <div className="muted" style={{ fontSize: 14 }}>Smaller, regional or independent reporting that added facts here and got little attention.</div>
                    </div>
                  </div>
                  <ul>
                    {spot.map((s) => (
                      <li key={s.id}>
                        <span className="rk">{SPOT_LABEL[s.spotlightKind || 'small-outlet'] || 'Small outlet'}</span>
                        <a href={s.url} target="_blank" rel="noreferrer">
                          {s.outlet || hostOf(s.url)}: {s.title}
                        </a>
                        {s.supports && <span className="rs">{s.supports}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <ol className="sources">
                {c.sources.map((s, i) => {
                  const primary = PRIMARY_SOURCE_TYPES.includes(s.type);
                  return (
                    <li key={s.id} id={`src-${c.id}-${s.id}`}>
                      <span className="sid">{i + 1}</span>
                      <div>
                        <a className="stitle" href={s.url} target="_blank" rel="noreferrer">
                          {s.title} <ExternalLink size={13} style={{ verticalAlign: -1 }} />
                        </a>
                        <div className="smeta">
                          <span className={`stype${primary ? ' primary' : ''}`}>{SOURCE_TYPE_LABEL[s.type]}</span>
                          {s.spotlight && <span className="stype spot">Under the radar</span>}
                          <span>{s.outlet}</span>
                          {s.date && <span>{fmtDate(s.date)}</span>}
                          <span>{hostOf(s.url)}</span>
                          {!s.checked && <span className="unchecked">not opened by us</span>}
                          {s.archiveUrl ? (
                            <a href={s.archiveUrl} target="_blank" rel="noreferrer">
                              <strong>saved copy (original offline or blocked)</strong>
                            </a>
                          ) : (
                            <a href={archiveUrl(s.url)} target="_blank" rel="noreferrer" className="muted">archived copy</a>
                          )}
                        </div>
                        {s.supports && <div className="ssup">{s.supports}</div>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </article>

          <aside>
            <div className="side-box">
              <h2 className="block-title">Share the receipts</h2>
              <ShareBar c={c} notify={notify} />
            </div>

            {people.length > 0 && (
              <div className="side-box">
                <h2 className="block-title">Who is in this</h2>
                <div className="people-list">
                  {[...persons, ...orgs].slice(0, 12).map((p) => (
                    <a key={p.id} className="person-row" href={href.person(p.id)}>
                      <Avatar entity={p} />
                      <span>
                        <span className="pname">{p.name}</span>
                        <span className="prole" style={{ display: 'block' }}>
                          {p.party ? `${partyLabel(p.party)}. ` : ''}
                          {p.role}
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {threads.length > 0 && (
              <div className="side-box">
                <h2 className="block-title">Part of these chains</h2>
                <div className="related">
                  {threads.map((t) => (
                    <a key={t.id} href={`${href.connections()}?thread=${t.id}`}>
                      <div className="rh">{t.title}</div>
                      <div className="why">{t.steps.length} steps</div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {people.length > 0 && (
              <div className="side-box">
                <h2 className="block-title">Its web</h2>
                <CaseWeb c={c} />
                <a className="btn small ghost" style={{ marginTop: 10 }} href={href.connections(c.people.find((p) => (ENTITY_BY_ID[p]?.caseIds.length || 0) > 1) || c.people[0])}>
                  Open the full map
                </a>
              </div>
            )}

            {related.length > 0 && (
              <div className="side-box">
                <h2 className="block-title">Connected cases</h2>
                <div className="related">
                  {related.map(({ other, link }) => (
                    <div key={other.id} className="rel-item">
                      <a href={href.case(other.id)}>
                        <div className="rh">{other.headline}</div>
                        <div className="why">{link.kind === 'shared' ? 'Same people' : link.why}</div>
                      </a>
                      <TieEvidence link={link} other={other} />
                    </div>
                  ))}
                </div>
                <a className="btn small ghost" style={{ marginTop: 12 }} href={href.connections(c.people[0])}>
                  See the web
                </a>
              </div>
            )}
          </aside>
        </div>
      </div>
      <Toast text={toast} />
    </main>
  );
}
