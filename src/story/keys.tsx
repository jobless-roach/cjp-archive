import type { ReactNode } from 'react';
import { PAL } from './formations';

/** Swatches drawn in the same colours as the 3D blocks, so the reader can match the key to the scene at a glance. */
export type Swatch = 'cube' | 'pillar' | 'brick' | 'sheet';

export interface KeyItem {
  color: keyof typeof PAL;
  label: ReactNode;
  shape?: Swatch;
}

function Chip({ color, shape = 'cube' }: { color: keyof typeof PAL; shape?: Swatch }) {
  return <i className={`st-sw ${shape}`} style={{ ['--c' as string]: PAL[color] }} aria-hidden />;
}

/**
 * "How to read this scene": what one block stands for, then what each colour means.
 * Replaces long "Each cube is..." sentences with something the eye can check against the picture.
 */
export function SceneKey({ unit, unitShape = 'cube', unitColor = 'paper', items = [] }: { unit?: ReactNode; unitShape?: Swatch; unitColor?: keyof typeof PAL; items?: KeyItem[] }) {
  return (
    <div className="st-key" role="note" aria-label="How to read this picture">
      {unit && (
        <span className="st-key-unit">
          <Chip color={unitColor} shape={unitShape} />
          <span>
            <b>1</b> {unitShape === 'pillar' ? 'pillar' : unitShape === 'brick' ? 'brick' : unitShape === 'sheet' ? 'sheet' : 'block'} = {unit}
          </span>
        </span>
      )}
      {items.map((it, k) => (
        <span key={k} className="st-key-item">
          <Chip color={it.color} shape={it.shape} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

export interface Receipt {
  part: number;
  partTitle: string;
  big: string;
  tone?: 'red' | 'green' | 'paper';
  text: string;
  slide: number;
}

/** The recap: one card per part, each with the figure that part turned on. Click to go back to that slide. */
export function Receipts({ items, active, go }: { items: Receipt[]; active: boolean; go: (slide: number) => void }) {
  return (
    <ol className={`st-receipts${active ? ' on' : ''}`}>
      {items.map((r, k) => (
        <li key={r.part + r.big} style={{ transitionDelay: `${0.25 + k * 0.08}s` }}>
          <button onClick={() => go(r.slide)}>
            <span className="rc-part">
              <b>{String(r.part).padStart(2, '0')}</b> {r.partTitle}
            </span>
            <span className={`rc-big ${r.tone || 'red'}`}>{r.big}</span>
            <span className="rc-text">{r.text}</span>
            <span className="rc-go">Back to this part</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
