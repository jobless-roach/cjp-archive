import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Archive, ExternalLink } from 'lucide-react';
import { GLOSSARY, type Term } from '../data/glossary';
import { PRIMARY_SOURCE_TYPES, SOURCE_TYPE_LABEL } from '../data/meta';
import type { CaseFile } from '../types/atlas';
import { fmtDate, hostOf } from '../lib/format';

export const archiveUrl = (url: string) => `https://web.archive.org/web/2026/${url}`;

/* ---------- shared popover behaviour: click to open, Escape / outside click to close ---------- */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

/* ---------- glossary ---------- */
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ENTRIES: { re: RegExp; term: Term }[] = GLOSSARY.flatMap((t) =>
  t.match.map((m) => ({ re: new RegExp(`(?<![\\w-])${escapeRe(m)}(?![\\w-])`, t.cs ? '' : 'i'), term: t })),
);

function GlossTerm({ text, term }: { text: string; term: Term }) {
  const p = usePopover();
  return (
    <span className="pop-wrap" ref={p.ref}>
      <button type="button" className="gloss" onClick={() => p.setOpen((o) => !o)} aria-expanded={p.open}>
        {text}
      </button>
      {p.open && (
        <span className="pop gloss-pop" role="dialog">
          <strong>{term.title}</strong>
          <span>{term.def}</span>
        </span>
      )}
    </span>
  );
}

/** Underlines the first appearance of each glossary term; tap shows a plain-language definition. */
export function Explained({ text, seen }: { text: string; seen?: Set<string> }) {
  const used = seen || new Set<string>();
  const nodes: ReactNode[] = [];
  let rest = text;
  let key = 0;
  for (let guard = 0; guard < 12 && rest; guard++) {
    let best: { idx: number; len: number; term: Term } | null = null;
    for (const { re, term } of ENTRIES) {
      if (used.has(term.title)) continue;
      const m = re.exec(rest);
      if (m && (!best || m.index < best.idx)) best = { idx: m.index, len: m[0].length, term };
    }
    if (!best) break;
    nodes.push(rest.slice(0, best.idx));
    nodes.push(<GlossTerm key={key++} text={rest.slice(best.idx, best.idx + best.len)} term={best.term} />);
    used.add(best.term.title);
    rest = rest.slice(best.idx + best.len);
  }
  nodes.push(rest);
  return <>{nodes}</>;
}

/* ---------- citation chips with a source preview ---------- */
function CiteChip({ c, id, n }: { c: CaseFile; id: string; n: number }) {
  const p = usePopover();
  const s = c.sources.find((x) => x.id === id);
  if (!s) return null;
  const primary = PRIMARY_SOURCE_TYPES.includes(s.type);
  return (
    <span className="pop-wrap" ref={p.ref}>
      <button type="button" className={`cite-chip${primary ? ' primary' : ''}`} onClick={() => p.setOpen((o) => !o)} aria-expanded={p.open} aria-label={`Source ${n}: ${s.title}`}>
        {n}
      </button>
      {p.open && (
        <span className="pop cite-pop" role="dialog">
          <span className="cite-pop-meta">
            <span className={`stype${primary ? ' primary' : ''}`}>{SOURCE_TYPE_LABEL[s.type]}</span>
            <span>{s.outlet}</span>
            {s.date && <span>{fmtDate(s.date)}</span>}
          </span>
          <strong>{s.title}</strong>
          {s.supports && <span className="cite-pop-sup">What it shows: {s.supports}</span>}
          {!s.checked && <span className="unchecked">Found cited, not opened by us.</span>}
          <span className="cite-pop-actions">
            <a className="btn small" href={s.url} target="_blank" rel="noreferrer">
              Open original <ExternalLink size={12} />
            </a>
            <a className="btn small ghost" href={archiveUrl(s.url)} target="_blank" rel="noreferrer" title="Wayback Machine copy, in case the page is changed or removed">
              <Archive size={12} /> Archived
            </a>
            <button
              type="button"
              className="btn small ghost"
              onClick={() => {
                p.setOpen(false);
                document.getElementById(`src-${c.id}-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
            >
              In list
            </button>
          </span>
          <span className="mono muted" style={{ fontSize: 11 }}>{hostOf(s.url)}</span>
        </span>
      )}
    </span>
  );
}

export function Cite({ ids, c }: { ids: string[]; c: CaseFile }) {
  if (!ids.length) return null;
  const order = c.sources.map((s) => s.id);
  return (
    <span className="cite">
      {ids.map((id) => (
        <CiteChip key={id} c={c} id={id} n={order.indexOf(id) + 1} />
      ))}
    </span>
  );
}
