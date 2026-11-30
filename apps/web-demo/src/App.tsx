import { useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import type { MenuDTO, PageDTO } from '@universal-cms/adapter';
import { sortBlocks } from '@universal-cms/adapter';
import { cms } from './cms';
import { renderBlock } from './blocks/registry';

function usePage(path: string) {
  const [page, setPage] = useState<PageDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    cms
      .getPage(path)
      .then((p) => {
        if (!cancelled) setPage(p);
      })
      .catch((e: Error) => {
        if (!cancelled) {
          setPage(null);
          setError(e.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  return { page, error, loading };
}

function Shell({ children }: { children: React.ReactNode }) {
  const [menu, setMenu] = useState<MenuDTO | null>(null);
  useEffect(() => {
    cms.getMenu('header').then(setMenu).catch(() => setMenu(null));
  }, []);

  return (
    <>
      <header className="site-header">
        <strong>
          <Link to="/">Universal CMS Demo</Link>
        </strong>
        <nav>
          {(menu?.items ?? []).map((item) => (
            <Link key={item.id} to={item.url || '/'}>
              {item.label}
            </Link>
          ))}
          <Link to="/services">Services</Link>
          <Link to="/contact">Contact</Link>
        </nav>
      </header>
      {children}
      <footer className="site-footer muted">Rendered via @universal-cms/adapter</footer>
    </>
  );
}

function PageView({ path }: { path: string }) {
  const { page, error, loading } = usePage(path);

  useEffect(() => {
    if (!page?.seo) return;
    document.title = page.seo.metaTitle || page.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc && page.seo.metaDescription) {
      desc.setAttribute('content', page.seo.metaDescription);
    }
  }, [page]);

  if (loading) return <main className="page">Loading…</main>;
  if (error || !page) {
    return (
      <main className="page">
        <h1>Page not found</h1>
        <p className="muted">{error ?? 'No content'}</p>
        <p className="muted">Publish a page in admin, then refresh.</p>
      </main>
    );
  }

  return (
    <main className="page">
      {sortBlocks(page.blocks).map((block) => (
        <div key={block.id}>{renderBlock(block)}</div>
      ))}
    </main>
  );
}

function CatchAllPage() {
  const location = useLocation();
  const path = location.pathname === '/' ? '/' : location.pathname.replace(/\/$/, '') || '/';
  return <PageView path={path} />;
}

function ContactPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  return (
    <main className="page">
      <h1>Contact</h1>
      <form
        className="contact-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setStatus(null);
          try {
            const res = await cms.submitForm('contact', { email, message });
            setStatus(res.successMessage ?? 'Sent');
            setEmail('');
            setMessage('');
          } catch (err) {
            setStatus(err instanceof Error ? err.message : 'Failed');
          }
        }}
      >
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <textarea
          placeholder="Message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button type="submit">Send</button>
      </form>
      {status ? <p className="muted">{status}</p> : null}
    </main>
  );
}

export function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/contact" element={<ContactPage />} />
        <Route path="*" element={<CatchAllPage />} />
      </Routes>
    </Shell>
  );
}
