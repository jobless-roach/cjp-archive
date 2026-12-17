import { useEffect, useMemo, useState } from 'react';
import { atlas, CASE_BY_ID, ENTITY_BY_ID } from '../data/atlas';
import { NetworkMap } from './Web';
import { ThreadPicker } from './Metro';
import { LifeOnRecord } from './PersonChart';
import { CHAPTER_BY_ID, KIND_META, partyLabel } from '../data/meta';
import type { Entity, Thread } from '../types/atlas';
import { fmtDate, fmtShortDate, initials } from '../lib/format';
import { href, queryParam } from '../lib/router';
import { personQuestions } from '../lib/questions';
import { Questions } from './Questions';
import { Avatar, CaseCard, KindIcon, kindGroup, SectionHead, ShareCardImage } from './ui';

function coEntities(e: Entity, limit = 24) {
  const counts = new Map<string, number>();
  for (const cid of e.caseIds) {
    const c = CASE_BY_ID[cid];
    if (!c) continue;
    for (const p of c.people) if (p !== e.id) counts.set(p, (counts.get(p) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([id, n]) => ({ e: ENTITY_BY_ID[id], n }))
    .filter((x) => x.e && !['agency', 'institution'].includes(x.e.type))
    .sort((a, b) => b.n - a.n || b.e.caseIds.length - a.e.caseIds.length)
    .slice(0, limit);
}

export function PersonPage({ id }: { id: string }) {
  const e = ENTITY_BY_ID[id];
  if (!e) return <main className="wrap empty">Not in the file.</main>;
  const cases = e.caseIds.map((cid) => CASE_BY_ID[cid]).filter(Boolean);
  const ledger = cases
    .flatMap((c) => c.timeline.map((t) => ({ ...t, c })))
    .sort((a, b) => a.date.localeCompare(b.date));
  const seen = new Set<string>();
  const dedup = ledger.filter((l) => {
    const k = `${l.date}|${l.text.slice(0, 40)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const co = coEntities(e, 12);
  return (
    <main>
      <div className="wrap">
        <div className="crumbs">
          <a href={href.home()}>Home</a> / <a href={href.connections(e.id)}>Connections</a>
        </div>
        <header className="person-head">
          <Avatar entity={e} size="xl" />
          <div>
            <span className="kicker">{e.type === 'person' ? 'Person' : e.type}</span>
            <h1 className="h1">{e.name}</h1>
            <p className="dek">{e.role}</p>
            {e.partyHistory && e.partyHistory.length > 0 ? (
              <div className="partybar">
                {e.partyHistory.map((p, i) => (
                  <span key={i} className={p.party === 'party-bjp' ? 'bjp' : ''}>
                    {partyLabel(p.party)}
                    <small>
                      {fmtShortDate(p.from)}
                      {p.to ? `–${fmtShortDate(p.to)}` : ''}
                    </small>
                  </span>
                ))}
              </div>
            ) : (
              e.party && (
                <div className="partybar">
                  <span className={e.party === 'party-bjp' ? 'bjp' : ''}>{partyLabel(e.party)}</span>
                </div>
              )
            )}
            <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a className="btn small" href={href.connections(e.id)}>
                See their web
              </a>
              <span className="mono muted" style={{ alignSelf: 'center' }}>
                In {cases.length} case{cases.length === 1 ? '' : 's'}
              </span>
            </div>
            {e.photoCredit && <p className="mono muted" style={{ fontSize: 11, marginTop: 10 }}>Photo: {e.photoCredit}</p>}
          </div>
        </header>
        {dedup.filter((l) => /^\d{4}-\d{2}/.test(l.date)).length >= 3 && (
          <section className="section" style={{ borderBottom: 0, paddingBottom: 0 }}>
            <SectionHead title="Their record on one line">Party on top; every dated event in their cases below, sorted by type.</SectionHead>
            <LifeOnRecord e={e} />
          </section>
        )}
        <section className="section" style={{ borderBottom: 0 }}>
          <SectionHead title="The ledger">Every dated event across their cases, oldest first.</SectionHead>
          <ul className="ledger">
            {dedup.map((l, i) => {
              const g = kindGroup(l.kind);
              return (
                <li key={i}>
                  <span className="mono muted">{fmtDate(l.date)}</span>
                  <span className={`dot k-${g}`}>
                    <KindIcon kind={l.kind} />
                  </span>
                  <span>
                    <span className={`kindlbl t-${g}`} style={{ fontFamily: 'var(--f-ui)', fontWeight: 700, fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', marginRight: 6 }}>
                      {KIND_META[l.kind].label}
                    </span>
                    {l.text}{' '}
                    <a href={href.case(l.c.id)} className="muted" style={{ fontSize: 13 }}>
                      ({CHAPTER_BY_ID[l.c.chapter]?.title})
                    </a>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="section" style={{ borderBottom: 0, paddingTop: 0 }}>
          <SectionHead title="Cases" />
          <div className="grid">
            {cases.map((c) => (
              <CaseCard key={c.id} c={c} />
            ))}
          </div>
        </section>
        {cases.length >= 2 && (
          <section className="section" style={{ paddingTop: 0 }}>
            <ShareCardImage path={href.person(e.id)} />
          </section>
        )}
        <Questions items={personQuestions(e)} />
        {co.length > 0 && (
          <section className="section" style={{ paddingTop: 0 }}>
            <SectionHead title="Shows up alongside" />
            <div className="focus-list">
              {co.map(({ e: o, n }) => (
                <a key={o.id} className="focus-btn" href={href.person(o.id)}>
                  <Avatar entity={o} /> {o.name} ({n})
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

/* ---------------- Connections ---------------- */

function wrapText(s: string, max: number, lines: number): string[] {
  const words = s.split(/\s+/);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max) {
      out.push(cur.trim());
      cur = w;
      if (out.length === lines) break;
    } else cur = `${cur} ${w}`;
  }
  if (out.length < lines && cur.trim()) out.push(cur.trim());
  if (out.length === lines && words.join(' ').length > out.join(' ').length) out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, '') + '…';
  return out;
}

function EgoGraph({ focus }: { focus: Entity }) {
  const [hover, setHover] = useState<string | null>(null);
  const cases = focus.caseIds.map((id) => CASE_BY_ID[id]).filter(Boolean).slice(0, 14);
  const others = coEntities(focus, 18).map((x) => x.e);
  const otherSet = new Set(others.map((o) => o.id));
  const rowH = 64;
  const H = Math.max(cases.length * rowH, others.length * 50) + 40;
  const caseY = (i: number) => 20 + i * rowH + (H - 40 - cases.length * rowH) / 2 + rowH / 2;
  const othY = (i: number) => 20 + i * 50 + (H - 40 - others.length * 50) / 2 + 25;
  const fx = 110;
  const fy = H / 2;
  const cx0 = 300;
  const cw = 330;
  const ox = 760;
  const clipId = `clip-${focus.id}`;
  return (
    <svg className="ego" viewBox={`0 0 1000 ${H}`} role="img" aria-label={`${focus.name}: cases and people connected`}>
      <defs>
        <clipPath id={clipId}>
          <circle cx={fx} cy={fy} r={52} />
        </clipPath>
      </defs>
      {cases.map((c, i) => (
        <path key={`f${c.id}`} d={`M${fx + 56},${fy} C${fx + 140},${fy} ${cx0 - 90},${caseY(i)} ${cx0},${caseY(i)}`} fill="none" stroke="#14110f" strokeWidth={hover && !c.people.includes(hover) ? 0.6 : 1.6} opacity={hover && !c.people.includes(hover) ? 0.25 : 1} />
      ))}
      {cases.flatMap((c, i) =>
        c.people
          .filter((p) => otherSet.has(p))
          .map((p) => {
            const j = others.findIndex((o) => o.id === p);
            const on = hover === p;
            return (
              <path
                key={`${c.id}-${p}`}
                d={`M${cx0 + cw},${caseY(i)} C${cx0 + cw + 60},${caseY(i)} ${ox - 80},${othY(j)} ${ox - 22},${othY(j)}`}
                fill="none"
                stroke={on ? '#d7261e' : '#14110f'}
                strokeWidth={on ? 2.4 : 1}
                opacity={hover ? (on ? 1 : 0.12) : 0.45}
              />
            );
          }),
      )}
      {/* focus */}
      <circle cx={fx} cy={fy} r={56} fill="#14110f" />
      {focus.photo ? (
        <image href={focus.photo} x={fx - 52} y={fy - 52} width={104} height={104} clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMin slice" style={{ filter: 'grayscale(1)' }} />
      ) : (
        <text x={fx} y={fy + 12} textAnchor="middle" fontSize={34} fontWeight={800} fill="#f3eee3">
          {initials(focus.name)}
        </text>
      )}
      <text x={fx} y={fy + 82} textAnchor="middle" fontSize={17} fontWeight={800} fill="#14110f">
        {focus.name.length > 22 ? focus.name.slice(0, 21) + '…' : focus.name}
      </text>
      {/* cases */}
      {cases.map((c, i) => {
        const lines = wrapText(c.headline, 44, 2);
        const dim = hover && !c.people.includes(hover);
        return (
          <a key={c.id} href={href.case(c.id)} className="node-g" style={{ opacity: dim ? 0.3 : 1 }}>
            <rect className="ring" x={cx0} y={caseY(i) - 26} width={cw} height={52} fill="#fbf8f1" stroke="#14110f" strokeWidth={2} />
            <rect x={cx0} y={caseY(i) - 26} width={6} height={52} fill="#d7261e" />
            {lines.map((l, k) => (
              <text key={k} x={cx0 + 16} y={caseY(i) - 6 + k * 18 - (lines.length === 1 ? -9 : 0)} fontSize={14} fontWeight={600} fill="#14110f">
                {l}
              </text>
            ))}
          </a>
        );
      })}
      {/* others */}
      {others.map((o, j) => (
        <a key={o.id} href={href.connections(o.id)} className="node-g" onMouseEnter={() => setHover(o.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(o.id)} onBlur={() => setHover(null)}>
          <clipPath id={`oc-${o.id}`}>
            <circle cx={ox} cy={othY(j)} r={18} />
          </clipPath>
          <circle className="ring" cx={ox} cy={othY(j)} r={20} fill={o.type === 'person' ? '#ebe4d5' : '#14110f'} stroke="#14110f" strokeWidth={2} />
          <text x={ox} y={othY(j) + 5} textAnchor="middle" fontSize={12} fontWeight={800} fill={o.type === 'person' ? '#14110f' : '#f2c230'}>
            {initials(o.name)}
          </text>
          {o.photo && (
            <image href={o.photo} x={ox - 18} y={othY(j) - 18} width={36} height={36} clipPath={`url(#oc-${o.id})`} preserveAspectRatio="xMidYMin slice" style={{ filter: 'grayscale(1)' }} />
          )}
          <text x={ox + 30} y={othY(j) + 5} fontSize={15} fontWeight={hover === o.id ? 800 : 600} fill={hover === o.id ? '#d7261e' : '#14110f'}>
            {o.name.length > 26 ? o.name.slice(0, 25) + '…' : o.name}
          </text>
        </a>
      ))}
    </svg>
  );
}

export function ChainView({ t, open }: { t: Thread; open?: boolean }) {
  return (
    <div className="chain" id={`thread-${t.id}`} style={open ? { boxShadow: '6px 6px 0 var(--red)' } : undefined}>
      <h3 className="h3">{t.title}</h3>
      {t.summary && <p style={{ margin: '6px 0 0', fontSize: 16 }}>{t.summary}</p>}
      <div className="chain-steps">
        {t.steps.map((s, i) => {
          const inner = (
            <>
              {s.date && <span className="mono">{fmtDate(s.date)}</span>}
              {s.kind && <span className={`label t-${kindGroup(s.kind)}`}>{KIND_META[s.kind]?.label}</span>}
              <span>{s.text}</span>
            </>
          );
          return (
            <div key={i} className="chain-step">
              {s.caseId ? (
                <a className="node" href={href.case(s.caseId)}>
                  {inner}
                </a>
              ) : s.entityId ? (
                <a className="node" href={href.person(s.entityId)}>
                  {inner}
                </a>
              ) : (
                <div className="node">{inner}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ConnectionsPage({ focusId }: { focusId?: string }) {
  const threadParam = queryParam('thread');
  const hubs = useMemo(
    () => atlas.entities.filter((e) => ['person', 'company', 'media'].includes(e.type) && e.caseIds.length > 1).slice(0, 28),
    [],
  );
  const focus = (focusId && ENTITY_BY_ID[focusId]) || hubs[0];
  const mapPeople = atlas.entities.filter((e) => ['person', 'company', 'media'].includes(e.type) && e.caseIds.length > 1).length;
  useEffect(() => {
    if (threadParam) window.setTimeout(() => document.getElementById('chains')?.scrollIntoView({ behavior: 'smooth' }), 120);
    else if (focusId) window.setTimeout(() => document.getElementById('circle')?.scrollIntoView({ behavior: 'smooth' }), 120);
  }, [threadParam, focusId]);
  return (
    <main>
      <header className="chap-head">
        <div className="wrap">
          <span className="kicker">Connections</span>
          <h1 className="display">Who links to whom</h1>
          <p className="dek" style={{ maxWidth: '64ch' }}>
            All {atlas.stats.cases} cases on one map, with the {mapPeople} people, firms and channels that turn up in more than one. Find a name, tap a dot, follow the lines.
          </p>
        </div>
      </header>
      <section className="section">
        <div className="wrap">
          <NetworkMap initial={focusId} />
        </div>
      </section>
      {atlas.threads.length > 0 && (
        <section className="section tint" id="chains">
          <div className="wrap">
            <SectionHead title="Chains, step by step">
              {atlas.threads.length} documented sequences that cross cases: a raid, a donation, a switch, a closure. The line shows how much time passed between each step.
            </SectionHead>
            <ThreadPicker initial={threadParam || undefined} />
          </div>
        </section>
      )}
      <section className="section" id="circle">
        <div className="wrap">
          <SectionHead title="One person's circle">Pick a name. Left, the person; middle, every case they appear in; right, everyone else in those cases. Point at a name to see which cases tie them together.</SectionHead>
          <div className="focus-list">
            {hubs.map((e) => (
              <a key={e.id} href={href.connections(e.id)} className={`focus-btn${focus?.id === e.id ? ' on' : ''}`}>
                <Avatar entity={e} /> {e.name} ({e.caseIds.length})
              </a>
            ))}
          </div>
          {focus ? (
            <>
              <div className="ego-desktop">
                <EgoGraph focus={focus} />
              </div>
              <div className="ego-mobile">
                <div className="person-row" style={{ marginBottom: 14 }}>
                  <Avatar entity={focus} size="lg" />
                  <span className="h3">{focus.name}</span>
                </div>
                <div className="related">
                  {focus.caseIds.map((id) => CASE_BY_ID[id]).filter(Boolean).map((c) => (
                    <a key={c.id} href={href.case(c.id)}>
                      <div className="rh">{c.headline}</div>
                      <div className="why">
                        With{' '}
                        {c.people
                          .filter((p) => p !== focus.id)
                          .map((p) => ENTITY_BY_ID[p]?.name)
                          .filter(Boolean)
                          .slice(0, 4)
                          .join(', ')}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
              <p style={{ marginTop: 14 }}>
                <a className="btn small" href={href.person(focus.id)}>
                  {focus.name}: full ledger
                </a>
              </p>
            </>
          ) : (
            <p className="empty">Connections appear as cases are added.</p>
          )}
        </div>
      </section>
    </main>
  );
}
