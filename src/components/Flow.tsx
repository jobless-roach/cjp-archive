import type { ChartSource } from '../types/atlas';
import { fmtDate } from '../lib/format';

export interface FlowTarget {
  label: string;
  value: number;
  highlight?: boolean;
  note?: string;
}

const nf = (n: number) => Math.round(n).toLocaleString('en-IN');

/**
 * One source splitting into parts, drawn as bands whose width is the money.
 * A single-stage Sankey: honest when every target is a share of the same source total.
 */
export function MoneyFlow({
  source,
  total,
  targets,
  unit = 'crore',
  title,
  explain,
  sources,
}: {
  source: string;
  total: number;
  targets: FlowTarget[];
  unit?: string;
  title: string;
  explain?: string;
  sources: ChartSource[];
}) {
  const W = 720;
  const H = Math.max(200, targets.length * 58);
  const gapY = 16;
  const nodeW = 18;
  const leftX = 150;
  const rightX = 470;
  const usable = H - gapY * (targets.length - 1);
  const scale = usable / total;
  let ly = 0;
  let ry = 0;
  const bands = targets.map((t) => {
    const h = Math.max(2, t.value * scale);
    const band = { t, h, ly, ry };
    ly += h;
    ry += h + gapY;
    return band;
  });
  const leftH = ly;
  const leftTop = (H - leftH) / 2;
  return (
    <figure className="flow">
      <figcaption>
        <h3 className="flow-title">{title}</h3>
        {explain && <p className="flow-explain">{explain}</p>}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H + 8}`} role="img" aria-label={`${source}: ${targets.map((t) => `${t.label} ${nf(t.value)} ${unit}`).join(', ')}`}>
        <rect x={leftX - nodeW} y={leftTop} width={nodeW} height={leftH} className="flow-node src" />
        <text x={leftX - nodeW - 10} y={leftTop + leftH / 2 - 8} textAnchor="end" className="flow-lbl">
          {source}
        </text>
        <text x={leftX - nodeW - 10} y={leftTop + leftH / 2 + 14} textAnchor="end" className="flow-val">
          ₹{nf(total)} {unit}
        </text>
        {bands.map(({ t, h, ly: by, ry: ty }, i) => {
          const y0 = leftTop + by;
          const y1 = ty;
          const cx = (leftX + rightX) / 2;
          const d = `M${leftX},${y0} C${cx},${y0} ${cx},${y1} ${rightX},${y1} L${rightX},${y1 + h} C${cx},${y1 + h} ${cx},${y0 + h} ${leftX},${y0 + h} Z`;
          const pct = (t.value / total) * 100;
          return (
            <g key={t.label} className={`flow-band${t.highlight ? ' hi' : ''}`} style={{ ['--i' as string]: i }}>
              <path d={d}>
                <title>{`${t.label}: ₹${nf(t.value)} ${unit} (${pct.toFixed(1)}%)${t.note ? `. ${t.note}` : ''}`}</title>
              </path>
              <rect x={rightX} y={y1} width={nodeW} height={h} className="flow-node" />
              {h >= 34 ? (
                <>
                  <text x={rightX + nodeW + 10} y={y1 + h / 2 - 3} className="flow-lbl">
                    {t.label}
                  </text>
                  <text x={rightX + nodeW + 10} y={y1 + h / 2 + 16} className="flow-val">
                    ₹{nf(t.value)} {unit}, {pct < 10 ? pct.toFixed(1) : Math.round(pct)}%
                  </text>
                </>
              ) : (
                <text x={rightX + nodeW + 10} y={y1 + h / 2 + 5} className="flow-lbl">
                  {t.label} <tspan className="flow-val">₹{nf(t.value)} {unit}, {pct < 10 ? pct.toFixed(1) : Math.round(pct)}%</tspan>
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="flow-src">
        Source:{' '}
        {sources.map((s, i) => (
          <a key={i} href={s.url} target="_blank" rel="noreferrer">
            {s.outlet}
            {s.date ? `, ${fmtDate(s.date)}` : ''}
          </a>
        ))}
      </p>
    </figure>
  );
}
