import { segments } from '../lib/richtext';
import { OVERVIEWS } from '../data/overviews';
import { chapterTally } from '../lib/questions';
import type { ChapterId } from '../types/atlas';

/** Prints "[words](target)" copy as text and links. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {segments(text).map((x, i) =>
        x.href ? (
          <a key={i} href={x.href} {...(x.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {x.text}
          </a>
        ) : (
          x.text
        ),
      )}
    </>
  );
}

/** The chapter in a few paragraphs (src/data/overviews.ts). Same text as the static page. */
export function ChapterOverview({ id }: { id: ChapterId }) {
  const o = OVERVIEWS[id];
  if (!o) return null;
  return (
    <section className="section overview" data-rail="In short">
      <div className="read">
        <span className="kicker">In short</span>
        <h2 className="h2">{o.q}</h2>
        <p className="overview-a">
          <RichText text={o.a} />
        </p>
        {o.paras.map((p, i) => (
          <p key={i}>
            <RichText text={p} />
          </p>
        ))}
        <p className="mono muted">{chapterTally(id)}</p>
      </div>
    </section>
  );
}
