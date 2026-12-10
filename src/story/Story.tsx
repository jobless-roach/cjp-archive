import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { UnitEngine, type HoverEvent } from './engine';
import type { Tag } from './formations';
import { buildSlides, PARTS } from './slides';
import { daysInPower, REDUCED } from './viz';
import { href } from '../lib/router';
import './story.css';

const isWide = () => window.innerWidth >= 900 && window.innerWidth > window.innerHeight * 1.05;
const pad = (n: number) => String(n).padStart(2, '0');

export default function Story({ start = 0 }: { start?: number }) {
  const slides = useMemo(() => buildSlides(), []);
  const clamp = useCallback((n: number) => Math.max(0, Math.min(slides.length - 1, n)), [slides.length]);
  const [i, setI] = useState(() => clamp(start));
  const [wide, setWide] = useState(isWide);
  const [tags, setTags] = useState<{ key: string; list: Tag[] }>({ key: '', list: [] });
  const [hover, setHover] = useState<HoverEvent | null>(null);
  const [partCard, setPartCard] = useState<number | null>(null);
  const [glFailed, setGlFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [srcOpen, setSrcOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<UnitEngine | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevI = useRef(-1);
  const wheelLock = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const days = useMemo(daysInPower, []);

  /* ---------- engine lifecycle ---------- */
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    try {
      const e = new UnitEngine(cv);
      e.onHover = setHover;
      engineRef.current = e;
    } catch {
      setGlFailed(true);
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const on = () => setWide(isWide());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  useEffect(() => setI(clamp(start)), [start, clamp]);

  /* ---------- scene per slide ---------- */
  useEffect(() => {
    const sc = slides[i].scene({ wide });
    if (!sc) return;
    setTags({ key: `${sc.f.key}-${i}`, list: sc.tags });
    engineRef.current?.setFormation({ ...sc.f, labels: sc.tags.map((t) => t.pos) });
  }, [i, wide, slides]);

  useEffect(() => {
    engineRef.current?.setLabelElements(labelRefs.current.slice(0, tags.list.length));
  }, [tags]);

  /* ---------- part title cards ---------- */
  useEffect(() => {
    const p = slides[i].part;
    const prev = prevI.current >= 0 ? slides[prevI.current]?.part : undefined;
    const forward = i > prevI.current;
    prevI.current = i;
    if (!p || p === prev || !forward) {
      setPartCard(null);
      return;
    }
    setPartCard(p);
    const t = window.setTimeout(() => setPartCard(null), REDUCED ? 500 : 3200);
    return () => window.clearTimeout(t);
  }, [i, slides]);

  /* ---------- url ---------- */
  useEffect(() => {
    window.history.replaceState(null, '', `#/story/${i + 1}`);
    setSrcOpen(false);
    setHover(null);
  }, [i]);

  /* ---------- navigation ---------- */
  const go = useCallback((d: number) => setI((x) => clamp(x + d)), [clamp]);
  const nav = useMemo(
    () => ({
      go: (k: number) => {
        setPlaying(false);
        setI(clamp(k));
      },
    }),
    [clamp],
  );
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [i]);
  // While the part menu is open, Escape closes it (instead of leaving the story) and a click outside dismisses it.
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      setMenu(false);
    };
    const onDown = (e: PointerEvent) => !(e.target as Element).closest?.('.st-part-wrap') && setMenu(false);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [menu]);
  const firstOfPart = useMemo(() => {
    const m: Record<number, number> = {};
    slides.forEach((s, k) => s.part != null && m[s.part] == null && (m[s.part] = k));
    return m;
  }, [slides]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
        // Enter or Space on a focused link or button (contents, part menu, recap cards) should press it, not turn the page.
        if ((e.key === 'Enter' || e.key === ' ') && (e.target instanceof HTMLAnchorElement || e.target instanceof HTMLButtonElement)) return;
        e.preventDefault();
        setPlaying(false);
        go(1);
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        setPlaying(false);
        go(-1);
      } else if (e.key === 'Home') setI(0);
      else if (e.key === 'End') setI(slides.length - 1);
      else if (e.key === 'Escape') window.location.hash = href.home();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, slides.length]);

  const onWheel = (e: React.WheelEvent) => {
    const el = e.target as HTMLElement;
    const scroller = el.closest('.st-copy') as HTMLElement | null;
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 4) {
      const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      const atTop = scroller.scrollTop <= 0;
      if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) return;
    }
    const now = performance.now();
    if (now < wheelLock.current || Math.abs(e.deltaY) < 18) return;
    wheelLock.current = now + 1100;
    setPlaying(false);
    go(e.deltaY > 0 ? 1 : -1);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const t0 = touch.current;
    touch.current = null;
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0.x;
    const dy = e.changedTouches[0].clientY - t0.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      setPlaying(false);
      go(dx < 0 ? 1 : -1);
    }
  };

  /* ---------- autoplay ---------- */
  useEffect(() => {
    if (!playing) return;
    if (i >= slides.length - 1) {
      setPlaying(false);
      return;
    }
    const ms = (slides[i].layout === 'wide' ? 13000 : 9500) + (partCard ? 2000 : 0);
    const t = window.setTimeout(() => go(1), ms);
    return () => window.clearTimeout(t);
  }, [playing, i, slides, go, partCard]);

  const slide = slides[i];
  const part = PARTS.find((p) => p.n === slide.part);
  const groups = useMemo(() => {
    const g: { part?: number; idx: number[] }[] = [];
    slides.forEach((s, k) => {
      const last = g[g.length - 1];
      if (last && last.part === s.part) last.idx.push(k);
      else g.push({ part: s.part, idx: [k] });
    });
    return g;
  }, [slides]);

  return (
    <div className={`st-root${wide ? ' is-wide' : ' is-narrow'}${glFailed ? ' no-gl' : ''}`} onWheel={onWheel} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <canvas ref={canvasRef} className="st-canvas" aria-hidden />
      <div className="st-fx" aria-hidden />

      {/* labels pinned to the 3D scene */}
      <div className="st-tags" aria-hidden key={tags.key}>
        {tags.list.map((t, k) => (
          <div key={k} ref={(el) => {
              labelRefs.current[k] = el;
            }} className={`st-tag ${t.tone || 'paper'}`}>
            <div style={{ animationDelay: `${1.2 + k * 0.08}s` }}>
              <span className="st-tag-box">
                <b>{t.big}</b>
                {t.small && <small>{t.small}</small>}
              </span>
            </div>
          </div>
        ))}
      </div>

      {hover && (
        <div className="st-hover" style={{ left: Math.min(hover.x + 16, window.innerWidth - 340), top: Math.min(hover.y + 16, window.innerHeight - 140) }}>
          <b>{hover.title}</b>
          {hover.sub && <span>{hover.sub}</span>}
          <em>Click to open the case</em>
        </div>
      )}

      {/* slides */}
      {slides.map((s, k) => {
        const on = k === i && partCard == null;
        return (
          <section key={s.id} className={`st-slide ${s.layout || 'left'}${k === i ? ' cur' : ''}${on ? ' on' : ''}`} aria-hidden={k !== i}>
            <div className="st-copy">{k === i || Math.abs(k - i) <= 1 ? s.body(on, nav) : null}</div>
          </section>
        );
      })}

      {/* part title card */}
      {partCard != null && (
        <div className="st-partcard" key={partCard} onClick={() => setPartCard(null)}>
          <span className="ghost" aria-hidden>
            {String(partCard).padStart(2, '0')}
          </span>
          <div className="st-partcard-in">
            <span className="n">Part {partCard} of {PARTS.length}</span>
            <span className="t">{PARTS.find((p) => p.n === partCard)?.title}</span>
            <span className="bar" />
            <span className="q">{PARTS.find((p) => p.n === partCard)?.q}</span>
          </div>
        </div>
      )}

      {/* HUD */}
      <div className="st-progress" role="tablist" aria-label="Slides">
        {groups.map((g, gi) => (
          <div key={gi} className="st-prog-group" style={{ flexGrow: g.idx.length }} title={g.part ? `Part ${g.part}: ${PARTS.find((p) => p.n === g.part)?.title}` : undefined}>
            {g.idx.map((k) => (
              <button key={k} className={`st-prog${k < i ? ' done' : ''}${k === i ? ' cur' : ''}`} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} role="tab" aria-selected={k === i}>
                <span />
              </button>
            ))}
          </div>
        ))}
      </div>

      <header className="st-hud-top">
        <a className="st-logo" href={href.home()}>
          CJP Archive
        </a>
        <div className="st-part-wrap">
          <button className="st-part-lbl" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="true" title="Jump to a part">
            {part ? (
              <>
                <span className="n">
                  Part {part.n} of {PARTS.length}
                </span>
                {part.title}
              </>
            ) : i === 0 ? (
              'A story in eight parts'
            ) : (
              'The archive'
            )}
            <ChevronDown size={15} className="chev" aria-hidden />
          </button>
          {menu && (
            <ol className="st-part-menu" role="menu">
              {PARTS.filter((p) => firstOfPart[p.n] != null).map((p) => (
                <li key={p.n}>
                  <button role="menuitem" className={part?.n === p.n ? 'on' : ''} onClick={() => nav.go(firstOfPart[p.n])}>
                    <b>{String(p.n).padStart(2, '0')}</b>
                    <span>
                      {p.title}
                      <small>{p.q}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <span className="st-clock" title="Days since the oath on 26 May 2014">
          Day {days.toLocaleString('en-IN')}
        </span>
        <a className="st-x" href={href.home()} aria-label="Close the story">
          <X size={18} />
        </a>
      </header>

      <footer className="st-hud-bot">
        <div className={`st-src${srcOpen ? ' open' : ''}`}>
          {slide.sources && slide.sources.length > 0 && (
            <>
              <button className="st-src-btn" onClick={() => setSrcOpen((v) => !v)} aria-expanded={srcOpen}>
                {srcOpen ? <X size={13} /> : null}
                {slide.sources.length === 1 ? 'Source' : `Sources (${slide.sources.length})`}
              </button>
              <span className="st-src-list">
                {slide.sources.map((s, k) =>
                  s.url ? (
                    <a key={k} href={s.url} target={s.url.startsWith('#') ? undefined : '_blank'} rel="noreferrer">
                      {s.text}
                    </a>
                  ) : (
                    <span key={k}>{s.text}</span>
                  ),
                )}
              </span>
            </>
          )}
        </div>
        <div className="st-nav">
          <button className="st-navbtn" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button className="st-navbtn" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous">
            <ChevronLeft size={20} />
          </button>
          <span className="st-count-lbl">
            {pad(i + 1)} <span>/ {pad(slides.length)}</span>
          </span>
          <button className="st-navbtn next" onClick={() => go(1)} disabled={i === slides.length - 1} aria-label="Next">
            <ChevronRight size={20} />
          </button>
        </div>
      </footer>
    </div>
  );
}
