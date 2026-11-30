import type { BlockDTO } from '@universal-cms/adapter';
import type { ReactNode } from 'react';

function asString(v: unknown, fallback = '') {
  return typeof v === 'string' ? v : fallback;
}

function asArray<T = Record<string, unknown>>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export function renderBlock(block: BlockDTO): ReactNode {
  const d = block.data ?? {};
  switch (block.type) {
    case 'hero':
      return (
        <section className="block hero">
          <h1>{asString(d.heading)}</h1>
          {d.subheading ? <p className="muted">{asString(d.subheading)}</p> : null}
          {d.ctaLabel ? <a href={asString(d.ctaHref, '#')}>{asString(d.ctaLabel)}</a> : null}
        </section>
      );
    case 'text':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <div style={{ whiteSpace: 'pre-wrap' }}>{asString(d.body)}</div>
        </section>
      );
    case 'image':
      return (
        <section className="block">
          <p className="muted">Image: {asString(d.imageId)}</p>
          {d.caption ? <p>{asString(d.caption)}</p> : null}
        </section>
      );
    case 'gallery':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <div className="grid">
            {asArray(d.items).map((item, i) => (
              <div key={i} className="muted">
                {(item as { imageId?: string }).imageId ?? 'image'}
              </div>
            ))}
          </div>
        </section>
      );
    case 'video':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <a href={asString(d.url)} target="_blank" rel="noreferrer">
            Watch ({asString(d.provider)})
          </a>
        </section>
      );
    case 'services':
    case 'features':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <div className="grid">
            {asArray(d.items).map((item, i) => {
              const row = item as { title?: string; description?: string };
              return (
                <div key={i}>
                  <strong>{row.title}</strong>
                  {row.description ? <p className="muted">{row.description}</p> : null}
                </div>
              );
            })}
          </div>
        </section>
      );
    case 'faq':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          {asArray(d.items).map((item, i) => {
            const row = item as { question?: string; answer?: string };
            return (
              <details key={i}>
                <summary>{row.question}</summary>
                <p>{row.answer}</p>
              </details>
            );
          })}
        </section>
      );
    case 'cta':
      return (
        <section className="block hero">
          <h2>{asString(d.heading)}</h2>
          {d.text ? <p>{asString(d.text)}</p> : null}
          <a href={asString(d.buttonHref, '#')}>{asString(d.buttonLabel, 'Go')}</a>
        </section>
      );
    case 'testimonials':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          {asArray(d.items).map((item, i) => {
            const row = item as { quote?: string; author?: string };
            return (
              <blockquote key={i}>
                <p>“{row.quote}”</p>
                <footer className="muted">— {row.author}</footer>
              </blockquote>
            );
          })}
        </section>
      );
    case 'logos':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <div className="grid">
            {asArray(d.items).map((item, i) => (
              <div key={i} className="muted">
                {(item as { alt?: string; imageId?: string }).alt ??
                  (item as { imageId?: string }).imageId}
              </div>
            ))}
          </div>
        </section>
      );
    case 'stats':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <div className="grid">
            {asArray(d.items).map((item, i) => {
              const row = item as { value?: string; label?: string; suffix?: string };
              return (
                <div key={i}>
                  <strong>
                    {row.value}
                    {row.suffix}
                  </strong>
                  <div className="muted">{row.label}</div>
                </div>
              );
            })}
          </div>
        </section>
      );
    case 'pricing':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <div className="grid">
            {asArray(d.items).map((item, i) => {
              const row = item as { name?: string; price?: string; period?: string };
              return (
                <div key={i}>
                  <strong>{row.name}</strong>
                  <div>
                    {row.price} {row.period}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      );
    case 'contact':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          {d.text ? <p>{asString(d.text)}</p> : null}
          <p className="muted">Form: {asString(d.formSlug, 'contact')}</p>
        </section>
      );
    case 'map':
      return (
        <section className="block">
          {d.heading ? <h2>{asString(d.heading)}</h2> : null}
          <p className="muted">
            Map @ {String(d.lat)}, {String(d.lng)} (zoom {String(d.zoom ?? 14)})
          </p>
        </section>
      );
    case 'columns':
      return (
        <section className="block">
          <div className="grid">
            {asArray(d.columns).map((col, i) => {
              const row = col as { heading?: string; body?: string };
              return (
                <div key={i}>
                  {row.heading ? <h3>{row.heading}</h3> : null}
                  <p>{row.body}</p>
                </div>
              );
            })}
          </div>
        </section>
      );
    case 'html':
      return (
        <section
          className="block"
          dangerouslySetInnerHTML={{ __html: asString(d.html) }}
        />
      );
    case 'spacer':
      return (
        <div
          className="block"
          style={{
            height: d.size === 'lg' ? 64 : d.size === 'sm' ? 16 : 32,
            border: 'none',
            background: 'transparent',
          }}
        />
      );
    case 'divider':
      return (
        <section className="block">
          <hr />
          {d.label ? <p className="muted">{asString(d.label)}</p> : null}
        </section>
      );
    default:
      return (
        <section className="block fallback">
          Unknown block type: {block.type}
        </section>
      );
  }
}
