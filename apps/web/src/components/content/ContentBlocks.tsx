// Renders an info page's text (see @luxe/shared/content for the markup). Only React elements are
// produced from parsed blocks — the text is never inserted as HTML.
import { Fragment, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { parseContent, type Inline } from '@luxe/shared/content';

const LINK = 'text-gold-500 underline underline-offset-2 hover:text-gold-400';

function Inlines({ items }: { items: Inline[] }) {
  return (
    <>
      {items.map((x, i) => {
        if (x.t === 'b') return <strong key={i} className="font-semibold text-obsidian-100">{x.v}</strong>;
        if (x.t === 'a') {
          if (x.href.startsWith('/')) return <Link key={i} to={x.href} className={LINK}>{x.v}</Link>;
          const external = /^https?:/i.test(x.href);
          return <a key={i} href={x.href} className={LINK} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{x.v}</a>;
        }
        return <Fragment key={i}>{x.v}</Fragment>;
      })}
    </>
  );
}

export default function ContentBlocks({ body }: { body: string }) {
  const blocks = useMemo(() => parseContent(body), [body]);
  return (
    <div className="space-y-4" data-testid="content-body">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h2': return <h2 key={i} className="font-serif text-2xl md:text-3xl text-obsidian-50 font-bold !mt-10 mb-3">{b.text}</h2>;
          case 'h3': return <h3 key={i} className="font-serif text-lg md:text-xl text-obsidian-50 font-semibold !mt-6">{b.text}</h3>;
          case 'ul': return (
            <ul key={i} className="space-y-2 pl-5 list-disc marker:text-gold-500 text-obsidian-300 leading-relaxed">
              {b.items.map((it, j) => <li key={j}><Inlines items={it} /></li>)}
            </ul>
          );
          default: return <p key={i} className="text-obsidian-300 leading-relaxed"><Inlines items={b.inlines} /></p>;
        }
      })}
    </div>
  );
}
