import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Play, Search, Star } from 'lucide-react';
import { atlas, CASES, casesInChapter } from '../data/atlas';
import { CHAPTER_BY_ID } from '../data/meta';
import type { ChapterId } from '../types/atlas';
import { href, type Route } from '../lib/router';
import { LINE_BY_ID, type LineId } from '../lib/sitemap';
import { currentStation, IndexOverlay, ScrollProgress, useShortcuts, useTrail } from './Navigator';
import { GitHubMark, Logo } from './Logo';
import { ISSUES_URL, REPO_URL, SOCIAL, TAGLINE } from '../lib/site';

interface NavItem {
  to: string;
  label: string;
  line: string;
  match: Route['name'][];
}

/** Main links, in priority order. When the header is too narrow, links fold into "More" from the end. */
const NAV: NavItem[] = [
  { to: href.wash(), label: 'Washing machine', line: 'Accused, joined the BJP, case went quiet', match: ['washing-machine'] },
  { to: href.money(), label: 'Money heist', line: 'Raided, then donated: the bond files', match: ['money'] },
  { to: href.overpaid(), label: 'Mehenga Mart', line: 'Paid too much: public money at many times the fair price', match: ['overpaid'] },
  { to: href.tv(), label: 'GODI media', line: 'What TV said, and the circus', match: ['tv'] },
  { to: href.numbers(), label: 'Modi-fied', line: 'India in numbers: every chart, CAG year by year', match: ['numbers'] },
  { to: href.connections(), label: 'Connections', line: 'Who links to whom, on one map', match: ['connections', 'person'] },
  { to: href.timeline(), label: 'Timeline', line: 'Every case by the year it started', match: ['timeline'] },
];

const FEATURES: NavItem[] = [
  { to: href.worse(), label: 'What got worse', line: 'Each worsening and the best excuse for it', match: ['worse'] },
  { to: href.all(), label: 'All cases', line: 'Every file, sortable', match: ['all', 'case'] },
];

/** Chapters grouped by the metro line they sit on. */
const CHAPTER_LINES: { line: LineId; ids: ChapterId[] }[] = [
  { line: 'agency', ids: ['washing-machine', 'agency-raj', 'deals', 'protected', 'rigging-referee'] },
  { line: 'money', ids: ['bonds-money', 'cronies', 'public-loot', 'fled', 'state-scams'] },
  { line: 'media', ids: ['godi-media', 'muzzled', 'spy-deals'] },
  { line: 'hidden', ids: ['cover-up', 'collapse', 'policy-harm'] },
];

function Investigations({ route, folded }: { route: Route; folded: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(0);
  const hoverAt = useRef(0);
  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const on = [...FEATURES, ...folded].some((f) => f.match.includes(route.name)) || route.name === 'chapter';
  return (
    <div
      className={`mega${open ? ' open' : ''}`}
      ref={ref}
      onMouseEnter={() => {
        window.clearTimeout(timer.current);
        hoverAt.current = Date.now();
        setOpen(true);
      }}
      onMouseLeave={() => {
        timer.current = window.setTimeout(() => setOpen(false), 160);
      }}
    >
      <button className={`mnav-a${on ? ' on' : ''}`} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => (Date.now() - hoverAt.current < 500 ? true : !o))}>
        More <ChevronDown size={15} className="mega-chev" />
      </button>
      {open && (
        <div className="mega-panel" role="menu">
          <div className="mega-feat">
            <span className="mega-k">Start here</span>
            {[...folded, ...FEATURES].map((f) => (
              <a key={f.to} href={f.to} className={f.match.includes(route.name) ? 'on' : ''}>
                <b>{f.label}</b>
                <span>{f.line}</span>
              </a>
            ))}
            <a href={href.method()} className="mega-method">
              <b>How we check</b>
              <span>Evidence badges and endings</span>
            </a>
          </div>
          <div className="mega-ch">
            <span className="mega-k">Chapters, by line</span>
            <div className="mega-lines">
              {CHAPTER_LINES.map(({ line, ids }) => {
                const l = LINE_BY_ID[line];
                return (
                  <div key={line} className="mega-line" style={{ ['--lc' as string]: l.color }}>
                    <span className="mega-lname">{l.name}</span>
                    {ids.map((id) => {
                      const ch = CHAPTER_BY_ID[id];
                      const n = casesInChapter(id).length;
                      if (!ch || !n) return null;
                      return (
                        <a key={id} href={href.chapter(id)} className={route.name === 'chapter' && route.id === id ? 'on' : ''}>
                          <i />
                          {ch.title}
                          <small>{n}</small>
                        </a>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Always-visible link to the code and data. Stars and forks are how the repo gets found on GitHub. */
export function GitHubButton({ className = '' }: { className?: string }) {
  return (
    <a className={`gh-btn ${className}`} href={REPO_URL} target="_blank" rel="noopener" aria-label="Open source: the code and data on GitHub">
      <GitHubMark size={17} />
      <span className="gh-txt">GitHub</span>
      <span className="gh-star">
        <Star size={12} strokeWidth={2.5} /> Star
      </span>
    </a>
  );
}

export function Masthead({ route }: { route: Route }) {
  const [indexOpen, setIndexOpen] = useState(false);
  const openIndex = useCallback(() => setIndexOpen(true), []);
  const closeIndex = useCallback(() => setIndexOpen(false), []);
  useEffect(() => setIndexOpen(false), [route]);
  useShortcuts(openIndex);
  useTrail(route);
  const here = currentStation(route);
  const hereLine = here ? LINE_BY_ID[here.lines[here.lines.length - 1]] : undefined;
  const navRef = useRef<HTMLElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(NAV.length);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const meas = measureRef.current;
    if (!nav || !meas) return;
    const calc = () => {
      const [story, more, ...items] = Array.from(meas.children).map((c) => (c as HTMLElement).offsetWidth + 2);
      let room = nav.clientWidth - story - 8;
      let n = 0;
      for (let i = 0; i < items.length; i++) {
        // The last link can use the space "More" would have taken.
        const need = items[i] + (i === items.length - 1 ? 0 : more);
        if (room - need < 0) break;
        room -= items[i];
        n++;
      }
      setFit(n);
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(nav);
    document.fonts?.ready.then(calc);
    return () => ro.disconnect();
  }, []);
  const shown = NAV.slice(0, fit);
  const folded = NAV.slice(fit);
  return (
    <>
      <header className="mast">
        <div className="wrap mast-in">
          <a className="logo" href={href.home()} aria-label="CJP Archive, front page">
            <Logo />
          </a>
          <nav className="mnav" aria-label="Main" ref={navRef}>
            <div className="mnav-measure" ref={measureRef} aria-hidden>
              <span className="mnav-story">
                <Play size={13} /> Story
              </span>
              <span className="mnav-a">
                More <ChevronDown size={15} />
              </span>
              {NAV.map((n) => (
                <span key={n.to} className="mnav-a">
                  {n.label}
                </span>
              ))}
            </div>
            <a href={href.story()} className={`mnav-story${route.name === 'story' ? ' on' : ''}`}>
              <Play size={13} fill="currentColor" /> Story
            </a>
            {shown.map((n) => (
              <a key={n.to} href={n.to} className={`mnav-a${n.match.includes(route.name) ? ' on' : ''}`}>
                {n.label}
              </a>
            ))}
            <Investigations route={route} folded={folded} />
          </nav>
          <GitHubButton />
          <button className="index-btn" onClick={openIndex} aria-label="Open the index: map of the site and search">
            <span className="index-ico" aria-hidden style={{ ['--lc' as string]: hereLine?.color || 'var(--red)' }}>
              <i />
              <i />
              <i />
            </span>
            <span className="index-txt">Index</span>
            <span className="index-search hide-sm" aria-hidden>
              <Search size={15} />
            </span>
            <kbd className="kbd hide-touch">/</kbd>
          </button>
        </div>
        <ScrollProgress />
      </header>
      {indexOpen && <IndexOverlay route={route} onClose={closeIndex} />}
    </>
  );
}

export function Ticker() {
  const items = useMemo(() => {
    const pool = CASES.filter((c) => c.evidence !== 'allegation').slice(0, 60);
    const picked = pool.sort((a, b) => a.id.localeCompare(b.id)).filter((_, i) => i % 2 === 0).slice(0, 14);
    return picked.length ? picked : CASES.slice(0, 10);
  }, []);
  if (!items.length) return null;
  const row = items.map((c) => (
    <a key={c.id} href={href.case(c.id)}>
      {c.headline}
    </a>
  ));
  return (
    <div className="ticker" aria-hidden>
      <div className="ticker-track">
        {row.flatMap((el, i) => [el, <span key={`s${i}`} className="sep">■</span>])}
        {row.flatMap((el, i) => [<a key={`b${i}`} href={el.props.href}>{el.props.children}</a>, <span key={`t${i}`} className="sep">■</span>])}
      </div>
    </div>
  );
}

const nf = (n: number) => n.toLocaleString('en-IN');

export function Footer() {
  const s = atlas.stats;
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div className="foot-about">
          <Logo />
          <p>
            {nf(s.cases)} cases. {nf(s.sources)} sources, {nf(s.primarySources)} of them court orders, audits, Parliament answers or official data. Every claim links to the record it comes from. Where something is only an allegation, the badge says so.
          </p>
          <p>
            Found an error? The record is what matters. Check the source we cite; if we got it wrong, <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">open an issue on GitHub</a> and we will fix it in public. <a href={href.method()}>How we label evidence</a>.
          </p>
          <p>
            <strong>{TAGLINE}</strong> All the code and data behind this site are public. Copy it, check it, host a mirror: <a href={REPO_URL} target="_blank" rel="noopener noreferrer">github.com/jobless-roach/cjp-archive</a>.
          </p>
          <p className="mono foot-built">Data built {new Date(atlas.generatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
        </div>
        <nav className="foot-links" aria-label="More">
          <div className="foot-g">
            <span className="foot-k">Start</span>
            <a href={href.story()}>Watch the story</a>
            <a href={href.worse()}>What got worse</a>
            <a href={href.all()}>All cases</a>
            <a href={href.method()}>How we check</a>
            <a href={href.about()}>About this archive</a>
          </div>
          <div className="foot-g">
            <span className="foot-k">Investigations</span>
            <a href={href.wash()}>Washing machine</a>
            <a href={href.money()}>Money heist</a>
            <a href={href.overpaid()}>Mehenga Mart</a>
            <a href={href.tv()}>GODI media</a>
          </div>
          <div className="foot-g">
            <span className="foot-k">Explore</span>
            <a href={href.numbers()}>Modi-fied: all the numbers</a>
            <a href={href.connections()}>Connections</a>
            <a href={href.timeline()}>Year by year</a>
          </div>
          <div className="foot-g">
            <span className="foot-k">Open source</span>
            <a href={href.data()}>Download the data</a>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">Code and data on GitHub</a>
            <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">Report an error</a>
          </div>
          <div className="foot-g">
            <span className="foot-k">Follow</span>
            {SOCIAL.map((x) => (
              <a key={x.name} href={x.url} target="_blank" rel="me noopener noreferrer">
                {x.name}
              </a>
            ))}
          </div>
        </nav>
      </div>
    </footer>
  );
}
