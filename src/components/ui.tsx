import { useEffect, useState, type ReactNode } from 'react';
import {
  Ban, Banknote, Check, Circle, Copy, Download, EyeOff, FileText, Gavel, Handshake, Lock, Mic, Newspaper,
  Repeat, Scale, Search, Share2, Siren, Eraser,
} from 'lucide-react';
import type { CaseFile, Entity, Evidence, Kind, Outcome } from '../types/atlas';
import { CHAPTER_BY_ID, EVIDENCE_META, KIND_META, OUTCOME_META } from '../data/meta';
import { ENTITY_BY_ID } from '../data/atlas';
import { fmtDate, fmtShortDate, initials, toTime } from '../lib/format';
import { href, shareUrl } from '../lib/router';
import { downloadShareCard } from '../lib/shareCard';

export function EvidenceBadge({ ev, withLink = true }: { ev: Evidence; withLink?: boolean }) {
  const m = EVIDENCE_META[ev];
  const inner = (
    <>
      <i aria-hidden />
      {m.label}
    </>
  );
  return withLink ? (
    <a className={`ev ev-${ev}`} href={href.method()} title={m.explain} onClick={(e) => e.stopPropagation()}>
      {inner}
    </a>
  ) : (
    <span className={`ev ev-${ev}`} title={m.explain}>
      {inner}
    </span>
  );
}

export function OutcomeStamp({ outcome, big }: { outcome: Outcome; big?: boolean }) {
  const m = OUTCOME_META[outcome];
  return <span className={`stamp ${m.tone}${big ? ' big' : ''}`}>{m.stamp}</span>;
}

export function Avatar({ entity, size = '', name }: { entity?: Entity; size?: '' | 'lg' | 'xl'; name?: string }) {
  const [failed, setFailed] = useState(false);
  const label = entity?.name || name || '?';
  const sq = entity && entity.type !== 'person';
  return (
    <span className={`av ${size}${sq ? ' sq' : ''}`} title={label}>
      {entity?.photo && !failed ? (
        <img src={entity.photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      ) : (
        initials(label)
      )}
    </span>
  );
}

const KIND_ICON: Record<Kind, typeof Siren> = {
  probe: Search,
  raid: Siren,
  arrest: Lock,
  chargesheet: FileText,
  switch: Repeat,
  donation: Banknote,
  contract: Handshake,
  relief: Eraser,
  verdict: Gavel,
  report: Newspaper,
  denial: Ban,
  'cover-up': EyeOff,
  law: Scale,
  statement: Mic,
  event: Circle,
};

export function KindIcon({ kind }: { kind: Kind }) {
  const I = KIND_ICON[kind] || Circle;
  return <I strokeWidth={2.6} aria-hidden />;
}

export const kindGroup = (k: Kind) => KIND_META[k]?.group || 'quiet';

export function Faces({ ids, max = 4 }: { ids: string[]; max?: number }) {
  const people = ids.map((id) => ENTITY_BY_ID[id]).filter((e) => e && e.type === 'person').slice(0, max);
  if (!people.length) return null;
  return (
    <span className="faces">
      {people.map((p) => (
        <Avatar key={p.id} entity={p} />
      ))}
    </span>
  );
}

const STRIP_FILL: Record<string, string> = { heat: '#d7261e', switch: '#f2c230', money: '#14110f', relief: '#1e5b45', record: '#1f3a5f', quiet: '#cfc7b6' };

/** Mini timeline: dated events placed to scale, coloured by kind. */
export function MiniStrip({ c }: { c: CaseFile }) {
  const ev = c.timeline.filter((t) => toTime(t.date) != null);
  if (ev.length < 3) return null;
  const ts = ev.map((t) => toTime(t.date)!);
  const min = Math.min(...ts);
  const span = Math.max(Math.max(...ts) - min, 86400000 * 30);
  return (
    <div className="mini" aria-hidden>
      <div className="mini-line" />
      {ev.map((t, i) => (
        <span key={i} title={`${fmtShortDate(t.date)}: ${t.text}`} style={{ left: `${3 + ((toTime(t.date)! - min) / span) * 94}%`, background: STRIP_FILL[kindGroup(t.kind)] }} />
      ))}
      <span className="mini-a">{fmtShortDate(ev[0].date)}</span>
      <span className="mini-b">{fmtShortDate(ev[ev.length - 1].date)}</span>
    </div>
  );
}

export function CaseCard({ c, lead, showChapter = true }: { c: CaseFile; lead?: boolean; showChapter?: boolean }) {
  return (
    <a className={`card${lead ? ' lead' : ''}`} href={href.case(c.id)}>
      <div className="card-top">
        <span className="kicker">{showChapter ? CHAPTER_BY_ID[c.chapter]?.title : c.where}</span>
        <span className="mono muted">{fmtDate(c.dateStart).replace(/^\d+ /, '')}</span>
      </div>
      <h3 className="h3">{c.headline}</h3>
      {c.money && <div className="money">{c.money.label && c.money.label.length < 38 ? c.money.label : `₹${Math.round(c.money.crore).toLocaleString('en-IN')} cr`}</div>}
      <p>{c.dek}</p>
      <div className="card-foot">
        <EvidenceBadge ev={c.evidence} withLink={false} />
        <OutcomeStamp outcome={c.outcome} />
        <span style={{ marginLeft: 'auto' }}>
          <Faces ids={c.people} max={3} />
        </span>
      </div>
    </a>
  );
}

export function Toast({ text }: { text: string | null }) {
  return text ? <div className="toast" role="status">{text}</div> : null;
}

export function useToast(): [string | null, (t: string) => void] {
  const [t, setT] = useState<string | null>(null);
  return [
    t,
    (text: string) => {
      setT(text);
      window.setTimeout(() => setT(null), 2200);
    },
  ];
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function shareText(c: CaseFile): string {
  const ev = EVIDENCE_META[c.evidence].label;
  const primary = c.sources.find((s) => ['court', 'cag', 'parliament', 'govt'].includes(s.type)) || c.sources[0];
  return `*${c.headline}*\n${c.dek}\n${ev}. Source: ${primary?.outlet || ''}${primary?.date ? `, ${fmtDate(primary.date)}` : ''}\nAll receipts: ${shareUrl(c.id)}`;
}

export function ShareBar({ c, notify }: { c: CaseFile; notify: (t: string) => void }) {
  const url = shareUrl(c.id);
  const text = shareText(c);
  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: c.headline, text, url });
      } catch {
        /* user cancelled */
      }
    } else if (await copyText(text)) notify('Copied for sharing');
  };
  return (
    <div className="sharebar">
      <a className="btn small" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
        WhatsApp
      </a>
      <a className="btn small" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(c.headline)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">
        X
      </a>
      <button className="btn small ghost" onClick={async () => notify((await copyText(url)) ? 'Link copied' : 'Copy failed')}>
        <Copy size={14} /> Link
      </button>
      <button className="btn small ghost" onClick={() => downloadShareCard(c).then(() => notify('Card downloaded'))}>
        <Download size={14} /> Card
      </button>
      <button className="btn small ghost" onClick={nativeShare} aria-label="Share">
        <Share2 size={14} />
      </button>
    </div>
  );
}

/** path -> [card address, alt text]; written by scripts/prerender.mjs. Fetched once, when a page first shows a card. */
let cardsJson: Promise<Record<string, [string, string]>> | undefined;
type CardMap = Record<string, [string, string]>;
const loadCards = (): Promise<CardMap> =>
  (cardsJson ||= fetch('/og-cards.json')
    .then((r) => (r.ok ? (r.json() as Promise<CardMap>) : {}))
    .catch((): CardMap => ({})));

/**
 * The page's share card (the same picture WhatsApp and X show), so readers can save or forward it, and image
 * search finds it next to the words it illustrates. Renders nothing where the page has no card (local dev).
 */
export function ShareCardImage({ path, what = 'Share card for this page.' }: { path: string; what?: string }) {
  const [card, setCard] = useState<[string, string] | undefined>();
  useEffect(() => {
    let live = true;
    loadCards().then((m) => live && setCard(m[path]));
    return () => {
      live = false;
    };
  }, [path]);
  if (!card) return null;
  const [src, alt] = card;
  return (
    <figure className="share-card">
      <a href={src} target="_blank" rel="noopener" title="Open the full-size card">
        <img src={src} alt={alt} width={1200} height={630} loading="lazy" decoding="async" />
      </a>
      <figcaption className="mono">
        {what} Free to reuse under CC BY 4.0 with a link back. <a href={src} download>Save image</a>
      </figcaption>
    </figure>
  );
}

export function SectionHead({ num, title, children, action }: { num?: string; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="sec-head">
      <div>
        {num && <div className="sec-num">{num}</div>}
        <h2 className="h2">{title}</h2>
        {children && <p className="dek">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function CheckMark() {
  return <Check size={14} strokeWidth={3} />;
}
