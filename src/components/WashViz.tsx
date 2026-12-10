import { useMemo } from 'react';
import type { WashRow } from '../data/atlas';
import { partyLabel } from '../data/meta';
import { daysBetween, fmtDate, gapLabel, toTime } from '../lib/format';
import { href } from '../lib/router';
import { Avatar } from './ui';

function partyPath(r: WashRow): string {
  const h = r.person.partyHistory;
  if (h && h.length >= 2) {
    const names = h.map((p) => partyLabel(p.party));
    return names.filter((n, i) => n !== names[i - 1]).join(' to ');
  }
  return partyLabel(r.person.party) || '';
}

export interface WashStats {
  rows: WashRow[];
  relieved: WashRow[];
  withinYear: number;
}

export function washStats(rows: WashRow[]): WashStats {
  const relieved = rows.filter((r) => {
    const d = daysBetween(r.switched?.date, r.relief?.date);
    return r.relief && d != null && d >= 0;
  });
  const withinYear = relieved.filter((r) => (daysBetween(r.switched?.date, r.relief?.date) || 0) <= 365).length;
  return { rows, relieved, withinYear };
}

/** Three stages, each bar as long as its count: switched, got relief, got it within a year. */
export function WashFunnel({ stats }: { stats: WashStats }) {
  const steps = [
    { n: stats.rows.length, label: 'faced a probe or a corruption charge, then joined the BJP or an ally' },
    { n: stats.relieved.length, label: 'later got relief: a case closed, withdrawn or decided in their favour' },
    { n: stats.withinYear, label: 'got that relief within a year of switching' },
  ];
  const max = Math.max(1, stats.rows.length);
  return (
    <ol className="wfun" aria-label="From switching sides to relief">
      {steps.map((s, i) => (
        <li key={i} style={{ ['--w' as string]: `${(s.n / max) * 100}%`, ['--i' as string]: i }}>
          <span className="bar" aria-hidden />
          <b>{s.n}</b>
          <span className="lbl">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * The spin cycle: one row per leader on a shared time axis.
 * Red dot: the accusation or raid. Yellow square: the day they joined. Green diamond: relief.
 */
export function WashSwimlane({ rows, limit }: { rows: WashRow[]; limit?: number }) {
  const list = useMemo(() => {
    const sorted = [...rows].sort((a, b) => (a.switched?.date || '').localeCompare(b.switched?.date || ''));
    return limit ? sorted.filter((r) => r.relief).slice(0, limit) : sorted;
  }, [rows, limit]);
  const times = list.flatMap((r) => [r.heat?.date, r.switched?.date, r.relief?.date].map(toTime).filter((t): t is number => t != null));
  if (!times.length) return null;
  const y0 = new Date(Math.min(...times)).getUTCFullYear();
  const y1 = new Date(Math.max(...times)).getUTCFullYear() + 1;
  const min = Date.UTC(y0, 0, 1);
  const max = Date.UTC(y1, 0, 1);
  const x = (d?: string) => {
    const t = toTime(d);
    return t == null ? null : ((t - min) / (max - min)) * 100;
  };
  const years: number[] = [];
  for (let y = y0; y <= y1; y += y1 - y0 > 10 ? 2 : 1) years.push(y);
  const oath = x('2014-05-26');

  return (
    <div className="wsw">
      <p className="wsw-key">
        <span>
          <i className="mk heat" /> Accused, raided or charged
        </span>
        <span>
          <i className="mk sw" /> Joined the BJP or an ally
        </span>
        <span>
          <i className="mk rel" /> Case closed or eased
        </span>
        <span>
          <i className="seg" /> Time from joining to relief
        </span>
      </p>
      <div className="wsw-grid" role="list">
        <div className="wsw-axis" aria-hidden>
          <span />
          <div className="wsw-track">
            {years.map((y) => (
              <span key={y} className="wsw-year" style={{ left: `${x(`${y}-01-01`)}%` }}>
                {y}
              </span>
            ))}
            {oath != null && oath > 0 && (
              <span className="wsw-oath" style={{ left: `${oath}%` }}>
                Modi takes office
              </span>
            )}
          </div>
        </div>
        {list.map((r) => {
          const h = x(r.heat?.date);
          const s = x(r.switched?.date);
          const rel = x(r.relief?.date);
          const gap = daysBetween(r.switched?.date, r.relief?.date);
          const fast = gap != null && gap >= 0 && gap <= 365;
          return (
            <a key={r.person.id} className="wsw-row" role="listitem" href={href.case(r.caseFile.id)}>
              <span className="wsw-who">
                <Avatar entity={r.person} />
                <span>
                  <b>{r.person.name}</b>
                  <small>{partyPath(r)}</small>
                </span>
              </span>
              <span className="wsw-track">
                {years.map((y) => (
                  <i key={y} className="wsw-tick" style={{ left: `${x(`${y}-01-01`)}%` }} />
                ))}
                {oath != null && oath > 0 && <i className="wsw-tick oath" style={{ left: `${oath}%` }} />}
                {h != null && s != null && s > h && <span className="wsw-seg heat" style={{ left: `${h}%`, width: `${s - h}%` }} />}
                {s != null && rel != null && rel >= s && <span className={`wsw-seg rel${fast ? ' fast' : ''}`} style={{ left: `${s}%`, width: `${Math.max(0.4, rel - s)}%` }} />}
                {h != null && <span className="mk heat" style={{ left: `${h}%` }} title={`${fmtDate(r.heat!.date)}: ${r.heat!.text}`} />}
                {s != null && <span className="mk sw" style={{ left: `${s}%` }} title={`${fmtDate(r.switched!.date)}: ${r.switched!.text}`} />}
                {rel != null && <span className="mk rel" style={{ left: `${rel}%` }} title={`${fmtDate(r.relief!.date)}: ${r.relief!.text}`} />}
                {rel != null && gap != null && gap >= 0 && (
                  <span className={`wsw-gap${fast ? ' fast' : ''}${rel > 72 ? ' end' : ''}`} style={{ left: `${rel}%` }}>
                    {gapLabel(gap)}
                  </span>
                )}
                {rel == null && s != null && (
                  <span className={`wsw-gap none${s > 60 ? ' end' : ''}`} style={{ left: `${s}%` }}>
                    no relief on record
                  </span>
                )}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
