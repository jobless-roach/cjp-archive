import { useMemo, useState } from 'react';
import { CIRCUS, CIRCUS_CATS, DEBATE_COUNTS, type CircusCategory, type CircusItem, type CircusVideo } from '../data/circus';
import { fmtDate } from '../lib/format';

const nf = (n: number) => n.toLocaleString('en-IN');

function when(d: string) {
  if (/^\d{4}$/.test(d)) return d;
  if (/^\d{4}-\d{2}$/.test(d)) return new Date(`${d}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  return fmtDate(d);
}

const KIND_LABEL: Record<CircusVideo['kind'], string> = {
  clip: 'The clip',
  'fact-check': 'Fact-check video',
  critique: 'Media critique',
  report: 'News report',
  response: 'Their response',
};

/** Thumbnail first; the YouTube player loads only when someone presses play. */
function Clip({ v, title }: { v: CircusVideo; title: string }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <div className="cl-video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
          title={v.title || title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <button className="cl-video cl-thumb" onClick={() => setPlaying(true)} aria-label={`Play video: ${v.title || title}`}>
      <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" />
      <span className="cl-play" aria-hidden>
        <svg viewBox="0 0 24 24" width="26" height="26">
          <path d="M8 5v14l11-7z" fill="currentColor" />
        </svg>
      </span>
      <span className="cl-vkind">{KIND_LABEL[v.kind]}</span>
    </button>
  );
}

function Moment({ x }: { x: CircusItem }) {
  const cat = CIRCUS_CATS[x.category];
  const [vi, setVi] = useState(0);
  const v = x.videos[vi];
  return (
    <article className={`cl${v ? '' : ' no-video'}`} id={`circus-${x.id}`} style={{ ['--cc' as string]: cat.color }}>
      <div className="cl-media">
        {v ? (
          <>
            <Clip key={v.id} v={v} title={x.title} />
            <p className="cl-vmeta">
              {v.by && <span>YouTube: {v.by}</span>}
              {x.videos.length > 1 && (
                <span className="cl-vpick">
                  {x.videos.map((o, i) => (
                    <button key={o.id} className={i === vi ? 'on' : ''} onClick={() => setVi(i)}>
                      {KIND_LABEL[o.kind]}
                    </button>
                  ))}
                </span>
              )}
            </p>
          </>
        ) : (
          <div className="cl-card-quote" aria-hidden>
            <span className="cl-ch">{x.channel}</span>
            <span className="cl-q">"{x.said.split(/(?<=[.!?])\s/)[0]}"</span>
          </div>
        )}
      </div>
      <div className="cl-text">
        <p className="cl-meta">
          <span className="cl-cat">{cat.label}</span>
          <span>{when(x.date)}</span>
        </p>
        <h3 className="cl-title">{x.title}</h3>
        <p className="cl-who">
          <b>{x.channel}</b>
          {x.anchor && <> · {x.anchor}</>}
        </p>
        <dl className="cl-facts">
          <div className="said">
            <dt>What they said</dt>
            <dd>
              {x.said}
              {x.saidHindi && <span className="cl-hindi">{x.saidHindi}</span>}
            </dd>
          </div>
          <div className="truth">
            <dt>What's true</dt>
            <dd>{x.truth}</dd>
          </div>
          {x.outcome && (
            <div className="after">
              <dt>What happened next</dt>
              <dd>{x.outcome}</dd>
            </div>
          )}
        </dl>
        <p className="cl-src">
          <span>Sources:</span>
          {x.sources.map((s, i) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer" title={s.title}>
              {s.outlet}
              {s.type === 'fact-check' ? ' fact-check' : ''}
              {s.date ? ` (${s.date.slice(0, 4)})` : ''}
              {i < x.sources.length - 1 ? ',' : ''}
            </a>
          ))}
        </p>
      </div>
    </article>
  );
}

function PrimeTimeMenu() {
  return (
    <div className="ptm">
      {DEBATE_COUNTS.map((d) => {
        const max = Math.max(...d.rows.map((r) => r.value));
        return (
          <figure key={d.id} className="ptm-card">
            <figcaption>
              <b>{d.title}</b>
              <span className="ptm-who">{d.who}</span>
            </figcaption>
            <ol>
              {d.rows.map((r) => (
                <li key={r.label} className={r.value / max < 0.05 ? 'low' : ''}>
                  <span className="ptm-l">{r.label}</span>
                  <span className="ptm-t">
                    <span className="ptm-b" style={{ width: `${Math.max(r.value ? 1.2 : 0, (r.value / max) * 100)}%` }} />
                  </span>
                  <span className="ptm-v">{r.value === 0 ? 'Zero' : nf(r.value)}</span>
                </li>
              ))}
            </ol>
            <p className="ptm-note">
              Other topics are left out. Source:{' '}
              <a href={d.source.url} target="_blank" rel="noreferrer">
                {d.source.outlet}, {d.source.date.slice(0, 4)}
              </a>
            </p>
          </figure>
        );
      })}
    </div>
  );
}

/** Normalise channel names so "Zee News (DNA)" and "Zee News" count together. */
const CHANNELS = ['Zee News', 'Aaj Tak', 'Republic', 'Times Now', 'News18', 'ABP', 'India TV', 'Sudarshan', 'News Nation', 'India Today', 'ANI', 'DD News'];
const channelsOf = (x: CircusItem) => CHANNELS.filter((c) => `${x.channel} ${x.anchor}`.toLowerCase().includes(c.toLowerCase()));

export function Circus() {
  const [cat, setCat] = useState<CircusCategory | 'all'>('all');
  const [channel, setChannel] = useState<string>('');
  const [videoOnly, setVideoOnly] = useState(false);
  const counts = useMemo(() => CIRCUS.reduce<Record<string, number>>((a, x) => ((a[x.category] = (a[x.category] || 0) + 1), a), {}), []);
  const byChannel = useMemo(
    () =>
      CHANNELS.map((c) => ({ c, n: CIRCUS.filter((x) => channelsOf(x).includes(c)).length }))
        .filter((r) => r.n > 0)
        .sort((a, b) => b.n - a.n),
    [],
  );
  const withVideo = CIRCUS.filter((x) => x.videos.length).length;
  const list = CIRCUS.filter((x) => (cat === 'all' || x.category === cat) && (!channel || channelsOf(x).includes(channel)) && (!videoOnly || x.videos.length));
  const maxCh = byChannel[0]?.n || 1;
  return (
    <section className="section circus" id="circus">
      <div className="wrap">
        <header className="circus-head" data-rail="The circus">
          <h2 className="circus-title">The circus</h2>
          <p className="dek">
            Indian news channels have told viewers that Indian forces took Karachi, that the new ₹2,000 note carried a GPS chip, and that a goddess sat on the prime minister's tongue. Here are {CIRCUS.length} moments like that,{' '}
            {withVideo} of them with video. Watch the clip, then read what really happened. Each one links to the fact-check, court order or news report behind it.
          </p>
        </header>

        <div className="circus-intro">
          <div className="whoaired">
            <h3 className="h3">Who aired the most of these</h3>
            <p className="muted">Channels named in the {CIRCUS.length} moments below. Tap one to see only its moments.</p>
            <ol>
              {byChannel.map((r) => (
                <li key={r.c}>
                  <button className={channel === r.c ? 'on' : ''} onClick={() => setChannel((c) => (c === r.c ? '' : r.c))} aria-pressed={channel === r.c}>
                    <span className="wa-l">{r.c}</span>
                    <span className="wa-t">
                      <span style={{ width: `${(r.n / maxCh) * 100}%` }} />
                    </span>
                    <span className="wa-v">{r.n}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <PrimeTimeMenu />
        </div>

        <div className="circus-controls">
          <div className="circus-filter" role="group" aria-label="Filter by kind">
            <button className={`cxf${cat === 'all' ? ' on' : ''}`} onClick={() => setCat('all')} aria-pressed={cat === 'all'}>
              All kinds <small>{CIRCUS.length}</small>
            </button>
            {(Object.keys(CIRCUS_CATS) as CircusCategory[])
              .filter((k) => counts[k])
              .map((k) => (
                <button key={k} className={`cxf${cat === k ? ' on' : ''}`} style={{ ['--cc' as string]: CIRCUS_CATS[k].color }} onClick={() => setCat(k)} aria-pressed={cat === k} title={CIRCUS_CATS[k].line}>
                  {CIRCUS_CATS[k].label} <small>{counts[k]}</small>
                </button>
              ))}
          </div>
          <div className="circus-filter2">
            <label className="cx-check">
              <input type="checkbox" checked={videoOnly} onChange={(e) => setVideoOnly(e.target.checked)} /> Only moments with video
            </label>
            {channel && (
              <button className="cx-clear" onClick={() => setChannel('')}>
                Showing {channel} only. Show all channels
              </button>
            )}
          </div>
        </div>
        <p className="circus-count" aria-live="polite">
          {list.length === CIRCUS.length ? `All ${list.length} moments, newest first.` : `${list.length} of ${CIRCUS.length} moments.`}
          {cat !== 'all' && ` ${CIRCUS_CATS[cat].line}.`}
        </p>

        <div className="cl-list">
          {list.map((x) => (
            <Moment key={x.id} x={x} />
          ))}
          {!list.length && (
            <p className="circus-empty">
              Nothing matches these filters.{' '}
              <button
                onClick={() => {
                  setCat('all');
                  setChannel('');
                  setVideoOnly(false);
                }}
              >
                Clear filters
              </button>
            </p>
          )}
        </div>
        <p className="circus-foot">
          What goes in: something a news channel or its anchor aired, or a leader said on TV, that a fact-checker, court, regulator or named news outlet has documented. Satire and clips nobody has verified stay out. Videos play
          from YouTube and may be taken down by their owners.
        </p>
      </div>
    </section>
  );
}
