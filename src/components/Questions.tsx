import { ExternalLink } from 'lucide-react';
import type { QA } from '../lib/questions';

/** Short answers to what people search for about a section. Same text as the static page (scripts/prerender.mjs). */
export function Questions({ items, tint = true }: { items: QA[]; tint?: boolean }) {
  if (!items.length) return null;
  return (
    <section className={`section qa-sec${tint ? ' tint' : ''}`} id="quick-answers" data-rail="Quick answers">
      <div className="read">
        <span className="kicker">Quick answers</span>
        <h2 className="h2">What people ask</h2>
        <div className="qa-list">
          {items.map((x) => (
            <div className="qa" id={`q-${x.id}`} key={x.id}>
              <h3 className="h3">{x.q}</h3>
              <p>{x.a}</p>
              {(x.links?.length || x.sources?.length) && (
                <p className="qa-more">
                  {x.links?.map((l) => (
                    <a key={l.to} href={l.to}>
                      {l.text}
                    </a>
                  ))}
                  {x.sources?.map((s) => (
                    <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="qa-src">
                      {s.outlet} <ExternalLink size={11} />
                    </a>
                  ))}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
